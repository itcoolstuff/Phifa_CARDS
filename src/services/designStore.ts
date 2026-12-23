import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  CARD_PROPOSALS,
  createDefaultCustomization,
  isSafeCoverImageSrc,
  type BackCoverStyle,
  type BorderStyle,
  type CardCustomization,
  type CardProposal,
  type DesignSourceType,
  type DuplexFlip,
  type FoldLayout,
  type InsideHandwritingFont,
  type InsideSideMode,
  type PrintSides,
  type WideCoverStyle,
} from '../data/cardProposals';
import { sanitizeCardElements } from '../data/cardElements';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

const COLLECTION_NAME = 'cardDesigns';

export interface SavedDesignEntry {
  docId: string;
  proposal: CardProposal;
  custom: CardCustomization;
  updatedAtMs: number;
  createdAtMs: number;
}

function clampHex(value: unknown, fallback: string): string {
  if (typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return fallback;
}

function clampStr(value: unknown, max: number, fallback = ''): string {
  const s = typeof value === 'string' ? value : fallback;
  return s.slice(0, max);
}

function clampSlug(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 80);
  return cleaned || 'custom-design';
}

function clampScale(proposal: CardProposal): number {
  const raw =
    proposal.artworkScale ??
    Number((1 / (1 - proposal.imageCropInset.x * 2)).toFixed(2));
  if (!Number.isFinite(raw)) return 1.1;
  return Math.min(1.45, Math.max(1.0, Number(raw.toFixed(2))));
}

function toFirestoreBaseFields(
  ownerId: string,
  proposal: CardProposal,
  custom: CardCustomization
) {
  const safeCover = isSafeCoverImageSrc(proposal.coverImage)
    ? proposal.coverImage
    : CARD_PROPOSALS[0].coverImage;

  return {
    ownerId: clampStr(ownerId, 128),
    slug: clampSlug(proposal.slug || proposal.id),
    sourceType: (['starter', 'ai-generated', 'custom-variation'].includes(
      proposal.sourceType
    )
      ? proposal.sourceType
      : 'custom-variation') as DesignSourceType,
    name: clampStr(proposal.name.trim() || 'Untitled Design', 80, 'Untitled Design'),
    shortLabel: clampStr(
      proposal.shortLabel.trim() || proposal.name.trim() || 'Custom Card',
      40,
      'Custom Card'
    ),
    tagline: clampStr(proposal.tagline, 100),
    rationale: clampStr(proposal.rationale, 360),
    paperSpec: clampStr(
      proposal.paperSpec.trim() || '80 lb Smooth White Cardstock',
      80,
      '80 lb Smooth White Cardstock'
    ),
    coverImage: clampStr(safeCover, 200000),
    wideCoverStyle: (proposal.wideCoverStyle === 'bottom-arch'
      ? 'bottom-arch'
      : 'left-split') as WideCoverStyle,
    borderStyle: (['single', 'double', 'none'].includes(proposal.borderStyle)
      ? proposal.borderStyle
      : 'single') as BorderStyle,
    artworkScale: clampScale(proposal),
    inkColor: clampHex(proposal.palette.ink, '#1C1917'),
    mutedInkColor: clampHex(proposal.palette.mutedInk, '#57534E'),
    accentColor: clampHex(proposal.palette.accent, '#9A742B'),
    hairlineColor: clampHex(proposal.palette.hairline, '#D8CEBC'),
    subtleFillColor: clampHex(proposal.palette.subtleFill, '#ECE6DA'),
    bossName: clampStr(custom.bossName, 60),
    coverKicker: clampStr(custom.coverKicker, 60),
    coverHeadline: clampStr(custom.coverHeadline, 60),
    coverSubtitle: clampStr(custom.coverSubtitle, 120),
    backStyle: (['phifa-crest', 'signature', 'none'].includes(custom.backStyle)
      ? custom.backStyle
      : 'phifa-crest') as BackCoverStyle,
    backSignatureText: clampStr(custom.backSignatureText, 80),
    backSignatureFont: (['caveat', 'dancing', 'great-vibes'].includes(
      custom.backSignatureFont
    )
      ? custom.backSignatureFont
      : 'great-vibes') as InsideHandwritingFont,
    insideSide1Mode: custom.insideSide1Mode as InsideSideMode,
    insideSide1Greeting: clampStr(custom.insideSide1Greeting, 100),
    insideSide1Message: clampStr(custom.insideSide1Message, 3000),
    insideSide1Signoff: clampStr(custom.insideSide1Signoff, 120),
    insideSide2Mode: custom.insideSide2Mode as InsideSideMode,
    insideSide2Greeting: clampStr(custom.insideSide2Greeting, 100),
    insideSide2Message: clampStr(custom.insideSide2Message, 3000),
    insideSide2Signoff: clampStr(custom.insideSide2Signoff, 120),
    insideFont: custom.insideFont as InsideHandwritingFont,
    printSides: custom.printSides as PrintSides,
    duplexFlip: custom.duplexFlip as DuplexFlip,
    foldLayout: custom.foldLayout as FoldLayout,
    showFoldGuides: Boolean(custom.showFoldGuides),
    elements: sanitizeCardElements(custom.elements),
    promptUsed: clampStr(proposal.promptUsed ?? '', 400),
  };
}

