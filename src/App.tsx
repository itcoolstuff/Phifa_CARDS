/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  BookmarkCheck,
  Check,
  Download,
  FileText,
  LogIn,
  LogOut,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CARD_PROPOSALS,
  createDefaultCustomization,
  type BackCoverStyle,
  type CardCollection,
  type CardCustomization,
  type CardPalette,
  type CardProposal,
  type DuplexFlip,
  type FoldLayout,
  type InsideHandwritingFont,
  type InsideSideMode,
  type PrintSides,
  type ProposalId,
} from './data/cardProposals';
import {
  MAX_ELEMENTS_PER_CARD,
  clampNumber,
  computeProportionalHeightPct,
  createDecorationElement,
  createLogoElement,
  createTextElement,
  duplicateCardElement,
  makeElementId,
  type CardElement,
  type PanelKey,
} from './data/cardElements';
import type { LibraryDecoration } from './data/decorationsLibrary';
import { CardPanelArtwork } from './components/CardPanelArtwork';
import { CardStudioPreview } from './components/CardStudioPreview';
import { DesignStyleCustomizer } from './components/DesignStyleCustomizer';
import {
  ElementsInspector,
  type AlignAction,
} from './components/ElementsInspector';
import { DesignAssistantModal } from './components/DesignAssistantModal';
import {
  DesignGeneratorModal,
  type GeneratedDesignResult,
} from './components/DesignGeneratorModal';
import { auth, googleProvider } from './lib/firebase';
import {
  loadAllAssets,
  subscribeAssets,
  type StoredLogoAsset,
} from './services/assetStore';
import {
  createSavedDesign,
  deleteSavedDesign,
  restoreMissingStarterDesigns,
  seedStarterDesignsIfEmpty,
  subscribeUserDesigns,
  updateSavedDesign,
} from './services/designStore';
import {
  applyRefinementToElements,
  improvePanelLayout,
  mergeProposalElements,
  shufflePanelDecorations,
  type AssistantOccasion,
  type AssistantRefinement,
  type ComposedCardProposal,
} from './utils/designAssistant';
import { computeInsideSpreadPlan } from './utils/insideLayout';
import { generateProposalPdf } from './utils/pdfGenerator';

type InspectorTab = 'style' | 'cover' | 'inside' | 'elements';
type CollectionFilter = 'all' | CardCollection;

const INSIDE_MODE_OPTIONS: { id: InsideSideMode; label: string }[] = [
  { id: 'blank', label: 'Blank' },
  { id: 'ruled', label: 'Ruled Lines' },
  { id: 'team-grid', label: 'Signature Grid' },
  { id: 'write', label: 'Write Text' },
];

function buildInitialLocalState() {
  const proposals = CARD_PROPOSALS.map((p) => ({
    ...p,
    palette: { ...p.palette },
    imageCropInset: { ...p.imageCropInset },
  }));
  const customizations: Record<ProposalId, CardCustomization> = {};
  for (const p of proposals) {
    customizations[p.id] = createDefaultCustomization(p);
  }
  return { proposals, customizations };
}

