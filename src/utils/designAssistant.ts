import {
  clampNumber,
  computeProportionalHeightPct,
  createDecorationElement,
  createLogoElement,
  createTextElement,
  sanitizeCardElements,
  type CardElement,
  type CardElementFont,
  type PanelKey,
} from '../data/cardElements';
import type { CardPalette, BorderStyle } from '../data/cardProposals';
import {
  ALL_DECORATIONS,
  findDecorationById,
  type DecorationCategory,
  type LibraryDecoration,
} from '../data/decorationsLibrary';
import type { StoredLogoAsset } from '../services/assetStore';

export type AssistantOccasion =
  | 'christmas'
  | 'new-year'
  | 'birthday'
  | 'wedding'
  | 'floral'
  | 'thank-you';

export type AssistantStyle =
  | 'elegant-gold'
  | 'minimalist'
  | 'festive-classic'
  | 'colorful-playful'
  | 'botanical'
  | 'romantic';

export type AssistantLayout =
  | 'auto'
  | 'centered'
  | 'corner-framed'
  | 'split'
  | 'arch-minimal';

export type AssistantRefinement =
  | 'more-elegant'
  | 'simpler'
  | 'more-colorful'
  | 'more-festive';

export interface AssistantRequest {
  prompt: string;
  occasion: AssistantOccasion;
  style: AssistantStyle;
  layout: AssistantLayout;
  preferredPalette?: string;
  customHeadline?: string;
  customMessage?: string;
  mood?: string;
  logoAsset?: StoredLogoAsset | null;
  logoPanel?: PanelKey;
  isWide: boolean;
  seedOffset?: number;
}

export interface ComposedCardProposal {
  id: string;
  title: string;
  layoutName: string;
  rationale: string;
  palette: CardPalette;
  borderStyle: BorderStyle;
  coverImage: string;
  elements: CardElement[];
  occasion: AssistantOccasion;
  style: AssistantStyle;
  sourceEngine: 'smart-local' | 'gemini';
  defaultKicker: string;
  defaultHeadline: string;
  defaultSubtitle: string;
}

