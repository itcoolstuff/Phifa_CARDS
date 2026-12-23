import React from 'react';
import {
  isSafeCoverImageSrc,
  type BorderStyle,
  type CardCustomization,
  type CardPalette,
  type CardProposal,
  type InsideHandwritingFont,
} from '../data/cardProposals';
import {
  computeInsideSpreadPlan,
  getInsideFontSpec,
  PRINT_DPI,
  type InsidePagePlan,
} from '../utils/insideLayout';
import type { CardElement, PanelKey } from '../data/cardElements';
import { CanvasElementLayer } from './CanvasElementLayer';

interface CardPanelArtworkProps {
  proposal: CardProposal;
  custom: CardCustomization;
  panel: PanelKey;
  rotated180?: boolean;
  compact?: boolean;
  interactive?: boolean;
  showSafeGuides?: boolean;
  selectedElementId?: string | null;
  selectedElementIds?: string[];
  onSelectElement?: (
    id: string | null,
    panel: PanelKey,
    additive?: boolean
  ) => void;
  onUpdateElement?: (
    id: string,
    patch: Partial<CardElement>,
    recordUndo?: boolean
  ) => void;
  onUpdateElements?: (
    updates: Record<string, Partial<CardElement>>,
    recordUndo?: boolean
  ) => void;
  onCommitElementSnapshot?: () => void;
}

function getInsideFontClass(font: InsideHandwritingFont): string {
  if (font === 'dancing') return 'font-cursive';
  if (font === 'great-vibes') return 'font-script';
  return 'font-pen';
}

function getFrameBorderStyle(
  borderStyle: BorderStyle | undefined,
  palette: CardPalette
): React.CSSProperties {
  if (borderStyle === 'none') {
    return { border: 'none' };
  }
  if (borderStyle === 'double') {
    return {
      border: `1px solid ${palette.hairline}`,
      outline: `1px solid ${palette.hairline}`,
      outlineOffset: '-5px',
    };
  }
  return { border: `1px solid ${palette.hairline}` };
}

