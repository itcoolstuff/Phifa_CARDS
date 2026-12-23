const ALLOWED_SVG_TAGS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'title',
  'desc',
  'use',
]);

const ALLOWED_SVG_ATTRS = new Set([
  'xmlns',
  'viewbox',
  'width',
  'height',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'd',
  'points',
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'opacity',
  'transform',
  'id',
  'clip-path',
  'clip-rule',
  'mask',
  'offset',
  'stop-color',
  'stop-opacity',
  'gradientunits',
  'gradienttransform',
  'spreadmethod',
  'preserveaspectratio',
  'href',
  'xlink:href',
  'fx',
  'fy',
]);

const UNSAFE_VALUE_RE = /(javascript:|vbscript:|data:|expression\s*\(|@import)/i;
const EXTERNAL_URL_RE = /url\s*\(\s*['"]?(?!#)/i;

function isSafeAttrValue(attrName: string, value: string): boolean {
  const lowerAttr = attrName.toLowerCase();
  const trimmed = value.trim();
  if (lowerAttr.startsWith('on')) return false;
  if (UNSAFE_VALUE_RE.test(trimmed)) return false;

  if (lowerAttr === 'href' || lowerAttr === 'xlink:href') {
    return trimmed.startsWith('#') && /^#[a-zA-Z0-9_\-:]+$/.test(trimmed);
  }
  if (EXTERNAL_URL_RE.test(trimmed)) {
    return false;
  }
  return true;
}

function sanitizeNode(node: Element) {
  const children = Array.from(node.children);
  for (const child of children) {
    const tag = child.tagName.toLowerCase();
    if (!ALLOWED_SVG_TAGS.has(tag)) {
      child.remove();
      continue;
    }

    const attrs = Array.from(child.attributes);
    for (const attr of attrs) {
      const nameLower = attr.name.toLowerCase();
      if (!ALLOWED_SVG_ATTRS.has(nameLower) || !isSafeAttrValue(nameLower, attr.value)) {
        child.removeAttribute(attr.name);
      }
    }

    sanitizeNode(child);
  }
}

export interface SanitizedSvgResult {
  dataUrl: string;
  width: number;
  height: number;
  aspectRatio: number;
}

/**
 * Strictly parses, allowlist-sanitizes, and re-serializes an uploaded SVG file.
 * Strips scripts, foreignObject, embedded images, styles, event handlers, and external URLs.
 */
export function sanitizeUploadedSvg(rawSvg: string): SanitizedSvgResult {
  if (typeof rawSvg !== 'string' || !rawSvg.trim()) {
    throw new Error('The SVG file is empty.');
  }
  if (rawSvg.length > 1_500_000) {
    throw new Error('SVG file is too large (max 1.5 MB).');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid SVG markup. Please upload a clean vector SVG.');
  }

  const root = doc.documentElement;
  if (!root || root.tagName.toLowerCase() !== 'svg') {
    throw new Error('Uploaded file does not have a valid <svg> root element.');
  }

  // Sanitize root attributes
  for (const attr of Array.from(root.attributes)) {
    const nameLower = attr.name.toLowerCase();
    if (!ALLOWED_SVG_ATTRS.has(nameLower) || !isSafeAttrValue(nameLower, attr.value)) {
      root.removeAttribute(attr.name);
    }
  }

  sanitizeNode(root);

  // Determine natural dimensions / aspect ratio
  let width = 300;
  let height = 300;
  const viewBox = root.getAttribute('viewBox');
  if (viewBox) {
    const parts = viewBox
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      width = parts[2];
      height = parts[3];
    }
  } else {
    const attrW = parseFloat(root.getAttribute('width') || '');
    const attrH = parseFloat(root.getAttribute('height') || '');
    if (Number.isFinite(attrW) && attrW > 0 && Number.isFinite(attrH) && attrH > 0) {
      width = attrW;
      height = attrH;
      root.setAttribute('viewBox', `0 0 ${width} ${height}`);
    } else {
      root.setAttribute('viewBox', '0 0 300 300');
    }
  }

  root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  // Ensure crisp explicit dimensions for HTMLImageElement / Canvas drawImage
  root.setAttribute('width', String(Math.max(1, Math.round(width))));
  root.setAttribute('height', String(Math.max(1, Math.round(height))));

  const serializer = new XMLSerializer();
  const cleanSvg = serializer.serializeToString(root);
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cleanSvg)}`;

  const aspectRatio = Math.max(0.15, Math.min(8, width / height));
  return { dataUrl, width, height, aspectRatio };
}
