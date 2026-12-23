import type {
  CardCustomization,
  InsideHandwritingFont,
  InsideSideMode,
} from '../data/cardProposals';

export const PRINT_DPI = 300;
export const SAFE_MARGIN_IN = 0.45;

export interface StyledTextLine {
  text: string;
  role: 'greeting' | 'body' | 'signoff' | 'spacer';
}

export interface InsidePagePlan {
  mode: InsideSideMode;
  lines: StyledTextLine[];
  fontSizeScale: number;
  showTrailingLines: 'none' | 'ruled' | 'team-grid';
}

export interface InsideSpreadPlan {
  side1: InsidePagePlan;
  side2: InsidePagePlan;
  didOverflowAcrossPages: boolean;
}

export function getCanvasHandwritingFont(
  font: InsideHandwritingFont,
  sizePx: number
): string {
  if (font === 'dancing') {
    return `500 ${sizePx}px "Dancing Script", cursive`;
  }
  if (font === 'great-vibes') {
    return `400 ${sizePx}px "Great Vibes", cursive`;
  }
  return `500 ${sizePx}px "Caveat", cursive`;
}

export function getInsideFontSpec(
  font: InsideHandwritingFont,
  scale = 1
) {
  if (font === 'dancing') {
    return {
      greetingPx: Math.round(82 * scale),
      bodyPx: Math.round(66 * scale),
      signoffPx: Math.round(70 * scale),
      lineMult: 1.3,
    };
  }
  if (font === 'great-vibes') {
    return {
      greetingPx: Math.round(88 * scale),
      bodyPx: Math.round(70 * scale),
      signoffPx: Math.round(74 * scale),
      lineMult: 1.32,
    };
  }
  return {
    greetingPx: Math.round(92 * scale),
    bodyPx: Math.round(74 * scale),
    signoffPx: Math.round(78 * scale),
    lineMult: 1.24,
  };
}

let measureCtx: CanvasRenderingContext2D | null = null;
function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!measureCtx) {
    const c = document.createElement('canvas');
    measureCtx = c.getContext('2d');
  }
  return measureCtx;
}

function breakLongWord(
  ctx: CanvasRenderingContext2D | null,
  word: string,
  maxWidthPx: number,
  fallbackAvgCharPx: number
): string[] {
  const parts: string[] = [];
  let chunk = '';
  for (const ch of Array.from(word)) {
    const candidate = chunk + ch;
    const width = ctx
      ? ctx.measureText(candidate).width
      : candidate.length * fallbackAvgCharPx;
    if (width > maxWidthPx && chunk.length > 0) {
      parts.push(chunk);
      chunk = ch;
    } else {
      chunk = candidate;
    }
  }
  if (chunk) parts.push(chunk);
  return parts;
}