function docToSavedEntry(
  docId: string,
  data: Record<string, unknown>,
  fallbackIndex: number
): SavedDesignEntry {
  const coverImgRaw = String(data.coverImage ?? '');
  const coverImage = isSafeCoverImageSrc(coverImgRaw)
    ? coverImgRaw
    : CARD_PROPOSALS[0].coverImage;

  const isSvg = coverImage.startsWith('data:image/svg+xml');
  const slug = String(data.slug ?? docId);
  const starterMatch = CARD_PROPOSALS.find((p) => p.slug === slug);

  const artworkScale =
    typeof data.artworkScale === 'number' &&
    data.artworkScale >= 1 &&
    data.artworkScale <= 1.45
      ? data.artworkScale
      : starterMatch?.artworkScale ?? 1.04;

  const proposal: CardProposal = {
    id: docId,
    docId,
    slug,
    sourceType: (['starter', 'ai-generated', 'custom-variation'].includes(
      String(data.sourceType)
    )
      ? data.sourceType
      : 'custom-variation') as DesignSourceType,
    indexLabel:
      starterMatch?.indexLabel ?? String(fallbackIndex + 1).padStart(2, '0'),
    name: String(data.name ?? 'Custom Stationery'),
    shortLabel: String(data.shortLabel ?? data.name ?? 'Custom Design'),
    tagline: String(data.tagline ?? ''),
    rationale: String(data.rationale ?? ''),
    paperSpec: String(data.paperSpec ?? '80 lb Smooth White Cardstock'),
    coverImage,
    imageCropInset: isSvg
      ? { x: 0, y: 0 }
      : starterMatch?.imageCropInset ?? { x: 0.04, y: 0.04 },
    artworkScale,
    wideCoverStyle: (data.wideCoverStyle === 'bottom-arch'
      ? 'bottom-arch'
      : 'left-split') as WideCoverStyle,
    borderStyle: (['single', 'double', 'none'].includes(String(data.borderStyle))
      ? data.borderStyle
      : 'single') as BorderStyle,
    palette: {
      ink: clampHex(data.inkColor, '#1C1917'),
      mutedInk: clampHex(data.mutedInkColor, '#57534E'),
      accent: clampHex(data.accentColor, '#9A742B'),
      hairline: clampHex(data.hairlineColor, '#D8CEBC'),
      subtleFill: clampHex(data.subtleFillColor, '#ECE6DA'),
    },
    defaultCoverKicker: String(
      data.coverKicker ||
        starterMatch?.defaultCoverKicker ||
        'WISHING YOU A WONDERFUL DAY'
    ),
    defaultCoverHeadline: String(
      data.coverHeadline || starterMatch?.defaultCoverHeadline || 'Happy Birthday'
    ),
    defaultCoverSubtitle: String(
      data.coverSubtitle ||
        starterMatch?.defaultCoverSubtitle ||
        'Celebrating you today and always'
    ),
    collection:
      starterMatch?.collection ??
      (slug.startsWith('xmas') ? 'christmas' : 'birthday'),
    promptUsed: String(data.promptUsed ?? ''),
  };

  const custom: CardCustomization = {
    bossName: String(data.bossName ?? ''),
    coverKicker: String(data.coverKicker ?? proposal.defaultCoverKicker),
    coverHeadline: String(data.coverHeadline ?? proposal.defaultCoverHeadline),
    coverSubtitle: String(data.coverSubtitle ?? proposal.defaultCoverSubtitle),
    backStyle: (['phifa-crest', 'signature', 'none'].includes(
      String(data.backStyle)
    )
      ? data.backStyle
      : 'phifa-crest') as BackCoverStyle,
    backSignatureText: String(data.backSignatureText ?? ''),
    backSignatureFont: (['caveat', 'dancing', 'great-vibes'].includes(
      String(data.backSignatureFont)
    )
      ? data.backSignatureFont
      : 'great-vibes') as InsideHandwritingFont,
    insideSide1Mode: (['blank', 'ruled', 'team-grid', 'write'].includes(
      String(data.insideSide1Mode)
    )
      ? data.insideSide1Mode
      : 'blank') as InsideSideMode,
    insideSide1Greeting: String(data.insideSide1Greeting ?? ''),
    insideSide1Message: String(data.insideSide1Message ?? ''),
    insideSide1Signoff: String(data.insideSide1Signoff ?? ''),
    insideSide2Mode: (['blank', 'ruled', 'team-grid', 'write'].includes(
      String(data.insideSide2Mode)
    )
      ? data.insideSide2Mode
      : 'ruled') as InsideSideMode,
    insideSide2Greeting: String(data.insideSide2Greeting ?? ''),
    insideSide2Message: String(data.insideSide2Message ?? ''),
    insideSide2Signoff: String(data.insideSide2Signoff ?? ''),
    insideFont: (['caveat', 'dancing', 'great-vibes'].includes(
      String(data.insideFont)
    )
      ? data.insideFont
      : 'caveat') as InsideHandwritingFont,
    printSides:
      data.printSides === 'double-sided' ? 'double-sided' : 'single-sided',
    duplexFlip: data.duplexFlip === 'short-edge' ? 'short-edge' : 'long-edge',
    foldLayout: data.foldLayout === 'book-fold' ? 'book-fold' : 'top-fold',
    showFoldGuides:
      typeof data.showFoldGuides === 'boolean' ? data.showFoldGuides : true,
    elements: Array.isArray(data.elements)
      ? sanitizeCardElements(data.elements)
      : [],
  };

  const updatedAtMs =
    data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
  const createdAtMs =
    data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();

  return { docId, proposal, custom, updatedAtMs, createdAtMs };
}

