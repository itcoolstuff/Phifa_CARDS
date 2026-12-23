export type PanelKey = 'front' | 'back' | 'insideTopOrLeft' | 'insideMain';
export type ElementKind = 'text' | 'logo' | 'decoration';
export type ElementTextAlign = 'left' | 'center' | 'right';
export type ElementFontWeight = 400 | 500 | 600 | 700;

export type CardElementFont =
  | 'great-vibes'
  | 'dancing'
  | 'caveat'
  | 'playfair'
  | 'lora'
  | 'jakarta';

export interface CardElement {
  id: string;
  panel: PanelKey;
  kind: ElementKind;
  /** Horizontal center position as % of panel width (0..100). */
  x: number;
  /** Vertical center position as % of panel height (0..100). */
  y: number;
  /** Element width as % of panel width (3..100). */
  width: number;
  /** Element height as % of panel height (2..100). Used for layout/hit bounds; logos & decorations preserve aspectRatio. */
  height: number;
  /** Rotation in degrees (-180..180). */
  rotation: number;
  /** Opacity (0.05..1). */
  opacity: number;
  /** Layer stacking order (0..1000). */
  zIndex: number;
  /** Prevents accidental dragging/resizing/rotating/deletion. */
  locked: boolean;
  /** Natural width / height ratio for proportional scaling (logos & decorations). */
  aspectRatio?: number;
  /** Optional group ID shared by grouped elements for synchronized selection and movement. */
  groupId?: string;
  /** Text properties (kind === 'text'). Supports reusable placeholders like {{name}} and {{message}}. */
  text?: string;
  font?: CardElementFont;
  /** Font size in 300-DPI logical pixels (converted to cqw in preview for 1:1 parity). */
  fontSize?: number;
  color?: string;
  align?: ElementTextAlign;
  fontWeight?: ElementFontWeight;
  /** Optional letter spacing in 300-DPI logical pixels (-4..28). */
  letterSpacing?: number;
  /** Optional italic toggle for text elements. */
  italic?: boolean;
  /** Optional uppercase transform for text elements. */
  textTransform?: 'none' | 'uppercase';
  /** Optional subtle editorial drop shadow for text readability. */
  textShadow?: boolean;
  /** Logo properties (kind === 'logo'). References Personal Logo Library assetId (never raw base64 in Firestore). */
  assetId?: string;
  assetName?: string;
  /** Decoration properties (kind === 'decoration'). */
  decorationId?: string;
  secondaryColor?: string;
}

export const MAX_ELEMENTS_PER_CARD = 40;

export const ELEMENT_FONT_OPTIONS: {
  id: CardElementFont;
  label: string;
  cssFamily: string;
  canvasFamily: string;
  defaultWeight: ElementFontWeight;
  supportsWeights: boolean;
}[] = [
  {
    id: 'great-vibes',
    label: 'Calligraphy',
    cssFamily: '"Great Vibes", cursive',
    canvasFamily: '"Great Vibes", cursive',
    defaultWeight: 400,
    supportsWeights: false,
  },
  {
    id: 'dancing',
    label: 'Cursive',
    cssFamily: '"Dancing Script", cursive',
    canvasFamily: '"Dancing Script", cursive',
    defaultWeight: 500,
    supportsWeights: true,
  },
  {
    id: 'caveat',
    label: 'Natural Pen',
    cssFamily: '"Caveat", cursive',
    canvasFamily: '"Caveat", cursive',
    defaultWeight: 500,
    supportsWeights: true,
  },
  {
    id: 'playfair',
    label: 'Editorial Serif',
    cssFamily: '"Playfair Display", Georgia, serif',
    canvasFamily: '"Playfair Display", Georgia, serif',
    defaultWeight: 600,
    supportsWeights: true,
  },
  {
    id: 'lora',
    label: 'Classic Serif',
    cssFamily: '"Lora", Georgia, serif',
    canvasFamily: '"Lora", Georgia, serif',
    defaultWeight: 400,
    supportsWeights: true,
  },
  {
    id: 'jakarta',
    label: 'Modern Sans',
    cssFamily: '"Plus Jakarta Sans", sans-serif',
    canvasFamily: '"Plus Jakarta Sans", sans-serif',
    defaultWeight: 600,
    supportsWeights: true,
  },
];

