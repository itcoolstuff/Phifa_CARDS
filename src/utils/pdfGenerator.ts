import { jsPDF } from 'jspdf';
import {
  isSafeCoverImageSrc,
  type BorderStyle,
  type CardCustomization,
  type CardProposal,
} from '../data/cardProposals';
import {
  getElementFontSpec,
  type CardElement,
  type PanelKey,
} from '../data/cardElements';
import { renderLibraryDecorationDataUrl as renderDecorationDataUrl } from '../data/decorationsLibrary';
import { resolveAssetById } from '../services/assetStore';
import {
  computeInsideSpreadPlan,
  getCanvasHandwritingFont,
  getInsideFontSpec,
  PRINT_DPI,
  SAFE_MARGIN_IN,
  type InsidePagePlan,
} from './insideLayout';

const DPI = PRINT_DPI;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!isSafeCoverImageSrc(src)) {
      reject(new Error('Invalid cover artwork source.'));
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function loadRawDataImage(dataUrl: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export interface PdfExportResult {
  missingLogos: string[];
}

type ElementImageMap = Map<string, HTMLImageElement>;

async function preloadElementImages(
  elements: CardElement[]
): Promise<{ images: ElementImageMap; missingLogos: string[] }> {
  const images: ElementImageMap = new Map();
  const missingLogos: string[] = [];
  await Promise.all(
    elements.map(async (el) => {
      if (el.kind === 'logo' && el.assetId) {
        const asset = await resolveAssetById(el.assetId);
        if (asset?.dataUrl) {
          const img = await loadRawDataImage(asset.dataUrl);
          if (img) {
            images.set(el.id, img);
            return;
          }
        }
        missingLogos.push(el.assetName || el.assetId);
      } else if (el.kind === 'decoration' && el.decorationId) {
        const dataUrl = renderDecorationDataUrl(
          el.decorationId,
          el.color,
          el.secondaryColor
        );
        if (dataUrl) {
          const img = await loadRawDataImage(dataUrl);
          if (img) images.set(el.id, img);
        }
      }
    })
  );
  return { images, missingLogos };
}

function splitLongToken(
  ctx: CanvasRenderingContext2D,
  token: string,
  maxWidth: number
): string[] {
  if (ctx.measureText(token).width <= maxWidth || token.length <= 1) {
    return [token];
  }
  const chunks: string[] = [];
  let part = '';
  for (const ch of Array.from(token)) {
    const next = part + ch;
    if (ctx.measureText(next).width <= maxWidth || !part) {
      part = next;
    } else {
      chunks.push(part);
      part = ch;
    }
  }
  if (part) chunks.push(part);
  return chunks;
}

function wrapElementTextLines(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number
): string[] {
  const paragraphs = rawText.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        const pieces = splitLongToken(ctx, word, maxWidth);
        for (let i = 0; i < pieces.length - 1; i++) {
          lines.push(pieces[i]);
        }
        current = pieces[pieces.length - 1] ?? '';
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawPanelElements(
  ctx: CanvasRenderingContext2D,
  elements: CardElement[],
  panel: PanelKey,
  panelW: number,
  panelH: number,
  images: ElementImageMap
) {
  const items = elements
    .filter((el) => el.panel === panel)
    .slice()
    .sort((a, b) => a.zIndex - b.zIndex);
  if (items.length === 0) return;

  for (const el of items) {
    const cx = (el.x / 100) * panelW;
    const cy = (el.y / 100) * panelH;
    const drawW = (el.width / 100) * panelW;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);
    ctx.globalAlpha = Math.max(0.05, Math.min(1, el.opacity));

    if (el.kind === 'text') {
      const fontSpec = getElementFontSpec(el.font);
      const fontSizePx = el.fontSize ?? 78;
      const weight = el.fontWeight ?? fontSpec.defaultWeight;
      const fontStylePrefix = el.italic ? 'italic ' : '';
      ctx.font = `${fontStylePrefix}${weight} ${fontSizePx}px ${fontSpec.canvasFamily}`;
      ctx.fillStyle = el.color ?? '#1C1917';
      ctx.textBaseline = 'top';
      const align = el.align ?? 'center';
      ctx.textAlign = align;
      const rawContent = el.text || 'Your Text';
      const displayText =
        el.textTransform === 'uppercase'
          ? rawContent.toUpperCase()
          : rawContent;
      const letterSpacing = el.letterSpacing ?? 0;

      if (el.textShadow) {
        ctx.shadowColor = 'rgba(28, 25, 23, 0.22)';
        ctx.shadowBlur = Math.max(4, Math.round(fontSizePx * 0.14));
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = Math.max(2, Math.round(fontSizePx * 0.04));
      }

      const lines = wrapElementTextLines(ctx, displayText, drawW);
      const lineH = fontSizePx * 1.24;
      const totalH = lines.length * lineH;
      let y = -totalH / 2;
      const anchorX =
        align === 'left' ? -drawW / 2 : align === 'right' ? drawW / 2 : 0;

      for (const line of lines) {
        if (Math.abs(letterSpacing) > 0.1) {
          const chars = Array.from(line);
          const widths = chars.map((c) => ctx.measureText(c).width);
          const lineW =
            widths.reduce((acc, cw) => acc + cw, 0) +
            Math.max(0, chars.length - 1) * letterSpacing;
          let cursorX =
            align === 'left'
              ? anchorX
              : align === 'right'
                ? anchorX - lineW
                : anchorX - lineW / 2;
          ctx.textAlign = 'left';
          for (let i = 0; i < chars.length; i++) {
            ctx.fillText(chars[i], cursorX, y);
            cursorX += widths[i] + letterSpacing;
          }
          ctx.textAlign = align;
        } else {
          ctx.fillText(line, anchorX, y);
        }
        y += lineH;
      }
    } else {
      const img = images.get(el.id);
      if (img) {
        const naturalRatio =
          img.naturalWidth > 0 && img.naturalHeight > 0
            ? img.naturalWidth / img.naturalHeight
            : 1;
        const boxRatio = Math.max(
          0.15,
          Math.min(8, el.aspectRatio ?? naturalRatio)
        );
        const boxH = drawW / boxRatio;
        // Match CSS object-fit: contain so images are never stretched
        let renderW = drawW;
        let renderH = boxH;
        if (naturalRatio > boxRatio) {
          renderH = drawW / naturalRatio;
        } else if (naturalRatio < boxRatio) {
          renderW = boxH * naturalRatio;
        }
        ctx.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH);
      }
    }

    ctx.restore();
  }
}

function strokePanelFrame(
  ctx: CanvasRenderingContext2D,
  borderStyle: BorderStyle | undefined,
  hairlineColor: string,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (borderStyle === 'none') return;
  ctx.strokeStyle = hairlineColor;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(x, y, w, h);
  if (borderStyle === 'double') {
    const gap = 16;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + gap, y + gap, w - gap * 2, h - gap * 2);
  }
}