export function starterDocId(uid: string, starterSlug: string): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
  const safeSlug = starterSlug.replace(/[^a-zA-Z0-9_\-]/g, '-');
  return `${safeUid}_starter_${safeSlug}`.slice(0, 128);
}

export function makeNewDesignDocId(uid: string, slug: string): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48);
  const safeSlug = slug.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 40);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${safeUid}_${safeSlug}_${Date.now()}_${rand}`.slice(0, 128);
}

export async function seedStarterDesignsIfEmpty(
  uid: string,
  localCustomizations?: Record<string, CardCustomization>
): Promise<boolean> {
  const q = query(collection(db, COLLECTION_NAME), where('ownerId', '==', uid));
  let snap;
  try {
    snap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }

  const existingSlugs = new Set(
    snap.docs.map((d) => String(d.data()?.slug ?? ''))
  );

  if (snap.empty) {
    for (const starter of CARD_PROPOSALS) {
      const docId = starterDocId(uid, starter.slug);
      const custom =
        localCustomizations?.[starter.id] ?? createDefaultCustomization(starter);
      const payload = {
        ...toFirestoreBaseFields(uid, starter, custom),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, COLLECTION_NAME, docId), payload);
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `${COLLECTION_NAME}/${docId}`
        );
      }
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(`phifa_roses_seeded_${uid}`, '1');
      window.localStorage.setItem(`phifa_birthday_v2_seeded_${uid}`, '1');
      window.localStorage.setItem(`phifa_xmas_v1_seeded_${uid}`, '1');
      window.localStorage.setItem(`phifa_xmas_managers_v1_seeded_${uid}`, '1');
      window.localStorage.setItem(`phifa_xmas_frost_v1_seeded_${uid}`, '1');
    }
    return true;
  }

  const roseSeedKey = `phifa_roses_seeded_${uid}`;
  const birthdaySeedKey = `phifa_birthday_v2_seeded_${uid}`;
  const xmasSeedKey = `phifa_xmas_v1_seeded_${uid}`;
  const xmasManagersSeedKey = `phifa_xmas_managers_v1_seeded_${uid}`;
  const xmasFrostSeedKey = `phifa_xmas_frost_v1_seeded_${uid}`;
  const alreadySeededRoses =
    typeof window !== 'undefined' &&
    window.localStorage.getItem(roseSeedKey) === '1';
  const alreadySeededBirthday =
    typeof window !== 'undefined' &&
    window.localStorage.getItem(birthdaySeedKey) === '1';
  const alreadySeededXmas =
    typeof window !== 'undefined' &&
    window.localStorage.getItem(xmasSeedKey) === '1';
  const alreadySeededXmasManagers =
    typeof window !== 'undefined' &&
    window.localStorage.getItem(xmasManagersSeedKey) === '1';
  const alreadySeededXmasFrost =
    typeof window !== 'undefined' &&
    window.localStorage.getItem(xmasFrostSeedKey) === '1';

  let addedAny = false;
  const slugsToEnsure: string[] = [];
  if (!alreadySeededRoses) {
    slugsToEnsure.push('crimson-roses', 'romantic-rose-arch');
  }
  if (!alreadySeededBirthday) {
    slugsToEnsure.push(
      'birthday-balloons-gold',
      'birthday-cake-floral',
      'birthday-confetti-arch'
    );
  }
  if (!alreadySeededXmas) {
    slugsToEnsure.push(
      'xmas-pine-gold',
      'xmas-holly-arch',
      'xmas-winter-tree'
    );
  }
  if (!alreadySeededXmasManagers) {
    slugsToEnsure.push(
      'xmas-w01-poinsettia',
      'xmas-w02-hellebore',
      'xmas-w03-plum-berry',
      'xmas-w04-magnolia',
      'xmas-w05-camellia',
      'xmas-w06-rosegold',
      'xmas-w07-mistletoe',
      'xmas-m01-navy-spruce',
      'xmas-m02-stag-gold',
      'xmas-m03-slate-cypress',
      'xmas-m04-emerald-cedar',
      'xmas-m05-nordic-pines',
      'xmas-m06-sapphire-star',
      'xmas-m07-charcoal-pine',
      'xmas-m08-amber-lantern'
    );
  }
  if (!alreadySeededXmasFrost) {
    slugsToEnsure.push(
      'xmas-f01-blue-gifts',
      'xmas-f02-red-gifts',
      'xmas-f03-snowy-gift-arch',
      'xmas-f04-midnight-frost',
      'xmas-f05-frosted-holly',
      'xmas-f06-blue-white-gifts'
    );
  }

  if (slugsToEnsure.length > 0) {
    for (const slug of slugsToEnsure) {
      if (existingSlugs.has(slug)) continue;
      const starter = CARD_PROPOSALS.find((p) => p.slug === slug);
      if (!starter) continue;
      const docId = starterDocId(uid, starter.slug);
      const custom =
        localCustomizations?.[starter.id] ?? createDefaultCustomization(starter);
      const payload = {
        ...toFirestoreBaseFields(uid, starter, custom),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, COLLECTION_NAME, docId), payload);
        addedAny = true;
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `${COLLECTION_NAME}/${docId}`
        );
      }
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(roseSeedKey, '1');
      window.localStorage.setItem(birthdaySeedKey, '1');
      window.localStorage.setItem(xmasSeedKey, '1');
      window.localStorage.setItem(xmasManagersSeedKey, '1');
      window.localStorage.setItem(xmasFrostSeedKey, '1');
    }
    return addedAny;
  }

  return false;
}

export async function restoreMissingStarterDesigns(
  uid: string,
  existingSlugs: Set<string>
): Promise<number> {
  let restored = 0;
  for (const starter of CARD_PROPOSALS) {
    if (existingSlugs.has(starter.slug)) continue;
    const docId = starterDocId(uid, starter.slug);
    const custom = createDefaultCustomization(starter);
    const payload = {
      ...toFirestoreBaseFields(uid, starter, custom),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, COLLECTION_NAME, docId), payload);
      restored += 1;
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `${COLLECTION_NAME}/${docId}`
      );
    }
  }
  return restored;
}

export function subscribeUserDesigns(
  uid: string,
  onUpdate: (entries: SavedDesignEntry[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, COLLECTION_NAME), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const entries: SavedDesignEntry[] = [];
      snapshot.docs.forEach((d, idx) => {
        entries.push(
          docToSavedEntry(d.id, d.data() as Record<string, unknown>, idx)
        );
      });
      entries.sort((a, b) => {
        const orderA =
          a.proposal.sourceType === 'starter'
            ? CARD_PROPOSALS.findIndex((p) => p.slug === a.proposal.slug)
            : 100;
        const orderB =
          b.proposal.sourceType === 'starter'
            ? CARD_PROPOSALS.findIndex((p) => p.slug === b.proposal.slug)
            : 100;
        if (orderA !== orderB) return orderA - orderB;
        return b.updatedAtMs - a.updatedAtMs;
      });
      entries.forEach((entry, idx) => {
        entry.proposal.indexLabel = String(idx + 1).padStart(2, '0');
      });
      onUpdate(entries);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
      } catch (wrapped) {
        onError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped))
        );
      }
    }
  );
}

export async function createSavedDesign(
  uid: string,
  proposal: CardProposal,
  custom: CardCustomization
): Promise<string> {
  const docId = makeNewDesignDocId(uid, proposal.slug || proposal.name);
  const payload = {
    ...toFirestoreBaseFields(uid, proposal, custom),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, COLLECTION_NAME, docId), payload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${COLLECTION_NAME}/${docId}`
    );
  }
  return docId;
}

