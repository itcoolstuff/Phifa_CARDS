import {
  sanitizeCardElements,
  type CardElement,
} from './cardElements';

export type StarterProposalId =
  | 'birthday-balloons-gold'
  | 'birthday-cake-floral'
  | 'birthday-confetti-arch'
  | 'magnolia-gold'
  | 'peony-champagne'
  | 'sapphire-garden'
  | 'crimson-roses'
  | 'romantic-rose-arch'
  | 'xmas-pine-gold'
  | 'xmas-holly-arch'
  | 'xmas-winter-tree';
export type ProposalId = string;
export type CardCollection = 'birthday' | 'christmas' | 'floral';
export type FoldLayout = 'top-fold' | 'book-fold';
export type PrintSides = 'single-sided' | 'double-sided';
export type DuplexFlip = 'short-edge' | 'long-edge';
export type InsideSideMode = 'blank' | 'ruled' | 'team-grid' | 'write';
export type InsideHandwritingFont = 'caveat' | 'dancing' | 'great-vibes';
export type WideCoverStyle = 'left-split' | 'bottom-arch';
export type BorderStyle = 'single' | 'double' | 'none';
export type BackCoverStyle = 'phifa-crest' | 'signature' | 'none';
export type DesignSourceType = 'starter' | 'ai-generated' | 'custom-variation';

export interface CardPalette {
  ink: string;
  mutedInk: string;
  accent: string;
  hairline: string;
  subtleFill: string;
}

export interface CardProposal {
  id: ProposalId;
  docId?: string;
  slug: string;
  sourceType: DesignSourceType;
  indexLabel: string;
  name: string;
  shortLabel: string;
  tagline: string;
  rationale: string;
  paperSpec: string;
  coverImage: string;
  imageCropInset: {
    x: number;
    y: number;
  };
  artworkScale?: number;
  wideCoverStyle: WideCoverStyle;
  borderStyle: BorderStyle;
  palette: CardPalette;
  defaultCoverKicker: string;
  defaultCoverHeadline: string;
  defaultCoverSubtitle: string;
  collection?: CardCollection;
  defaultElements?: CardElement[];
  promptUsed?: string;
}

export interface CardCustomization {
  bossName: string;
  coverKicker: string;
  coverHeadline: string;
  coverSubtitle: string;
  backStyle: BackCoverStyle;
  backSignatureText: string;
  backSignatureFont: InsideHandwritingFont;
  insideSide1Mode: InsideSideMode;
  insideSide1Greeting: string;
  insideSide1Message: string;
  insideSide1Signoff: string;
  insideSide2Mode: InsideSideMode;
  insideSide2Greeting: string;
  insideSide2Message: string;
  insideSide2Signoff: string;
  insideFont: InsideHandwritingFont;
  printSides: PrintSides;
  duplexFlip: DuplexFlip;
  foldLayout: FoldLayout;
  showFoldGuides: boolean;
  elements?: CardElement[];
}

export function createDefaultCustomization(
  proposal: CardProposal
): CardCustomization {
  return {
    bossName: '',
    coverKicker: proposal.defaultCoverKicker,
    coverHeadline: proposal.defaultCoverHeadline,
    coverSubtitle: proposal.defaultCoverSubtitle,
    backStyle: 'phifa-crest',
    backSignatureText: '',
    backSignatureFont: 'great-vibes',
    insideSide1Mode: 'blank',
    insideSide1Greeting: '',
    insideSide1Message: '',
    insideSide1Signoff: '',
    insideSide2Mode: 'ruled',
    insideSide2Greeting: '',
    insideSide2Message: '',
    insideSide2Signoff: '',
    insideFont: 'caveat',
    printSides: 'single-sided',
    duplexFlip: 'long-edge',
    foldLayout: 'top-fold',
    showFoldGuides: true,
    elements: proposal.defaultElements
      ? sanitizeCardElements(proposal.defaultElements)
      : [],
  };
}

