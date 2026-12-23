import React, { useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignHorizontalDistributeCenter,
  AlignLeft,
  AlignRight,
  AlignVerticalDistributeCenter,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Group,
  ImagePlus,
  Italic,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Type,
  Ungroup,
  Unlock,
  Upload,
} from 'lucide-react';
import {
  ELEMENT_FONT_OPTIONS,
  MAX_ELEMENTS_PER_CARD,
  clampNumber,
  computeProportionalHeightPct,
  type CardElement,
  type CardElementFont,
  type ElementFontWeight,
  type ElementTextAlign,
  type PanelKey,
} from '../data/cardElements';
import {
  DECORATION_CATEGORIES,
  findDecorationById,
  loadFavoriteDecorationIds,
  renderLibraryDecorationDataUrl,
  saveFavoriteDecorationIds,
  searchDecorations,
  type DecorationCategory,
  type LibraryDecoration,
} from '../data/decorationsLibrary';
import type { AssistantRefinement } from '../utils/designAssistant';
import {
  deleteLogoAsset,
  saveUploadedLogo,
  type StoredLogoAsset,
} from '../services/assetStore';

export type AlignAction =
  | 'left'
  | 'centerX'
  | 'right'
  | 'top'
  | 'centerY'
  | 'bottom';

interface ElementsInspectorProps {
  activePanel: PanelKey;
  isTopFold: boolean;
  isDoubleSided: boolean;
  elements: CardElement[];
  selectedElementId: string | null;
  selectedElementIds: string[];
  logoAssets: StoredLogoAsset[];
  paletteInk: string;
  paletteAccent: string;
  showSafeGuides: boolean;
  onToggleSafeGuides: () => void;
  onChangePanel: (panel: PanelKey) => void;
  onSelectElement: (id: string | null, additive?: boolean) => void;
  onAddText: () => void;
  onAddLogo: (asset: StoredLogoAsset) => void;
  onAddDecoration: (decoration: LibraryDecoration) => void;
  onReplaceDecoration: (elementId: string, decoration: LibraryDecoration) => void;
  onUpdateElement: (
    id: string,
    patch: Partial<CardElement>,
    recordUndo?: boolean
  ) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onReorderElement: (
    id: string,
    direction: 'forward' | 'backward' | 'front' | 'back'
  ) => void;
  onAlignSelected: (action: AlignAction) => void;
  onDistributeSelected: (axis: 'horizontal' | 'vertical') => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onOpenAiAssistant: () => void;
  onShuffleDecorations: () => void;
  onImproveLayout: () => void;
  onRefinePanel: (refinement: AssistantRefinement) => void;
  onLogoLibraryChanged: () => void;
}

const WEIGHT_OPTIONS: { value: ElementFontWeight; label: string }[] = [
  { value: 400, label: '400' },
  { value: 500, label: '500' },
  { value: 600, label: '600' },
  { value: 700, label: '700' },
];