function wrapCoverText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.trim().split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  letterSpacingPx: number
) {
  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) +
    Math.max(0, chars.length - 1) * letterSpacingPx;

  let cursorX = centerX - totalWidth / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacingPx;
  }
  ctx.textAlign = prevAlign;
}

function drawCroppedCoverImage(
  ctx: CanvasRenderingContext2D,
  coverImg: HTMLImageElement,
  cropX: number,
  cropY: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alignBottom = true,
  artworkScale = 1
) {
  const natW = coverImg.naturalWidth || 1200;
  const natH = coverImg.naturalHeight || 1600;
  const sx = natW * cropX;
  const sy = natH * cropY;
  const sw = natW * (1 - cropX * 2);
  const sh = natH * (1 - cropY * 2);

  const targetRatio = dw / dh;
  const srcRatio = sw / sh;
  let drawSx = sx;
  let drawSy = sy;
  let drawSw = sw;
  let drawSh = sh;
  if (srcRatio > targetRatio) {
    drawSw = sh * targetRatio;
    drawSx = sx + (sw - drawSw) / 2;
  } else {
    drawSh = sw / targetRatio;
    drawSy = alignBottom ? sy + (sh - drawSh) : sy + (sh - drawSh) / 2;
  }

  const baseScale = 1 / (1 - cropX * 2);
  const extraZoom = Math.max(1, artworkScale / Math.max(1, baseScale));
  if (extraZoom > 1.01) {
    const zoomedW = drawSw / extraZoom;
    const zoomedH = drawSh / extraZoom;
    drawSx += (drawSw - zoomedW) / 2;
    drawSy += alignBottom ? drawSh - zoomedH : (drawSh - zoomedH) / 2;
    drawSw = zoomedW;
    drawSh = zoomedH;
  }

  ctx.save();
  ctx.filter = 'brightness(1.03) contrast(1.03)';
  ctx.drawImage(coverImg, drawSx, drawSy, drawSw, drawSh, dx, dy, dw, dh);
  ctx.restore();
}

