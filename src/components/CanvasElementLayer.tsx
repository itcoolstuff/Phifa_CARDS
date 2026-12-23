import React, { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import {
  clampNumber,
  computeProportionalHeightPct,
  getElementFontSpec,
  getPanelDimensionsIn,
  type CardElement,
  type PanelKey,
} from '../data/cardElements';
import { renderDecorationDataUrl } from '../data/christmasDecorations';
import {
  getCachedAssetById,
  resolveAssetById,
  subscribeAssets,
} from '../services/assetStore';
import { PRINT_DPI } from '../utils/insideLayout';

interface CanvasElementLayerProps {
  panel: PanelKey;
  elements: CardElement[];
  isWide: boolean;
  interactive?: boolean;
  selectedId?: string | null;
  onSelectElement?: (id: string | null, panel: PanelKey) => void;
  onUpdateElement?: (id: string, patch: Partial<CardElement>, recordUndo?: boolean) => void;
  onCommitElementSnapshot?: () => void;
}

type DragMode = 'move' | 'resize' | 'rotate';

interface DragState {
  mode: DragMode;
  elementId: string;
  startClientX: number;
  startClientY: number;
  rect: DOMRect;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  origRotation: number;
  aspectRatio?: number;
  kind: CardElement['kind'];
  centerClientX: number;
  centerClientY: number;
}

export const CanvasElementLayer: React.FC<CanvasElementLayerProps> = ({
  panel,
  elements,
  isWide,
  interactive = false,
  selectedId = null,
  onSelectElement,
  onUpdateElement,
  onCommitElementSnapshot,
}) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [snapGuide, setSnapGuide] = useState<{ x: boolean; y: boolean }>({
    x: false,
    y: false,
  });
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [, setAssetTick] = useState(0);

  const panelElements = elements
    .filter((el) => el.panel === panel)
    .slice()
    .sort((a, b) => a.zIndex - b.zIndex);

  useEffect(() => {
    const unsub = subscribeAssets(() => setAssetTick((t) => t + 1));
    // Ensure referenced logo assets are hydrated from IndexedDB
    for (const el of panelElements) {
      if (el.kind === 'logo' && el.assetId && !getCachedAssetById(el.assetId)) {
        void resolveAssetById(el.assetId).then((found) => {
          if (found) setAssetTick((t) => t + 1);
        });
      }
    }
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elements, panel]);

  if (panelElements.length === 0) return null;

  const { widthIn } = getPanelDimensionsIn(isWide);
  const panelWidthPx = widthIn * PRINT_DPI;

  const startDrag = (
    e: React.PointerEvent,
    el: CardElement,
    mode: DragMode
  ) => {
    if (!interactive || !onUpdateElement) return;
    if (el.locked) {
      onSelectElement?.(el.id, panel);
      return;
    }
    if (editingTextId === el.id && mode === 'move') return;

    e.stopPropagation();
    e.preventDefault();
    onSelectElement?.(el.id, panel);

    const layer = layerRef.current;
    if (!layer) return;
    const rect = layer.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    onCommitElementSnapshot?.();

    const centerClientX = rect.left + (el.x / 100) * rect.width;
    const centerClientY = rect.top + (el.y / 100) * rect.height;

    dragRef.current = {
      mode,
      elementId: el.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      rect,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origH: el.height,
      origRotation: el.rotation,
      aspectRatio: el.aspectRatio,
      kind: el.kind,
      centerClientX,
      centerClientY,
    };

    const handleMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;

      if (d.mode === 'move') {
        const dxPct = ((ev.clientX - d.startClientX) / d.rect.width) * 100;
        const dyPct = ((ev.clientY - d.startClientY) / d.rect.height) * 100;
        let nx = clampNumber(d.origX + dxPct, 2, 98);
        let ny = clampNumber(d.origY + dyPct, 2, 98);

        let snapX = false;
        let snapY = false;
        if (Math.abs(nx - 50) < 1.8) {
          nx = 50;
          snapX = true;
        }
        if (Math.abs(ny - 50) < 1.8) {
          ny = 50;
          snapY = true;
        }
        setSnapGuide({ x: snapX, y: snapY });
        onUpdateElement(d.elementId, { x: nx, y: ny }, false);
      } else if (d.mode === 'resize') {
        const dxPct = ((ev.clientX - d.startClientX) / d.rect.width) * 100;
        const nextW = clampNumber(d.origW + dxPct * 2, 4, 96);
        if ((d.kind === 'logo' || d.kind === 'decoration') && d.aspectRatio) {
          const nextH = computeProportionalHeightPct(nextW, d.aspectRatio, isWide);
          onUpdateElement(
            d.elementId,
            { width: nextW, height: nextH },
            false
          );
        } else {
          onUpdateElement(d.elementId, { width: nextW }, false);
        }
      } else if (d.mode === 'rotate') {
        const angleRad = Math.atan2(
          ev.clientY - d.centerClientY,
          ev.clientX - d.centerClientX
        );
        let deg = Math.round((angleRad * 180) / Math.PI + 90);
        if (deg > 180) deg -= 360;
        if (deg < -180) deg += 360;
        // Soft snap to cardinal angles
        for (const cardinal of [-180, -90, 0, 90, 180]) {
          if (Math.abs(deg - cardinal) <= 4) {
            deg = cardinal;
            break;
          }
        }
        onUpdateElement(d.elementId, { rotation: deg }, false);
      }
    };

    const handleUp = () => {
      dragRef.current = null;
      setSnapGuide({ x: false, y: false });
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <div
      ref={layerRef}
      className={`absolute inset-0 z-20 ${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      onPointerDown={(e) => {
        if (interactive && e.target === layerRef.current) {
          setEditingTextId(null);
          onSelectElement?.(null, panel);
        }
      }}
    >
      {/* Center Snap Guides */}
      {interactive && snapGuide.x && (
        <div className="absolute inset-y-0 left-1/2 -translate-x-px border-l border-[#8C5E3C]/70 pointer-events-none z-50" />
      )}
      {interactive && snapGuide.y && (
        <div className="absolute inset-x-0 top-1/2 -translate-y-px border-t border-[#8C5E3C]/70 pointer-events-none z-50" />
      )}

      {panelElements.map((el) => {
        const isSelected = interactive && selectedId === el.id;
        const isEditingThisText = interactive && editingTextId === el.id;

        const baseStyle: React.CSSProperties = {
          left: `${el.x}%`,
          top: `${el.y}%`,
          width: `${el.width}%`,
          transform: `translate(-50%, -50%) rotate(${el.rotation}deg)`,
          opacity: el.opacity,
          zIndex: el.zIndex,
          touchAction: interactive && !el.locked ? 'none' : undefined,
        };

        let content: React.ReactNode = null;

        if (el.kind === 'text') {
          const fontSpec = getElementFontSpec(el.font);
          const fontSizePx = el.fontSize ?? 78;
          const fontSizeCqw = `${((fontSizePx / panelWidthPx) * 100).toFixed(3)}cqw`;
          const alignClass =
            el.align === 'left'
              ? 'text-left'
              : el.align === 'right'
                ? 'text-right'
                : 'text-center';

          if (isEditingThisText) {
            content = (
              <textarea
                autoFocus
                rows={Math.max(1, (el.text || '').split('\n').length)}
                value={el.text ?? ''}
                onChange={(e) =>
                  onUpdateElement?.(el.id, { text: e.target.value.slice(0, 600) }, false)
                }
                onBlur={() => setEditingTextId(null)}
                onPointerDown={(e) => e.stopPropagation()}
                className={`w-full bg-white/80 outline-none resize-none overflow-hidden rounded-xs px-1 ${alignClass}`}
                style={{
                  fontFamily: fontSpec.cssFamily,
                  fontSize: fontSizeCqw,
                  fontWeight: el.fontWeight ?? fontSpec.defaultWeight,
                  color: el.color ?? '#1C1917',
                  lineHeight: 1.24,
                }}
              />
            );
          } else {
            content = (
              <div
                className={`w-full whitespace-pre-wrap break-words ${alignClass}`}
                style={{
                  fontFamily: fontSpec.cssFamily,
                  fontSize: fontSizeCqw,
                  fontWeight: el.fontWeight ?? fontSpec.defaultWeight,
                  color: el.color ?? '#1C1917',
                  lineHeight: 1.24,
                }}
              >
                {el.text || 'Your Text'}
              </div>
            );
          }
        } else if (el.kind === 'logo') {
          const asset = getCachedAssetById(el.assetId);
          if (asset) {
            content = (
              <img
                src={asset.dataUrl}
                alt={asset.name}
                draggable={false}
                className="w-full h-auto block pointer-events-none select-none"
                style={{
                  aspectRatio: String(el.aspectRatio ?? asset.aspectRatio ?? 1),
                  objectFit: 'contain',
                }}
              />
            );
          } else {
            content = (
              <div
                className="w-full border border-dashed border-amber-600/70 bg-amber-50/70 text-[9px] text-amber-900 flex items-center justify-center text-center px-1 py-2"
                style={{ aspectRatio: String(el.aspectRatio ?? 1) }}
              >
                Logo not in this browser
              </div>
            );
          }
        } else if (el.kind === 'decoration') {
          const dataUrl = renderDecorationDataUrl(
            el.decorationId ?? '',
            el.color,
            el.secondaryColor
          );
          if (dataUrl) {
            content = (
              <img
                src={dataUrl}
                alt={el.decorationId ?? 'Decoration'}
                draggable={false}
                className="w-full h-auto block pointer-events-none select-none"
                style={{
                  aspectRatio: String(el.aspectRatio ?? 1),
                  objectFit: 'contain',
                }}
              />
            );
          }
        }

        return (
          <div
            key={el.id}
            style={baseStyle}
            onPointerDown={(e) => {
              if (!interactive) return;
              startDrag(e, el, 'move');
            }}
            onDoubleClick={(e) => {
              if (!interactive || el.locked || el.kind !== 'text') return;
              e.stopPropagation();
              onCommitElementSnapshot?.();
              setEditingTextId(el.id);
            }}
            className={`absolute ${
              interactive
                ? el.locked
                  ? 'cursor-default'
                  : 'cursor-move'
                : 'pointer-events-none'
            } ${
              isSelected
                ? 'ring-1.5 ring-[#8C5E3C] ring-offset-2 ring-offset-transparent'
                : interactive
                  ? 'hover:ring-1 hover:ring-[#8C5E3C]/40'
                  : ''
            }`}
          >
            {content}

            {isSelected && (
              <>
                {el.locked ? (
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-zinc-900 text-white rounded px-1 py-0.5 flex items-center gap-0.5 text-[8px] pointer-events-none shadow-xs">
                    <Lock className="w-2.5 h-2.5" />
                  </div>
                ) : (
                  <>
                    {/* Rotation Handle */}
                    <div
                      onPointerDown={(e) => startDrag(e, el, 'rotate')}
                      title="Drag to rotate"
                      className="absolute -top-6 left-1/2 -translate-x-1/2 flex flex-col items-center cursor-grab active:cursor-grabbing"
                    >
                      <div className="w-3.5 h-3.5 rounded-full bg-white border-2 border-[#8C5E3C] shadow-xs" />
                      <div className="w-px h-2.5 bg-[#8C5E3C]" />
                    </div>

                    {/* Bottom-Right Resize Handle */}
                    <div
                      onPointerDown={(e) => startDrag(e, el, 'resize')}
                      title="Drag to resize"
                      className="absolute -bottom-2 -right-2 w-3.5 h-3.5 rounded-xs bg-white border-2 border-[#8C5E3C] shadow-xs cursor-nwse-resize"
                    />
                  </>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