export function isSafeCoverImageSrc(src: string): boolean {
  if (typeof src !== 'string' || !src) return false;
  if (/^\/src\/assets\/images\/[a-zA-Z0-9_\-]+\.(jpg|jpeg|png|webp)$/.test(src)) {
    return true;
  }
  if (/^data:image\/svg\+xml;charset=utf-8,.+$/.test(src)) {
    const lower = src.toLowerCase();
    return (
      !lower.includes('<script') &&
      !lower.includes('javascript:') &&
      !lower.includes('<foreignobject')
    );
  }
  return false;
}

export interface PalettePreset {
  id: string;
  label: string;
  palette: CardPalette;
}

export const CURATED_PALETTES: PalettePreset[] = [
  {
    id: 'champagne-celebration',
    label: 'Champagne Gold',
    palette: {
      ink: '#35261A',
      mutedInk: '#6B5644',
      accent: '#B08234',
      hairline: '#E2D4BC',
      subtleFill: '#F4EDE1',
    },
  },
  {
    id: 'celebration-sky',
    label: 'Sky & Gold',
    palette: {
      ink: '#1E3148',
      mutedInk: '#4F6074',
      accent: '#A9813A',
      hairline: '#D0D9E3',
      subtleFill: '#ECF1F6',
    },
  },
  {
    id: 'antique-gold',
    label: 'Warm Gold & Ink',
    palette: {
      ink: '#1C1917',
      mutedInk: '#57534E',
      accent: '#9A742B',
      hairline: '#D8CEBC',
      subtleFill: '#ECE6DA',
    },
  },
  {
    id: 'champagne-blush',
    label: 'Champagne Rose',
    palette: {
      ink: '#291D21',
      mutedInk: '#625256',
      accent: '#A67346',
      hairline: '#DFD2C5',
      subtleFill: '#EEE6DC',
    },
  },
  {
    id: 'sapphire-gold',
    label: 'Sapphire & Gold',
    palette: {
      ink: '#132038',
      mutedInk: '#4A5568',
      accent: '#9E7832',
      hairline: '#D3D8E0',
      subtleFill: '#E9EDF3',
    },
  },
  {
    id: 'emerald-brass',
    label: 'Emerald & Brass',
    palette: {
      ink: '#132A22',
      mutedInk: '#465B53',
      accent: '#9C7A33',
      hairline: '#CBD6D0',
      subtleFill: '#E6ECE8',
    },
  },
  {
    id: 'plum-copper',
    label: 'Plum & Copper',
    palette: {
      ink: '#2A1829',
      mutedInk: '#5C495B',
      accent: '#A86245',
      hairline: '#DDD0DA',
      subtleFill: '#EFE7ED',
    },
  },
  {
    id: 'crimson-romance',
    label: 'Crimson Romance',
    palette: {
      ink: '#4A1022',
      mutedInk: '#6E3B4B',
      accent: '#9E7436',
      hairline: '#E2C9CE',
      subtleFill: '#F7ECEE',
    },
  },
  {
    id: 'noir-silver',
    label: 'Charcoal & Silver',
    palette: {
      ink: '#18181B',
      mutedInk: '#52525B',
      accent: '#71717A',
      hairline: '#D4D4D8',
      subtleFill: '#F4F4F5',
    },
  },
  {
    id: 'pine-crimson',
    label: 'Pine & Crimson',
    palette: {
      ink: '#183629',
      mutedInk: '#495E54',
      accent: '#A82E36',
      hairline: '#CCD6CE',
      subtleFill: '#EDF1EC',
    },
  },
  {
    id: 'frosted-evergreen',
    label: 'Winter Gold',
    palette: {
      ink: '#1F3A30',
      mutedInk: '#4E625B',
      accent: '#B08636',
      hairline: '#D1D9D3',
      subtleFill: '#F0F3F0',
    },
  },
];