export function getElementFontSpec(font: CardElementFont | undefined) {
  return (
    ELEMENT_FONT_OPTIONS.find((f) => f.id === font) ?? ELEMENT_FONT_OPTIONS[3]
  );
}

export function getPanelDimensionsIn(isWide: boolean): {
  widthIn: number;
  heightIn: number;
} {
  return isWide ? { widthIn: 8.5, heightIn: 5.5 } : { widthIn: 5.5, heightIn: 8.5 };
}

/**
 * Computes element height in % of panel height from width % and natural aspect ratio
 * so logos and decorations always maintain exact proportions on both Portrait and Landscape panels.
 */
export function computeProportionalHeightPct(
  widthPct: number,
  aspectRatio: number,
  isWide: boolean
): number {
  const { widthIn, heightIn } = getPanelDimensionsIn(isWide);
  const safeRatio = Math.max(0.15, Math.min(8, aspectRatio || 1));
  const rawH = (widthPct * (widthIn / heightIn)) / safeRatio;
  return clampNumber(rawH, 2, 100);
}

export function clampNumber(value: unknown, min: number, max: number, fallback = min): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, Number(n.toFixed(2))));
}

function safeHex(value: unknown, fallback: string): string {
  if (typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return fallback;
}

function safeElementId(value: unknown): string {
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48);
    if (cleaned) return cleaned;
  }
  return makeElementId('el');
}

export function makeElementId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.slice(0, 48);
}

export function getNextZIndex(elements: CardElement[], panel: PanelKey): number {
  let maxZ = 10;
  for (const el of elements) {
    if (el.panel === panel && el.zIndex > maxZ) {
      maxZ = el.zIndex;
    }
  }
  return Math.min(999, maxZ + 1);
}

export function createTextElement(
  panel: PanelKey,
  elements: CardElement[],
  overrides?: Partial<CardElement>
): CardElement {
  return {
    id: makeElementId('txt'),
    panel,
    kind: 'text',
    x: 50,
    y: 50,
    width: 48,
    height: 12,
    rotation: 0,
    opacity: 1,
    zIndex: getNextZIndex(elements, panel),
    locked: false,
    text: 'Your Text Here',
    font: 'playfair',
    fontSize: 78,
    color: '#1C1917',
    align: 'center',
    fontWeight: 600,
    ...overrides,
  };
}

export function createLogoElement(
  panel: PanelKey,
  elements: CardElement[],
  asset: { id: string; name: string; aspectRatio: number },
  isWide: boolean,
  overrides?: Partial<CardElement>
): CardElement {
  const baseWidth = isWide ? 18 : 26;
  const aspectRatio = Math.max(0.15, Math.min(8, asset.aspectRatio || 1));
  const widthPct = overrides?.width ?? baseWidth;
  const heightPct = computeProportionalHeightPct(widthPct, aspectRatio, isWide);
  return {
    id: makeElementId('logo'),
    panel,
    kind: 'logo',
    x: 50,
    y: panel === 'back' ? 80 : 22,
    width: widthPct,
    height: heightPct,
    rotation: 0,
    opacity: 1,
    zIndex: getNextZIndex(elements, panel),
    locked: false,
    aspectRatio,
    assetId: asset.id.slice(0, 96),
    assetName: asset.name.slice(0, 80),
    ...overrides,
  };
}

export function createDecorationElement(
  panel: PanelKey,
  elements: CardElement[],
  decorationId: string,
  primaryColor: string,
  secondaryColor: string,
  aspectRatio: number,
  isWide: boolean,
  overrides?: Partial<CardElement>
): CardElement {
  const baseWidth = isWide ? 13 : 19;
  const widthPct = overrides?.width ?? baseWidth;
  const heightPct = computeProportionalHeightPct(widthPct, aspectRatio, isWide);
  return {
    id: makeElementId('dec'),
    panel,
    kind: 'decoration',
    x: 50,
    y: 50,
    width: widthPct,
    height: heightPct,
    rotation: 0,
    opacity: 1,
    zIndex: getNextZIndex(elements, panel),
    locked: false,
    aspectRatio,
    decorationId,
    color: safeHex(primaryColor, '#1D4A35'),
    secondaryColor: safeHex(secondaryColor, '#B8333A'),
    ...overrides,
  };
}