export const CardPanelArtwork: React.FC<CardPanelArtworkProps> = ({
  proposal,
  custom,
  panel,
  rotated180 = false,
  compact = false,
  interactive = false,
  showSafeGuides = false,
  selectedElementId = null,
  selectedElementIds,
  onSelectElement,
  onUpdateElement,
  onUpdateElements,
  onCommitElementSnapshot,
}) => {
  const { palette } = proposal;
  const isWide = custom.foldLayout === 'top-fold';
  const rotationClass = rotated180 ? 'rotate-180' : '';
  const scaleFactor =
    proposal.artworkScale ?? 1 / (1 - proposal.imageCropInset.x * 2);
  const safeCoverSrc = isSafeCoverImageSrc(proposal.coverImage)
    ? proposal.coverImage
    : '';
  const frameBorderStyle = getFrameBorderStyle(proposal.borderStyle, palette);

  const elements = custom.elements ?? [];
  const hasFrontTextElements =
    !custom.coverHeadline.trim() &&
    !custom.coverKicker.trim() &&
    !custom.coverSubtitle.trim() &&
    elements.some((el) => el.panel === 'front' && el.kind === 'text');

  const elementOverlay = (
    <CanvasElementLayer
      panel={panel}
      elements={elements}
      isWide={isWide}
      interactive={interactive}
      showSafeGuides={showSafeGuides}
      selectedId={selectedElementId}
      selectedIds={selectedElementIds}
      onSelectElement={onSelectElement}
      onUpdateElement={onUpdateElement}
      onUpdateElements={onUpdateElements}
      onCommitElementSnapshot={onCommitElementSnapshot}
    />
  );

  // Exact 0.45 in physical safe margin on 8.5 x 5.5 (or 5.5 x 8.5)
  const frameInsetStyle: React.CSSProperties = isWide
    ? { top: '8.18%', bottom: '8.18%', left: '5.29%', right: '5.29%' }
    : { top: '5.29%', bottom: '5.29%', left: '8.18%', right: '8.18%' };

  if (panel === 'front') {
    if (isWide) {
      if (proposal.wideCoverStyle === 'left-split') {
        return (
          <div
            className={`relative w-full h-full overflow-hidden bg-white select-none ${rotationClass}`}
            style={{ containerType: 'inline-size' }}
          >
            <div
              className="absolute overflow-hidden"
              style={{
                ...frameInsetStyle,
                ...frameBorderStyle,
              }}
            >
              <div className="absolute inset-y-0 left-0 w-[49%] overflow-hidden bg-white">
                {safeCoverSrc && (
                  <img
                    src={safeCoverSrc}
                    alt={`${proposal.name} birthday cover artwork`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-left-bottom brightness-[1.03] contrast-[1.03]"
                    style={{ transform: `scale(${scaleFactor.toFixed(3)})` }}
                  />
                )}
                <div
                  className="absolute inset-y-0 right-0 w-[38%] pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to left, #FFFFFF 0%, rgba(255,255,255,0.85) 38%, rgba(255,255,255,0) 100%)',
                  }}
                />
                <div
                  className="absolute inset-y-0 left-0 w-[10%] pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to right, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
                  }}
                />
                <div
                  className="absolute inset-x-0 top-0 h-[28%] pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to bottom, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
                  }}
                />
                <div
                  className="absolute inset-x-0 bottom-0 h-[8%] pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to top, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
                  }}
                />
              </div>

              {!hasFrontTextElements && (
                <div
                  className={`relative z-10 h-full ml-[43%] flex flex-col items-center justify-center text-center ${
                    compact ? 'px-[4%]' : 'px-[6%]'
                  }`}
                >
                  <p
                    className={`font-sans font-semibold uppercase tracking-[0.2em] ${
                      compact ? 'text-[5.5px] mb-1' : 'text-[9px] sm:text-[10px] mb-2'
                    }`}
                    style={{ color: palette.accent }}
                  >
                    {custom.coverKicker || 'WISHING YOU A WONDERFUL DAY'}
                  </p>

                  <h3
                    className={`font-script font-normal leading-[1.08] tracking-normal ${
                      compact
                        ? 'text-xl sm:text-2xl'
                        : 'text-3xl sm:text-4xl lg:text-[3rem]'
                    }`}
                    style={{ color: palette.ink }}
                  >
                    {custom.coverHeadline.trim() || 'Happy Birthday'}
                  </h3>

                  {custom.bossName.trim() && (
                    <p
                      className={`font-display italic font-medium mt-0.5 ${
                        compact ? 'text-[10px]' : 'text-base sm:text-lg'
                      }`}
                      style={{ color: palette.accent }}
                    >
                      {custom.bossName.trim()}
                    </p>
                  )}

                  <div
                    className={`w-10 h-px ${compact ? 'my-1.5' : 'my-3'}`}
                    style={{ backgroundColor: palette.accent }}
                  />

                  <p
                    className={`font-serif leading-relaxed max-w-[88%] ${
                      compact ? 'text-[6.5px]' : 'text-[10.5px] sm:text-[11.5px]'
                    }`}
                    style={{ color: palette.mutedInk }}
                  >
                    {custom.coverSubtitle}
                  </p>
                </div>
              )}
            </div>
            {elementOverlay}
          </div>
        );
      }

      return (
        <div
          className={`relative w-full h-full overflow-hidden bg-white select-none ${rotationClass}`}
          style={{ containerType: 'inline-size' }}
        >
          <div
            className="absolute overflow-hidden"
            style={{
              ...frameInsetStyle,
              ...frameBorderStyle,
            }}
          >
            <div className="absolute inset-x-[6%] bottom-0 h-[88%] overflow-hidden bg-white">
              {safeCoverSrc && (
                <img
                  src={safeCoverSrc}
                  alt={`${proposal.name} birthday cover artwork`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-bottom brightness-[1.03] contrast-[1.03]"
                  style={{ transform: `scale(${scaleFactor.toFixed(3)})` }}
                />
              )}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(to bottom, #FFFFFF 0%, rgba(255,255,255,0.92) 32%, rgba(255,255,255,0) 62%)',
                }}
              />
              <div
                className="absolute inset-y-0 left-0 w-[14%] pointer-events-none"
                style={{
                  background:
                    'linear-gradient(to right, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
                }}
              />
              <div
                className="absolute inset-y-0 right-0 w-[14%] pointer-events-none"
                style={{
                  background:
                    'linear-gradient(to left, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
                }}
              />
              <div
                className="absolute inset-x-0 bottom-0 h-[8%] pointer-events-none"
                style={{
                  background:
                    'linear-gradient(to top, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
                }}
              />
            </div>

            {!hasFrontTextElements && (
              <div
                className={`relative z-10 flex flex-col items-center text-center h-full ${
                  compact ? 'px-[8%] pt-[7%]' : 'px-[10%] pt-[7%]'
                }`}
              >
                <p
                  className={`font-sans font-semibold uppercase tracking-[0.2em] ${
                    compact ? 'text-[5.5px] mb-1' : 'text-[9px] sm:text-[10px] mb-1.5'
                  }`}
                  style={{ color: palette.accent }}
                >
                  {custom.coverKicker || 'CHEERS TO YOU'}
                </p>

                <h3
                  className={`font-script font-normal leading-[1.05] tracking-normal ${
                    compact
                      ? 'text-xl sm:text-2xl'
                      : 'text-3xl sm:text-4xl lg:text-[3rem]'
                  }`}
                  style={{ color: palette.ink }}
                >
                  {custom.coverHeadline.trim() || 'Happy Birthday'}
                  {custom.bossName.trim() ? `, ${custom.bossName.trim()}` : ''}
                </h3>

                <div
                  className={`w-10 h-px ${compact ? 'my-1.5' : 'my-2.5'}`}
                  style={{ backgroundColor: palette.accent }}
                />

                <p
                  className={`font-serif leading-relaxed max-w-[66%] ${
                    compact ? 'text-[6.5px]' : 'text-[10.5px] sm:text-[11px]'
                  }`}
                  style={{ color: palette.mutedInk }}
                >
                  {custom.coverSubtitle}
                </p>
              </div>
            )}
          </div>
          {elementOverlay}
        </div>
      );
    }

    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-white select-none ${rotationClass}`}
        style={{ containerType: 'inline-size' }}
      >
        <div
          className="absolute overflow-hidden"
          style={{
            ...frameInsetStyle,
            ...frameBorderStyle,
          }}
        >
          {safeCoverSrc && (
            <img
              src={safeCoverSrc}
              alt={`${proposal.name} birthday cover artwork`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-bottom brightness-[1.03] contrast-[1.03]"
              style={{
                transform: `scale(${scaleFactor.toFixed(3)})`,
              }}
            />
          )}
          <div
            className="absolute inset-x-0 top-0 h-[62%] pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, #FFFFFF 0%, rgba(255,255,255,0.92) 52%, rgba(255,255,255,0) 100%)',
            }}
          />
          <div
            className="absolute inset-y-0 left-0 w-[10%] pointer-events-none"
            style={{
              background:
                'linear-gradient(to right, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-[10%] pointer-events-none"
            style={{
              background:
                'linear-gradient(to left, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[8%] pointer-events-none"
            style={{
              background:
                'linear-gradient(to top, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
            }}
          />

          {!hasFrontTextElements && (
            <div
              className={`relative z-10 flex flex-col items-center text-center h-full ${
                compact ? 'px-[8%] pt-[11%]' : 'px-[10%] pt-[11%]'
              }`}
            >
              <p
                className={`font-sans font-semibold uppercase tracking-[0.2em] ${
                  compact ? 'text-[6px] mb-1.5' : 'text-[9px] sm:text-[10px] mb-2'
                }`}
                style={{ color: palette.accent }}
              >
                {custom.coverKicker || 'WISHING YOU A WONDERFUL DAY'}
              </p>

              <h3
                className={`font-script font-normal leading-[1.08] tracking-normal ${
                  compact
                    ? 'text-2xl sm:text-3xl'
                    : 'text-4xl sm:text-[2.8rem] lg:text-[3.2rem]'
                }`}
                style={{ color: palette.ink }}
              >
                {custom.coverHeadline.trim() || 'Happy Birthday'}
              </h3>

              {custom.bossName.trim() && (
                <p
                  className={`font-display italic font-medium mt-1 ${
                    compact ? 'text-xs' : 'text-lg sm:text-xl'
                  }`}
                  style={{ color: palette.accent }}
                >
                  {custom.bossName.trim()}
                </p>
              )}

              <div
                className={`w-10 h-px ${compact ? 'my-2' : 'my-3'}`}
                style={{ backgroundColor: palette.accent }}
              />

              <p
                className={`font-serif leading-relaxed max-w-[84%] ${
                  compact ? 'text-[7.5px]' : 'text-[10.5px] sm:text-[11.5px]'
                }`}
                style={{ color: palette.mutedInk }}
              >
                {custom.coverSubtitle}
              </p>
            </div>
          )}
        </div>
        {elementOverlay}
      </div>
    );
  }

  if (panel === 'back') {
    const backStyle = custom.backStyle ?? 'phifa-crest';
    const sigText = custom.backSignatureText?.trim() || 'With love, Phifa';
    const sigFont = custom.backSignatureFont ?? 'great-vibes';
    const sigFontClass = getInsideFontClass(sigFont);
    const panelWidthPx = (isWide ? 8.5 : 5.5) * PRINT_DPI;
    const baseSigPx =
      sigFont === 'great-vibes' ? 112 : sigFont === 'dancing' ? 98 : 102;
    const shrink = sigText.length > 22 ? Math.max(0.62, 22 / sigText.length) : 1;
    const sigCqw = `${(((baseSigPx * shrink) / panelWidthPx) * 100).toFixed(3)}cqw`;

    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-white select-none ${rotationClass}`}
        style={{ containerType: 'inline-size' }}
      >
        <div
          className="absolute flex flex-col items-center justify-end pb-[8%]"
          style={{
            ...frameInsetStyle,
            ...frameBorderStyle,
          }}
        >
          {backStyle === 'phifa-crest' && (
            <div className="flex flex-col items-center">
              <div
                className={`rounded-full flex items-center justify-center font-display font-semibold ${
                  compact ? 'w-6 h-6 text-[10px]' : 'w-9 h-9 text-sm'
                }`}
                style={{
                  border: `1px solid ${palette.accent}`,
                  color: palette.ink,
                }}
              >
                P
              </div>
              <span
                className={`mt-2 font-sans font-medium uppercase tracking-[0.2em] ${
                  compact ? 'text-[5.5px]' : 'text-[8px]'
                }`}
                style={{ color: palette.mutedInk }}
              >
                Phifa
              </span>
            </div>
          )}

          {backStyle === 'signature' && (
            <div className="flex flex-col items-center text-center max-w-[82%] px-2">
              <span
                className={`${sigFontClass} leading-[1.15] whitespace-nowrap`}
                style={{
                  fontSize: sigCqw,
                  color: palette.ink,
                }}
              >
                {sigText}
              </span>
              <div
                className={`${compact ? 'w-8 mt-1' : 'w-14 mt-1.5'} h-px opacity-75`}
                style={{ backgroundColor: palette.accent }}
              />
            </div>
          )}
        </div>
        {elementOverlay}
      </div>
    );
  }

  // Inside Panels using exact cqw scaling locked to 300 DPI PDF dimensions
  const spreadPlan = computeInsideSpreadPlan(custom);
  const pagePlan: InsidePagePlan =
    panel === 'insideTopOrLeft' ? spreadPlan.side1 : spreadPlan.side2;
  const fontClass = getInsideFontClass(custom.insideFont);

  const renderGuideLines = (kind: 'ruled' | 'team-grid') => {
    if (kind === 'ruled') {
      const count = isWide ? 5 : 7;
      return (
        <div className="flex flex-col justify-between w-full h-full">
          {Array.from({ length: count }).map((_, idx) => (
            <div
              key={idx}
              className="w-full h-px"
              style={{ backgroundColor: palette.hairline }}
            />
          ))}
        </div>
      );
    }
    const count = isWide ? 8 : 10;
    return (
      <div
        className={`grid grid-cols-2 w-full h-full content-center ${
          compact ? 'gap-x-4 gap-y-4' : 'gap-x-8 gap-y-7'
        }`}
      >
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="w-full h-px"
            style={{ backgroundColor: palette.hairline }}
          />
        ))}
      </div>
    );
  };

  if (pagePlan.lines.length > 0) {
    const panelWidthPx = (isWide ? 8.5 : 5.5) * PRINT_DPI;
    const spec = getInsideFontSpec(custom.insideFont, pagePlan.fontSizeScale);
    const toCqw = (px: number) => `${((px / panelWidthPx) * 100).toFixed(3)}cqw`;

    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-white select-none ${rotationClass}`}
        style={{ containerType: 'inline-size' }}
      >
        <div
          className="absolute flex flex-col justify-center text-left overflow-hidden px-[9%] py-[8%]"
          style={{
            ...frameInsetStyle,
            ...frameBorderStyle,
          }}
        >
          <div>
            {pagePlan.lines.map((line, idx) => {
              if (line.role === 'spacer') {
                return (
                  <div
                    key={idx}
                    style={{
                      height: toCqw(Math.round(24 * pagePlan.fontSizeScale)),
                    }}
                  />
                );
              }
              const px =
                line.role === 'greeting'
                  ? spec.greetingPx
                  : line.role === 'signoff'
                    ? spec.signoffPx
                    : spec.bodyPx;
              const lineHeight =
                line.role === 'greeting'
                  ? 1.2
                  : line.role === 'signoff'
                    ? 1.24
                    : spec.lineMult;
              const color =
                line.role === 'body' ? palette.mutedInk : palette.ink;
              return (
                <div
                  key={idx}
                  className={fontClass}
                  style={{
                    fontSize: toCqw(px),
                    lineHeight,
                    color,
                  }}
                >
                  {line.text || '\u00A0'}
                </div>
              );
            })}
          </div>
        </div>
        {elementOverlay}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-white select-none ${rotationClass}`}
      style={{ containerType: 'inline-size' }}
    >
      <div
        className="absolute flex flex-col justify-center px-[10%] py-[10%]"
        style={{
          ...frameInsetStyle,
          ...frameBorderStyle,
        }}
      >
        {pagePlan.showTrailingLines !== 'none' && (
          <div className={isWide ? 'h-[78%]' : 'h-[76%]'}>
            {renderGuideLines(pagePlan.showTrailingLines)}
          </div>
        )}
      </div>
      {elementOverlay}
    </div>
  );
};