export const AI_DESIGN_PROMPTS: { label: string; prompt: string }[] = [
  {
    label: 'Champagne Balloons & Stars',
    prompt:
      'Floating champagne gold, blush, and ivory watercolor birthday balloons with fine metallic ribbons and sparkling foil stars on pure white cardstock.',
  },
  {
    label: 'Cake, Candles & Florals',
    prompt:
      'Tiered ivory buttercream birthday cake with tall glowing tapered candles, coral roses, and delicate gold confetti flecks on crisp white stationery.',
  },
  {
    label: 'Pastel Confetti & Ribbons',
    prompt:
      'Festive birthday garland arching along the bottom with silk champagne and sky-blue ribbons, garden blooms, and tiny antique gold sparkles.',
  },
  {
    label: 'Wildflower & Gold Sparkle',
    prompt:
      'Bright cheerful meadow wildflowers, eucalyptus sprigs, and dainty twinkling gold birthday stars framing generous white writing space.',
  },
];

export const CARD_PROPOSALS: CardProposal[] = [
  {
    id: 'birthday-balloons-gold',
    slug: 'birthday-balloons-gold',
    sourceType: 'starter',
    indexLabel: '01',
    name: 'Golden Balloons & Confetti',
    shortLabel: '01 · Golden Balloons',
    tagline: 'Festive Watercolor Celebration',
    rationale:
      'Floating champagne gold, warm ivory, blush, and apricot watercolor balloons with delicate gold ribbons and star confetti flecks.',
    paperSpec: '80–100 lb Smooth White Cardstock',
    coverImage: '/src/assets/images/birthday_balloons_gold_1797866369072.jpg',
    imageCropInset: { x: 0.02, y: 0.02 },
    artworkScale: 1.04,
    wideCoverStyle: 'left-split',
    borderStyle: 'double',
    palette: {
      ink: '#35261A',
      mutedInk: '#6B5644',
      accent: '#B08234',
      hairline: '#E2D4BC',
      subtleFill: '#F4EDE1',
    },
    defaultCoverKicker: 'WISHING YOU A WONDERFUL DAY',
    defaultCoverHeadline: 'Happy Birthday',
    defaultCoverSubtitle: 'Here’s to a joyful year ahead',
  },
  {
    id: 'birthday-cake-floral',
    slug: 'birthday-cake-floral',
    sourceType: 'starter',
    indexLabel: '02',
    name: 'Floral Cake & Candles',
    shortLabel: '02 · Floral Cake',
    tagline: 'Buttercream, Candles & Gold',
    rationale:
      'Artisan ivory buttercream birthday cake topped with glowing tapered candles, coral-peach garden roses, and floating gold sparkles.',
    paperSpec: '80 lb Warm Ivory or White Cardstock',
    coverImage: '/src/assets/images/birthday_cake_floral_1797866369082.jpg',
    imageCropInset: { x: 0.02, y: 0.02 },
    artworkScale: 1.04,
    wideCoverStyle: 'left-split',
    borderStyle: 'single',
    palette: {
      ink: '#3B2820',
      mutedInk: '#6E584D',
      accent: '#B57B45',
      hairline: '#E4D6C6',
      subtleFill: '#F6EFE6',
    },
    defaultCoverKicker: 'MAKE A WISH',
    defaultCoverHeadline: 'Happy Birthday',
    defaultCoverSubtitle: 'Celebrating you today and always',
  },
  {
    id: 'birthday-confetti-arch',
    slug: 'birthday-confetti-arch',
    sourceType: 'starter',
    indexLabel: '03',
    name: 'Confetti & Ribbon Arch',
    shortLabel: '03 · Confetti Arch',
    tagline: 'Silk Ribbons & Garden Blooms',
    rationale:
      'A cheerful curving celebration garland of silk champagne and sky-blue ribbons, blush blooms, and gold stars framing your birthday title.',
    paperSpec: '80–100 lb Bright White Matte Cardstock',
    coverImage: '/src/assets/images/birthday_confetti_arch_1797866369108.jpg',
    imageCropInset: { x: 0.02, y: 0.02 },
    artworkScale: 1.04,
    wideCoverStyle: 'bottom-arch',
    borderStyle: 'single',
    palette: {
      ink: '#1E3148',
      mutedInk: '#4F6074',
      accent: '#A9813A',
      hairline: '#D0D9E3',
      subtleFill: '#ECF1F6',
    },
    defaultCoverKicker: 'CHEERS TO YOU',
    defaultCoverHeadline: 'Happy Birthday',
    defaultCoverSubtitle: 'Wishing you happiness and bright moments ahead',
  },
  {
    id: 'magnolia-gold',
    slug: 'magnolia-gold',
    sourceType: 'starter',
    indexLabel: '04',
    name: 'Magnolia & Gold Leaf',
    shortLabel: '04 · Magnolia & Gold',
    tagline: 'Handwritten Botanical Birthday',
    rationale:
      'White magnolia blossoms, olive branches, and antique gold leaf paired with handwritten calligraphy on crisp flat cardstock.',
    paperSpec: '80 lb White or Warm Ivory Cardstock',
    coverImage: '/src/assets/images/card_botanical_magnolia_1796301160828.jpg',
    imageCropInset: { x: 0.09, y: 0.07 },
    artworkScale: 1.22,
    wideCoverStyle: 'left-split',
    borderStyle: 'single',
    palette: {
      ink: '#1C1917',
      mutedInk: '#57534E',
      accent: '#9A742B',
      hairline: '#D8CEBC',
      subtleFill: '#ECE6DA',
    },
    defaultCoverKicker: 'WISHING YOU THE BEST',
    defaultCoverHeadline: 'Happy Birthday',
    defaultCoverSubtitle: 'With warm wishes from all of us',
  },
  {
    id: 'peony-champagne',
    slug: 'peony-champagne',
    sourceType: 'starter',
    indexLabel: '05',
    name: 'Blush Peony & Champagne',
    shortLabel: '05 · Blush Peony',
    tagline: 'Joyful Floral Celebration',
    rationale:
      'Soft blush peonies, eucalyptus sprigs, and champagne-gold confetti flecks framing a handwritten birthday tribute.',
    paperSpec: '80 lb Smooth White or Cream Cardstock',
    coverImage: '/src/assets/images/card_peony_champagne_1796301545655.jpg',
    imageCropInset: { x: 0.075, y: 0.055 },
    artworkScale: 1.18,
    wideCoverStyle: 'left-split',
    borderStyle: 'single',
    palette: {
      ink: '#291D21',
      mutedInk: '#625256',
      accent: '#A67346',
      hairline: '#DFD2C5',
      subtleFill: '#EEE6DC',
    },
    defaultCoverKicker: 'CELEBRATING YOU AT PHIFA',
    defaultCoverHeadline: 'Happy Birthday',
    defaultCoverSubtitle: 'With warm wishes from your team',
  },
  {
    id: 'sapphire-garden',
    slug: 'sapphire-garden',
    sourceType: 'starter',
    indexLabel: '06',
    name: 'Sapphire & Gold Garden',
    shortLabel: '06 · Sapphire & Gold',
    tagline: 'Floral & Gold Sparkle',
    rationale:
      'Royal sapphire delphiniums, ivory garden roses, and fine gold sparkles surrounding a handwritten Happy Birthday.',
    paperSpec: '80–100 lb Bright White Cardstock',
    coverImage: '/src/assets/images/card_sapphire_gold_floral_1796301545639.jpg',
    imageCropInset: { x: 0.02, y: 0.02 },
    artworkScale: 1.04,
    wideCoverStyle: 'bottom-arch',
    borderStyle: 'single',
    palette: {
      ink: '#132038',
      mutedInk: '#4A5568',
      accent: '#9E7832',
      hairline: '#D3D8E0',
      subtleFill: '#E9EDF3',
    },
    defaultCoverKicker: 'A BIRTHDAY TOAST AT PHIFA',
    defaultCoverHeadline: 'Happy Birthday',
    defaultCoverSubtitle: 'With gratitude from the Phifa team',
  },
  {
    id: 'crimson-roses',
    slug: 'crimson-roses',
    sourceType: 'starter',
    indexLabel: '07',
    name: 'Velvet Crimson Roses',
    shortLabel: '07 · Crimson Roses',
    tagline: 'Romantic Botanical Roses',
    rationale:
      'Deep velvet crimson and blush garden roses accented with dark emerald foliage and antique gold leaf sparkles.',
    paperSpec: '80–100 lb Warm White Matte Cardstock',
    coverImage: '/src/assets/images/card_crimson_roses_1796329873609.jpg',
    imageCropInset: { x: 0.02, y: 0.02 },
    artworkScale: 1.06,
    wideCoverStyle: 'left-split',
    borderStyle: 'double',
    palette: {
      ink: '#4A1022',
      mutedInk: '#6E3B4B',
      accent: '#9E7436',
      hairline: '#E2C9CE',
      subtleFill: '#F7ECEE',
    },
    defaultCoverKicker: 'WITH LOVE & ADMIRATION',
    defaultCoverHeadline: 'Happy Birthday',
    defaultCoverSubtitle: 'Wishing you a deeply cherished year ahead',
  },
  {
    id: 'romantic-rose-arch',
    slug: 'romantic-rose-arch',
    sourceType: 'starter',
    indexLabel: '08',
    name: 'Romantic Rose Cascade',
    shortLabel: '08 · Rose Cascade',
    tagline: 'Dusty Rose & Champagne Gold',
    rationale:
      'Lush English cabbage roses in dusty rose, berry wine, and warm ivory cascading beneath flowing birthday calligraphy.',
    paperSpec: '80 lb Ivory Cotton or Smooth White Cardstock',
    coverImage: '/src/assets/images/card_romantic_rose_arch_1796329873891.jpg',
    imageCropInset: { x: 0.02, y: 0.02 },
    artworkScale: 1.04,
    wideCoverStyle: 'bottom-arch',
    borderStyle: 'double',
    palette: {
      ink: '#421628',
      mutedInk: '#6B4854',
      accent: '#A47842',
      hairline: '#E1CFD3',
      subtleFill: '#F5ECEE',
    },
    defaultCoverKicker: 'CELEBRATING YOU',
    defaultCoverHeadline: 'Happy Birthday',
    defaultCoverSubtitle: 'With heartfelt wishes and endless warmth',
    collection: 'floral',
  },
  {
    id: 'xmas-pine-gold',
    slug: 'xmas-pine-gold',
    sourceType: 'starter',
    collection: 'christmas',
    indexLabel: '09',
    name: 'Classic Pine & Holly',
    shortLabel: '09 · Pine & Holly',
    tagline: 'Evergreen, Berries & Gold',
    rationale:
      'Watercolor spruce boughs, crimson winter holly berries, pinecones, and antique gold stars with editable holiday accents.',
    paperSpec: '80–100 lb Warm White Matte Cardstock',
    coverImage: '/src/assets/images/xmas_pine_gold_1798043276512.jpg',
    imageCropInset: { x: 0.02, y: 0.02 },
    artworkScale: 1.04,
    wideCoverStyle: 'left-split',
    borderStyle: 'double',
    palette: {
      ink: '#183629',
      mutedInk: '#495E54',
      accent: '#A82E36',
      hairline: '#CCD6CE',
      subtleFill: '#EDF1EC',
    },
    defaultCoverKicker: 'SEASON’S GREETINGS',
    defaultCoverHeadline: 'Merry Christmas',
    defaultCoverSubtitle: 'Wishing you peace, warmth, and joy all season long',
    defaultElements: [
      {
        id: 'xmas-seed-star-1',
        panel: 'front',
        kind: 'decoration',
        x: 88,
        y: 20,
        width: 8,
        height: 12,
        rotation: 0,
        opacity: 0.9,
        zIndex: 12,
        locked: false,
        aspectRatio: 1,
        decorationId: 'xmas-star',
        color: '#B8892D',
        secondaryColor: '#E7CFA0',
      },
      {
        id: 'xmas-seed-holly-back',
        panel: 'back',
        kind: 'decoration',
        x: 50,
        y: 22,
        width: 11,
        height: 12,
        rotation: 0,
        opacity: 0.85,
        zIndex: 12,
        locked: false,
        aspectRatio: 1.35,
        decorationId: 'xmas-holly',
        color: '#24523A',
        secondaryColor: '#B82E35',
      },
    ],
  },
  {
    id: 'xmas-holly-arch',
    slug: 'xmas-holly-arch',
    sourceType: 'starter',
    collection: 'christmas',
    indexLabel: '10',
    name: 'Holiday Garland Arch',
    shortLabel: '10 · Holiday Arch',
    tagline: 'Cedar, Silk Ribbon & Snowflakes',
    rationale:
      'Festive cedar and pine garland arch with satin antique gold bows, winter hellebores, and customizable snowflake overlays.',
    paperSpec: '80–100 lb Smooth Ivory Cardstock',
    coverImage: '/src/assets/images/xmas_holly_arch_1798043276747.jpg',
    imageCropInset: { x: 0.02, y: 0.02 },
    artworkScale: 1.04,
    wideCoverStyle: 'bottom-arch',
    borderStyle: 'double',
    palette: {
      ink: '#1F3A30',
      mutedInk: '#4E625B',
      accent: '#B08636',
      hairline: '#D1D9D3',
      subtleFill: '#F0F3F0',
    },
    defaultCoverKicker: 'WARM HOLIDAY WISHES',
    defaultCoverHeadline: 'Merry Christmas',
    defaultCoverSubtitle: 'May your days be merry, bright, and joyful',
    defaultElements: [
      {
        id: 'xmas-seed-flake-l',
        panel: 'front',
        kind: 'decoration',
        x: 15,
        y: 24,
        width: 7.5,
        height: 11.5,
        rotation: 12,
        opacity: 0.72,
        zIndex: 12,
        locked: false,
        aspectRatio: 1,
        decorationId: 'xmas-snowflake',
        color: '#6F8FA8',
        secondaryColor: '#B08636',
      },
      {
        id: 'xmas-seed-flake-r',
        panel: 'front',
        kind: 'decoration',
        x: 85,
        y: 24,
        width: 7.5,
        height: 11.5,
        rotation: -12,
        opacity: 0.72,
        zIndex: 13,
        locked: false,
        aspectRatio: 1,
        decorationId: 'xmas-snowflake',
        color: '#6F8FA8',
        secondaryColor: '#B08636',
      },
    ],
  },
  {
    id: 'xmas-winter-tree',
    slug: 'xmas-winter-tree',
    sourceType: 'starter',
    collection: 'christmas',
    indexLabel: '11',
    name: 'Snowy Evergreen Tree',
    shortLabel: '11 · Snowy Tree',
    tagline: 'Minimalist Winter Watercolor',
    rationale:
      'A serene snow-dusted spruce adorned with champagne baubles on crisp white cardstock—ready for your logo and holiday note.',
    paperSpec: '80 lb Smooth White or Cotton Cardstock',
    coverImage: '/src/assets/images/xmas_winter_tree_1798043278929.jpg',
    imageCropInset: { x: 0.02, y: 0.02 },
    artworkScale: 1.04,
    wideCoverStyle: 'left-split',
    borderStyle: 'single',
    palette: {
      ink: '#1F3A30',
      mutedInk: '#54665F',
      accent: '#B08636',
      hairline: '#D6DDD7',
      subtleFill: '#F2F5F2',
    },
    defaultCoverKicker: 'JOY TO THE WORLD',
    defaultCoverHeadline: 'Merry Christmas',
    defaultCoverSubtitle: 'With warmest wishes for the holidays and New Year',
    defaultElements: [
      {
        id: 'xmas-seed-bow-back',
        panel: 'back',
        kind: 'decoration',
        x: 50,
        y: 20,
        width: 10,
        height: 12,
        rotation: 0,
        opacity: 0.9,
        zIndex: 12,
        locked: false,
        aspectRatio: 1.25,
        decorationId: 'xmas-bow',
        color: '#9E2A32',
        secondaryColor: '#C8A04A',
      },
    ],
  },
];