export function duplicateCardElement(
  source: CardElement,
  elements: CardElement[]
): CardElement {
  return {
    ...source,
    id: makeElementId(
      source.kind === 'text' ? 'txt' : source.kind === 'logo' ? 'logo' : 'dec'
    ),
    x: clampNumber(source.x + 4, 4, 96),
    y: clampNumber(source.y + 4, 4, 96),
    zIndex: getNextZIndex(elements, source.panel),
    locked: false,
  };
}

const VALID_PANELS: PanelKey[] = ['front', 'back', 'insideTopOrLeft', 'insideMain'];
const VALID_KINDS: ElementKind[] = ['text', 'logo', 'decoration'];
const VALID_FONTS: CardElementFont[] = [
  'great-vibes',
  'dancing',
  'caveat',
  'playfair',
  'lora',
  'jakarta',
];
const VALID_ALIGNS: ElementTextAlign[] = ['left', 'center', 'right'];
const VALID_WEIGHTS: ElementFontWeight[] = [400, 500, 600, 700];

export function sanitizeCardElements(raw: unknown): CardElement[] {
  if (!Array.isArray(raw)) return [];
  const result: CardElement[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    if (result.length >= MAX_ELEMENTS_PER_CARD) break;
    const obj = item as Record<string, unknown>;

    const panel = VALID_PANELS.includes(obj.panel as PanelKey)
      ? (obj.panel as PanelKey)
      : 'front';
    const kind = VALID_KINDS.includes(obj.kind as ElementKind)
      ? (obj.kind as ElementKind)
      : null;
    if (!kind) continue;

    const clean: CardElement = {
      id: safeElementId(obj.id),
      panel,
      kind,
      x: clampNumber(obj.x, 0, 100, 50),
      y: clampNumber(obj.y, 0, 100, 50),
      width: clampNumber(obj.width, 3, 100, 24),
      height: clampNumber(obj.height, 2, 100, 12),
      rotation: clampNumber(obj.rotation, -180, 180, 0),
      opacity: clampNumber(obj.opacity, 0.05, 1, 1),
      zIndex: Math.round(clampNumber(obj.zIndex, 0, 1000, result.length + 1)),
      locked: Boolean(obj.locked),
    };

    if (typeof obj.aspectRatio === 'number' && Number.isFinite(obj.aspectRatio)) {
      clean.aspectRatio = clampNumber(obj.aspectRatio, 0.15, 8, 1);
    }
    if (typeof obj.groupId === 'string') {
      const cleanedGroup = obj.groupId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48);
      if (cleanedGroup) clean.groupId = cleanedGroup;
    }

    if (kind === 'text') {
      clean.text =
        typeof obj.text === 'string' ? obj.text.slice(0, 600) : 'Your Text';
      clean.font = VALID_FONTS.includes(obj.font as CardElementFont)
        ? (obj.font as CardElementFont)
        : 'playfair';
      clean.fontSize = Math.round(clampNumber(obj.fontSize, 22, 260, 78));
      clean.color = safeHex(obj.color, '#1C1917');
      clean.align = VALID_ALIGNS.includes(obj.align as ElementTextAlign)
        ? (obj.align as ElementTextAlign)
        : 'center';
      clean.fontWeight = VALID_WEIGHTS.includes(
        obj.fontWeight as ElementFontWeight
      )
        ? (obj.fontWeight as ElementFontWeight)
        : 500;
      if (typeof obj.letterSpacing === 'number' && Number.isFinite(obj.letterSpacing)) {
        clean.letterSpacing = clampNumber(obj.letterSpacing, -4, 28, 0);
      }
      if (obj.italic === true) {
        clean.italic = true;
      }
      if (obj.textTransform === 'uppercase') {
        clean.textTransform = 'uppercase';
      }
      if (obj.textShadow === true) {
        clean.textShadow = true;
      }
    } else if (kind === 'logo') {
      const assetId =
        typeof obj.assetId === 'string'
          ? obj.assetId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 96)
          : '';
      if (!assetId) continue;
      clean.assetId = assetId;
      if (typeof obj.assetName === 'string') {
        clean.assetName = obj.assetName.slice(0, 80);
      }
    } else if (kind === 'decoration') {
      const decId =
        typeof obj.decorationId === 'string'
          ? obj.decorationId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48)
          : '';
      if (!decId) continue;
      clean.decorationId = decId;
      clean.color = safeHex(obj.color, '#1D4A35');
      clean.secondaryColor = safeHex(obj.secondaryColor, '#B8333A');
    }

    result.push(clean);
  }

  return result;
}