function renderFrontPanelCanvas(
  proposal: CardProposal,
  custom: CardCustomization,
  coverImg: HTMLImageElement,
  widthIn: number,
  heightIn: number,
  rotate180 = false,
  elementImages: ElementImageMap = new Map()
): HTMLCanvasElement {
  const w = Math.round(widthIn * DPI);
  const h = Math.round(heightIn * DPI);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isWide = widthIn > heightIn;
  const hasFrontTextElements =
    !custom.coverHeadline.trim() &&
    !custom.coverKicker.trim() &&
    !custom.coverSubtitle.trim() &&
    (custom.elements ?? []).some((el) => el.panel === 'front' && el.kind === 'text');
  const m = Math.round(SAFE_MARGIN_IN * DPI);
  const innerX = m;
  const innerY = m;
  const innerW = w - m * 2;
  const innerH = h - m * 2;

  ctx.save();
  if (rotate180) {
    ctx.translate(w, h);
    ctx.rotate(Math.PI);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(innerX, innerY, innerW, innerH);
  ctx.clip();

  if (isWide) {
    if (proposal.wideCoverStyle === 'left-split') {
      const artW = innerW * 0.49;
      drawCroppedCoverImage(
        ctx,
        coverImg,
        proposal.imageCropInset.x,
        proposal.imageCropInset.y,
        innerX,
        innerY,
        artW,
        innerH,
        true,
        proposal.artworkScale
      );

      const hGrad = ctx.createLinearGradient(
        innerX + artW * 0.58,
        0,
        innerX + artW,
        0
      );
      hGrad.addColorStop(0, 'rgba(255,255,255,0)');
      hGrad.addColorStop(0.55, 'rgba(255,255,255,0.85)');
      hGrad.addColorStop(1, '#FFFFFF');
      ctx.fillStyle = hGrad;
      ctx.fillRect(innerX + artW * 0.56, innerY, artW * 0.46, innerH);

      const lGrad = ctx.createLinearGradient(innerX, 0, innerX + artW * 0.1, 0);
      lGrad.addColorStop(0, '#FFFFFF');
      lGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lGrad;
      ctx.fillRect(innerX, innerY, artW * 0.1, innerH);

      const tGrad = ctx.createLinearGradient(0, innerY, 0, innerY + innerH * 0.28);
      tGrad.addColorStop(0, '#FFFFFF');
      tGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = tGrad;
      ctx.fillRect(innerX, innerY, artW, innerH * 0.28);

      const bGrad = ctx.createLinearGradient(
        0,
        innerY + innerH,
        0,
        innerY + innerH * 0.92
      );
      bGrad.addColorStop(0, '#FFFFFF');
      bGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(innerX, innerY + innerH * 0.92, artW, innerH * 0.08);

      if (!hasFrontTextElements) {
      const textCenterX = innerX + innerW * 0.715;
      const textMaxW = innerW * 0.46;
      ctx.textBaseline = 'top';

      const kickerSize = 28;
      const headlineSize = 188;
      const bossSize = 58;
      const subSize = 34;

      const headlineText = custom.coverHeadline.trim() || 'Happy Birthday';
      ctx.font = `400 ${headlineSize}px "Great Vibes", cursive`;
      const headlineLines = wrapCoverText(ctx, headlineText, textMaxW);

      ctx.font = `400 ${subSize}px "Lora", Georgia, serif`;
      const subLines = wrapCoverText(ctx, custom.coverSubtitle, textMaxW * 0.92);

      const hasBoss = Boolean(custom.bossName.trim());
      const blockH =
        kickerSize +
        20 +
        headlineLines.length * headlineSize * 1.05 +
        (hasBoss ? bossSize * 1.2 : 0) +
        58 +
        subLines.length * subSize * 1.42;

      let y = innerY + (innerH - blockH) / 2;

      ctx.fillStyle = proposal.palette.accent;
      ctx.font = `600 ${kickerSize}px "Plus Jakarta Sans", sans-serif`;
      drawTrackedText(
        ctx,
        (custom.coverKicker || 'WISHING YOU A WONDERFUL DAY').toUpperCase(),
        textCenterX,
        y,
        7
      );
      y += kickerSize + 20;

      ctx.fillStyle = proposal.palette.ink;
      ctx.textAlign = 'center';
      ctx.font = `400 ${headlineSize}px "Great Vibes", cursive`;
      for (const line of headlineLines) {
        ctx.fillText(line, textCenterX, y);
        y += headlineSize * 1.05;
      }

      if (hasBoss) {
        y += 6;
        ctx.fillStyle = proposal.palette.accent;
        ctx.font = `italic 500 ${bossSize}px "Playfair Display", Georgia, serif`;
        ctx.fillText(custom.bossName.trim(), textCenterX, y);
        y += bossSize * 1.15;
      }

      ctx.strokeStyle = proposal.palette.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(textCenterX - 65, y + 22);
      ctx.lineTo(textCenterX + 65, y + 22);
      ctx.stroke();
      y += 50;

      ctx.fillStyle = proposal.palette.mutedInk;
      ctx.font = `400 ${subSize}px "Lora", Georgia, serif`;
      for (const line of subLines) {
        ctx.fillText(line, textCenterX, y);
        y += subSize * 1.42;
      }
      }
    } else {
      const artX = innerX + innerW * 0.06;
      const artW = innerW * 0.88;
      const artY = innerY + innerH * 0.12;
      const artH = innerH * 0.88;
      drawCroppedCoverImage(
        ctx,
        coverImg,
        proposal.imageCropInset.x,
        proposal.imageCropInset.y,
        artX,
        artY,
        artW,
        artH,
        true,
        proposal.artworkScale
      );

      const tGrad = ctx.createLinearGradient(0, artY, 0, innerY + innerH * 0.65);
      tGrad.addColorStop(0, '#FFFFFF');
      tGrad.addColorStop(0.45, 'rgba(255,255,255,0.92)');
      tGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = tGrad;
      ctx.fillRect(innerX, innerY, innerW, innerH * 0.66);

      const lGrad = ctx.createLinearGradient(artX, 0, artX + artW * 0.14, 0);
      lGrad.addColorStop(0, '#FFFFFF');
      lGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lGrad;
      ctx.fillRect(artX, artY, artW * 0.14, artH);

      const rGrad = ctx.createLinearGradient(artX + artW, 0, artX + artW * 0.86, 0);
      rGrad.addColorStop(0, '#FFFFFF');
      rGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rGrad;
      ctx.fillRect(artX + artW * 0.86, artY, artW * 0.14, artH);

      const bGrad = ctx.createLinearGradient(
        0,
        innerY + innerH,
        0,
        innerY + innerH * 0.92
      );
      bGrad.addColorStop(0, '#FFFFFF');
      bGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(innerX, innerY + innerH * 0.92, innerW, innerH * 0.08);

      if (!hasFrontTextElements) {
      ctx.textBaseline = 'top';
      ctx.fillStyle = proposal.palette.accent;
      ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
      drawTrackedText(
        ctx,
        (custom.coverKicker || 'CHEERS TO YOU').toUpperCase(),
        w / 2,
        innerY + innerH * 0.08,
        7
      );

      const headlineText = custom.bossName.trim()
        ? `${custom.coverHeadline.trim() || 'Happy Birthday'}, ${custom.bossName.trim()}`
        : custom.coverHeadline.trim() || 'Happy Birthday';
      ctx.fillStyle = proposal.palette.ink;
      ctx.textAlign = 'center';
      ctx.font = '400 184px "Great Vibes", cursive';
      const hLines = wrapCoverText(ctx, headlineText, innerW * 0.82);
      let y = innerY + innerH * 0.135;
      for (const line of hLines) {
        ctx.fillText(line, w / 2, y);
        y += 186;
      }

      ctx.strokeStyle = proposal.palette.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 65, y + 12);
      ctx.lineTo(w / 2 + 65, y + 12);
      ctx.stroke();
      y += 40;

      ctx.fillStyle = proposal.palette.mutedInk;
      ctx.font = '400 34px "Lora", Georgia, serif';
      const sLines = wrapCoverText(ctx, custom.coverSubtitle, innerW * 0.66);
      for (const line of sLines) {
        ctx.fillText(line, w / 2, y);
        y += 48;
      }
      }
    }
  } else {
    drawCroppedCoverImage(
      ctx,
      coverImg,
      proposal.imageCropInset.x,
      proposal.imageCropInset.y,
      innerX,
      innerY,
      innerW,
      innerH,
      true,
      proposal.artworkScale
    );

    const tGrad = ctx.createLinearGradient(0, innerY, 0, innerY + innerH * 0.62);
    tGrad.addColorStop(0, '#FFFFFF');
    tGrad.addColorStop(0.52, 'rgba(255,255,255,0.92)');
    tGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = tGrad;
    ctx.fillRect(innerX, innerY, innerW, innerH * 0.62);

    const lGrad = ctx.createLinearGradient(innerX, 0, innerX + innerW * 0.1, 0);
    lGrad.addColorStop(0, '#FFFFFF');
    lGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lGrad;
    ctx.fillRect(innerX, innerY, innerW * 0.1, innerH);

    const rGrad = ctx.createLinearGradient(
      innerX + innerW,
      0,
      innerX + innerW * 0.9,
      0
    );
    rGrad.addColorStop(0, '#FFFFFF');
    rGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rGrad;
    ctx.fillRect(innerX + innerW * 0.9, innerY, innerW * 0.1, innerH);

    const bGrad = ctx.createLinearGradient(
      0,
      innerY + innerH,
      0,
      innerY + innerH * 0.92
    );
    bGrad.addColorStop(0, '#FFFFFF');
    bGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = bGrad;
    ctx.fillRect(innerX, innerY + innerH * 0.92, innerW, innerH * 0.08);

    if (!hasFrontTextElements) {
    ctx.textBaseline = 'top';
    ctx.fillStyle = proposal.palette.accent;
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    drawTrackedText(
      ctx,
      (custom.coverKicker || 'WISHING YOU A WONDERFUL DAY').toUpperCase(),
      w / 2,
      innerY + innerH * 0.105,
      7
    );

    ctx.fillStyle = proposal.palette.ink;
    ctx.textAlign = 'center';
    const headlineText = custom.coverHeadline.trim() || 'Happy Birthday';
    const headlineSize = 196;
    ctx.font = `400 ${headlineSize}px "Great Vibes", cursive`;
    const headlineLines = wrapCoverText(ctx, headlineText, innerW * 0.82);
    let cursorY = innerY + innerH * 0.155;
    for (const line of headlineLines) {
      ctx.fillText(line, w / 2, cursorY);
      cursorY += headlineSize * 1.06;
    }

    if (custom.bossName.trim()) {
      cursorY += 10;
      ctx.fillStyle = proposal.palette.accent;
      ctx.font = 'italic 500 60px "Playfair Display", Georgia, serif';
      ctx.fillText(custom.bossName.trim(), w / 2, cursorY);
      cursorY += 72;
    } else {
      cursorY += 8;
    }

    ctx.strokeStyle = proposal.palette.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 70, cursorY + 12);
    ctx.lineTo(w / 2 + 70, cursorY + 12);
    ctx.stroke();

    cursorY += 38;
    ctx.fillStyle = proposal.palette.mutedInk;
    const subSize = 35;
    ctx.font = `400 ${subSize}px "Lora", Georgia, serif`;
    const subLines = wrapCoverText(ctx, custom.coverSubtitle, innerW * 0.72);
    for (const line of subLines) {
      ctx.fillText(line, w / 2, cursorY);
      cursorY += subSize * 1.45;
    }
    }
  }

  ctx.restore();

  strokePanelFrame(
    ctx,
    proposal.borderStyle,
    proposal.palette.hairline,
    innerX,
    innerY,
    innerW,
    innerH
  );

  drawPanelElements(
    ctx,
    custom.elements ?? [],
    'front',
    w,
    h,
    elementImages
  );

  ctx.restore();
  return canvas;
}