export async function updateSavedDesign(
  uid: string,
  docId: string,
  proposal: CardProposal,
  custom: CardCustomization
): Promise<void> {
  const base = toFirestoreBaseFields(uid, proposal, custom);
  // Omit immutable fields (ownerId, slug, sourceType, promptUsed, createdAt)
  // to strictly match firestore.rules affectedKeys().hasOnly(...)
  const patch = {
    name: base.name,
    shortLabel: base.shortLabel,
    tagline: base.tagline,
    rationale: base.rationale,
    paperSpec: base.paperSpec,
    coverImage: base.coverImage,
    wideCoverStyle: base.wideCoverStyle,
    borderStyle: base.borderStyle,
    artworkScale: base.artworkScale,
    inkColor: base.inkColor,
    mutedInkColor: base.mutedInkColor,
    accentColor: base.accentColor,
    hairlineColor: base.hairlineColor,
    subtleFillColor: base.subtleFillColor,
    bossName: base.bossName,
    coverKicker: base.coverKicker,
    coverHeadline: base.coverHeadline,
    coverSubtitle: base.coverSubtitle,
    backStyle: base.backStyle,
    backSignatureText: base.backSignatureText,
    backSignatureFont: base.backSignatureFont,
    insideSide1Mode: base.insideSide1Mode,
    insideSide1Greeting: base.insideSide1Greeting,
    insideSide1Message: base.insideSide1Message,
    insideSide1Signoff: base.insideSide1Signoff,
    insideSide2Mode: base.insideSide2Mode,
    insideSide2Greeting: base.insideSide2Greeting,
    insideSide2Message: base.insideSide2Message,
    insideSide2Signoff: base.insideSide2Signoff,
    insideFont: base.insideFont,
    printSides: base.printSides,
    duplexFlip: base.duplexFlip,
    foldLayout: base.foldLayout,
    showFoldGuides: base.showFoldGuides,
    elements: base.elements,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, COLLECTION_NAME, docId), patch);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${COLLECTION_NAME}/${docId}`
    );
  }
}

export async function deleteSavedDesign(docId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, docId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `${COLLECTION_NAME}/${docId}`
    );
  }
}