const PURE_WHITE_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600"><rect width="1200" height="1600" fill="#FFFFFF"/></svg>'
)}`;

export function makeSoftTintedSvg(tintHex: string): string {
  const safe = /^#[0-9A-Fa-f]{6}$/.test(tintHex) ? tintHex : '#FFFFFF';
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600"><rect width="1200" height="1600" fill="#FFFFFF"/><rect x="48" y="48" width="1104" height="1504" fill="${safe}" fill-opacity="0.22"/></svg>`
  )}`;
}

export const ASSISTANT_PALETTES: {
  id: string;
  label: string;
  palette: CardPalette;
}[] = [
  {
    id: 'evergreen-gold',
    label: 'Evergreen & Gold',
    palette: {
      ink: '#173A2B',
      mutedInk: '#4A5D52',
      accent: '#B8892D',
      hairline: '#D4C39A',
      subtleFill: '#F2EDE1',
    },
  },
  {
    id: 'crimson-champagne',
    label: 'Crimson & Gold',
    palette: {
      ink: '#5E1A22',
      mutedInk: '#6A4E50',
      accent: '#B8892D',
      hairline: '#DECBB0',
      subtleFill: '#F7EFE8',
    },
  },
  {
    id: 'midnight-gold',
    label: 'Midnight & Gold',
    palette: {
      ink: '#1C2838',
      mutedInk: '#506072',
      accent: '#C49A3E',
      hairline: '#CFD5DC',
      subtleFill: '#EEF1F4',
    },
  },
  {
    id: 'minimal-charcoal',
    label: 'Charcoal Minimal',
    palette: {
      ink: '#1C1917',
      mutedInk: '#57534E',
      accent: '#8C6E4A',
      hairline: '#DCD6CE',
      subtleFill: '#F5F2ED',
    },
  },
  {
    id: 'playful-coral',
    label: 'Coral & Sky',
    palette: {
      ink: '#243B53',
      mutedInk: '#486581',
      accent: '#D46262',
      hairline: '#E6CFCB',
      subtleFill: '#FBF3F1',
    },
  },
  {
    id: 'blush-rose',
    label: 'Blush & Sage',
    palette: {
      ink: '#4A2530',
      mutedInk: '#6D545B',
      accent: '#B86B79',
      hairline: '#E2CFD3',
      subtleFill: '#F8F1F2',
    },
  },
  {
    id: 'botanical-sage',
    label: 'Sage & Brass',
    palette: {
      ink: '#283D32',
      mutedInk: '#53685C',
      accent: '#A68341',
      hairline: '#CED7CF',
      subtleFill: '#F1F4F0',
    },
  },
];

const OCCASION_DEFAULTS: Record<
  AssistantOccasion,
  {
    kicker: string;
    headline: string;
    subtitle: string;
    categories: DecorationCategory[];
    preferredPaletteId: string;
    preferredIds: string[];
  }
> = {
  christmas: {
    kicker: 'Season’s Greetings',
    headline: 'Merry Christmas',
    subtitle: 'Warmest wishes for peace, joy, and bright moments',
    categories: ['christmas', 'borders', 'shapes'],
    preferredPaletteId: 'evergreen-gold',
    preferredIds: [
      'xmas-tree',
      'xmas-wreath',
      'xmas-snowflake',
      'xmas-ornament',
      'xmas-holly',
      'xmas-bells',
      'xmas-sparkles',
      'xmas-star',
      'xmas-candle',
      'xmas-gift-box',
    ],
  },
  'new-year': {
    kicker: 'Cheers to What’s Ahead',
    headline: 'Happy New Year',
    subtitle: 'Wishing you brilliance, health, and wonderful beginnings',
    categories: ['new-year', 'borders', 'shapes'],
    preferredPaletteId: 'midnight-gold',
    preferredIds: [
      'ny-champagne',
      'ny-fireworks',
      'ny-clock',
      'ny-crest-star',
      'ny-confetti-swirl',
      'ny-garland',
      'xmas-sparkles',
    ],
  },
  birthday: {
    kicker: 'Celebrating You',
    headline: 'Happy Birthday, {{name}}',
    subtitle: 'May the year ahead bring joy, laughter, and bright moments',
    categories: ['birthday', 'shapes', 'floral'],
    preferredPaletteId: 'playful-coral',
    preferredIds: [
      'bday-balloons',
      'bday-cake',
      'bday-confetti-burst',
      'bday-cupcake',
      'bday-crown',
      'bday-party-hat',
      'ny-confetti-swirl',
    ],
  },
  wedding: {
    kicker: 'With Warmest Congratulations',
    headline: 'Forever & Always',
    subtitle: 'Celebrating your love story and every chapter ahead',
    categories: ['wedding', 'floral', 'borders'],
    preferredPaletteId: 'blush-rose',
    preferredIds: [
      'wed-rings',
      'wed-monogram-wreath',
      'wed-heart',
      'wed-dove',
      'wed-swirl',
      'floral-laurel',
      'floral-rose',
    ],
  },
  floral: {
    kicker: 'Thinking of You',
    headline: 'Warmest Wishes',
    subtitle: 'A quiet note filled with beauty and gratitude',
    categories: ['floral', 'borders', 'shapes'],
    preferredPaletteId: 'botanical-sage',
    preferredIds: [
      'floral-rose',
      'floral-peony',
      'floral-eucalyptus',
      'floral-laurel',
      'floral-olive',
      'floral-wildflower',
      'floral-fern',
    ],
  },
  'thank-you': {
    kicker: 'With Gratitude',
    headline: 'Thank You',
    subtitle: 'Your thoughtfulness and kindness mean so much',
    categories: ['floral', 'borders', 'shapes'],
    preferredPaletteId: 'minimal-charcoal',
    preferredIds: [
      'floral-olive',
      'floral-eucalyptus',
      'floral-laurel',
      'frame-divider-filigree',
      'shape-wax-seal',
      'shape-minimal-ring',
    ],
  },
};

function pickByHint(prompt: string, fallback: LibraryDecoration[]): LibraryDecoration[] {
  const q = prompt.toLowerCase();
  const matched = ALL_DECORATIONS.filter(
    (d) =>
      q.includes(d.label.toLowerCase()) ||
      d.tags.some((t) => t.length >= 4 && q.includes(t))
  );
  const combined = [...matched, ...fallback];
  const seen = new Set<string>();
  return combined.filter((d) => {
    if (seen.has(d.id)) return false;
    seen.add(d.id);
    return true;
  });
}

function resolvePaletteForPrompt(req: AssistantRequest, variantIdx: number): CardPalette {
  const p = req.prompt.toLowerCase();
  if (req.preferredPalette) {
    const found = ASSISTANT_PALETTES.find((x) => x.id === req.preferredPalette);
    if (found) return found.palette;
  }

  // Auto-detect color cues from prompt
  if (p.includes('minimal') || p.includes('white space') || p.includes('clean')) {
    return variantIdx % 2 === 0
      ? ASSISTANT_PALETTES[3].palette
      : ASSISTANT_PALETTES[0].palette;
  }
  if (p.includes('red') || p.includes('crimson') || p.includes('burgundy')) {
    return ASSISTANT_PALETTES[1].palette;
  }
  if (p.includes('navy') || p.includes('blue') || p.includes('midnight') || p.includes('new year')) {
    return ASSISTANT_PALETTES[2].palette;
  }
  if (p.includes('pink') || p.includes('rose') || p.includes('romantic')) {
    return ASSISTANT_PALETTES[5].palette;
  }
  if (p.includes('colorful') || p.includes('child') || p.includes('kid') || p.includes('fun')) {
    return ASSISTANT_PALETTES[4].palette;
  }
  if (p.includes('green') || p.includes('sage') || p.includes('botanical') || p.includes('eucalyptus')) {
    return ASSISTANT_PALETTES[6].palette;
  }

  const baseId =
    req.style === 'minimalist'
      ? 'minimal-charcoal'
      : req.style === 'colorful-playful'
        ? 'playful-coral'
        : req.style === 'botanical'
          ? 'botanical-sage'
          : req.style === 'romantic'
            ? 'blush-rose'
            : OCCASION_DEFAULTS[req.occasion].preferredPaletteId;

  const baseIdx = ASSISTANT_PALETTES.findIndex((x) => x.id === baseId);
  const offset = variantIdx === 0 ? 0 : variantIdx;
  return ASSISTANT_PALETTES[(Math.max(0, baseIdx) + offset) % ASSISTANT_PALETTES.length].palette;
}

export function detectOccasionFromPrompt(prompt: string): AssistantOccasion | null {
  const q = prompt.toLowerCase();
  if (/christmas|xmas|holiday|santa|snow|wreath|tree|holly|reindeer/.test(q)) {
    return 'christmas';
  }
  if (/new year|202\d|midnight|champagne|firework|countdown/.test(q)) {
    return 'new-year';
  }
  if (/birthday|bday|cake|balloon|party|candles|child|kid/.test(q)) {
    return 'birthday';
  }
  if (/wedding|anniversary|bride|groom|marriage|love|valentine/.test(q)) {
    return 'wedding';
  }
  if (/thank|grateful|appreciate|gratitude/.test(q)) {
    return 'thank-you';
  }
  if (/rose|flower|floral|peony|botanical|garden|eucalyptus/.test(q)) {
    return 'floral';
  }
  return null;
}

function getCornerId(occasion: AssistantOccasion, style: AssistantStyle): string {
  if (occasion === 'christmas') return 'xmas-corner-flourish';
  if (occasion === 'new-year' || style === 'elegant-gold') {
    return 'frame-art-deco-corner';
  }
  return 'frame-geo-corner';
}

function getHeadlineFont(style: AssistantStyle, occasion: AssistantOccasion): CardElementFont {
  if (style === 'minimalist') return 'playfair';
  if (style === 'colorful-playful') return 'caveat';
  if (occasion === 'new-year' && style === 'elegant-gold') return 'playfair';
  return 'great-vibes';
}

function buildVariantElements(
  req: AssistantRequest,
  variant: 'centered' | 'corner-framed' | 'split' | 'arch-minimal',
  palette: CardPalette,
  focalDec: LibraryDecoration,
  accentDec: LibraryDecoration,
  dividerDec: LibraryDecoration
): CardElement[] {
  const elements: CardElement[] = [];
  const occ = OCCASION_DEFAULTS[req.occasion];
  const kicker = req.occasion === 'christmas' && req.style === 'minimalist'
    ? 'PEACE & JOY'
    : occ.kicker.toUpperCase();
  const headline = req.customHeadline?.trim() || occ.headline;
  const subtitle = req.customMessage?.trim() || occ.subtitle;
  const headlineFont = getHeadlineFont(req.style, req.occasion);
  const isWide = req.isWide;
  const push = (el: CardElement) => elements.push(el);

  const cornerDef =
    findDecorationById(getCornerId(req.occasion, req.style)) ?? accentDec;

  const isMinimal = variant === 'arch-minimal' || req.style === 'minimalist';

  if (variant === 'centered') {
    // Focal illustration at top-center, classic balanced hierarchy below
    push(
      createDecorationElement(
        'front',
        elements,
        focalDec.id,
        palette.ink,
        palette.accent,
        focalDec.aspectRatio,
        isWide,
        {
          x: 50,
          y: isWide ? 24 : 26,
          width: isWide ? 14 : 26,
        }
      )
    );
    push(
      createTextElement('front', elements, {
        x: 50,
        y: isWide ? 47 : 49,
        width: 74,
        text: kicker,
        font: 'jakarta',
        fontSize: isWide ? 28 : 26,
        fontWeight: 600,
        letterSpacing: 7,
        textTransform: 'uppercase',
        color: palette.accent,
      })
    );
    push(
      createTextElement('front', elements, {
        x: 50,
        y: isWide ? 60 : 60,
        width: 78,
        text: headline,
        font: headlineFont,
        fontSize: isWide
          ? headlineFont === 'great-vibes'
            ? 156
            : 112
          : headlineFont === 'great-vibes'
            ? 138
            : 96,
        fontWeight: headlineFont === 'great-vibes' ? 400 : 600,
        color: palette.ink,
      })
    );
    push(
      createDecorationElement(
        'front',
        elements,
        dividerDec.id,
        palette.accent,
        palette.mutedInk,
        dividerDec.aspectRatio,
        isWide,
        {
          x: 50,
          y: isWide ? 72 : 71,
          width: isWide ? 22 : 34,
          opacity: 0.9,
        }
      )
    );
    push(
      createTextElement('front', elements, {
        x: 50,
        y: isWide ? 81 : 79,
        width: 68,
        text: subtitle,
        font: 'lora',
        fontSize: isWide ? 34 : 32,
        fontWeight: 400,
        italic: true,
        color: palette.mutedInk,
      })
    );
  } else if (variant === 'corner-framed') {
    // 4 symmetrical mirrored corners + refined center typography
    const cx = isWide ? 11.5 : 15;
    const cy = isWide ? 17 : 11.5;
    const cw = isWide ? 9.5 : 14;
    const corners: { x: number; y: number; rot: number }[] = [
      { x: cx, y: cy, rot: 0 },
      { x: 100 - cx, y: cy, rot: 90 },
      { x: 100 - cx, y: 100 - cy, rot: 180 },
      { x: cx, y: 100 - cy, rot: -90 },
    ];
    for (const c of corners) {
      push(
        createDecorationElement(
          'front',
          elements,
          cornerDef.id,
          palette.accent,
          palette.ink,
          cornerDef.aspectRatio,
          isWide,
          { x: c.x, y: c.y, width: cw, rotation: c.rot, opacity: 0.88 }
        )
      );
    }
    push(
      createTextElement('front', elements, {
        x: 50,
        y: isWide ? 31 : 33,
        width: 62,
        text: kicker,
        font: 'jakarta',
        fontSize: isWide ? 26 : 24,
        fontWeight: 600,
        letterSpacing: 8,
        textTransform: 'uppercase',
        color: palette.accent,
      })
    );
    push(
      createTextElement('front', elements, {
        x: 50,
        y: isWide ? 47 : 47,
        width: 72,
        text: headline,
        font: headlineFont,
        fontSize: isWide
          ? headlineFont === 'great-vibes'
            ? 162
            : 118
          : headlineFont === 'great-vibes'
            ? 142
            : 98,
        fontWeight: headlineFont === 'great-vibes' ? 400 : 600,
        color: palette.ink,
      })
    );
    push(
      createTextElement('front', elements, {
        x: 50,
        y: isWide ? 64 : 62,
        width: 58,
        text: subtitle,
        font: 'lora',
        fontSize: isWide ? 34 : 32,
        fontWeight: 400,
        color: palette.mutedInk,
      })
    );
    push(
      createDecorationElement(
        'front',
        elements,
        accentDec.id,
        palette.ink,
        palette.accent,
        accentDec.aspectRatio,
        isWide,
        {
          x: 50,
          y: isWide ? 81 : 78,
          width: isWide ? 9 : 16,
          opacity: 0.92,
        }
      )
    );
  } else if (variant === 'split') {
    // Editorial asymmetric composition with generous text whitespace
    push(
      createDecorationElement(
        'front',
        elements,
        focalDec.id,
        palette.ink,
        palette.accent,
        focalDec.aspectRatio,
        isWide,
        {
          x: isWide ? 26 : 50,
          y: isWide ? 52 : 73,
          width: isWide ? 26 : 44,
        }
      )
    );
    push(
      createDecorationElement(
        'front',
        elements,
        accentDec.id,
        palette.accent,
        palette.ink,
        accentDec.aspectRatio,
        isWide,
        {
          x: isWide ? 14 : 20,
          y: isWide ? 22 : 66,
          width: isWide ? 8 : 14,
          rotation: -14,
          opacity: 0.72,
        }
      )
    );
    const tx = isWide ? 69 : 50;
    const align = isWide ? 'left' : 'center';
    push(
      createTextElement('front', elements, {
        x: tx,
        y: isWide ? 31 : 22,
        width: isWide ? 44 : 76,
        align,
        text: kicker,
        font: 'jakarta',
        fontSize: isWide ? 26 : 24,
        fontWeight: 600,
        letterSpacing: 7,
        textTransform: 'uppercase',
        color: palette.accent,
      })
    );
    push(
      createTextElement('front', elements, {
        x: tx,
        y: isWide ? 47 : 34,
        width: isWide ? 46 : 80,
        align,
        text: headline,
        font: headlineFont,
        fontSize: isWide
          ? headlineFont === 'great-vibes'
            ? 148
            : 108
          : headlineFont === 'great-vibes'
            ? 138
            : 96,
        fontWeight: headlineFont === 'great-vibes' ? 400 : 600,
        color: palette.ink,
      })
    );
    push(
      createTextElement('front', elements, {
        x: tx,
        y: isWide ? 66 : 47,
        width: isWide ? 42 : 70,
        align,
        text: subtitle,
        font: 'lora',
        fontSize: isWide ? 32 : 30,
        fontWeight: 400,
        color: palette.mutedInk,
      })
    );
  } else {
    // Minimalist Whitespace / Editorial Badge
    push(
      createTextElement('front', elements, {
        x: 50,
        y: isWide ? 27 : 30,
        width: 68,
        text: kicker,
        font: 'jakarta',
        fontSize: isWide ? 24 : 24,
        fontWeight: 600,
        letterSpacing: 10,
        textTransform: 'uppercase',
        color: palette.accent,
      })
    );
    push(
      createTextElement('front', elements, {
        x: 50,
        y: isWide ? 46 : 45,
        width: 72,
        text: headline,
        font: isMinimal ? 'playfair' : headlineFont,
        fontSize: isWide ? 116 : 98,
        fontWeight: 600,
        italic: true,
        color: palette.ink,
      })
    );
    push(
      createDecorationElement(
        'front',
        elements,
        isMinimal ? 'frame-divider-filigree' : accentDec.id,
        palette.accent,
        palette.mutedInk,
        isMinimal ? 4 : accentDec.aspectRatio,
        isWide,
        {
          x: 50,
          y: isWide ? 62 : 59,
          width: isMinimal ? 24 : 11,
          opacity: 0.85,
        }
      )
    );
    push(
      createTextElement('front', elements, {
        x: 50,
        y: isWide ? 74 : 71,
        width: 58,
        text: subtitle,
        font: 'lora',
        fontSize: isWide ? 30 : 30,
        fontWeight: 400,
        color: palette.mutedInk,
      })
    );
  }

  // Optional logo placement (always independent, editable object)
  if (req.logoAsset) {
    const logoPanel: PanelKey = req.logoPanel ?? 'back';
    push(
      createLogoElement(logoPanel, elements, req.logoAsset, isWide, {
        x: 50,
        y: logoPanel === 'front' ? (isWide ? 88 : 90) : 52,
        width: logoPanel === 'front' ? (isWide ? 11 : 18) : isWide ? 18 : 26,
      })
    );
  }

  return sanitizeCardElements(elements);
}

export function composeCardProposals(req: AssistantRequest): ComposedCardProposal[] {
  const detected = detectOccasionFromPrompt(req.prompt);
  const occasion = req.prompt.trim().length >= 3 && detected ? detected : req.occasion;
  const occ = OCCASION_DEFAULTS[occasion];

  const baseDecorations = occ.preferredIds
    .map((id) => findDecorationById(id))
    .filter((d): d is LibraryDecoration => Boolean(d));

  const pool = pickByHint(req.prompt, baseDecorations);
  const dividerPool = [
    findDecorationById('frame-divider-filigree'),
    findDecorationById('wed-swirl'),
  ].filter((d): d is LibraryDecoration => Boolean(d));

  const seed = Math.abs(req.seedOffset ?? 0);

  const variantMeta: {
    variant: 'centered' | 'corner-framed' | 'split' | 'arch-minimal';
    label: string;
    borderStyle: BorderStyle;
    rationale: string;
    tinted: boolean;
  }[] = [
    {
      variant: 'centered',
      label: 'Centered Editorial',
      borderStyle: 'double',
      rationale:
        'Balanced focal illustration above high-contrast typography inside a classic double hairline frame.',
      tinted: false,
    },
    {
      variant: 'corner-framed',
      label: 'Framed Corners',
      borderStyle: 'single',
      rationale:
        'Symmetrical corner ornaments frame generous central whitespace for timeless print presentation.',
      tinted: true,
    },
    {
      variant: 'split',
      label: 'Asymmetric Split',
      borderStyle: 'single',
      rationale:
        'Modern editorial hierarchy pairing bold focal artwork with spacious aligned copy.',
      tinted: false,
    },
    {
      variant: 'arch-minimal',
      label: 'Minimal Whitespace',
      borderStyle: 'none',
      rationale:
        'Restrained gallery-style layout emphasizing typography, proportion, and quiet open margins.',
      tinted: false,
    },
  ];

  // Prioritize the user's preferred layout first
  if (req.layout !== 'auto') {
    variantMeta.sort((a, b) =>
      a.variant === req.layout ? -1 : b.variant === req.layout ? 1 : 0
    );
  }

  return variantMeta.map((meta, idx) => {
    const palette = resolvePaletteForPrompt(req, idx + seed);
    const focalDec = pool[(idx + seed) % pool.length] ?? ALL_DECORATIONS[0];
    const accentDec =
      pool[(idx + seed + 1) % pool.length] ?? ALL_DECORATIONS[1];
    const dividerDec =
      dividerPool[(idx + seed) % dividerPool.length] ?? ALL_DECORATIONS[0];

    const elements = buildVariantElements(
      { ...req, occasion },
      meta.variant,
      palette,
      focalDec,
      accentDec,
      dividerDec
    );

    const occLabel =
      occasion === 'new-year'
        ? 'New Year'
        : occasion === 'thank-you'
          ? 'Thank You'
          : occasion.charAt(0).toUpperCase() + occasion.slice(1);

    return {
      id: `ai-prop-${Date.now().toString(36)}-${idx}`,
      title: `${occLabel} · ${meta.label}`,
      layoutName: meta.label,
      rationale: meta.rationale,
      palette,
      borderStyle: meta.borderStyle,
      coverImage: meta.tinted ? makeSoftTintedSvg(palette.subtleFill) : PURE_WHITE_SVG,
      elements,
      occasion,
      style: req.style,
      sourceEngine: 'smart-local',
      defaultKicker: occ.kicker,
      defaultHeadline: req.customHeadline?.trim() || occ.headline,
      defaultSubtitle: req.customMessage?.trim() || occ.subtitle,
    };
  });
}

export function buildSurpriseRequest(isWide: boolean, logoAsset?: StoredLogoAsset | null): AssistantRequest {
  const occasions: AssistantOccasion[] = [
    'christmas',
    'new-year',
    'birthday',
    'wedding',
    'floral',
    'thank-you',
  ];
  const styles: AssistantStyle[] = [
    'elegant-gold',
    'minimalist',
    'festive-classic',
    'colorful-playful',
    'botanical',
    'romantic',
  ];
  const occasion = occasions[Math.floor(Math.random() * occasions.length)];
  const style = styles[Math.floor(Math.random() * styles.length)];
  return {
    prompt: `Surprise ${style.replace('-', ' ')} ${occasion.replace('-', ' ')} card`,
    occasion,
    style,
    layout: 'auto',
    logoAsset,
    isWide,
    seedOffset: Math.floor(Math.random() * 100),
  };
}

/**
 * Swaps unlocked decoration elements on the given panel with fresh category-matched items,
 * keeping exact placement, sizing, rotation, opacity, and NEVER modifying locked items.
 */
export function shufflePanelDecorations(
  elements: CardElement[],
  panel: PanelKey,
  occasion: AssistantOccasion,
  isWide: boolean
): CardElement[] {
  const occ = OCCASION_DEFAULTS[occasion];
  const candidates = ALL_DECORATIONS.filter(
    (d) =>
      occ.categories.includes(d.category) &&
      !d.isFrame &&
      d.id !== 'frame-divider-filigree'
  );
  if (candidates.length === 0) return elements;

  return elements.map((el) => {
    if (el.panel !== panel || el.kind !== 'decoration' || el.locked) {
      return el;
    }
    const currentDef = findDecorationById(el.decorationId);
    if (currentDef?.isFrame) return el;
    const alt = candidates.filter((d) => d.id !== el.decorationId);
    const pick =
      alt[Math.floor(Math.random() * alt.length)] ??
      candidates[Math.floor(Math.random() * candidates.length)];
    return {
      ...el,
      decorationId: pick.id,
      aspectRatio: pick.aspectRatio,
      height: computeProportionalHeightPct(el.width, pick.aspectRatio, isWide),
    };
  });
}

/**
 * Centers and evenly spaces unlocked elements vertically inside safe print margins.
 * Locked elements remain completely untouched.
 */
export function improvePanelLayout(
  elements: CardElement[],
  panel: PanelKey,
  isWide: boolean
): CardElement[] {
  const unlocked = elements
    .filter((el) => el.panel === panel && !el.locked)
    .slice()
    .sort((a, b) => a.y - b.y);
  if (unlocked.length === 0) return elements;

  const safeYMin = isWide ? 18 : 16;
  const safeYMax = isWide ? 82 : 84;
  const step =
    unlocked.length === 1
      ? 0
      : (safeYMax - safeYMin) / (unlocked.length - 1);

  const patchMap = new Map<string, { x: number; y: number }>();
  unlocked.forEach((el, idx) => {
    const def = el.kind === 'decoration' ? findDecorationById(el.decorationId) : undefined;
    if (def?.isFrame) return;
    patchMap.set(el.id, {
      x: 50,
      y: clampNumber(
        unlocked.length === 1 ? 50 : safeYMin + idx * step,
        safeYMin,
        safeYMax
      ),
    });
  });

  return elements.map((el) => {
    const nextPos = patchMap.get(el.id);
    return nextPos ? { ...el, ...nextPos } : el;
  });
}

export function applyRefinementToElements(
  elements: CardElement[],
  refinement: AssistantRefinement,
  palette: CardPalette,
  panel: PanelKey
): CardElement[] {
  return elements.map((el) => {
    if (el.panel !== panel || el.locked) return el;

    if (refinement === 'more-elegant') {
      if (el.kind === 'text') {
        return {
          ...el,
          font: (el.fontSize ?? 78) > 70 ? 'great-vibes' : 'lora',
          color: (el.fontSize ?? 78) > 70 ? palette.ink : palette.accent,
          letterSpacing: (el.fontSize ?? 78) < 40 ? 8 : 0,
        };
      }
      if (el.kind === 'decoration') {
        return { ...el, color: palette.accent, secondaryColor: palette.ink, opacity: 0.92 };
      }
    } else if (refinement === 'simpler') {
      if (el.kind === 'decoration') {
        return {
          ...el,
          width: clampNumber(el.width * 0.85, 5, 90),
          opacity: clampNumber(el.opacity * 0.78, 0.25, 1),
        };
      }
    } else if (refinement === 'more-colorful') {
      const vivid = ['#B8333A', '#1D4A35', '#C59A43', '#3D7A8C', '#C96A6B'];
      if (el.kind === 'decoration') {
        return {
          ...el,
          color: vivid[Math.floor(Math.random() * vivid.length)],
          secondaryColor: '#C59A43',
          opacity: 1,
        };
      }
    } else if (refinement === 'more-festive') {
      if (el.kind === 'decoration') {
        return {
          ...el,
          width: clampNumber(el.width * 1.12, 6, 90),
          opacity: 1,
        };
      }
      if (el.kind === 'text' && (el.fontSize ?? 78) >= 70) {
        return { ...el, textShadow: true };
      }
    }
    return el;
  });
}

/**
 * Merges a generated proposal's elements into the current card's elements while:
 * - Always keeping ALL locked elements untouched.
 * - Optionally preserving existing unlocked text and logo elements.
 */
export function mergeProposalElements(
  currentElements: CardElement[],
  proposalElements: CardElement[],
  options: {
    keepCurrentText: boolean;
    keepCurrentLogo: boolean;
  }
): CardElement[] {
  const locked = currentElements.filter((el) => el.locked);
  const keptUnlocked = currentElements.filter((el) => {
    if (el.locked) return false;
    if (options.keepCurrentText && el.kind === 'text') return true;
    if (options.keepCurrentLogo && el.kind === 'logo') return true;
    return false;
  });

  const filteredIncoming = proposalElements.filter((el) => {
    if (
      options.keepCurrentText &&
      el.kind === 'text' &&
      keptUnlocked.some((k) => k.kind === 'text' && k.panel === el.panel)
    ) {
      return false;
    }
    if (
      options.keepCurrentLogo &&
      el.kind === 'logo' &&
      keptUnlocked.some((k) => k.kind === 'logo')
    ) {
      return false;
    }
    return true;
  });

  return sanitizeCardElements([...locked, ...keptUnlocked, ...filteredIncoming]);
}