function renderBackPanelCanvas(
  proposal: CardProposal,
  custom: CardCustomization,
  widthIn: number,
  heightIn: number,
  rotate180 = false,
  elementImages: ElementImageMap = new Map()
): HTMLCanvasElement {
  const w = Math.round(widthIn * DPI);
  const h = Math.round(heightIn * DPI);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isWide = widthIn > heightIn;
  const m = Math.round(SAFE_MARGIN_IN * DPI);

  ctx.save();
  if (rotate180) {
    ctx.translate(w, h);
    ctx.rotate(Math.PI);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  strokePanelFrame(
    ctx,
    proposal.borderStyle,
    proposal.palette.hairline,
    m,
    m,
    w - m * 2,
    h - m * 2
  );

  const backStyle = custom.backStyle ?? 'phifa-crest';
  const cy = isWide ? h * 0.78 : h * 0.82;

  if (backStyle === 'phifa-crest') {
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    ctx.strokeStyle = proposal.palette.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, cy, 46, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = proposal.palette.ink;
    ctx.font = '600 38px "Playfair Display", Georgia, serif';
    ctx.fillText('P', w / 2, cy + 2);

    ctx.fillStyle = proposal.palette.mutedInk;
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    drawTrackedText(ctx, 'PHIFA', w / 2, cy + 78, 6);
  } else if (backStyle === 'signature') {
    const sigText = custom.backSignatureText?.trim() || 'With love, Phifa';
    const sigFont = custom.backSignatureFont ?? 'great-vibes';
    const baseSigPx =
      sigFont === 'great-vibes' ? 112 : sigFont === 'dancing' ? 98 : 102;
    const maxSigWidth = (w - m * 2) * 0.82;

    let sigPx =
      sigText.length > 22
        ? Math.round(baseSigPx * Math.max(0.62, 22 / sigText.length))
        : baseSigPx;
    ctx.font = getCanvasHandwritingFont(sigFont, sigPx);
    const measuredW = ctx.measureText(sigText).width;
    if (measuredW > maxSigWidth && measuredW > 0) {
      sigPx = Math.max(48, Math.floor((sigPx * maxSigWidth) / measuredW));
      ctx.font = getCanvasHandwritingFont(sigFont, sigPx);
    }

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = proposal.palette.ink;
    ctx.fillText(sigText, w / 2, cy);

    const ruleY = cy + sigPx * 0.58;
    const ruleHalfW = 90;
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = proposal.palette.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2 - ruleHalfW, ruleY);
    ctx.lineTo(w / 2 + ruleHalfW, ruleY);
    ctx.stroke();
    ctx.restore();
  }

  drawPanelElements(
    ctx,
    custom.elements ?? [],
    'back',
    w,
    h,
    elementImages
  );

  ctx.restore();
  return canvas;
}