export const ElementsInspector: React.FC<ElementsInspectorProps> = ({
  activePanel,
  isTopFold,
  isDoubleSided,
  elements,
  selectedElementId,
  selectedElementIds,
  logoAssets,
  paletteInk,
  paletteAccent,
  showSafeGuides,
  onToggleSafeGuides,
  onChangePanel,
  onSelectElement,
  onAddText,
  onAddLogo,
  onAddDecoration,
  onReplaceDecoration,
  onUpdateElement,
  onDuplicateSelected,
  onDeleteSelected,
  onReorderElement,
  onAlignSelected,
  onDistributeSelected,
  onGroupSelected,
  onUngroupSelected,
  onOpenAiAssistant,
  onShuffleDecorations,
  onImproveLayout,
  onRefinePanel,
  onLogoLibraryChanged,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showLogoLibrary, setShowLogoLibrary] = useState(false);
  const [showDecorations, setShowDecorations] = useState(true);
  const [confirmDeleteAssetId, setConfirmDeleteAssetId] = useState<string | null>(null);

  const [decQuery, setDecQuery] = useState('');
  const [decCategory, setDecCategory] = useState<
    'all' | 'favorites' | DecorationCategory
  >('all');
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() =>
    loadFavoriteDecorationIds()
  );
  const [replaceMode, setReplaceMode] = useState(false);

  const isWide = isTopFold;
  const panelElements = elements
    .filter((el) => el.panel === activePanel)
    .slice()
    .sort((a, b) => b.zIndex - a.zIndex);

  const effectiveSelectedIds =
    selectedElementIds.length > 0
      ? selectedElementIds
      : selectedElementId
        ? [selectedElementId]
        : [];
  const selectedSet = new Set(effectiveSelectedIds);
  const selectedItems = elements.filter((el) => selectedSet.has(el.id));
  const selected = selectedItems.length === 1 ? selectedItems[0] : null;
  const hasGroupSelected = selectedItems.some((el) => Boolean(el.groupId));
  const canGroup = selectedItems.length >= 2;
  const canDistribute = selectedItems.length >= 3;
  const anyUnlockedSelected = selectedItems.some((el) => !el.locked);
  const allLockedSelected =
    selectedItems.length > 0 && selectedItems.every((el) => el.locked);

  const canAddMore = elements.length < MAX_ELEMENTS_PER_CARD;

  const filteredDecorations = useMemo(
    () => searchDecorations(decQuery, decCategory, favoriteIds),
    [decQuery, decCategory, favoriteIds]
  );

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveFavoriteDecorationIds(next);
      return next;
    });
  };

  const panelTabs: { id: PanelKey; label: string; disabled?: boolean }[] = [
    { id: 'front', label: 'Front' },
    { id: 'back', label: 'Back' },
    {
      id: 'insideTopOrLeft',
      label: isTopFold ? 'In Top' : 'In Left',
      disabled: !isDoubleSided,
    },
    {
      id: 'insideMain',
      label: isTopFold ? 'In Bot' : 'In Right',
      disabled: !isDoubleSided,
    },
  ];

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      const saved = await saveUploadedLogo(file);
      onLogoLibraryChanged();
      setShowLogoLibrary(true);
      if (canAddMore) {
        onAddLogo(saved);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload this logo.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    setConfirmDeleteAssetId(null);
    await deleteLogoAsset(assetId);
    onLogoLibraryChanged();
  };

  const handleWidthChange = (nextWidth: number) => {
    if (!selected) return;
    const clampedW = clampNumber(nextWidth, 4, 96);
    if (
      (selected.kind === 'logo' || selected.kind === 'decoration') &&
      selected.aspectRatio
    ) {
      const nextH = computeProportionalHeightPct(
        clampedW,
        selected.aspectRatio,
        isWide
      );
      onUpdateElement(selected.id, { width: clampedW, height: nextH });
    } else {
      onUpdateElement(selected.id, { width: clampedW });
    }
  };

  const handleHeightChange = (nextHeight: number) => {
    if (!selected) return;
    const clampedH = clampNumber(nextHeight, 2, 98);
    if (
      (selected.kind === 'logo' || selected.kind === 'decoration') &&
      selected.aspectRatio
    ) {
      const ratioW = isWide ? 8.5 / 5.5 : 5.5 / 8.5;
      const nextW = clampNumber(
        (clampedH * selected.aspectRatio) / ratioW,
        4,
        96
      );
      onUpdateElement(selected.id, { width: nextW, height: clampedH });
    } else {
      onUpdateElement(selected.id, { height: clampedH });
    }
  };

  const selectedFontMeta = selected
    ? ELEMENT_FONT_OPTIONS.find((f) => f.id === selected.font)
    : undefined;

  return (
    <div className="space-y-3.5">
      {/* Target Panel Switcher */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-zinc-600">
          Editing Panel
        </span>
        <label className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-zinc-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showSafeGuides}
            onChange={onToggleSafeGuides}
            className="w-3.5 h-3.5 accent-sky-600 rounded"
          />
          <span>Safe Guides</span>
        </label>
      </div>
      <div className="grid grid-cols-4 gap-1 p-1 bg-[#EFECE5] rounded-md -mt-2">
        {panelTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            disabled={tab.disabled}
            onClick={() => onChangePanel(tab.id)}
            className={`px-2 py-1.5 text-[11px] font-medium rounded transition-colors text-center whitespace-nowrap ${
              tab.disabled
                ? 'text-zinc-400 cursor-not-allowed'
                : activePanel === tab.id
                  ? 'bg-white text-zinc-900 shadow-xs cursor-pointer'
                  : 'text-zinc-600 hover:text-zinc-900 cursor-pointer'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Quick Actions: AI Composer, Text, Logo Upload */}
      <button
        type="button"
        onClick={onOpenAiAssistant}
        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg transition-colors cursor-pointer"
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>AI Design Assistant &amp; Variations</span>
      </button>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={!canAddMore}
          onClick={onAddText}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-900 bg-[#FAF9F6] hover:bg-[#EFECE5] disabled:opacity-45 border border-[#DFD9CE] rounded-lg transition-colors cursor-pointer"
        >
          <Type className="w-3.5 h-3.5" />
          <span>Add Text</span>
        </button>

        <button
          type="button"
          disabled={isUploading || !canAddMore}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-900 bg-[#FAF9F6] hover:bg-[#EFECE5] disabled:opacity-45 border border-[#DFD9CE] rounded-lg transition-colors cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{isUploading ? 'Saving...' : 'Upload Logo'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
          onChange={(e) => void handleFileSelected(e)}
          className="hidden"
        />
      </div>

      {/* Quick Layout Assist Strip */}
      {panelElements.length > 0 && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onShuffleDecorations}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 bg-white hover:bg-[#FAF7F2] border border-[#E5DFD5] rounded-md transition-colors cursor-pointer"
              title="Swap unlocked decorations on this panel with fresh matches"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Shuffle Decors</span>
            </button>
            <button
              type="button"
              onClick={onImproveLayout}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 bg-white hover:bg-[#FAF7F2] border border-[#E5DFD5] rounded-md transition-colors cursor-pointer"
              title="Auto-balance spacing and center alignment for unlocked elements"
            >
              <Sparkles className="w-3 h-3 text-[#8C5E3C]" />
              <span>Improve Layout</span>
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: 'more-elegant', label: 'Elegant' },
                { id: 'simpler', label: 'Simpler' },
                { id: 'more-colorful', label: 'Colorful' },
                { id: 'more-festive', label: 'Festive' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onRefinePanel(opt.id)}
                className="px-1.5 py-1 text-[10px] font-medium text-zinc-600 bg-[#FAF9F6] hover:bg-[#EFECE5] hover:text-zinc-900 border border-[#E5DFD5] rounded transition-colors cursor-pointer"
                title={`Restyle unlocked elements on this panel to feel ${opt.label.toLowerCase()}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {uploadError && (
        <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-md px-2.5 py-1.5">
          {uploadError}
        </p>
      )}

      {/* Multi-Select Action Bar */}
      {selectedItems.length >= 2 && (
        <div className="p-3 bg-[#F3F6FA] border border-sky-200 rounded-lg space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-900">
              {selectedItems.length} Elements Selected
            </span>
            <div className="flex items-center gap-1">
              {canGroup && (
                <button
                  type="button"
                  onClick={onGroupSelected}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-medium text-zinc-800 bg-white hover:bg-sky-50 border border-sky-200 rounded cursor-pointer"
                  title="Group selected elements"
                >
                  <Group className="w-3 h-3" />
                  <span>Group</span>
                </button>
              )}
              {hasGroupSelected && (
                <button
                  type="button"
                  onClick={onUngroupSelected}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-medium text-zinc-800 bg-white hover:bg-sky-50 border border-sky-200 rounded cursor-pointer"
                  title="Ungroup selected elements"
                >
                  <Ungroup className="w-3 h-3" />
                  <span>Ungroup</span>
                </button>
              )}
              <button
                type="button"
                disabled={!canAddMore}
                onClick={onDuplicateSelected}
                className="p-1 text-zinc-700 hover:bg-white rounded cursor-pointer disabled:opacity-40"
                title="Duplicate selected"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!anyUnlockedSelected}
                onClick={onDeleteSelected}
                className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer disabled:opacity-40"
                title="Delete unlocked selected"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-1">
            {(
              [
                { id: 'left', label: 'L', title: 'Align left edges' },
                { id: 'centerX', label: 'CH', title: 'Align horizontal centers' },
                { id: 'right', label: 'R', title: 'Align right edges' },
                { id: 'top', label: 'T', title: 'Align top edges' },
                { id: 'centerY', label: 'CV', title: 'Align vertical centers' },
                { id: 'bottom', label: 'B', title: 'Align bottom edges' },
              ] as { id: AlignAction; label: string; title: string }[]
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={!anyUnlockedSelected}
                onClick={() => onAlignSelected(btn.id)}
                title={btn.title}
                className="py-1 text-[10px] font-semibold text-zinc-700 bg-white hover:bg-sky-50 disabled:opacity-40 border border-sky-200 rounded cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>

          {canDistribute && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onDistributeSelected('horizontal')}
                className="inline-flex items-center justify-center gap-1 py-1 text-[10.5px] font-medium text-zinc-800 bg-white hover:bg-sky-50 border border-sky-200 rounded cursor-pointer"
              >
                <AlignHorizontalDistributeCenter className="w-3 h-3" />
                <span>Distribute X</span>
              </button>
              <button
                type="button"
                onClick={() => onDistributeSelected('vertical')}
                className="inline-flex items-center justify-center gap-1 py-1 text-[10.5px] font-medium text-zinc-800 bg-white hover:bg-sky-50 border border-sky-200 rounded cursor-pointer"
              >
                <AlignVerticalDistributeCenter className="w-3 h-3" />
                <span>Distribute Y</span>
              </button>
            </div>
          )}

          {allLockedSelected && (
            <p className="text-[10.5px] text-zinc-500">
              All selected elements are locked.
            </p>
          )}
        </div>
      )}

      {/* Selected Single Element Controls */}
      {selected && (
        <div className="p-3 bg-[#FAF9F6] border border-[#E5DFD5] rounded-lg space-y-2.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EAE4D9]">
            <div className="min-w-0 flex items-center gap-1.5">
              <span className="text-xs font-semibold text-zinc-900 truncate capitalize">
                {selected.kind === 'decoration'
                  ? findDecorationById(selected.decorationId)?.label ?? 'Decoration'
                  : selected.kind === 'logo'
                    ? selected.assetName || 'Uploaded Logo'
                    : 'Text Box'}
              </span>
              {selected.groupId && (
                <span className="text-[9px] font-semibold px-1 py-0.5 bg-sky-100 text-sky-800 rounded uppercase">
                  Grp
                </span>
              )}
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onReorderElement(selected.id, 'back')}
                title="Send to back"
                className="p-1 text-zinc-600 hover:bg-[#EFECE5] rounded cursor-pointer"
              >
                <ArrowDownToLine className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onReorderElement(selected.id, 'backward')}
                title="Send backward"
                className="p-1 text-zinc-600 hover:bg-[#EFECE5] rounded cursor-pointer"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onReorderElement(selected.id, 'forward')}
                title="Bring forward"
                className="p-1 text-zinc-600 hover:bg-[#EFECE5] rounded cursor-pointer"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onReorderElement(selected.id, 'front')}
                title="Bring to front"
                className="p-1 text-zinc-600 hover:bg-[#EFECE5] rounded cursor-pointer"
              >
                <ArrowUpToLine className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateElement(selected.id, { locked: !selected.locked })
                }
                title={selected.locked ? 'Unlock element' : 'Lock element (AI will keep it unchanged)'}
                className={`p-1 rounded cursor-pointer ${
                  selected.locked
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-[#EFECE5]'
                }`}
              >
                {selected.locked ? (
                  <Lock className="w-3 h-3" />
                ) : (
                  <Unlock className="w-3 h-3" />
                )}
              </button>
              <button
                type="button"
                disabled={!canAddMore}
                onClick={onDuplicateSelected}
                title="Duplicate"
                className="p-1 text-zinc-600 hover:bg-[#EFECE5] disabled:opacity-40 rounded cursor-pointer"
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={selected.locked}
                onClick={onDeleteSelected}
                title={selected.locked ? 'Unlock to delete' : 'Delete element'}
                className="p-1 text-zinc-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-35 rounded cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {selected.groupId && (
            <button
              type="button"
              onClick={onUngroupSelected}
              className="w-full inline-flex items-center justify-center gap-1 py-1 text-[10.5px] font-medium text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded cursor-pointer"
            >
              <Ungroup className="w-3 h-3" />
              <span>Ungroup</span>
            </button>
          )}

          {/* Text Controls */}
          {selected.kind === 'text' && (
            <div className="space-y-2.5">
              <textarea
                rows={2}
                maxLength={600}
                value={selected.text ?? ''}
                onChange={(e) =>
                  onUpdateElement(selected.id, { text: e.target.value })
                }
                placeholder="Type text... supports {{name}} and {{message}}"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DFD9CE] rounded-md focus:outline-none focus:border-zinc-900 resize-y"
              />
              <div className="flex items-center gap-1.5 text-[10px]">
                <span className="text-zinc-500">Insert:</span>
                {['{{name}}', '{{message}}'].map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() =>
                      onUpdateElement(selected.id, {
                        text: `${selected.text ?? ''}${selected.text ? ' ' : ''}${token}`.slice(
                          0,
                          600
                        ),
                      })
                    }
                    className="px-1.5 py-0.5 bg-white hover:bg-[#EFECE5] border border-[#DFD9CE] rounded font-mono text-zinc-700 cursor-pointer"
                  >
                    {token}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-medium text-zinc-600 mb-0.5">
                    Font
                  </label>
                  <select
                    value={selected.font ?? 'playfair'}
                    onChange={(e) => {
                      const nextFont = e.target.value as CardElementFont;
                      const spec = ELEMENT_FONT_OPTIONS.find(
                        (f) => f.id === nextFont
                      );
                      onUpdateElement(selected.id, {
                        font: nextFont,
                        fontWeight: spec?.defaultWeight ?? 500,
                      });
                    }}
                    className="w-full px-2 py-1 text-xs bg-white border border-[#DFD9CE] rounded-md"
                  >
                    {ELEMENT_FONT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10.5px] font-medium text-zinc-600 mb-0.5">
                    Weight
                  </label>
                  <div className="grid grid-cols-4 gap-0.5">
                    {WEIGHT_OPTIONS.map((w) => (
                      <button
                        key={w.value}
                        type="button"
                        disabled={!selectedFontMeta?.supportsWeights && w.value !== 400}
                        onClick={() =>
                          onUpdateElement(selected.id, { fontWeight: w.value })
                        }
                        className={`py-1 text-[10px] font-medium rounded border cursor-pointer disabled:opacity-35 ${
                          (selected.fontWeight ?? 500) === w.value
                            ? 'bg-zinc-900 text-white border-zinc-900'
                            : 'bg-white text-zinc-600 border-[#DFD9CE]'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex items-center justify-between text-[10.5px] font-medium text-zinc-600">
                    <span>Size</span>
                    <span>{selected.fontSize ?? 78}px</span>
                  </div>
                  <input
                    type="range"
                    min={24}
                    max={220}
                    step={2}
                    value={selected.fontSize ?? 78}
                    onChange={(e) =>
                      onUpdateElement(selected.id, {
                        fontSize: Number(e.target.value),
                      })
                    }
                    className="w-full accent-zinc-900 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[10.5px] font-medium text-zinc-600">
                    <span>Tracking</span>
                    <span>{selected.letterSpacing ?? 0}px</span>
                  </div>
                  <input
                    type="range"
                    min={-2}
                    max={22}
                    step={1}
                    value={selected.letterSpacing ?? 0}
                    onChange={(e) =>
                      onUpdateElement(selected.id, {
                        letterSpacing: Number(e.target.value),
                      })
                    }
                    className="w-full accent-zinc-900 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'left', Icon: AlignLeft },
                      { id: 'center', Icon: AlignCenter },
                      { id: 'right', Icon: AlignRight },
                    ] as { id: ElementTextAlign; Icon: React.FC<{ className?: string }> }[]
                  ).map(({ id, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateElement(selected.id, { align: id })}
                      className={`p-1.5 rounded border cursor-pointer ${
                        (selected.align ?? 'center') === id
                          ? 'bg-zinc-900 text-white border-zinc-900'
                          : 'bg-white text-zinc-600 border-[#DFD9CE]'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                    </button>
                  ))}
                  <button
                    type="button"
                    title="Italic"
                    onClick={() =>
                      onUpdateElement(selected.id, { italic: !selected.italic })
                    }
                    className={`p-1.5 rounded border cursor-pointer ${
                      selected.italic
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-600 border-[#DFD9CE]'
                    }`}
                  >
                    <Italic className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="Uppercase"
                    onClick={() =>
                      onUpdateElement(selected.id, {
                        textTransform:
                          selected.textTransform === 'uppercase'
                            ? 'none'
                            : 'uppercase',
                      })
                    }
                    className={`px-1.5 py-1 text-[10px] font-bold rounded border cursor-pointer ${
                      selected.textTransform === 'uppercase'
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-600 border-[#DFD9CE]'
                    }`}
                  >
                    AA
                  </button>
                  <button
                    type="button"
                    title="Subtle shadow"
                    onClick={() =>
                      onUpdateElement(selected.id, {
                        textShadow: !selected.textShadow,
                      })
                    }
                    className={`px-1.5 py-1 text-[10px] font-semibold rounded border cursor-pointer ${
                      selected.textShadow
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-600 border-[#DFD9CE]'
                    }`}
                  >
                    Sh
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  aria-label="Text color"
                  value={selected.color ?? '#1C1917'}
                  onChange={(e) =>
                    onUpdateElement(selected.id, {
                      color: e.target.value.toUpperCase(),
                    })
                  }
                  className="w-6 h-6 rounded border border-[#DFD9CE] cursor-pointer p-0 bg-white"
                />
                {[paletteInk, paletteAccent, '#9E2A32', '#1D4A35', '#FFFFFF'].map(
                  (swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      title={`Use ${swatch}`}
                      onClick={() =>
                        onUpdateElement(selected.id, { color: swatch })
                      }
                      className="w-5 h-5 rounded-full border border-zinc-300 cursor-pointer"
                      style={{ backgroundColor: swatch }}
                    />
                  )
                )}
              </div>
            </div>
          )}

          {/* Decoration Recolor + Replace Toggle */}
          {selected.kind === 'decoration' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-2 text-[11px] font-medium text-zinc-700 bg-white border border-[#DFD9CE] rounded-md px-2 py-1.5 cursor-pointer">
                  <input
                    type="color"
                    value={selected.color ?? '#1D4A35'}
                    onChange={(e) =>
                      onUpdateElement(selected.id, {
                        color: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-5 h-5 rounded border-0 p-0 cursor-pointer"
                  />
                  <span>Primary</span>
                </label>
                <label className="flex items-center gap-2 text-[11px] font-medium text-zinc-700 bg-white border border-[#DFD9CE] rounded-md px-2 py-1.5 cursor-pointer">
                  <input
                    type="color"
                    value={selected.secondaryColor ?? '#B8333A'}
                    onChange={(e) =>
                      onUpdateElement(selected.id, {
                        secondaryColor: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-5 h-5 rounded border-0 p-0 cursor-pointer"
                  />
                  <span>Accent</span>
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReplaceMode((v) => !v);
                  setShowDecorations(true);
                }}
                className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                  replaceMode
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white text-zinc-700 border-[#DFD9CE] hover:bg-[#EFECE5]'
                }`}
              >
                <RefreshCw className="w-3 h-3" />
                <span>
                  {replaceMode
                    ? 'Pick a decoration below to replace...'
                    : 'Replace This Decoration'}
                </span>
              </button>
            </div>
          )}

          {/* Precise X / Y / W / H Numeric Controls */}
          <div className="grid grid-cols-4 gap-1.5">
            <div>
              <label className="block text-[9.5px] font-medium text-zinc-500">
                X %
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                disabled={selected.locked}
                value={Number(selected.x.toFixed(1))}
                onChange={(e) =>
                  onUpdateElement(selected.id, {
                    x: clampNumber(Number(e.target.value), 0, 100, selected.x),
                  })
                }
                className="w-full px-1.5 py-1 text-[11px] bg-white border border-[#DFD9CE] rounded disabled:opacity-45"
              />
            </div>
            <div>
              <label className="block text-[9.5px] font-medium text-zinc-500">
                Y %
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                disabled={selected.locked}
                value={Number(selected.y.toFixed(1))}
                onChange={(e) =>
                  onUpdateElement(selected.id, {
                    y: clampNumber(Number(e.target.value), 0, 100, selected.y),
                  })
                }
                className="w-full px-1.5 py-1 text-[11px] bg-white border border-[#DFD9CE] rounded disabled:opacity-45"
              />
            </div>
            <div>
              <label className="block text-[9.5px] font-medium text-zinc-500">
                W %
              </label>
              <input
                type="number"
                min={4}
                max={96}
                step={0.5}
                disabled={selected.locked}
                value={Number(selected.width.toFixed(1))}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
                className="w-full px-1.5 py-1 text-[11px] bg-white border border-[#DFD9CE] rounded disabled:opacity-45"
              />
            </div>
            <div>
              <label className="block text-[9.5px] font-medium text-zinc-500">
                H %
              </label>
              <input
                type="number"
                min={2}
                max={98}
                step={0.5}
                disabled={selected.locked}
                value={Number(selected.height.toFixed(1))}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
                className="w-full px-1.5 py-1 text-[11px] bg-white border border-[#DFD9CE] rounded disabled:opacity-45"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex items-center justify-between text-[10.5px] font-medium text-zinc-600">
                <span>Rotate</span>
                <span>{Math.round(selected.rotation)}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                disabled={selected.locked}
                value={selected.rotation}
                onChange={(e) =>
                  onUpdateElement(selected.id, {
                    rotation: Number(e.target.value),
                  })
                }
                className="w-full accent-zinc-900 cursor-pointer disabled:opacity-40"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-[10.5px] font-medium text-zinc-600">
                <span>Opacity</span>
                <span>{Math.round(selected.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={selected.opacity}
                onChange={(e) =>
                  onUpdateElement(selected.id, {
                    opacity: Number(e.target.value),
                  })
                }
                className="w-full accent-zinc-900 cursor-pointer"
              />
            </div>
          </div>

          {/* 1-Click Safe-Margin Alignment */}
          <div className="grid grid-cols-6 gap-1 pt-0.5">
            {(
              [
                { id: 'left', label: 'L', title: 'Align left margin' },
                { id: 'centerX', label: 'CH', title: 'Center horizontally' },
                { id: 'right', label: 'R', title: 'Align right margin' },
                { id: 'top', label: 'T', title: 'Align top margin' },
                { id: 'centerY', label: 'CV', title: 'Center vertically' },
                { id: 'bottom', label: 'B', title: 'Align bottom margin' },
              ] as { id: AlignAction; label: string; title: string }[]
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={selected.locked}
                title={btn.title}
                onClick={() => onAlignSelected(btn.id)}
                className="py-1 text-[10px] font-semibold text-zinc-700 bg-white hover:bg-[#EFECE5] disabled:opacity-40 border border-[#DFD9CE] rounded cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Searchable Expanded Vector Decoration Library */}
      <div className="border border-[#E5DFD5] rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDecorations((v) => !v)}
          className="w-full px-3 py-2 bg-[#FAF9F6] flex items-center justify-between text-xs font-semibold text-zinc-800 cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#8C5E3C]" />
            <span>
              Design Elements ({filteredDecorations.length})
              {replaceMode && selected?.kind === 'decoration' ? ' · Replace' : ''}
            </span>
          </span>
          <span className="text-[10.5px] font-medium text-zinc-500">
            {showDecorations ? 'Hide' : 'Show'}
          </span>
        </button>

        {showDecorations && (
          <div className="p-2.5 bg-white space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={decQuery}
                onChange={(e) => setDecQuery(e.target.value)}
                placeholder="Search tree, rose, cake, gold, frame..."
                className="w-full pl-8 pr-2.5 py-1.5 text-[11.5px] bg-[#FAF9F6] border border-[#E2DDD2] rounded-md focus:outline-none focus:border-zinc-900"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {DECORATION_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setDecCategory(cat.id)}
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded border transition-colors cursor-pointer ${
                    decCategory === cat.id
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-[#FAF9F6] text-zinc-600 border-[#E5DFD5] hover:text-zinc-900'
                  }`}
                >
                  {cat.id === 'favorites'
                    ? `${cat.label} (${favoriteIds.size})`
                    : cat.label}
                </button>
              ))}
            </div>

            {filteredDecorations.length === 0 ? (
              <p className="text-[11px] text-zinc-500 py-3 text-center">
                No matching elements found.
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                {filteredDecorations.map((dec) => {
                  const previewUrl = renderLibraryDecorationDataUrl(
                    dec.id,
                    dec.defaultPrimary,
                    dec.defaultSecondary
                  );
                  const isFav = favoriteIds.has(dec.id);
                  return (
                    <div
                      key={dec.id}
                      className="group relative border border-[#EFECE5] hover:border-[#8C5E3C] hover:bg-[#FAF7F2] rounded-md transition-colors"
                    >
                      <button
                        type="button"
                        disabled={!canAddMore && !(replaceMode && selected?.kind === 'decoration')}
                        onClick={() => {
                          if (replaceMode && selected?.kind === 'decoration') {
                            onReplaceDecoration(selected.id, dec);
                            setReplaceMode(false);
                          } else {
                            onAddDecoration(dec);
                          }
                        }}
                        title={
                          replaceMode && selected?.kind === 'decoration'
                            ? `Replace with ${dec.label}`
                            : `Add ${dec.label}`
                        }
                        className="w-full flex flex-col items-center justify-center p-1.5 disabled:opacity-40 cursor-pointer"
                      >
                        {previewUrl && (
                          <img
                            src={previewUrl}
                            alt={dec.label}
                            className="w-8 h-8 object-contain"
                          />
                        )}
                        <span className="mt-1 text-[9px] font-medium text-zinc-700 leading-tight text-center truncate w-full">
                          {dec.label}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(dec.id)}
                        aria-label={isFav ? `Remove ${dec.label} from saved` : `Save ${dec.label}`}
                        title={isFav ? 'Remove from Saved' : 'Save element for quick reuse'}
                        className={`absolute top-0.5 right-0.5 p-0.5 rounded cursor-pointer transition-opacity ${
                          isFav
                            ? 'text-amber-500 opacity-100'
                            : 'text-zinc-300 hover:text-amber-500 opacity-0 group-hover:opacity-100 focus:opacity-100'
                        }`}
                      >
                        <Star className={`w-2.5 h-2.5 ${isFav ? 'fill-amber-400' : ''}`} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Personal Logo Asset Library */}
      <div className="border border-[#E5DFD5] rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setShowLogoLibrary((v) => !v)}
          className="w-full px-3 py-2 bg-[#FAF9F6] flex items-center justify-between text-xs font-semibold text-zinc-800 cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <ImagePlus className="w-3.5 h-3.5 text-[#8C5E3C]" />
            <span>My Logo Library ({logoAssets.length})</span>
          </span>
          <span className="text-[10.5px] font-medium text-zinc-500">
            {showLogoLibrary ? 'Hide' : 'Show'}
          </span>
        </button>

        {showLogoLibrary && (
          <div className="p-3 bg-white space-y-2.5">
            {logoAssets.length === 0 ? (
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Upload a transparent PNG, JPG, or clean SVG logo above to place it anywhere on any card and reuse it across designs.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {logoAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="group relative border border-[#E5DFD5] rounded-md overflow-hidden bg-[linear-gradient(45deg,#f4f2ee_25%,transparent_25%),linear-gradient(-45deg,#f4f2ee_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f4f2ee_75%),linear-gradient(-45deg,transparent_75%,#f4f2ee_75%)] bg-[length:12px_12px] bg-[position:0_0,0_6px,6px_-6px,-6px_0]"
                  >
                    <button
                      type="button"
                      disabled={!canAddMore}
                      onClick={() => onAddLogo(asset)}
                      className="w-full aspect-square p-2 flex items-center justify-center cursor-pointer disabled:opacity-50"
                      title={`Place "${asset.name}" on this panel`}
                    >
                      <img
                        src={asset.dataUrl}
                        alt={asset.name}
                        className="max-w-full max-h-full object-contain"
                      />
                    </button>
                    {confirmDeleteAssetId === asset.id ? (
                      <div className="absolute inset-x-0 bottom-0 p-1 bg-white/95 border-t border-red-200 flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleDeleteAsset(asset.id)}
                          className="px-1.5 py-0.5 text-[9.5px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAssetId(null)}
                          className="px-1.5 py-0.5 text-[9.5px] font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAssetId(asset.id)}
                        className="absolute top-1 right-1 p-1.5 bg-white/95 hover:bg-red-50 text-zinc-500 hover:text-red-600 rounded shadow-xs opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                        title={`Remove ${asset.name} from library`}
                        aria-label={`Remove ${asset.name}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            <p className="text-[10px] text-zinc-500 leading-snug">
              Logos are stored locally in this browser (IndexedDB), while saved designs in Firestore keep only the logo reference. On another browser or after clearing site data, the logo image will be skipped without breaking the card or PDF export. PNG transparency is preserved.
            </p>
          </div>
        )}
      </div>

      {/* Active Panel Layer List (Shift+Click to multi-select) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-600">
          <span className="inline-flex items-center gap-1">
            <Layers className="w-3 h-3" />
            <span>Layers ({panelElements.length})</span>
          </span>
          <div className="flex items-center gap-2">
            {panelElements.length >= 2 && (
              <span className="text-[9.5px] font-normal text-zinc-400">
                Shift+Click multi-select
              </span>
            )}
            {canAddMore && panelElements.length > 0 && (
              <button
                type="button"
                onClick={onAddText}
                className="inline-flex items-center gap-0.5 text-[#8C5E3C] hover:underline cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Text</span>
              </button>
            )}
          </div>
        </div>

        {panelElements.length === 0 ? (
          <p className="text-[11px] text-zinc-500 py-2">
            No custom elements on this panel yet. Try the <strong>AI Design Assistant</strong>, add text, upload a logo, or pick from {filteredDecorations.length} elements above.
          </p>
        ) : (
          <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
            {panelElements.map((el) => {
              const isSelected = selectedSet.has(el.id);
              const label =
                el.kind === 'text'
                  ? (el.text || 'Text').replace(/\n/g, ' ').slice(0, 26)
                  : el.kind === 'logo'
                    ? el.assetName || 'Logo'
                    : findDecorationById(el.decorationId)?.label ?? 'Decoration';
              return (
                <div
                  key={el.id}
                  onClick={(e) => onSelectElement(el.id, e.shiftKey)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? el.groupId
                        ? 'border-sky-600 bg-sky-50 text-zinc-900'
                        : 'border-zinc-900 bg-[#FAF7F2] text-zinc-900'
                      : 'border-[#EFECE5] bg-white text-zinc-700 hover:bg-[#FAF9F6]'
                  }`}
                >
                  <span className="truncate font-medium">{label}</span>
                  <span className="text-[9.5px] text-zinc-400 shrink-0 uppercase flex items-center gap-1">
                    {el.groupId && <span className="text-sky-700">Grp</span>}
                    {el.locked ? 'Locked' : el.kind}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