export function wrapTextToLines(
  ctx: CanvasRenderingContext2D | null,
  text: string,
  maxWidthPx: number,
  fontString: string,
  fallbackAvgCharPx = 30
): string[] {
  if (ctx) {
    ctx.font = fontString;
  }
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
      const wordWidth = ctx
        ? ctx.measureText(word).width
        : word.length * fallbackAvgCharPx;
      if (wordWidth > maxWidthPx) {
        if (current) {
          lines.push(current);
          current = '';
        }
        const broken = breakLongWord(ctx, word, maxWidthPx, fallbackAvgCharPx);
        for (let i = 0; i < broken.length - 1; i++) {
          lines.push(broken[i]);
        }
        current = broken[broken.length - 1] ?? '';
        continue;
      }

      const candidate = current ? `${current} ${word}` : word;
      const measured = ctx
        ? ctx.measureText(candidate).width
        : candidate.length * fallbackAvgCharPx;
      if (measured <= maxWidthPx) {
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

function buildStyledLines(
  greeting: string,
  message: string,
  signoff: string,
  maxWidthPx: number,
  font: InsideHandwritingFont,
  scale: number
): StyledTextLine[] {
  const ctx = getMeasureCtx();
  const spec = getInsideFontSpec(font, scale);
  const out: StyledTextLine[] = [];

  if (greeting.trim()) {
    const gLines = wrapTextToLines(
      ctx,
      greeting,
      maxWidthPx,
      getCanvasHandwritingFont(font, spec.greetingPx),
      spec.greetingPx * 0.44
    );
    for (const l of gLines) {
      out.push({ text: l, role: 'greeting' });
    }
    if (message.trim() || signoff.trim()) {
      out.push({ text: '', role: 'spacer' });
    }
  }

  if (message.trim()) {
    const mLines = wrapTextToLines(
      ctx,
      message,
      maxWidthPx,
      getCanvasHandwritingFont(font, spec.bodyPx),
      spec.bodyPx * 0.44
    );
    for (const l of mLines) {
      out.push({ text: l, role: 'body' });
    }
    if (signoff.trim()) {
      out.push({ text: '', role: 'spacer' });
    }
  }

  if (signoff.trim()) {
    const sLines = wrapTextToLines(
      ctx,
      signoff,
      maxWidthPx,
      getCanvasHandwritingFont(font, spec.signoffPx),
      spec.signoffPx * 0.44
    );
    for (const l of sLines) {
      out.push({ text: l, role: 'signoff' });
    }
  }

  return out;
}

export function measureLinesHeightPx(
  lines: StyledTextLine[],
  font: InsideHandwritingFont,
  scale: number
): number {
  const spec = getInsideFontSpec(font, scale);
  let total = 0;
  for (const l of lines) {
    if (l.role === 'greeting') total += spec.greetingPx * 1.2;
    else if (l.role === 'signoff') total += spec.signoffPx * 1.24;
    else if (l.role === 'spacer') total += Math.round(24 * scale);
    else total += spec.bodyPx * spec.lineMult;
  }
  return total;
}

function splitLinesForPageHeight(
  lines: StyledTextLine[],
  maxPageHeightPx: number,
  font: InsideHandwritingFont,
  scale: number
): { fit: StyledTextLine[]; rest: StyledTextLine[] } {
  const spec = getInsideFontSpec(font, scale);
  let acc = 0;
  let splitIdx = lines.length;

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const h =
      l.role === 'greeting'
        ? spec.greetingPx * 1.2
        : l.role === 'signoff'
          ? spec.signoffPx * 1.24
          : l.role === 'spacer'
            ? Math.round(24 * scale)
            : spec.bodyPx * spec.lineMult;

    if (acc + h > maxPageHeightPx && i > 0) {
      splitIdx = i;
      break;
    }
    acc += h;
  }

  let fit = lines.slice(0, splitIdx);
  let rest = lines.slice(splitIdx);
  while (fit.length && fit[fit.length - 1].role === 'spacer') {
    fit = fit.slice(0, -1);
  }
  while (rest.length && rest[0].role === 'spacer') {
    rest = rest.slice(1);
  }

  return { fit, rest };
}

export function computeInsideSpreadPlan(custom: CardCustomization): InsideSpreadPlan {
  const isWide = custom.foldLayout === 'top-fold';
  const panelW = Math.round((isWide ? 8.5 : 5.5) * PRINT_DPI);
  const panelH = Math.round((isWide ? 5.5 : 8.5) * PRINT_DPI);
  const m = Math.round(SAFE_MARGIN_IN * PRINT_DPI);
  const innerW = panelW - m * 2;
  const innerH = panelH - m * 2;

  const textWidthPx = innerW * 0.82;
  const maxPageHeightPx = innerH * (isWide ? 0.72 : 0.76);

  const s1HasText =
    custom.insideSide1Mode === 'write' &&
    Boolean(
      custom.insideSide1Greeting.trim() ||
        custom.insideSide1Message.trim() ||
        custom.insideSide1Signoff.trim()
    );
  const s2HasText =
    custom.insideSide2Mode === 'write' &&
    Boolean(
      custom.insideSide2Greeting.trim() ||
        custom.insideSide2Message.trim() ||
        custom.insideSide2Signoff.trim()
    );

  // Case 1: Only Side 2 has typed text — keep on Side 2 if it fits, else split cleanly Side 1 -> Side 2
  if (!s1HasText && s2HasText) {
    let scale = 1;
    let lines = buildStyledLines(
      custom.insideSide2Greeting,
      custom.insideSide2Message,
      custom.insideSide2Signoff,
      textWidthPx,
      custom.insideFont,
      scale
    );

    if (measureLinesHeightPx(lines, custom.insideFont, scale) <= maxPageHeightPx) {
      return {
        side1: {
          mode: custom.insideSide1Mode === 'write' ? 'blank' : custom.insideSide1Mode,
          lines: [],
          fontSizeScale: 1,
          showTrailingLines:
            custom.insideSide1Mode === 'ruled' ||
            custom.insideSide1Mode === 'team-grid'
              ? custom.insideSide1Mode
              : 'none',
        },
        side2: {
          mode: 'write',
          lines,
          fontSizeScale: 1,
          showTrailingLines: 'none',
        },
        didOverflowAcrossPages: false,
      };
    }

    for (const candidateScale of [1, 0.9, 0.8, 0.72, 0.64]) {
      scale = candidateScale;
      lines = buildStyledLines(
        custom.insideSide2Greeting,
        custom.insideSide2Message,
        custom.insideSide2Signoff,
        textWidthPx,
        custom.insideFont,
        scale
      );
      if (
        measureLinesHeightPx(lines, custom.insideFont, scale) <=
        maxPageHeightPx * 1.9
      ) {
        break;
      }
    }

    const { fit, rest } = splitLinesForPageHeight(
      lines,
      maxPageHeightPx,
      custom.insideFont,
      scale
    );

    return {
      side1: {
        mode: 'write',
        lines: fit,
        fontSizeScale: scale,
        showTrailingLines: 'none',
      },
      side2: {
        mode: 'write',
        lines: rest,
        fontSizeScale: scale,
        showTrailingLines: 'none',
      },
      didOverflowAcrossPages: rest.length > 0,
    };
  }

  // Case 2: Only Side 1 has typed text — keep on Side 1 if it fits, else overflow onto Side 2
  if (s1HasText && !s2HasText) {
    let scale = 1;
    let lines = buildStyledLines(
      custom.insideSide1Greeting,
      custom.insideSide1Message,
      custom.insideSide1Signoff,
      textWidthPx,
      custom.insideFont,
      scale
    );

    if (measureLinesHeightPx(lines, custom.insideFont, scale) <= maxPageHeightPx) {
      return {
        side1: {
          mode: 'write',
          lines,
          fontSizeScale: 1,
          showTrailingLines: 'none',
        },
        side2: {
          mode: custom.insideSide2Mode === 'write' ? 'blank' : custom.insideSide2Mode,
          lines: [],
          fontSizeScale: 1,
          showTrailingLines:
            custom.insideSide2Mode === 'ruled' ||
            custom.insideSide2Mode === 'team-grid'
              ? custom.insideSide2Mode
              : 'none',
        },
        didOverflowAcrossPages: false,
      };
    }

    for (const candidateScale of [1, 0.9, 0.8, 0.72, 0.64]) {
      scale = candidateScale;
      lines = buildStyledLines(
        custom.insideSide1Greeting,
        custom.insideSide1Message,
        custom.insideSide1Signoff,
        textWidthPx,
        custom.insideFont,
        scale
      );
      if (
        measureLinesHeightPx(lines, custom.insideFont, scale) <=
        maxPageHeightPx * 1.9
      ) {
        break;
      }
    }

    const { fit, rest } = splitLinesForPageHeight(
      lines,
      maxPageHeightPx,
      custom.insideFont,
      scale
    );

    return {
      side1: {
        mode: 'write',
        lines: fit,
        fontSizeScale: scale,
        showTrailingLines: 'none',
      },
      side2: {
        mode: rest.length ? 'write' : custom.insideSide2Mode,
        lines: rest,
        fontSizeScale: scale,
        showTrailingLines:
          rest.length === 0 &&
          (custom.insideSide2Mode === 'ruled' ||
            custom.insideSide2Mode === 'team-grid')
            ? custom.insideSide2Mode
            : 'none',
      },
      didOverflowAcrossPages: rest.length > 0,
    };
  }

  // Case 3: Both sides have typed text — unify scale across both pages if combined text overflows
  if (s1HasText && s2HasText) {
    let chosenScale = 1;
    let finalSide1Lines: StyledTextLine[] = [];
    let finalSide2Lines: StyledTextLine[] = [];
    let didOverflow = false;

    for (const candidateScale of [1, 0.9, 0.8, 0.72, 0.64]) {
      chosenScale = candidateScale;
      const raw1 = buildStyledLines(
        custom.insideSide1Greeting,
        custom.insideSide1Message,
        custom.insideSide1Signoff,
        textWidthPx,
        custom.insideFont,
        candidateScale
      );
      const split1 = splitLinesForPageHeight(
        raw1,
        maxPageHeightPx,
        custom.insideFont,
        candidateScale
      );
      const raw2 = buildStyledLines(
        custom.insideSide2Greeting,
        custom.insideSide2Message,
        custom.insideSide2Signoff,
        textWidthPx,
        custom.insideFont,
        candidateScale
      );
      const combined2: StyledTextLine[] =
        split1.rest.length > 0
          ? [...split1.rest, { text: '', role: 'spacer' }, ...raw2]
          : raw2;

      finalSide1Lines = split1.fit;
      finalSide2Lines = combined2;
      didOverflow = split1.rest.length > 0;

      if (
        measureLinesHeightPx(combined2, custom.insideFont, candidateScale) <=
        maxPageHeightPx
      ) {
        break;
      }
    }

    return {
      side1: {
        mode: 'write',
        lines: finalSide1Lines,
        fontSizeScale: chosenScale,
        showTrailingLines: 'none',
      },
      side2: {
        mode: 'write',
        lines: finalSide2Lines,
        fontSizeScale: chosenScale,
        showTrailingLines: 'none',
      },
      didOverflowAcrossPages: didOverflow,
    };
  }

  // Case 4: Neither side has typed text
  return {
    side1: {
      mode: custom.insideSide1Mode === 'write' ? 'blank' : custom.insideSide1Mode,
      lines: [],
      fontSizeScale: 1,
      showTrailingLines:
        custom.insideSide1Mode === 'ruled' ||
        custom.insideSide1Mode === 'team-grid'
          ? custom.insideSide1Mode
          : 'none',
    },
    side2: {
      mode: custom.insideSide2Mode === 'write' ? 'blank' : custom.insideSide2Mode,
      lines: [],
      fontSizeScale: 1,
      showTrailingLines:
        custom.insideSide2Mode === 'ruled' ||
        custom.insideSide2Mode === 'team-grid'
          ? custom.insideSide2Mode
          : 'none',
    },
    didOverflowAcrossPages: false,
  };
}
