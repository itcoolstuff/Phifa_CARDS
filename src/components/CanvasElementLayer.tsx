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
import { renderLibraryDecorationDataUrl } from '../data/decorationsLibrary';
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
  showSafeGuides?: boolean;
  selectedId?: string | null;
  selectedIds?: string[];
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

type DragMode = 'move' | 'resize' | 'rotate';

interface DragItemStart {
  id: string;
  origX: number;
  origY: number;
  locked: boolean;
}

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
  groupItems: DragItemStart[];
  snapTargetsX: number[];
  snapTargetsY: number[];
}

export const CanvasElementLayer: React.FC<CanvasElementLayerProps> = ({
  panel,
  elements,
  isWide,
  interactive = false,
  showSafeGuides = false,
  selectedId = null,
  selectedIds,
  onSelectElement,
  onUpdateElement,
  onUpdateElements,
  onCommitElementSnapshot,
}) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [snapGuide, setSnapGuide] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [, setAssetTick] = useState(0);

  const panelElements = elements
    .filter((el) => el.panel === panel)
    .slice()
    .sort((a, b) => a.zIndex - b.zIndex);

  const activeSelectedIds =
    selectedIds && selectedIds.length > 0
      ? selectedIds
      : selectedId
        ? [selectedId]
        : [];
  const activeSelectedSet = new Set(activeSelectedIds);

  useEffect(() => {
    const unsub = subscribeAssets(() => setAssetTick((t) => t + 1));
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

  if (panelElements.length === 0 && !(interactive && showSafeGuides)) {
    return null;
  }

  const { widthIn } = getPanelDimensionsIn(isWide);
  const panelWidthPx = widthIn * PRINT_DPI;

  const safeMarginX = isWide ? 5.29 : 8.18;
  const safeMarginY = isWide ? 8.18 : 5.29;

  const startDrag = (
    e: React.PointerEvent,
    el: CardElement,
    mode: DragMode
  ) => {
    if (!interactive || !onUpdateElement) return;
    const isAdditive = e.shiftKey;

    if (el.locked) {
      onSelectElement?.(el.id, panel, isAdditive);
      return;
    }
    if (editingTextId === el.id && mode === 'move') return;

    e.stopPropagation();
    e.preventDefault();

    // Determine effective selection set for synchronized dragging
    let effectiveSet = new Set(activeSelectedIds);
    if (isAdditive) {
      onSelectElement?.(el.id, panel, true);
      if (effectiveSet.has(el.id)) return;
      effectiveSet.add(el.id);
    } else if (!effectiveSet.has(el.id)) {
      effectiveSet = new Set([el.id]);
      if (el.groupId) {
        panelElements
          .filter((item) => item.groupId === el.groupId)
          .forEach((item) => effectiveSet.add(item.id));
      }
      onSelectElement?.(el.id, panel, false);
    }

    const layer = layerRef.current;
    if (!layer) return;
    const rect = layer.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    onCommitElementSnapshot?.();

    const centerClientX = rect.left + (el.x / 100) * rect.width;
    const centerClientY = rect.top + (el.y / 100) * rect.height;

    const groupItems: DragItemStart[] = panelElements
      .filter((item) => effectiveSet.has(item.id) && !item.locked)
      .map((item) => ({
        id: item.id,
        origX: item.x,
        origY: item.y,
        locked: item.locked,
      }));

    // Build snap targets: center, safe margins, quarter lines, and non-moving siblings
    const snapTargetsX = [50, safeMarginX, 100 - safeMarginX, 25, 75];
    const snapTargetsY = [50, safeMarginY, 100 - safeMarginY, 25, 75];
    for (const other of panelElements) {
      if (!effectiveSet.has(other.id)) {
        snapTargetsX.push(other.x);
        snapTargetsY.push(other.y);
      }
    }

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
      groupItems,
      snapTargetsX,
      snapTargetsY,
    };

    const handleMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;

      if (d.mode === 'move') {
        let dxPct = ((ev.clientX - d.startClientX) / d.rect.width) * 100;
        let dyPct = ((ev.clientY - d.startClientY) / d.rect.height) * 100;

        let snappedX: number | null = null;
        let snappedY: number | null = null;
        const rawX = d.origX + dxPct;
        const rawY = d.origY + dyPct;

        for (const tx of d.snapTargetsX) {
          if (Math.abs(rawX - tx) < 1.5) {
            dxPct = tx - d.origX;
            snappedX = tx;
            break;
          }
        }
        for (const ty of d.snapTargetsY) {
          if (Math.abs(rawY - ty) < 1.5) {
            dyPct = ty - d.origY;
            snappedY = ty;
            break;
          }
        }

        setSnapGuide({ x: snappedX, y: snappedY });

        if (d.groupItems.length > 1 && onUpdateElements) {
          const updates: Record<string, Partial<CardElement>> = {};
          for (const item of d.groupItems) {
            updates[item.id] = {
              x: clampNumber(item.origX + dxPct, 2, 98),
              y: clampNumber(item.origY + dyPct, 2, 98),
            };
          }
          onUpdateElements(updates, false);
        } else {
          onUpdateElement(
            d.elementId,
            {
              x: clampNumber(d.origX + dxPct, 2, 98),
              y: clampNumber(d.origY + dyPct, 2, 98),
            },
            false
          );
        }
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
        for (const cardinal of [-180, -135, -90, -45, 0, 45, 90, 135, 180]) {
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
      setSnapGuide({ x: null, y: null });
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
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
          onSelectElement?.(null, panel, false);
        }
      }}
    >
      {/* Optional Print Safe-Area Guides (preview only, never printed) */}
      {interactive && showSafeGuides && (
        <div className="absolute inset-0 pointer-events-none z-40">
          <div
            className="absolute border border-dashed border-sky-500/60"
            style={{
              left: `${safeMarginX}%`,
              right: `${safeMarginX}%`,
              top: `${safeMarginY}%`,
              bottom: `${safeMarginY}%`,
            }}
          />
          <div className="absolute inset-y-0 left-1/2 -translate-x-px border-l border-dashed border-sky-400/35" />
          <div className="absolute inset-x-0 top-1/2 -translate-y-px border-t border-dashed border-sky-400/35" />
        </div>
      )}

      {/* Dynamic Snap Guides */}
      {interactive && snapGuide.x !== null && (
        <div
          className="absolute inset-y-0 -translate-x-px border-l border-[#8C5E3C]/80 pointer-events-none z-50"
          style={{ left: `${snapGuide.x}%` }}
        />
      )}
      {interactive && snapGuide.y !== null && (
        <div
          className="absolute inset-x-0 -translate-y-px border-t border-[#8C5E3C]/80 pointer-events-none z-50"
          style={{ top: `${snapGuide.y}%` }}
        />
      )}

      {panelElements.map((el) => {
        const isSelected = interactive && activeSelectedSet.has(el.id);
        const isPrimarySelected =
          isSelected && activeSelectedIds.length === 1;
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
          const letterSpacingCqw = el.letterSpacing
            ? `${((el.letterSpacing / panelWidthPx) * 100).toFixed(3)}cqw`
            : undefined;
          const alignClass =
            el.align === 'left'
              ? 'text-left'
              : el.align === 'right'
                ? 'text-right'
                : 'text-center';

          const textStyle: React.CSSProperties = {
            fontFamily: fontSpec.cssFamily,
            fontSize: fontSizeCqw,
            fontWeight: el.fontWeight ?? fontSpec.defaultWeight,
            fontStyle: el.italic ? 'italic' : 'normal',
            letterSpacing: letterSpacingCqw,
            textTransform: el.textTransform === 'uppercase' ? 'uppercase' : 'none',
            textShadow: el.textShadow
              ? `0 ${Math.max(1, Math.round(fontSizePx * 0.04)) / (panelWidthPx / 100)}cqw ${Math.max(2, Math.round(fontSizePx * 0.14)) / (panelWidthPx / 100)}cqw rgba(28, 25, 23, 0.22)`
              : undefined,
            color: el.color ?? '#1C1917',
            lineHeight: 1.24,
          };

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
                className={`w-full bg-white/85 outline-none resize-none overflow-hidden rounded-xs px-1 ${alignClass}`}
                style={textStyle}
              />
            );
          } else {
            content = (
              <div
                className={`w-full whitespace-pre-wrap break-words ${alignClass}`}
                style={textStyle}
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
                className="w-full border border-dashed border-amber-600/70 bg-amber-50/75 text-[8px] leading-tight text-amber-900 flex items-center justify-center text-center px-1 py-1.5"
                style={{ aspectRatio: String(el.aspectRatio ?? 1) }}
              >
                Logo not in this browser
              </div>
            );
          }
        } else if (el.kind === 'decoration') {
          const dataUrl = renderLibraryDecorationDataUrl(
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
                ? el.groupId
                  ? 'ring-1.5 ring-sky-600 ring-offset-2 ring-offset-transparent'
                  : 'ring-1.5 ring-[#8C5E3C] ring-offset-2 ring-offset-transparent'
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
                  isPrimarySelected && (
                    <>
                      <div
                        onPointerDown={(e) => startDrag(e, el, 'rotate')}
                        title="Drag to rotate"
                        className="absolute -top-8 left-1/2 -translate-x-1/2 p-2 pb-0 flex flex-col items-center cursor-grab active:cursor-grabbing touch-none"
                      >
                        <div className="w-3.5 h-3.5 rounded-full bg-white border-2 border-[#8C5E3C] shadow-xs" />
                        <div className="w-px h-2.5 bg-[#8C5E3C]" />
                      </div>

                      <div
                        onPointerDown={(e) => startDrag(e, el, 'resize')}
                        title="Drag to resize"
                        className="absolute -bottom-3.5 -right-3.5 p-2 flex items-center justify-center cursor-nwse-resize touch-none"
                      >
                        <div className="w-3.5 h-3.5 rounded-xs bg-white border-2 border-[#8C5E3C] shadow-xs" />
                      </div>
                    </>
                  )
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