export default function App() {
  const initial = useMemo(() => buildInitialLocalState(), []);
  const [designs, setDesigns] = useState<CardProposal[]>(initial.proposals);
  const [customizations, setCustomizations] = useState<
    Record<ProposalId, CardCustomization>
  >(initial.customizations);
  const [selectedId, setSelectedId] = useState<ProposalId>(
    initial.proposals.find((p) => p.slug === 'birthday-balloons-gold')?.id ??
      initial.proposals[0].id
  );
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('style');
  const [collectionFilter, setCollectionFilter] =
    useState<CollectionFilter>('all');
  const [focusSection, setFocusSection] = useState<'cover' | 'back' | 'inside'>(
    'cover'
  );
  const [focusRequestKey, setFocusRequestKey] = useState(0);
  const [activeElementPanel, setActiveElementPanel] =
    useState<PanelKey>('front');
  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    null
  );
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const [showSafeGuides, setShowSafeGuides] = useState(false);
  const [logoAssets, setLogoAssets] = useState<StoredLogoAsset[]>([]);
  const [undoMap, setUndoMap] = useState<Record<string, CardCustomization[]>>(
    {}
  );
  const [redoMap, setRedoMap] = useState<Record<string, CardCustomization[]>>(
    {}
  );

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(() => new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  const [downloadingId, setDownloadingId] = useState<ProposalId | 'all' | null>(
    null
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [, setFontsLoadedTick] = useState(0);

  useEffect(() => {
    if (!document.fonts) return;
    Promise.all([
      document.fonts.ready,
      document.fonts.load('400 48px "Great Vibes"'),
      document.fonts.load('500 48px "Caveat"'),
      document.fonts.load('500 48px "Dancing Script"'),
      document.fonts.load('600 48px "Playfair Display"'),
      document.fonts.load('400 36px "Lora"'),
      document.fonts.load('600 36px "Plus Jakarta Sans"'),
    ]).then(() => {
      setFontsLoadedTick((t) => t + 1);
    });
  }, []);

  // Hydrate persistent Personal Logo Library (IndexedDB)
  useEffect(() => {
    let active = true;
    const refresh = () => {
      void loadAllAssets().then((items) => {
        if (active) setLogoAssets(items);
      });
    };
    refresh();
    const unsub = subscribeAssets(refresh);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Sync saved designs when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    let unsubDesigns: (() => void) | undefined;

    const initLibrary = async () => {
      try {
        const seeded = await seedStarterDesignsIfEmpty(user.uid, customizations);
        if (seeded && active) {
          setStatusMessage(
            'Added the Happy Birthday card collection to your saved library.'
          );
        }

        // Also persist any local unsaved AI-generated designs created before signing in
        const unsavedLocalAi = designs.filter(
          (d) => !d.docId && d.sourceType !== 'starter'
        );
        for (const localDesign of unsavedLocalAi) {
          const localCustom =
            customizations[localDesign.id] ??
            createDefaultCustomization(localDesign);
          await createSavedDesign(user.uid, localDesign, localCustom);
        }

        if (!active) return;

        unsubDesigns = subscribeUserDesigns(
          user.uid,
          (entries) => {
            if (!active || entries.length === 0) return;
            setDesigns(entries.map((e) => e.proposal));
            setCustomizations((prev) => {
              const next: Record<string, CardCustomization> = {};
              for (const e of entries) {
                // Preserve live unsaved local typing if currently dirty
                next[e.proposal.id] =
                  dirtyIds.has(e.proposal.id) && prev[e.proposal.id]
                    ? prev[e.proposal.id]
                    : e.custom;
              }
              return next;
            });
            setSelectedId((curr) => {
              if (entries.some((e) => e.proposal.id === curr)) return curr;
              const bdayEntry = entries.find(
                (e) => e.proposal.slug === 'birthday-balloons-gold'
              );
              return (bdayEntry ?? entries[0]).proposal.id;
            });
          },
          (err) => {
            if (active) {
              setErrorMessage(
                err.message.includes('Missing or insufficient permissions')
                  ? 'Please verify your Google account email to sync saved designs.'
                  : 'Unable to sync saved designs right now.'
              );
            }
          }
        );
      } catch (err) {
        if (active) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Unable to load your saved designs.'
          );
        }
      }
    };

    void initLibrary();
    return () => {
      active = false;
      if (unsubDesigns) unsubDesigns();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  const activeProposal =
    designs.find((p) => p.id === selectedId) ?? designs[0] ?? CARD_PROPOSALS[0];
  const activeCustom =
    customizations[activeProposal.id] ??
    createDefaultCustomization(activeProposal);

  const isTopFold = activeCustom.foldLayout === 'top-fold';
  const isDoubleSided = activeCustom.printSides === 'double-sided';
  const spreadPlan = computeInsideSpreadPlan(activeCustom);
  const side1Label = isTopFold ? 'Top Inside Page' : 'Left Inside Page';
  const side2Label = isTopFold ? 'Bottom Inside Page' : 'Right Inside Page';
  const filteredDesigns = useMemo(() => {
    if (collectionFilter === 'all') return designs;
    return designs.filter((d) => {
      if (d.collection) return d.collection === collectionFilter;
      if (collectionFilter === 'christmas') {
        return d.slug.startsWith('xmas');
      }
      if (collectionFilter === 'floral') {
        return (
          d.slug.includes('magnolia') ||
          d.slug.includes('peony') ||
          d.slug.includes('sapphire') ||
          d.slug.includes('rose')
        );
      }
      return !d.slug.startsWith('xmas');
    });
  }, [designs, collectionFilter]);

  const anyWriteActive =
    activeCustom.insideSide1Mode === 'write' ||
    activeCustom.insideSide2Mode === 'write';

  const existingStarterSlugs = useMemo(
    () =>
      new Set(
        designs.filter((d) => d.sourceType === 'starter').map((d) => d.slug)
      ),
    [designs]
  );
  const hasMissingStarters =
    Boolean(user) &&
    CARD_PROPOSALS.some((starter) => !existingStarterSlugs.has(starter.slug));

  const markDirty = (id: string) => {
    setDirtyIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const clearDirty = (id: string) => {
    setDirtyIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleSignIn = async () => {
    setErrorMessage(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMessage(null);
    try {
      await signOut(auth);
      const reset = buildInitialLocalState();
      setDesigns(reset.proposals);
      setCustomizations(reset.customizations);
      setSelectedId(reset.proposals[0].id);
      setDirtyIds(new Set());
      setStatusMessage('Signed out. Showing the starter Happy Birthday designs locally.');
    } catch {
      setErrorMessage('Unable to sign out right now.');
    }
  };

  const updateActiveDesign = (patch: Partial<CardProposal>) => {
    setFocusSection('cover');
    setDesigns((prev) =>
      prev.map((d) => (d.id === activeProposal.id ? { ...d, ...patch } : d))
    );
    markDirty(activeProposal.id);
  };

  const updateActivePalette = (patch: Partial<CardPalette>) => {
    setFocusSection('cover');
    setDesigns((prev) =>
      prev.map((d) =>
        d.id === activeProposal.id
          ? { ...d, palette: { ...d.palette, ...patch } }
          : d
      )
    );
    markDirty(activeProposal.id);
  };

  const pushUndoSnapshot = (targetId = activeProposal.id) => {
    const snap =
      customizations[targetId] ?? createDefaultCustomization(activeProposal);
    const clone: CardCustomization = {
      ...snap,
      elements: (snap.elements ?? []).map((el) => ({ ...el })),
    };
    setUndoMap((prev) => ({
      ...prev,
      [targetId]: [...(prev[targetId] ?? []).slice(-39), clone],
    }));
    setRedoMap((prev) => ({ ...prev, [targetId]: [] }));
  };

  const canUndo = (undoMap[activeProposal.id]?.length ?? 0) > 0;
  const canRedo = (redoMap[activeProposal.id]?.length ?? 0) > 0;

  const handleUndo = () => {
    const stack = undoMap[activeProposal.id] ?? [];
    if (stack.length === 0) return;
    const previous = stack[stack.length - 1];
    const current =
      customizations[activeProposal.id] ??
      createDefaultCustomization(activeProposal);
    const currentClone: CardCustomization = {
      ...current,
      elements: (current.elements ?? []).map((el) => ({ ...el })),
    };
    setUndoMap((prev) => ({
      ...prev,
      [activeProposal.id]: stack.slice(0, -1),
    }));
    setRedoMap((prev) => ({
      ...prev,
      [activeProposal.id]: [
        ...(prev[activeProposal.id] ?? []).slice(-39),
        currentClone,
      ],
    }));
    setCustomizations((prev) => ({
      ...prev,
      [activeProposal.id]: previous,
    }));
    markDirty(activeProposal.id);
  };

  const handleRedo = () => {
    const stack = redoMap[activeProposal.id] ?? [];
    if (stack.length === 0) return;
    const next = stack[stack.length - 1];
    const current =
      customizations[activeProposal.id] ??
      createDefaultCustomization(activeProposal);
    const currentClone: CardCustomization = {
      ...current,
      elements: (current.elements ?? []).map((el) => ({ ...el })),
    };
    setRedoMap((prev) => ({
      ...prev,
      [activeProposal.id]: stack.slice(0, -1),
    }));
    setUndoMap((prev) => ({
      ...prev,
      [activeProposal.id]: [
        ...(prev[activeProposal.id] ?? []).slice(-39),
        currentClone,
      ],
    }));
    setCustomizations((prev) => ({
      ...prev,
      [activeProposal.id]: next,
    }));
    markDirty(activeProposal.id);
  };

  const focusPanelInPreview = (panel: PanelKey) => {
    setActiveElementPanel(panel);
    if (panel === 'back') setFocusSection('back');
    else if (panel === 'insideTopOrLeft' || panel === 'insideMain') {
      setFocusSection('inside');
    } else setFocusSection('cover');
    setFocusRequestKey((k) => k + 1);
  };

  const selectElementIds = (ids: string[]) => {
    setSelectedElementIds(ids);
    setSelectedElementId(ids[0] ?? null);
  };

  const handleSelectCanvasElement = (
    id: string | null,
    panel: PanelKey,
    additive = false
  ) => {
    setActiveElementPanel(panel);
    if (!id) {
      selectElementIds([]);
      return;
    }
    const currElements = activeCustom.elements ?? [];
    const target = currElements.find((el) => el.id === id);
    const groupMembers = target?.groupId
      ? currElements
          .filter((el) => el.panel === panel && el.groupId === target.groupId)
          .map((el) => el.id)
      : [id];

    if (additive) {
      setSelectedElementIds((prev) => {
        const next = new Set(prev.filter((pid) => currElements.some((el) => el.id === pid && el.panel === panel)));
        const allPresent = groupMembers.every((gid) => next.has(gid));
        if (allPresent) groupMembers.forEach((gid) => next.delete(gid));
        else groupMembers.forEach((gid) => next.add(gid));
        const arr = Array.from(next);
        setSelectedElementId(arr[0] ?? null);
        return arr;
      });
    } else {
      selectElementIds(groupMembers);
    }
    setInspectorTab('elements');
  };

  const handleSelectInspectorElement = (id: string | null, additive = false) => {
    handleSelectCanvasElement(id, activeElementPanel, additive);
  };

  const updateElement = (
    id: string,
    patch: Partial<CardElement>,
    recordUndo = true
  ) => {
    if (recordUndo) pushUndoSnapshot(activeProposal.id);
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      const nextElements = (curr.elements ?? []).map((el) =>
        el.id === id ? { ...el, ...patch } : el
      );
      return {
        ...prev,
        [activeProposal.id]: { ...curr, elements: nextElements },
      };
    });
    markDirty(activeProposal.id);
  };

  const updateElementsBulk = (
    updates: Record<string, Partial<CardElement>>,
    recordUndo = true
  ) => {
    if (recordUndo) pushUndoSnapshot(activeProposal.id);
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      const nextElements = (curr.elements ?? []).map((el) =>
        updates[el.id] ? { ...el, ...updates[el.id] } : el
      );
      return {
        ...prev,
        [activeProposal.id]: { ...curr, elements: nextElements },
      };
    });
    markDirty(activeProposal.id);
  };

  const handleAddTextElement = () => {
    const currElements = activeCustom.elements ?? [];
    if (currElements.length >= MAX_ELEMENTS_PER_CARD) return;
    pushUndoSnapshot(activeProposal.id);
    const nextEl = createTextElement(activeElementPanel, currElements, {
      color: activeProposal.palette.ink,
      font:
        activeProposal.collection === 'christmas'
          ? 'great-vibes'
          : 'playfair',
    });
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: {
          ...curr,
          elements: [...(curr.elements ?? []), nextEl],
        },
      };
    });
    selectElementIds([nextEl.id]);
    focusPanelInPreview(activeElementPanel);
    markDirty(activeProposal.id);
  };

  const handleAddLogoElement = (asset: StoredLogoAsset) => {
    const currElements = activeCustom.elements ?? [];
    if (currElements.length >= MAX_ELEMENTS_PER_CARD) return;
    pushUndoSnapshot(activeProposal.id);
    const nextEl = createLogoElement(
      activeElementPanel,
      currElements,
      asset,
      isTopFold
    );
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: {
          ...curr,
          elements: [...(curr.elements ?? []), nextEl],
        },
      };
    });
    selectElementIds([nextEl.id]);
    focusPanelInPreview(activeElementPanel);
    markDirty(activeProposal.id);
  };

  const handleAddDecorationElement = (dec: LibraryDecoration) => {
    const currElements = activeCustom.elements ?? [];
    if (currElements.length >= MAX_ELEMENTS_PER_CARD) return;
    pushUndoSnapshot(activeProposal.id);
    const nextEl = createDecorationElement(
      activeElementPanel,
      currElements,
      dec.id,
      dec.defaultPrimary,
      dec.defaultSecondary,
      dec.aspectRatio,
      isTopFold
    );
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: {
          ...curr,
          elements: [...(curr.elements ?? []), nextEl],
        },
      };
    });
    selectElementIds([nextEl.id]);
    focusPanelInPreview(activeElementPanel);
    markDirty(activeProposal.id);
  };

  const handleReplaceDecoration = (elementId: string, dec: LibraryDecoration) => {
    const currElements = activeCustom.elements ?? [];
    const target = currElements.find((el) => el.id === elementId);
    if (!target || target.locked) return;
    updateElement(elementId, {
      decorationId: dec.id,
      aspectRatio: dec.aspectRatio,
      height: computeProportionalHeightPct(target.width, dec.aspectRatio, isTopFold),
    });
  };

  const handleDuplicateSelected = () => {
    const currElements = activeCustom.elements ?? [];
    const idsToDup =
      selectedElementIds.length > 0
        ? selectedElementIds
        : selectedElementId
          ? [selectedElementId]
          : [];
    if (idsToDup.length === 0) return;
    const sources = currElements.filter((el) => idsToDup.includes(el.id));
    if (sources.length === 0) return;
    pushUndoSnapshot(activeProposal.id);
    const working = [...currElements];
    const newIds: string[] = [];
    for (const src of sources) {
      if (working.length >= MAX_ELEMENTS_PER_CARD) break;
      const copy = duplicateCardElement(src, working);
      working.push(copy);
      newIds.push(copy.id);
    }
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: { ...curr, elements: working },
      };
    });
    selectElementIds(newIds);
    markDirty(activeProposal.id);
  };

  const handleDeleteElement = (id: string) => {
    const currElements = activeCustom.elements ?? [];
    const target = currElements.find((el) => el.id === id);
    if (!target || target.locked) return;
    pushUndoSnapshot(activeProposal.id);
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: {
          ...curr,
          elements: (curr.elements ?? []).filter((el) => el.id !== id),
        },
      };
    });
    selectElementIds([]);
    markDirty(activeProposal.id);
  };

  const handleDeleteSelected = () => {
    const currElements = activeCustom.elements ?? [];
    const idsToDel = new Set(
      selectedElementIds.length > 0
        ? selectedElementIds
        : selectedElementId
          ? [selectedElementId]
          : []
    );
    if (idsToDel.size === 0) return;
    const deletable = currElements.filter((el) => idsToDel.has(el.id) && !el.locked);
    if (deletable.length === 0) return;
    const delSet = new Set(deletable.map((el) => el.id));
    pushUndoSnapshot(activeProposal.id);
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: {
          ...curr,
          elements: (curr.elements ?? []).filter((el) => !delSet.has(el.id)),
        },
      };
    });
    selectElementIds([]);
    markDirty(activeProposal.id);
  };

  const handleReorderElement = (
    id: string,
    direction: 'forward' | 'backward' | 'front' | 'back'
  ) => {
    const currElements = activeCustom.elements ?? [];
    const target = currElements.find((el) => el.id === id);
    if (!target) return;
    const panelItems = currElements
      .filter((el) => el.panel === target.panel)
      .slice()
      .sort((a, b) => a.zIndex - b.zIndex);
    const idx = panelItems.findIndex((el) => el.id === id);
    if (idx < 0) return;

    if (direction === 'forward' || direction === 'backward') {
      const swapIdx = direction === 'forward' ? idx + 1 : idx - 1;
      if (swapIdx < 0 || swapIdx >= panelItems.length) return;
      const temp = panelItems[idx];
      panelItems[idx] = panelItems[swapIdx];
      panelItems[swapIdx] = temp;
    } else if (direction === 'front') {
      const [item] = panelItems.splice(idx, 1);
      panelItems.push(item);
    } else {
      const [item] = panelItems.splice(idx, 1);
      panelItems.unshift(item);
    }

    pushUndoSnapshot(activeProposal.id);
    const zMap = new Map<string, number>();
    panelItems.forEach((item, i) => zMap.set(item.id, 10 + i));
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: {
          ...curr,
          elements: (curr.elements ?? []).map((el) =>
            zMap.has(el.id) ? { ...el, zIndex: zMap.get(el.id)! } : el
          ),
        },
      };
    });
    markDirty(activeProposal.id);
  };

  const handleAlignSelected = (action: AlignAction) => {
    const currElements = activeCustom.elements ?? [];
    const ids =
      selectedElementIds.length > 0
        ? selectedElementIds
        : selectedElementId
          ? [selectedElementId]
          : [];
    const targets = currElements.filter((el) => ids.includes(el.id) && !el.locked);
    if (targets.length === 0) return;

    const updates: Record<string, Partial<CardElement>> = {};
    if (targets.length === 1) {
      const safeX = isTopFold ? 14 : 18;
      const safeY = isTopFold ? 16 : 14;
      if (action === 'left') updates[targets[0].id] = { x: safeX };
      if (action === 'centerX') updates[targets[0].id] = { x: 50 };
      if (action === 'right') updates[targets[0].id] = { x: 100 - safeX };
      if (action === 'top') updates[targets[0].id] = { y: safeY };
      if (action === 'centerY') updates[targets[0].id] = { y: 50 };
      if (action === 'bottom') updates[targets[0].id] = { y: 100 - safeY };
    } else {
      const minX = Math.min(...targets.map((t) => t.x));
      const maxX = Math.max(...targets.map((t) => t.x));
      const minY = Math.min(...targets.map((t) => t.y));
      const maxY = Math.max(...targets.map((t) => t.y));
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      for (const t of targets) {
        if (action === 'left') updates[t.id] = { x: minX };
        if (action === 'centerX') updates[t.id] = { x: midX };
        if (action === 'right') updates[t.id] = { x: maxX };
        if (action === 'top') updates[t.id] = { y: minY };
        if (action === 'centerY') updates[t.id] = { y: midY };
        if (action === 'bottom') updates[t.id] = { y: maxY };
      }
    }
    updateElementsBulk(updates, true);
  };

  const handleDistributeSelected = (axis: 'horizontal' | 'vertical') => {
    const currElements = activeCustom.elements ?? [];
    const ids =
      selectedElementIds.length > 0
        ? selectedElementIds
        : selectedElementId
          ? [selectedElementId]
          : [];
    const targets = currElements
      .filter((el) => ids.includes(el.id) && !el.locked)
      .slice()
      .sort((a, b) => (axis === 'horizontal' ? a.x - b.x : a.y - b.y));
    if (targets.length < 3) return;
    const first = axis === 'horizontal' ? targets[0].x : targets[0].y;
    const last =
      axis === 'horizontal'
        ? targets[targets.length - 1].x
        : targets[targets.length - 1].y;
    const step = (last - first) / (targets.length - 1);
    const updates: Record<string, Partial<CardElement>> = {};
    targets.forEach((t, i) => {
      const val = clampNumber(first + i * step, 2, 98);
      updates[t.id] = axis === 'horizontal' ? { x: val } : { y: val };
    });
    updateElementsBulk(updates, true);
  };

  const handleGroupSelected = () => {
    const ids = selectedElementIds;
    if (ids.length < 2) return;
    const gid = makeElementId('grp');
    const updates: Record<string, Partial<CardElement>> = {};
    ids.forEach((id) => {
      updates[id] = { groupId: gid };
    });
    updateElementsBulk(updates, true);
  };

  const handleUngroupSelected = () => {
    const ids =
      selectedElementIds.length > 0
        ? selectedElementIds
        : selectedElementId
          ? [selectedElementId]
          : [];
    if (ids.length === 0) return;
    pushUndoSnapshot(activeProposal.id);
    const idSet = new Set(ids);
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      const nextElements = (curr.elements ?? []).map((el) => {
        if (!idSet.has(el.id)) return el;
        const copy = { ...el };
        delete copy.groupId;
        return copy;
      });
      return {
        ...prev,
        [activeProposal.id]: { ...curr, elements: nextElements },
      };
    });
    markDirty(activeProposal.id);
  };

  const handleShufflePanelDecorations = () => {
    const occasion: AssistantOccasion =
      activeProposal.collection === 'christmas'
        ? 'christmas'
        : activeProposal.collection === 'floral'
          ? 'floral'
          : 'birthday';
    pushUndoSnapshot(activeProposal.id);
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: {
          ...curr,
          elements: shufflePanelDecorations(
            curr.elements ?? [],
            activeElementPanel,
            occasion,
            isTopFold
          ),
        },
      };
    });
    markDirty(activeProposal.id);
  };

  const handleImprovePanelLayout = () => {
    pushUndoSnapshot(activeProposal.id);
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: {
          ...curr,
          elements: improvePanelLayout(
            curr.elements ?? [],
            activeElementPanel,
            isTopFold
          ),
        },
      };
    });
    markDirty(activeProposal.id);
  };

  const handleRefinePanel = (refinement: AssistantRefinement) => {
    pushUndoSnapshot(activeProposal.id);
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: {
          ...curr,
          elements: applyRefinementToElements(
            curr.elements ?? [],
            refinement,
            activeProposal.palette,
            activeElementPanel
          ),
        },
      };
    });
    markDirty(activeProposal.id);
  };

  const handleApplyAssistantProposal = (
    prop: ComposedCardProposal,
    options: { keepCurrentText: boolean; keepCurrentLogo: boolean }
  ) => {
    pushUndoSnapshot(activeProposal.id);
    const mergedElements = mergeProposalElements(
      activeCustom.elements ?? [],
      prop.elements,
      options
    );
    updateActiveDesign({
      coverImage: prop.coverImage,
      borderStyle: prop.borderStyle,
      palette: { ...prop.palette },
      imageCropInset: { x: 0, y: 0 },
      artworkScale: 1,
    });
    setCustomizations((prev) => {
      const curr =
        prev[activeProposal.id] ?? createDefaultCustomization(activeProposal);
      return {
        ...prev,
        [activeProposal.id]: {
          ...curr,
          coverKicker: '',
          coverHeadline: '',
          coverSubtitle: '',
          elements: mergedElements,
        },
      };
    });
    selectElementIds([]);
    focusPanelInPreview('front');
    setInspectorTab('elements');
    markDirty(activeProposal.id);
    setStatusMessage(
      `Applied "${prop.title}" as editable objects. Click Save to persist changes or Undo to revert.`
    );
  };

  const handleSaveAsNewFromAssistant = async (prop: ComposedCardProposal) => {
    const newId = `ai-${prop.occasion}-${Date.now()}`;
    const newProposal: CardProposal = {
      id: newId,
      slug: `${prop.occasion}-${Date.now().toString(36)}`,
      sourceType: 'ai-generated',
      indexLabel: String(designs.length + 1).padStart(2, '0'),
      name: prop.title.slice(0, 75),
      shortLabel: prop.layoutName.slice(0, 32),
      tagline: `AI ${prop.occasion} edition`,
      rationale: prop.rationale,
      paperSpec: '80 lb Smooth White Cardstock',
      coverImage: prop.coverImage,
      imageCropInset: { x: 0, y: 0 },
      artworkScale: 1,
      wideCoverStyle: 'bottom-arch',
      borderStyle: prop.borderStyle,
      palette: { ...prop.palette },
      defaultCoverKicker: prop.defaultKicker,
      defaultCoverHeadline: prop.defaultHeadline,
      defaultCoverSubtitle: prop.defaultSubtitle,
      collection:
        prop.occasion === 'christmas'
          ? 'christmas'
          : prop.occasion === 'floral'
            ? 'floral'
            : 'birthday',
      defaultElements: prop.elements,
    };

    const nextCustom: CardCustomization = {
      ...activeCustom,
      bossName: '',
      coverKicker: '',
      coverHeadline: '',
      coverSubtitle: '',
      elements: prop.elements,
    };

    setFocusSection('cover');
    setInspectorTab('elements');

    if (user) {
      setIsSaving(true);
      try {
        const docId = await createSavedDesign(user.uid, newProposal, nextCustom);
        setSelectedId(docId);
        setStatusMessage(`Saved "${prop.title}" as a new editable card in your library.`);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Could not save the new card to Firestore.'
        );
      } finally {
        setIsSaving(false);
      }
    } else {
      setDesigns((prev) => [...prev, newProposal]);
      setCustomizations((prev) => ({ ...prev, [newId]: nextCustom }));
      setSelectedId(newId);
      setStatusMessage(
        `Created "${prop.title}" locally. Sign in with Google to persist it to your library.`
      );
    }
  };

  // Keyboard shortcuts for Undo / Redo / Delete / Arrow Nudge
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        Boolean((e.target as HTMLElement | null)?.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (isTyping) return;
        e.preventDefault();
        handleRedo();
        return;
      }
      const activeIds =
        selectedElementIds.length > 0
          ? selectedElementIds
          : selectedElementId
            ? [selectedElementId]
            : [];
      if (isTyping || activeIds.length === 0) return;

      const selectedUnlocked = (activeCustom.elements ?? []).filter(
        (el) => activeIds.includes(el.id) && !el.locked
      );
      if (selectedUnlocked.length === 0) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }

      const step = e.shiftKey ? 0.25 : 1;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      else return;

      e.preventDefault();
      const bulkPatch: Record<string, Partial<CardElement>> = {};
      for (const el of selectedUnlocked) {
        bulkPatch[el.id] = {
          x: clampNumber(el.x + dx, 2, 98),
          y: clampNumber(el.y + dy, 2, 98),
        };
      }
      updateElementsBulk(bulkPatch);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedElementId, selectedElementIds, activeCustom, undoMap, redoMap, activeProposal.id]);

  const updateActiveCustom = (patch: Partial<CardCustomization>) => {
    setCustomizations((prev) => ({
      ...prev,
      [activeProposal.id]: {
        ...(prev[activeProposal.id] ??
          createDefaultCustomization(activeProposal)),
        ...patch,
      },
    }));
    markDirty(activeProposal.id);
  };

  const applySharedFormatting = (patch: Partial<CardCustomization>) => {
    setCustomizations((prev) => {
      const next = { ...prev };
      for (const d of designs) {
        next[d.id] = {
          ...(next[d.id] ?? createDefaultCustomization(d)),
          ...patch,
        };
      }
      return next;
    });
    markDirty(activeProposal.id);
  };

  const handleBossNameChange = (name: string) => {
    setFocusSection('cover');
    applySharedFormatting({ bossName: name });
  };

  const handleEnableWriteInside = () => {
    setFocusSection('inside');
    setCustomizations((prev) => {
      const next = { ...prev };
      for (const d of designs) {
        next[d.id] = {
          ...(next[d.id] ?? createDefaultCustomization(d)),
          printSides: 'double-sided',
        };
      }
      next[activeProposal.id] = {
        ...(next[activeProposal.id] ??
          createDefaultCustomization(activeProposal)),
        printSides: 'double-sided',
        insideSide2Mode: 'write',
      };
      return next;
    });
    markDirty(activeProposal.id);
  };

  const applyInsideQuickPreset = (
    side1: InsideSideMode,
    side2: InsideSideMode
  ) => {
    setFocusSection('inside');
    updateActiveCustom({
      insideSide1Mode: side1,
      insideSide2Mode: side2,
    });
  };

  const handleResetProposal = () => {
    const starterMatch = CARD_PROPOSALS.find(
      (s) => s.slug === activeProposal.slug
    );
    const base = starterMatch ?? activeProposal;
    if (starterMatch) {
      updateActiveDesign({
        name: starterMatch.name,
        shortLabel: starterMatch.shortLabel,
        tagline: starterMatch.tagline,
        wideCoverStyle: starterMatch.wideCoverStyle,
        borderStyle: starterMatch.borderStyle,
        artworkScale: starterMatch.artworkScale,
        palette: { ...starterMatch.palette },
      });
    }
    updateActiveCustom(createDefaultCustomization(base));
  };

  const handleSaveCurrent = async () => {
    setErrorMessage(null);
    if (!user) {
      await handleSignIn();
      return;
    }

    setIsSaving(true);
    try {
      if (activeProposal.docId) {
        await updateSavedDesign(
          user.uid,
          activeProposal.docId,
          activeProposal,
          activeCustom
        );
        clearDirty(activeProposal.id);
        setStatusMessage(`Saved changes to "${activeProposal.name}".`);
      } else {
        const newId = await createSavedDesign(
          user.uid,
          activeProposal,
          activeCustom
        );
        clearDirty(activeProposal.id);
        setSelectedId(newId);
        setStatusMessage(`Saved "${activeProposal.name}" to your library.`);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save this design.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAsNew = async () => {
    setErrorMessage(null);
    const copyName = `${activeProposal.name} Copy`.slice(0, 75);
    const copyProposal: CardProposal = {
      ...activeProposal,
      id: `local-copy-${Date.now()}`,
      docId: undefined,
      slug: `${activeProposal.slug}-copy-${Date.now().toString(36)}`,
      sourceType: 'custom-variation',
      indexLabel: String(designs.length + 1).padStart(2, '0'),
      name: copyName,
      shortLabel: copyName.slice(0, 28),
      palette: { ...activeProposal.palette },
      imageCropInset: { ...activeProposal.imageCropInset },
    };

    if (!user) {
      setDesigns((prev) => [...prev, copyProposal]);
      setCustomizations((prev) => ({
        ...prev,
        [copyProposal.id]: { ...activeCustom },
      }));
      setSelectedId(copyProposal.id);
      setStatusMessage(
        `Created variation "${copyName}". Sign in to save it permanently.`
      );
      return;
    }

    setIsSaving(true);
    try {
      const newDocId = await createSavedDesign(
        user.uid,
        copyProposal,
        activeCustom
      );
      setSelectedId(newDocId);
      setStatusMessage(`Saved new variation "${copyName}" to your library.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save copy.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleGeneratedDesign = async (result: GeneratedDesignResult) => {
    setErrorMessage(null);
    const slugBase = result.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const newId = `ai-${slugBase || 'card'}-${Date.now()}`;

    const newProposal: CardProposal = {
      id: newId,
      slug: `${slugBase || 'ai-card'}-${Date.now().toString(36)}`,
      sourceType: 'ai-generated',
      indexLabel: String(designs.length + 1).padStart(2, '0'),
      name: result.name,
      shortLabel: result.shortLabel,
      tagline: result.tagline,
      rationale: result.rationale,
      paperSpec: result.paperSpec,
      coverImage: result.coverImage,
      imageCropInset: { x: 0, y: 0 },
      artworkScale: 1.02,
      wideCoverStyle: result.wideCoverStyle,
      borderStyle: result.borderStyle,
      palette: { ...result.palette },
      defaultCoverKicker: activeCustom.coverKicker || 'WISHING YOU A WONDERFUL DAY',
      defaultCoverHeadline: activeCustom.coverHeadline || 'Happy Birthday',
      defaultCoverSubtitle:
        activeCustom.coverSubtitle || 'Celebrating you today and always',
      promptUsed: result.promptUsed,
    };

    const nextCustom: CardCustomization = {
      ...activeCustom,
      coverKicker: activeCustom.coverKicker || 'WISHING YOU A WONDERFUL DAY',
      coverHeadline: activeCustom.coverHeadline || 'Happy Birthday',
      coverSubtitle:
        activeCustom.coverSubtitle || 'Celebrating you today and always',
    };

    setFocusSection('cover');
    setInspectorTab('style');

    if (user) {
      setIsSaving(true);
      try {
        const docId = await createSavedDesign(user.uid, newProposal, nextCustom);
        setSelectedId(docId);
        setStatusMessage(
          `Created and saved "${result.name}" to your Phifa library.`
        );
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Design generated, but could not save to Firestore.'
        );
      } finally {
        setIsSaving(false);
      }
    } else {
      setDesigns((prev) => [...prev, newProposal]);
      setCustomizations((prev) => ({
        ...prev,
        [newId]: nextCustom,
      }));
      setSelectedId(newId);
      setStatusMessage(
        `Created "${result.name}". Sign in with Google to save it permanently.`
      );
    }
  };

  const handleDeleteDesign = async (proposal: CardProposal) => {
    setErrorMessage(null);
    setConfirmDeleteId(null);

    if (proposal.docId && user) {
      try {
        await deleteSavedDesign(proposal.docId);
        setStatusMessage(`Removed "${proposal.name}" from your saved library.`);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to delete this design.'
        );
      }
    } else {
      setDesigns((prev) => {
        const filtered = prev.filter((d) => d.id !== proposal.id);
        if (selectedId === proposal.id && filtered.length > 0) {
          setSelectedId(filtered[0].id);
        }
        return filtered;
      });
    }
  };

  const handleRestoreStarters = async () => {
    if (!user) return;
    setErrorMessage(null);
    setIsSaving(true);
    try {
      const count = await restoreMissingStarterDesigns(
        user.uid,
        existingStarterSlugs
      );
      if (count > 0) {
        setStatusMessage(`Restored ${count} starter design(s) to your library.`);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to restore starter designs.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadSingle = async (proposalId: ProposalId) => {
    const proposal = designs.find((p) => p.id === proposalId);
    if (!proposal) return;
    setErrorMessage(null);
    setDownloadingId(proposalId);
    try {
      const result = await generateProposalPdf(
        proposal,
        customizations[proposalId] ?? createDefaultCustomization(proposal)
      );
      if (result.missingLogos.length > 0) {
        const uniqueMissing = Array.from(new Set(result.missingLogos));
        setStatusMessage(
          `Downloaded ${proposal.name} (8.5 × 11 PDF) — skipped missing local logo(s): ${uniqueMissing.join(', ')}.`
        );
      } else {
        setStatusMessage(`Downloaded ${proposal.name} (8.5 × 11 PDF)`);
      }
    } catch {
      setErrorMessage(
        'Unable to generate the PDF in this browser. Please try again.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadAll = async () => {
    setErrorMessage(null);
    setDownloadingId('all');
    try {
      const missingAcrossAll = new Set<string>();
      for (const proposal of designs) {
        const result = await generateProposalPdf(
          proposal,
          customizations[proposal.id] ?? createDefaultCustomization(proposal)
        );
        result.missingLogos.forEach((name) => missingAcrossAll.add(name));
      }
      if (missingAcrossAll.size > 0) {
        setStatusMessage(
          `Downloaded all ${designs.length} Phifa card PDFs — skipped missing local logo(s): ${Array.from(missingAcrossAll).join(', ')}.`
        );
      } else {
        setStatusMessage(
          `Downloaded all ${designs.length} Phifa card PDFs`
        );
      }
    } catch {
      setErrorMessage(
        'Unable to generate all PDFs. Please download them individually.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-zinc-900 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[#E5DFD5] bg-[#F8F6F2]/95 sticky top-0 z-30 backdrop-blur-xs">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#studio"
            className="font-display text-xl font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0"
          >
            Phifa Card Atelier
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-zinc-600"
          >
            <a
              href="#studio"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Studio
            </a>
            <a
              href="#proposals"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Saved Library ({designs.length})
            </a>
            <a
              href="#print-guide"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Print Guide
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsGeneratorOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#8C5E3C] bg-[#FAF7F2] hover:bg-[#EFECE5] border border-[#DFD9CE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>New AI Design</span>
            </button>

            {authReady &&
              (user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white hover:bg-zinc-50 border border-[#DFD9CE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title={`Signed in as ${user.email ?? user.displayName ?? 'User'}`}
                >
                  <BookmarkCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="max-w-[120px] truncate">
                    {user.displayName || user.email || 'Saved'}
                  </span>
                  <LogOut className="w-3 h-3 text-zinc-400" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={isSigningIn}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-800 bg-white hover:bg-zinc-50 border border-[#DFD9CE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>
                    {isSigningIn ? 'Signing in...' : 'Sign In to Save'}
                  </span>
                </button>
              ))}

            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={downloadingId !== null}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {downloadingId === 'all'
                  ? 'Preparing PDFs...'
                  : `Download All (${designs.length})`}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Editorial Intro & Design Switcher */}
        <section
          id="studio"
          className="max-w-[1320px] mx-auto px-6 sm:px-8 pt-10 pb-14"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5DFD5]">
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#8C5E3C] mb-2">
                Flat 8.5 × 11 Sheet · Fold in Half After Printing
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900 leading-[1.15]">
                Phifa Card Studio
              </h1>
              <p className="mt-3 text-base text-zinc-600 leading-relaxed">
                Design printable 8.5 × 11 Birthday, Christmas, and Botanical
                cards with free-form text, your own transparent logo, editable
                holiday decorations, dual-page handwritten insides, and 300 DPI
                PDF export.
              </p>
            </div>

            {!user && authReady && (
              <div className="bg-white border border-[#E2DDD2] rounded-xl px-4 py-3 flex items-center justify-between gap-4 self-start lg:self-auto">
                <div className="text-xs text-zinc-600 leading-snug">
                  <span className="font-semibold text-zinc-900 block">
                    Save your birthday, Christmas &amp; custom designs
                  </span>
                  Sign in with Google to persist your library across visits.
                </div>
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={isSigningIn}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSigningIn ? 'Signing in...' : 'Sign In & Save All'}
                </button>
              </div>
            )}
          </div>

          {/* Collection Filter + Scrollable Design Switcher Strip */}
          <div className="mt-6 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg border border-[#E2DDD2]">
                {(
                  [
                    { id: 'all', label: `All (${designs.length})` },
                    { id: 'birthday', label: 'Birthday' },
                    { id: 'christmas', label: 'Christmas' },
                    { id: 'floral', label: 'Floral & Roses' },
                  ] as { id: CollectionFilter; label: string }[]
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                    setCollectionFilter(cat.id);
                    const nextList =
                      cat.id === 'all'
                        ? designs
                        : designs.filter((d) => {
                            if (d.collection) return d.collection === cat.id;
                            if (cat.id === 'christmas') {
                              return d.slug.startsWith('xmas');
                            }
                            if (cat.id === 'floral') {
                              return (
                                d.slug.includes('magnolia') ||
                                d.slug.includes('peony') ||
                                d.slug.includes('sapphire') ||
                                d.slug.includes('rose')
                              );
                            }
                            return !d.slug.startsWith('xmas');
                          });
                    if (
                      nextList.length > 0 &&
                      !nextList.some((d) => d.id === selectedId)
                    ) {
                      setSelectedId(nextList[0].id);
                      selectElementIds([]);
                    }
                  }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      collectionFilter === cat.id
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAssistantOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Assistant</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsGeneratorOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate Custom Design</span>
                </button>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Saved and proposed card designs"
              className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE5] rounded-lg border border-[#E2DDD2]"
            >
              {filteredDesigns.map((proposal) => {
                const isActive = proposal.id === activeProposal.id;
                const isDirty = dirtyIds.has(proposal.id);
                return (
                  <button
                    key={proposal.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setSelectedId(proposal.id);
                      selectElementIds([]);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {proposal.indexLabel} · {proposal.shortLabel.replace(/^\d+\s*·\s*/, '')}
                    {isDirty ? ' *' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2-Column Studio Workbench */}
          <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Full 8.5x11 Sheet & Interactive Folded Card Preview */}
            <div className="lg:col-span-7 lg:sticky lg:top-24">
              <CardStudioPreview
                proposal={activeProposal}
                custom={activeCustom}
                focusSection={focusSection}
                focusRequestKey={focusRequestKey}
                showSafeGuides={showSafeGuides}
                selectedElementId={selectedElementId}
                selectedElementIds={selectedElementIds}
                canUndo={canUndo}
                canRedo={canRedo}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onSelectElement={handleSelectCanvasElement}
                onUpdateElement={updateElement}
                onUpdateElements={updateElementsBulk}
                onCommitElementSnapshot={() => pushUndoSnapshot(activeProposal.id)}
              />
            </div>

            {/* Right Column: Tabbed Style, Cover, and Dual-Side Inside Inspector */}
            <div className="lg:col-span-5 bg-white border border-[#E2DDD2] rounded-xl p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFECE5]">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#8C5E3C] truncate">
                    Design {activeProposal.indexLabel} · {activeProposal.tagline}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-zinc-900 mt-0.5 truncate">
                    {activeProposal.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleResetProposal}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Reset this card to default"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Middle-Fold Orientation Selector */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-2">
                  Fold Direction (After Printing 8.5 × 11 Flat)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      applySharedFormatting({
                        foldLayout: 'top-fold' as FoldLayout,
                        duplexFlip: 'long-edge' as DuplexFlip,
                      })
                    }
                    className={`px-3 py-2 text-left rounded-lg border transition-colors cursor-pointer ${
                      isTopFold
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-[#E2DDD2] bg-[#FAF9F6] text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    <div className="text-xs font-semibold whitespace-nowrap">
                      Top-Fold (Horizontal)
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        isTopFold ? 'text-zinc-300' : 'text-zinc-500'
                      }`}
                    >
                      8.5 × 11 → 8.5 × 5.5 in
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      applySharedFormatting({
                        foldLayout: 'book-fold' as FoldLayout,
                        duplexFlip: 'short-edge' as DuplexFlip,
                      })
                    }
                    className={`px-3 py-2 text-left rounded-lg border transition-colors cursor-pointer ${
                      !isTopFold
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-[#E2DDD2] bg-[#FAF9F6] text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    <div className="text-xs font-semibold whitespace-nowrap">
                      Book-Fold (Vertical)
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        !isTopFold ? 'text-zinc-300' : 'text-zinc-500'
                      }`}
                    >
                      11 × 8.5 → 5.5 × 8.5 in
                    </div>
                  </button>
                </div>
              </div>

              {/* Smooth 4-Tab Inspector */}
              <div
                role="tablist"
                aria-label="Customization sections"
                className="grid grid-cols-4 gap-1 p-1 bg-[#EFECE5] rounded-lg"
              >
                {(
                  [
                    { id: 'style', label: 'Style' },
                    { id: 'cover', label: 'Front/Back' },
                    { id: 'inside', label: 'Inside' },
                    { id: 'elements', label: 'Elements' },
                  ] as { id: InspectorTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={inspectorTab === tab.id}
                    onClick={() => {
                      setInspectorTab(tab.id);
                      if (tab.id === 'inside') setFocusSection('inside');
                      else if (tab.id === 'elements') {
                        focusPanelInPreview(activeElementPanel);
                      } else setFocusSection('cover');
                    }}
                    className={`px-1.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer text-center whitespace-nowrap ${
                      inspectorTab === tab.id
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab 1: Visual Design & Palette Customizer */}
              {inspectorTab === 'style' && (
                <DesignStyleCustomizer
                  proposal={activeProposal}
                  isSignedIn={Boolean(user)}
                  isSaving={isSaving}
                  hasUnsavedChanges={dirtyIds.has(activeProposal.id)}
                  onUpdateDesign={updateActiveDesign}
                  onUpdatePalette={updateActivePalette}
                  onSaveCurrent={handleSaveCurrent}
                  onSaveAsNew={handleSaveAsNew}
                  onOpenRemixGenerator={() => setIsGeneratorOpen(true)}
                />
              )}

              {/* Tab 2: Cover Text Personalization */}
              {inspectorTab === 'cover' && (
                <div className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="boss-name"
                      className="block text-xs font-semibold text-zinc-700 mb-1"
                    >
                      Recipient Name (Optional)
                    </label>
                    <input
                      id="boss-name"
                      type="text"
                      maxLength={60}
                      value={activeCustom.bossName}
                      onChange={(e) => handleBossNameChange(e.target.value)}
                      placeholder="e.g. Elena"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DFD9CE] rounded-lg focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cover-headline"
                      className="block text-xs font-semibold text-zinc-700 mb-1"
                    >
                      Handwritten Cover Title
                    </label>
                    <input
                      id="cover-headline"
                      type="text"
                      maxLength={60}
                      value={activeCustom.coverHeadline}
                      onChange={(e) => {
                        setFocusSection('cover');
                        updateActiveCustom({ coverHeadline: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DFD9CE] rounded-lg focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cover-kicker"
                      className="block text-xs font-semibold text-zinc-700 mb-1"
                    >
                      Cover Eyebrow Label
                    </label>
                    <input
                      id="cover-kicker"
                      type="text"
                      maxLength={60}
                      value={activeCustom.coverKicker}
                      onChange={(e) => {
                        setFocusSection('cover');
                        updateActiveCustom({ coverKicker: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DFD9CE] rounded-lg focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cover-subtitle"
                      className="block text-xs font-semibold text-zinc-700 mb-1"
                    >
                      Cover Dedication Line
                    </label>
                    <input
                      id="cover-subtitle"
                      type="text"
                      maxLength={120}
                      value={activeCustom.coverSubtitle}
                      onChange={(e) => {
                        setFocusSection('cover');
                        updateActiveCustom({ coverSubtitle: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DFD9CE] rounded-lg focus:outline-none focus:border-zinc-900"
                    />
                  </div>

                  <div className="pt-3.5 border-t border-[#EFECE5] space-y-3">
                    <div>
                      <span className="block text-xs font-semibold text-zinc-700 mb-1.5">
                        Back Page (Other Half)
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'phifa-crest', label: 'Phifa Crest' },
                            { id: 'signature', label: 'Signature' },
                            { id: 'none', label: 'Off' },
                          ] as { id: BackCoverStyle; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setFocusSection('back');
                              updateActiveCustom({ backStyle: opt.id });
                            }}
                            className={`px-2 py-2 text-center text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                              activeCustom.backStyle === opt.id
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-[#E2DDD2] bg-[#FAF9F6] text-zinc-700 hover:border-zinc-400'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {activeCustom.backStyle === 'signature' && (
                      <div className="space-y-2.5 p-3 bg-[#FAF9F6] border border-[#E5DFD5] rounded-lg">
                        <div>
                          <label
                            htmlFor="back-signature-text"
                            className="block text-[11px] font-semibold text-zinc-700 mb-1"
                          >
                            Handwritten Back Signature
                          </label>
                          <input
                            id="back-signature-text"
                            type="text"
                            maxLength={80}
                            value={activeCustom.backSignatureText}
                            onChange={(e) => {
                              setFocusSection('back');
                              updateActiveCustom({
                                backSignatureText: e.target.value,
                              });
                            }}
                            placeholder="e.g. With love, Phifa Team"
                            className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DFD9CE] rounded-md focus:outline-none focus:border-zinc-900"
                          />
                        </div>
                        <div>
                          <span className="block text-[11px] font-semibold text-zinc-600 mb-1">
                            Signature Handwriting Style
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                { id: 'great-vibes', label: 'Calligraphy' },
                                { id: 'dancing', label: 'Cursive' },
                                { id: 'caveat', label: 'Natural Pen' },
                              ] as { id: InsideHandwritingFont; label: string }[]
                            ).map((fontOpt) => (
                              <button
                                key={fontOpt.id}
                                type="button"
                                onClick={() => {
                                  setFocusSection('back');
                                  updateActiveCustom({
                                    backSignatureFont: fontOpt.id,
                                  });
                                }}
                                className={`px-2 py-1.5 text-center text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                                  activeCustom.backSignatureFont === fontOpt.id
                                    ? 'border-zinc-900 bg-zinc-900 text-white'
                                    : 'border-[#E2DDD2] bg-white text-zinc-600 hover:text-zinc-900'
                                }`}
                              >
                                {fontOpt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 3: Dual-Side Inside Pages */}
              {inspectorTab === 'inside' && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFocusSection('inside');
                        applySharedFormatting({
                          printSides: 'single-sided' as PrintSides,
                        });
                      }}
                      className={`px-3 py-2.5 text-left rounded-lg border transition-colors cursor-pointer ${
                        !isDoubleSided
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-[#E2DDD2] bg-[#FAF9F6] text-zinc-700 hover:border-zinc-400'
                      }`}
                    >
                      <div className="text-xs font-semibold whitespace-nowrap">
                        1-Sided (Blank Inside)
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          !isDoubleSided ? 'text-zinc-300' : 'text-zinc-500'
                        }`}
                      >
                        Sign &amp; write by hand
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFocusSection('inside');
                        applySharedFormatting({
                          printSides: 'double-sided' as PrintSides,
                        });
                      }}
                      className={`px-3 py-2.5 text-left rounded-lg border transition-colors cursor-pointer ${
                        isDoubleSided
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-[#E2DDD2] bg-[#FAF9F6] text-zinc-700 hover:border-zinc-400'
                      }`}
                    >
                      <div className="text-xs font-semibold whitespace-nowrap">
                        2-Sided (Both Inside Pages)
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          isDoubleSided ? 'text-zinc-300' : 'text-zinc-500'
                        }`}
                      >
                        Write, lines, grid, or blank
                      </div>
                    </button>
                  </div>

                  {!isDoubleSided ? (
                    <button
                      type="button"
                      onClick={handleEnableWriteInside}
                      className="w-full px-3 py-2 text-xs font-medium text-[#8C5E3C] bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#E2DDD2] rounded-lg transition-colors cursor-pointer"
                    >
                      + Customize both inside pages (write, lines, or grid)
                    </button>
                  ) : (
                    <div className="space-y-4 pt-1">
                      <div>
                        <span className="block text-[11px] font-semibold text-zinc-600 mb-1.5">
                          Quick Setup for Both Inside Pages
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => applyInsideQuickPreset('ruled', 'ruled')}
                            className="px-2 py-1.5 text-[11px] font-medium text-zinc-700 bg-[#FAF9F6] hover:bg-[#EFECE5] border border-[#E2DDD2] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Lines on Both
                          </button>
                          <button
                            type="button"
                            onClick={() => applyInsideQuickPreset('write', 'write')}
                            className="px-2 py-1.5 text-[11px] font-medium text-zinc-700 bg-[#FAF9F6] hover:bg-[#EFECE5] border border-[#E2DDD2] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Write on Both
                          </button>
                          <button
                            type="button"
                            onClick={() => applyInsideQuickPreset('blank', 'write')}
                            className="px-2 py-1.5 text-[11px] font-medium text-zinc-700 bg-[#FAF9F6] hover:bg-[#EFECE5] border border-[#E2DDD2] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Blank + Write
                          </button>
                        </div>
                      </div>

                      {anyWriteActive && (
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                            Inside Handwriting Style
                          </label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                { id: 'caveat', label: 'Natural Pen' },
                                { id: 'dancing', label: 'Cursive' },
                                { id: 'great-vibes', label: 'Calligraphy' },
                              ] as { id: InsideHandwritingFont; label: string }[]
                            ).map((fontOpt) => (
                              <button
                                key={fontOpt.id}
                                type="button"
                                onClick={() => {
                                  setFocusSection('inside');
                                  updateActiveCustom({ insideFont: fontOpt.id });
                                }}
                                className={`px-2 py-1.5 text-center text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                                  activeCustom.insideFont === fontOpt.id
                                    ? 'border-zinc-900 bg-zinc-900 text-white'
                                    : 'border-[#E2DDD2] bg-[#FAF9F6] text-zinc-600 hover:text-zinc-900'
                                }`}
                              >
                                {fontOpt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Side 1 */}
                      <div className="p-3.5 bg-[#FAF9F6] border border-[#E5DFD5] rounded-lg space-y-2.5">
                        <span className="block text-xs font-semibold text-zinc-800">
                          1. {side1Label}
                        </span>
                        <div className="grid grid-cols-4 gap-1 p-1 bg-[#EFECE5] rounded-md">
                          {INSIDE_MODE_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setFocusSection('inside');
                                updateActiveCustom({ insideSide1Mode: opt.id });
                              }}
                              className={`px-2 py-1.5 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap text-center ${
                                activeCustom.insideSide1Mode === opt.id
                                  ? 'bg-white text-zinc-900 shadow-xs'
                                  : 'text-zinc-600 hover:text-zinc-900'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        {activeCustom.insideSide1Mode === 'write' && (
                          <div className="space-y-2 pt-1">
                            <input
                              type="text"
                              maxLength={100}
                              value={activeCustom.insideSide1Greeting}
                              onChange={(e) => {
                                setFocusSection('inside');
                                updateActiveCustom({
                                  insideSide1Greeting: e.target.value,
                                });
                              }}
                              placeholder="Greeting (optional)"
                              className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DFD9CE] rounded-md focus:outline-none focus:border-zinc-900"
                            />
                            <textarea
                              rows={3}
                              maxLength={3000}
                              value={activeCustom.insideSide1Message}
                              onChange={(e) => {
                                setFocusSection('inside');
                                updateActiveCustom({
                                  insideSide1Message: e.target.value,
                                });
                              }}
                              placeholder={`Write on ${side1Label.toLowerCase()} (long text continues onto ${side2Label.toLowerCase()})...`}
                              className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DFD9CE] rounded-md focus:outline-none focus:border-zinc-900 leading-relaxed resize-y"
                            />
                            <input
                              type="text"
                              maxLength={120}
                              value={activeCustom.insideSide1Signoff}
                              onChange={(e) => {
                                setFocusSection('inside');
                                updateActiveCustom({
                                  insideSide1Signoff: e.target.value,
                                });
                              }}
                              placeholder="Sign-off (optional)"
                              className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DFD9CE] rounded-md focus:outline-none focus:border-zinc-900"
                            />
                          </div>
                        )}
                      </div>

                      {/* Side 2 */}
                      <div className="p-3.5 bg-[#FAF9F6] border border-[#E5DFD5] rounded-lg space-y-2.5">
                        <span className="block text-xs font-semibold text-zinc-800">
                          2. {side2Label}
                        </span>
                        <div className="grid grid-cols-4 gap-1 p-1 bg-[#EFECE5] rounded-md">
                          {INSIDE_MODE_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setFocusSection('inside');
                                updateActiveCustom({ insideSide2Mode: opt.id });
                              }}
                              className={`px-2 py-1.5 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap text-center ${
                                activeCustom.insideSide2Mode === opt.id
                                  ? 'bg-white text-zinc-900 shadow-xs'
                                  : 'text-zinc-600 hover:text-zinc-900'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        {activeCustom.insideSide2Mode === 'write' && (
                          <div className="space-y-2 pt-1">
                            <input
                              type="text"
                              maxLength={100}
                              value={activeCustom.insideSide2Greeting}
                              onChange={(e) => {
                                setFocusSection('inside');
                                updateActiveCustom({
                                  insideSide2Greeting: e.target.value,
                                });
                              }}
                              placeholder="Greeting (optional, e.g. Dear Elena,)"
                              className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DFD9CE] rounded-md focus:outline-none focus:border-zinc-900"
                            />
                            <textarea
                              rows={3}
                              maxLength={3000}
                              value={activeCustom.insideSide2Message}
                              onChange={(e) => {
                                setFocusSection('inside');
                                updateActiveCustom({
                                  insideSide2Message: e.target.value,
                                });
                              }}
                              placeholder={`Write on ${side2Label.toLowerCase()} (long text automatically shares both inside pages)...`}
                              className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DFD9CE] rounded-md focus:outline-none focus:border-zinc-900 leading-relaxed resize-y"
                            />
                            <input
                              type="text"
                              maxLength={120}
                              value={activeCustom.insideSide2Signoff}
                              onChange={(e) => {
                                setFocusSection('inside');
                                updateActiveCustom({
                                  insideSide2Signoff: e.target.value,
                                });
                              }}
                              placeholder="Sign-off (optional, e.g. Warmly, Phifa Team)"
                              className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DFD9CE] rounded-md focus:outline-none focus:border-zinc-900"
                            />
                          </div>
                        )}
                      </div>

                      {spreadPlan.didOverflowAcrossPages && (
                        <p className="text-xs text-[#8C5E3C] font-medium">
                          Long message detected — text automatically flows across
                          both inside pages so nothing gets cut off.
                        </p>
                      )}

                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Printer Duplex Flip Setting
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'short-edge', label: 'Flip on Short Edge' },
                              { id: 'long-edge', label: 'Flip on Long Edge' },
                            ] as { id: DuplexFlip; label: string }[]
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                applySharedFormatting({ duplexFlip: opt.id })
                              }
                              className={`px-2.5 py-1.5 text-center text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                                activeCustom.duplexFlip === opt.id
                                  ? 'border-zinc-900 bg-zinc-900 text-white'
                                  : 'border-[#E2DDD2] bg-[#FAF9F6] text-zinc-600 hover:text-zinc-900'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        <p className="mt-1.5 text-[11px] text-zinc-500 leading-snug">
                          {(isTopFold
                            ? activeCustom.duplexFlip === 'short-edge'
                            : activeCustom.duplexFlip === 'long-edge')
                            ? 'Preview stays upright so you can read it; exported PDF automatically adjusts Page 2 orientation so text prints upright when folded.'
                            : 'Both preview and exported PDF stay upright for this fold direction and duplex edge.'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 4: Editable Elements, Expanded Design Library & AI Composer */}
              {inspectorTab === 'elements' && (
                <ElementsInspector
                  activePanel={activeElementPanel}
                  isTopFold={isTopFold}
                  isDoubleSided={isDoubleSided}
                  elements={activeCustom.elements ?? []}
                  selectedElementId={selectedElementId}
                  selectedElementIds={selectedElementIds}
                  logoAssets={logoAssets}
                  paletteInk={activeProposal.palette.ink}
                  paletteAccent={activeProposal.palette.accent}
                  showSafeGuides={showSafeGuides}
                  onToggleSafeGuides={() => setShowSafeGuides((v) => !v)}
                  onChangePanel={(panel) => {
                    selectElementIds([]);
                    focusPanelInPreview(panel);
                  }}
                  onSelectElement={handleSelectInspectorElement}
                  onAddText={handleAddTextElement}
                  onAddLogo={handleAddLogoElement}
                  onAddDecoration={handleAddDecorationElement}
                  onReplaceDecoration={handleReplaceDecoration}
                  onUpdateElement={updateElement}
                  onDuplicateSelected={handleDuplicateSelected}
                  onDeleteSelected={handleDeleteSelected}
                  onReorderElement={handleReorderElement}
                  onAlignSelected={handleAlignSelected}
                  onDistributeSelected={handleDistributeSelected}
                  onGroupSelected={handleGroupSelected}
                  onUngroupSelected={handleUngroupSelected}
                  onOpenAiAssistant={() => setIsAssistantOpen(true)}
                  onShuffleDecorations={handleShufflePanelDecorations}
                  onImproveLayout={handleImprovePanelLayout}
                  onRefinePanel={handleRefinePanel}
                  onLogoLibraryChanged={() => {
                    void loadAllAssets().then(setLogoAssets);
                  }}
                />
              )}

              {/* Fold Guides Toggle & Primary PDF Export */}
              <div className="pt-3 border-t border-[#EFECE5] space-y-3.5">
                <label className="flex items-center gap-2.5 text-xs text-zinc-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={activeCustom.showFoldGuides}
                    onChange={(e) =>
                      applySharedFormatting({
                        showFoldGuides: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-zinc-900 rounded"
                  />
                  <span>
                    Include light dashed center fold line on the 8.5 × 11 PDF
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => handleDownloadSingle(activeProposal.id)}
                  disabled={downloadingId !== null}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#8C5E3C] hover:bg-[#754D30] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>
                    {downloadingId === activeProposal.id
                      ? 'Generating Print-Ready PDF...'
                      : `Download Design ${activeProposal.indexLabel} PDF (8.5 × 11)`}
                  </span>
                </button>

                {statusMessage && (
                  <p className="flex items-center justify-center gap-1.5 text-xs text-emerald-800 font-medium text-center">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{statusMessage}</span>
                  </p>
                )}

                {errorMessage && (
                  <p className="text-xs text-red-700 text-center">
                    {errorMessage}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Saved Library & Proposals Gallery */}
        <section
          id="proposals"
          className="border-t border-[#E5DFD5] bg-[#F3EFE8] py-14"
        >
          <div className="max-w-[1320px] mx-auto px-6 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="max-w-2xl">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#8C5E3C] mb-2">
                  {user ? 'Synced to Your Library' : 'Starter Collection & Drafts'}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
                  Saved Phifa Card Designs ({designs.length})
                </h2>
                <p className="mt-2 text-sm sm:text-base text-zinc-600">
                  All designs print flat on 8.5 × 11 cardstock with symmetric
                  0.45 in margins. Customize any card, save variations, or
                  generate fresh designs on demand.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {hasMissingStarters && (
                  <button
                    type="button"
                    onClick={handleRestoreStarters}
                    disabled={isSaving}
                    className="px-3.5 py-2 text-xs font-medium text-zinc-700 bg-white hover:bg-zinc-50 border border-[#DFD9CE] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Restore Saved Classics
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsGeneratorOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Create New Design</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {designs.map((proposal) => {
                const isSelected = proposal.id === activeProposal.id;
                const proposalCustom =
                  customizations[proposal.id] ??
                  createDefaultCustomization(proposal);
                const isConfirmingDelete = confirmDeleteId === proposal.id;
                return (
                  <article
                    key={proposal.id}
                    className={`bg-white rounded-xl border p-5 flex flex-col justify-between transition-colors ${
                      isSelected ? 'border-zinc-900' : 'border-[#E2DDD2]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-zinc-500 mb-3 gap-2">
                        <span className="font-medium text-zinc-700">
                          {proposal.sourceType === 'ai-generated'
                            ? `AI ${proposal.indexLabel}`
                            : proposal.sourceType === 'custom-variation'
                              ? `Custom ${proposal.indexLabel}`
                              : `Starter ${proposal.indexLabel}`}
                        </span>
                        <span className="truncate">{proposal.tagline}</span>
                      </div>

                      <div
                        onClick={() => {
                          setSelectedId(proposal.id);
                          selectElementIds([]);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`${
                          isTopFold ? 'aspect-[8.5/5.5]' : 'aspect-[5.5/8.5]'
                        } w-full overflow-hidden border border-stone-200 cursor-pointer`}
                      >
                        <CardPanelArtwork
                          proposal={proposal}
                          custom={proposalCustom}
                          panel="front"
                          compact
                        />
                      </div>

                      <h3 className="font-display text-xl font-semibold text-zinc-900 mt-4">
                        {proposal.name}
                      </h3>
                      <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                        {proposal.rationale}
                      </p>
                      <p className="mt-3 text-xs text-zinc-500">
                        Paper: {proposal.paperSpec}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#EFECE5] flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(proposal.id);
                          selectElementIds([]);
                          setInspectorTab('style');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="flex-1 px-3 py-2 text-xs font-medium text-zinc-800 bg-[#F4F1EA] hover:bg-[#E9E4DA] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {isSelected ? 'Editing Now' : 'Customize'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadSingle(proposal.id)}
                        disabled={downloadingId !== null}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>

                      {designs.length > 1 &&
                        (isConfirmingDelete ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteDesign(proposal)}
                            className="px-2.5 py-2 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(proposal.id)}
                            className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete design"
                            aria-label={`Delete ${proposal.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Practical Flat-Sheet Printing & Folding Guide */}
        <section
          id="print-guide"
          className="max-w-[1320px] mx-auto px-6 sm:px-8 py-14"
        >
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#8C5E3C] mb-2">
              Print Flat First, Fold Afterward
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
              How to Print &amp; Fold on Standard Printers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 sm:p-7">
              <h3 className="font-display text-lg font-semibold text-zinc-900">
                01. Easiest: 1-Sided Flat Print (Blank Inside)
              </h3>
              <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                Recommended when you want to write everything by hand—only
                passes through the printer once with zero double-sided alignment
                issues.
              </p>
              <ol className="mt-4 space-y-2 text-sm text-zinc-700 list-decimal list-inside">
                <li>
                  Load a flat 8.5 × 11 sheet of cardstock (65–80 lb matte white
                  or cream).
                </li>
                <li>
                  In your print dialog, select{' '}
                  <strong>100% / Actual Size</strong> (never &ldquo;Fit to
                  Page&rdquo;, so the 5.5 in center stays exact).
                </li>
                <li>
                  Fold along the faint center dashed line—the borders on front
                  and back meet symmetrically, leaving the inside completely
                  open.
                </li>
              </ol>
            </div>

            <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 sm:p-7">
              <h3 className="font-display text-lg font-semibold text-zinc-900">
                02. Optional: 2-Sided Print (Both Inside Pages)
              </h3>
              <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                Set either inside side to blank, ruled lines, signature grid, or
                handwritten script—and long messages flow seamlessly across both
                pages.
              </p>
              <ol className="mt-4 space-y-2 text-sm text-zinc-700 list-decimal list-inside">
                <li>
                  Print at <strong>100% / Actual Size</strong> with{' '}
                  <strong>Two-Sided</strong> enabled.
                </li>
                <li>
                  Match the <strong>Printer Duplex Flip</strong> button in the
                  studio to your printer’s setting (Short Edge vs Long Edge).
                </li>
                <li>
                  Fold once along the center dashed line and pass the card
                  around Phifa for everyone to sign.
                </li>
              </ol>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5DFD5] py-6">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
          <span>
            Phifa Card Atelier · Flat 8.5 × 11 Printable Stationery
          </span>
          <span>All PDFs render locally in your browser at 300 DPI</span>
        </div>
      </footer>

      <DesignGeneratorModal
        isOpen={isGeneratorOpen}
        baseProposal={activeProposal}
        onClose={() => setIsGeneratorOpen(false)}
        onGenerated={handleGeneratedDesign}
      />

      <DesignAssistantModal
        isOpen={isAssistantOpen}
        activeProposal={activeProposal}
        activeCustom={activeCustom}
        logoAssets={logoAssets}
        onClose={() => setIsAssistantOpen(false)}
        onApplyToCurrent={handleApplyAssistantProposal}
        onSaveAsNewCard={handleSaveAsNewFromAssistant}
      />
    </div>
  );
}