function drawSignatureLines(
  ctx: CanvasRenderingContext2D,
  strokeColor: string,
  x: number,
  y: number,
  width: number,
  height: number,
  rows: number,
  isGrid: boolean
) {
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;

  if (isGrid) {
    const colGap = 64;
    const colW = (width - colGap) / 2;
    const step = rows > 1 ? height / (rows - 1) : 0;
    for (let i = 0; i < rows; i++) {
      const ly = y + step * i;
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.lineTo(x + colW, ly);
      ctx.moveTo(x + colW + colGap, ly);
      ctx.lineTo(x + width, ly);
      ctx.stroke();
    }
  } else {
    const step = rows > 1 ? height / (rows - 1) : 0;
    for (let i = 0; i < rows; i++) {
      const ly = y + step * i;
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.lineTo(x + width, ly);
      ctx.stroke();
    }
  }
}

function renderInsidePlanCanvas(
  proposal: CardProposal,
  custom: CardCustomization,
  plan: InsidePagePlan,
  panel: PanelKey,
  widthIn: number,
  heightIn: number,
  rotate180 = false,
  elementImages: ElementImageMap = new Map()
): HTMLCanvasElement {
  const w = Math.round(widthIn * DPI);
  const h = Math.round(heightIn * DPI);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const isWide = widthIn > heightIn;
  const m = Math.round(SAFE_MARGIN_IN * DPI);
  const innerW = w - m * 2;
  const innerH = h - m * 2;

  ctx.save();
  if (rotate180) {
    ctx.translate(w, h);
    ctx.rotate(Math.PI);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  strokePanelFrame(
    ctx,
    proposal.borderStyle,
    proposal.palette.hairline,
    m,
    m,
    innerW,
    innerH
  );

  if (plan.lines.length > 0) {
    const spec = getInsideFontSpec(custom.insideFont, plan.fontSizeScale);
    const textX = m + innerW * 0.09;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    let totalH = 0;
    for (const l of plan.lines) {
      if (l.role === 'greeting') totalH += spec.greetingPx * 1.2;
      else if (l.role === 'signoff') totalH += spec.signoffPx * 1.24;
      else if (l.role === 'spacer') totalH += Math.round(24 * plan.fontSizeScale);
      else totalH += spec.bodyPx * spec.lineMult;
    }

    let y = m + Math.max(innerH * 0.09, (innerH - totalH) / 2);

    for (const l of plan.lines) {
      if (l.role === 'spacer') {
        y += Math.round(24 * plan.fontSizeScale);
        continue;
      }
      if (l.role === 'greeting') {
        ctx.fillStyle = proposal.palette.ink;
        ctx.font = getCanvasHandwritingFont(custom.insideFont, spec.greetingPx);
        ctx.fillText(l.text, textX, y);
        y += spec.greetingPx * 1.2;
      } else if (l.role === 'signoff') {
        ctx.fillStyle = proposal.palette.ink;
        ctx.font = getCanvasHandwritingFont(custom.insideFont, spec.signoffPx);
        ctx.fillText(l.text, textX, y);
        y += spec.signoffPx * 1.24;
      } else {
        ctx.fillStyle = proposal.palette.mutedInk;
        ctx.font = getCanvasHandwritingFont(custom.insideFont, spec.bodyPx);
        ctx.fillText(l.text, textX, y);
        y += spec.bodyPx * spec.lineMult;
      }
    }
  } else if (plan.showTrailingLines !== 'none') {
    const padX = m + innerW * 0.1;
    const lineW = innerW * 0.8;
    const isGrid = plan.showTrailingLines === 'team-grid';
    drawSignatureLines(
      ctx,
      proposal.palette.hairline,
      padX,
      m + innerH * 0.14,
      lineW,
      innerH * 0.72,
      isGrid ? (isWide ? 4 : 5) : isWide ? 5 : 7,
      isGrid
    );
  }

  drawPanelElements(
    ctx,
    custom.elements ?? [],
    panel,
    w,
    h,
    elementImages
  );

  ctx.restore();
  return canvas;
}

export async function generateProposalPdf(
  proposal: CardProposal,
  custom: CardCustomization
): Promise<PdfExportResult> {
  if (document.fonts) {
    const fontLoads: Promise<FontFace[]>[] = [
      document.fonts.load('400 48px "Great Vibes"'),
      document.fonts.load('500 48px "Caveat"'),
      document.fonts.load('500 48px "Dancing Script"'),
      document.fonts.load('600 48px "Playfair Display"'),
      document.fonts.load('400 36px "Lora"'),
      document.fonts.load('600 36px "Plus Jakarta Sans"'),
    ];
    for (const el of custom.elements ?? []) {
      if (el.kind === 'text') {
        const spec = getElementFontSpec(el.font);
        const weight = el.fontWeight ?? spec.defaultWeight;
        const prefix = el.italic ? 'italic ' : '';
        fontLoads.push(document.fonts.load(`${prefix}${weight} 48px ${spec.canvasFamily}`));
      }
    }
    await Promise.all([document.fonts.ready, ...fontLoads]);
  }

  const [coverImg, preloaded] = await Promise.all([
    loadImage(proposal.coverImage),
    preloadElementImages(custom.elements ?? []),
  ]);
  const { images: elementImages, missingLogos } = preloaded;

  // Flipping around a horizontal edge (Short Edge on 8.5x11 Portrait, Long Edge on 11x8.5 Landscape)
  // inverts the paper top-over-bottom and requires Page 2 to be rotated 180° in the PDF.
  const rotateInside =
    custom.printSides === 'double-sided' &&
    (custom.foldLayout === 'top-fold'
      ? custom.duplexFlip === 'short-edge'
      : custom.duplexFlip === 'long-edge');
  const spreadPlan = computeInsideSpreadPlan(custom);
  const filePrefix =
    proposal.collection === 'christmas' ? 'phifa-christmas' : 'phifa-card';

  if (custom.foldLayout === 'top-fold') {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'in',
      format: 'letter',
    });

    const panelW = 8.5;
    const panelH = 5.5;

    const backCanvas = renderBackPanelCanvas(
      proposal,
      custom,
      panelW,
      panelH,
      true,
      elementImages
    );
    const frontCanvas = renderFrontPanelCanvas(
      proposal,
      custom,
      coverImg,
      panelW,
      panelH,
      false,
      elementImages
    );

    doc.addImage(backCanvas.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, panelW, panelH);
    doc.addImage(
      frontCanvas.toDataURL('image/jpeg', 0.93),
      'JPEG',
      0,
      panelH,
      panelW,
      panelH
    );

    if (custom.showFoldGuides) {
      doc.setDrawColor(175, 170, 160);
      doc.setLineWidth(0.01);
      doc.setLineDashPattern([0.08, 0.08], 0);
      doc.line(0, 5.5, 8.5, 5.5);
      doc.setLineDashPattern([], 0);
    }

    if (custom.printSides === 'double-sided') {
      doc.addPage('letter', 'portrait');
      const insideSide1Canvas = renderInsidePlanCanvas(
        proposal,
        custom,
        spreadPlan.side1,
        'insideTopOrLeft',
        panelW,
        panelH,
        rotateInside,
        elementImages
      );
      const insideSide2Canvas = renderInsidePlanCanvas(
        proposal,
        custom,
        spreadPlan.side2,
        'insideMain',
        panelW,
        panelH,
        rotateInside,
        elementImages
      );

      if (rotateInside) {
        doc.addImage(
          insideSide2Canvas.toDataURL('image/jpeg', 0.93),
          'JPEG',
          0,
          0,
          panelW,
          panelH
        );
        doc.addImage(
          insideSide1Canvas.toDataURL('image/jpeg', 0.93),
          'JPEG',
          0,
          panelH,
          panelW,
          panelH
        );
      } else {
        doc.addImage(
          insideSide1Canvas.toDataURL('image/jpeg', 0.93),
          'JPEG',
          0,
          0,
          panelW,
          panelH
        );
        doc.addImage(
          insideSide2Canvas.toDataURL('image/jpeg', 0.93),
          'JPEG',
          0,
          panelH,
          panelW,
          panelH
        );
      }

      if (custom.showFoldGuides) {
        doc.setDrawColor(175, 170, 160);
        doc.setLineWidth(0.01);
        doc.setLineDashPattern([0.08, 0.08], 0);
        doc.line(0, 5.5, 8.5, 5.5);
        doc.setLineDashPattern([], 0);
      }
    }

    doc.save(`${filePrefix}-${proposal.indexLabel}-${proposal.id}-8.5x11.pdf`);
  } else {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'in',
      format: 'letter',
    });

    const panelW = 5.5;
    const panelH = 8.5;

    const backCanvas = renderBackPanelCanvas(
      proposal,
      custom,
      panelW,
      panelH,
      false,
      elementImages
    );
    const frontCanvas = renderFrontPanelCanvas(
      proposal,
      custom,
      coverImg,
      panelW,
      panelH,
      false,
      elementImages
    );

    doc.addImage(backCanvas.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, panelW, panelH);
    doc.addImage(
      frontCanvas.toDataURL('image/jpeg', 0.93),
      'JPEG',
      panelW,
      0,
      panelW,
      panelH
    );

    if (custom.showFoldGuides) {
      doc.setDrawColor(175, 170, 160);
      doc.setLineWidth(0.01);
      doc.setLineDashPattern([0.08, 0.08], 0);
      doc.line(5.5, 0, 5.5, 8.5);
      doc.setLineDashPattern([], 0);
    }

    if (custom.printSides === 'double-sided') {
      doc.addPage('letter', 'landscape');
      const insideSide1Canvas = renderInsidePlanCanvas(
        proposal,
        custom,
        spreadPlan.side1,
        'insideTopOrLeft',
        panelW,
        panelH,
        rotateInside,
        elementImages
      );
      const insideSide2Canvas = renderInsidePlanCanvas(
        proposal,
        custom,
        spreadPlan.side2,
        'insideMain',
        panelW,
        panelH,
        rotateInside,
        elementImages
      );

      if (rotateInside) {
        doc.addImage(
          insideSide2Canvas.toDataURL('image/jpeg', 0.93),
          'JPEG',
          0,
          0,
          panelW,
          panelH
        );
        doc.addImage(
          insideSide1Canvas.toDataURL('image/jpeg', 0.93),
          'JPEG',
          panelW,
          0,
          panelW,
          panelH
        );
      } else {
        doc.addImage(
          insideSide1Canvas.toDataURL('image/jpeg', 0.93),
          'JPEG',
          0,
          0,
          panelW,
          panelH
        );
        doc.addImage(
          insideSide2Canvas.toDataURL('image/jpeg', 0.93),
          'JPEG',
          panelW,
          0,
          panelW,
          panelH
        );
      }

      if (custom.showFoldGuides) {
        doc.setDrawColor(175, 170, 160);
        doc.setLineWidth(0.01);
        doc.setLineDashPattern([0.08, 0.08], 0);
        doc.line(5.5, 0, 5.5, 8.5);
        doc.setLineDashPattern([], 0);
      }
    }

    doc.save(`${filePrefix}-${proposal.indexLabel}-${proposal.id}-11x8.5.pdf`);
  }

  return { missingLogos };
}
