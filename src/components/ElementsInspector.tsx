import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  ImagePlus,
  Layers,
  Lock,
  Plus,
  Snowflake,
  Trash2,
  Type,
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
  CHRISTMAS_DECORATIONS,
  renderDecorationDataUrl,
  type DecorationDefinition,
} from '../data/christmasDecorations';
import {
  deleteLogoAsset,
  saveUploadedLogo,
  type StoredLogoAsset,
} from '../services/assetStore';

interface ElementsInspectorProps {
  activePanel: PanelKey;
  isTopFold: boolean;
  isDoubleSided: boolean;
  elements: CardElement[];
  selectedElementId: string | null;
  logoAssets: StoredLogoAsset[];
  paletteInk: string;
  paletteAccent: string;
  onChangePanel: (panel: PanelKey) => void;
  onSelectElement: (id: string | null) => void;
  onAddText: () => void;
  onAddLogo: (asset: StoredLogoAsset) => void;
  onAddDecoration: (decoration: DecorationDefinition) => void;
  onUpdateElement: (id: string, patch: Partial<CardElement>, recordUndo?: boolean) => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onReorderElement: (id: string, direction: 'forward' | 'backward') => void;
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
  logoAssets,
  paletteInk,
  paletteAccent,
  onChangePanel,
  onSelectElement,
  onAddText,
  onAddLogo,
  onAddDecoration,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  onReorderElement,
  onLogoLibraryChanged,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showLogoLibrary, setShowLogoLibrary] = useState(true);
  const [showDecorations, setShowDecorations] = useState(true);

  const isWide = isTopFold;
  const panelElements = elements
    .filter((el) => el.panel === activePanel)
    .slice()
    .sort((a, b) => b.zIndex - a.zIndex);

  const selected =
    elements.find((el) => el.id === selectedElementId) ?? null;

  const canAddMore = elements.length < MAX_ELEMENTS_PER_CARD;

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

  const selectedFontMeta = selected
    ? ELEMENT_FONT_OPTIONS.find((f) => f.id === selected.font)
    : undefined;

  return (
    <div className="space-y-4">
      {/* Target Panel Switcher */}
      <div>
        <span className="block text-[11px] font-semibold text-zinc-600 mb-1.5">
          Editing Panel
        </span>
        <div className="grid grid-cols-4 gap-1 p-1 bg-[#EFECE5] rounded-md">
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
        {!isDoubleSided && (
          <p className="mt-1 text-[10.5px] text-zinc-500">
            Enable 2-Sided under <strong>Inside Pages</strong> to place logos or text inside.
          </p>
        )}
      </div>

      {/* Quick Add Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!canAddMore}
          onClick={onAddText}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-900 bg-[#FAF9F6] hover:bg-[#EFECE5] disabled:opacity-50 border border-[#DFD9CE] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Type className="w-3.5 h-3.5 text-[#8C5E3C]" />
          <span>Add Text</span>
        </button>

        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#8C5E3C] hover:bg-[#754D30] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{isUploading ? 'Uploading...' : 'Upload Logo'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
          onChange={(e) => void handleFileSelected(e)}
          className="hidden"
        />
      </div>

      {uploadError && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-2.5 py-1.5">
          {uploadError}
        </p>
      )}

      {!canAddMore && (
        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
          Reached the {MAX_ELEMENTS_PER_CARD}-element limit for this card. Delete an element to add more.
        </p>
      )}

      {/* Selected Element Controls */}
      {selected && (
        <div className="p-3.5 bg-[#FAF9F6] border border-[#DDD5C7] rounded-lg space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5DFD5]">
            <span className="text-xs font-semibold text-zinc-900 truncate">
              {selected.kind === 'text'
                ? 'Selected Text'
                : selected.kind === 'logo'
                  ? selected.assetName || 'Selected Logo'
                  : 'Selected Decoration'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onReorderElement(selected.id, 'backward')}
                className="p-1 text-zinc-600 hover:text-zinc-900 hover:bg-[#EFECE5] rounded cursor-pointer"
                title="Send backward"
                aria-label="Send backward"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onReorderElement(selected.id, 'forward')}
                className="p-1 text-zinc-600 hover:text-zinc-900 hover:bg-[#EFECE5] rounded cursor-pointer"
                title="Bring forward"
                aria-label="Bring forward"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDuplicateElement(selected.id)}
                disabled={!canAddMore}
                className="p-1 text-zinc-600 hover:text-zinc-900 hover:bg-[#EFECE5] disabled:opacity-40 rounded cursor-pointer"
                title="Duplicate"
                aria-label="Duplicate element"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateElement(selected.id, { locked: !selected.locked })
                }
                className={`p-1 rounded cursor-pointer ${
                  selected.locked
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-[#EFECE5]'
                }`}
                title={selected.locked ? 'Unlock element' : 'Lock element'}
                aria-label={selected.locked ? 'Unlock element' : 'Lock element'}
              >
                {selected.locked ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                disabled={selected.locked}
                onClick={() => onDeleteElement(selected.id)}
                className="p-1 text-red-600 hover:bg-red-50 disabled:opacity-35 rounded cursor-pointer"
                title="Delete element"
                aria-label="Delete element"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {selected.kind === 'text' && (
            <div className="space-y-2.5">
              <div>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={selected.text ?? ''}
                  onChange={(e) =>
                    onUpdateElement(selected.id, { text: e.target.value })
                  }
                  placeholder="Enter text (supports {{name}} & {{message}} placeholders)"
                  className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DFD9CE] rounded-md focus:outline-none focus:border-zinc-900 resize-y"
                />
                <p className="mt-0.5 text-[10px] text-zinc-500">
                  Tip: Use <code className="px-1 bg-[#EFECE5] rounded">{'{{name}}'}</code> or{' '}
                  <code className="px-1 bg-[#EFECE5] rounded">{'{{message}}'}</code> for future bulk cards.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-medium text-zinc-600 mb-0.5">
                    Font
                  </label>
                  <select
                    value={selected.font ?? 'playfair'}
                    onChange={(e) =>
                      onUpdateElement(selected.id, {
                        font: e.target.value as CardElementFont,
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs bg-white border border-[#DFD9CE] rounded-md focus:outline-none focus:border-zinc-900"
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
                    Color
                  </label>
                  <div className="flex items-center gap-1.5 px-2 py-1 bg-white border border-[#DFD9CE] rounded-md">
                    <input
                      type="color"
                      value={selected.color ?? paletteInk}
                      onChange={(e) =>
                        onUpdateElement(selected.id, { color: e.target.value })
                      }
                      className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                    />
                    <span className="text-[11px] font-mono text-zinc-600 uppercase">
                      {selected.color ?? paletteInk}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex items-center justify-between text-[10.5px] font-medium text-zinc-600 mb-0.5">
                    <span>Size</span>
                    <span>{selected.fontSize ?? 78}px</span>
                  </div>
                  <input
                    type="range"
                    min={22}
                    max={240}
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
                  <label className="block text-[10.5px] font-medium text-zinc-600 mb-0.5">
                    Align
                  </label>
                  <div className="grid grid-cols-3 gap-0.5 p-0.5 bg-[#EFECE5] rounded">
                    {(
                      [
                        { id: 'left', Icon: AlignLeft },
                        { id: 'center', Icon: AlignCenter },
                        { id: 'right', Icon: AlignRight },
                      ] as { id: ElementTextAlign; Icon: React.ElementType }[]
                    ).map(({ id, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdateElement(selected.id, { align: id })}
                        className={`py-1 flex items-center justify-center rounded cursor-pointer ${
                          (selected.align ?? 'center') === id
                            ? 'bg-white text-zinc-900 shadow-xs'
                            : 'text-zinc-500 hover:text-zinc-900'
                        }`}
                        aria-label={`Align ${id}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {selectedFontMeta?.supportsWeights && (
                <div>
                  <span className="block text-[10.5px] font-medium text-zinc-600 mb-0.5">
                    Weight
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {WEIGHT_OPTIONS.map((w) => (
                      <button
                        key={w.value}
                        type="button"
                        onClick={() =>
                          onUpdateElement(selected.id, { fontWeight: w.value })
                        }
                        className={`py-1 text-[11px] font-medium rounded border cursor-pointer ${
                          (selected.fontWeight ?? 500) === w.value
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-[#DFD9CE] bg-white text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {selected.kind === 'decoration' && (
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-[#DFD9CE] rounded-md cursor-pointer">
                <span className="text-[11px] font-medium text-zinc-700">
                  Primary
                </span>
                <input
                  type="color"
                  value={selected.color ?? paletteInk}
                  onChange={(e) =>
                    onUpdateElement(selected.id, { color: e.target.value })
                  }
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                />
              </label>
              <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-[#DFD9CE] rounded-md cursor-pointer">
                <span className="text-[11px] font-medium text-zinc-700">
                  Accent
                </span>
                <input
                  type="color"
                  value={selected.secondaryColor ?? paletteAccent}
                  onChange={(e) =>
                    onUpdateElement(selected.id, {
                      secondaryColor: e.target.value,
                    })
                  }
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                />
              </label>
            </div>
          )}

          {/* Precision Position, Size, Rotation & Opacity */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-1">
            <div>
              <div className="flex items-center justify-between text-[10.5px] font-medium text-zinc-600">
                <span>X Position</span>
                <span>{Math.round(selected.x)}%</span>
              </div>
              <input
                type="range"
                min={2}
                max={98}
                step={1}
                disabled={selected.locked}
                value={selected.x}
                onChange={(e) =>
                  onUpdateElement(selected.id, { x: Number(e.target.value) })
                }
                className="w-full accent-zinc-900 cursor-pointer disabled:opacity-40"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-[10.5px] font-medium text-zinc-600">
                <span>Y Position</span>
                <span>{Math.round(selected.y)}%</span>
              </div>
              <input
                type="range"
                min={2}
                max={98}
                step={1}
                disabled={selected.locked}
                value={selected.y}
                onChange={(e) =>
                  onUpdateElement(selected.id, { y: Number(e.target.value) })
                }
                className="w-full accent-zinc-900 cursor-pointer disabled:opacity-40"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-[10.5px] font-medium text-zinc-600">
                <span>Width</span>
                <span>{Math.round(selected.width)}%</span>
              </div>
              <input
                type="range"
                min={4}
                max={96}
                step={1}
                disabled={selected.locked}
                value={selected.width}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
                className="w-full accent-zinc-900 cursor-pointer disabled:opacity-40"
              />
            </div>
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

          {/* 1-Click Quick Alignment */}
          <div className="grid grid-cols-6 gap-1 pt-0.5">
            {[
              { label: 'L', title: 'Align left margin', patch: { x: 16 } },
              { label: 'CH', title: 'Center horizontally', patch: { x: 50 } },
              { label: 'R', title: 'Align right margin', patch: { x: 84 } },
              { label: 'T', title: 'Align top margin', patch: { y: 16 } },
              { label: 'CV', title: 'Center vertically', patch: { y: 50 } },
              { label: 'B', title: 'Align bottom margin', patch: { y: 84 } },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                disabled={selected.locked}
                title={btn.title}
                onClick={() => onUpdateElement(selected.id, btn.patch)}
                className="py-1 text-[10px] font-semibold text-zinc-700 bg-white hover:bg-[#EFECE5] disabled:opacity-40 border border-[#DFD9CE] rounded cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      )}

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
                    <button
                      type="button"
                      onClick={() => void handleDeleteAsset(asset.id)}
                      className="absolute top-1 right-1 p-1 bg-white/90 hover:bg-red-50 text-zinc-500 hover:text-red-600 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title={`Remove ${asset.name} from library`}
                      aria-label={`Remove ${asset.name}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[10px] text-zinc-400 leading-snug">
              Logos are stored locally in this browser (not as large base64 strings in Firestore) and keep full PNG transparency.
            </p>
          </div>
        )}
      </div>

      {/* Editable Christmas Decorations Library */}
      <div className="border border-[#E5DFD5] rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDecorations((v) => !v)}
          className="w-full px-3 py-2 bg-[#FAF9F6] flex items-center justify-between text-xs font-semibold text-zinc-800 cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <Snowflake className="w-3.5 h-3.5 text-[#1D4A35]" />
            <span>Christmas Decorations ({CHRISTMAS_DECORATIONS.length})</span>
          </span>
          <span className="text-[10.5px] font-medium text-zinc-500">
            {showDecorations ? 'Hide' : 'Show'}
          </span>
        </button>

        {showDecorations && (
          <div className="p-2.5 bg-white grid grid-cols-4 gap-1.5">
            {CHRISTMAS_DECORATIONS.map((dec) => {
              const previewUrl = renderDecorationDataUrl(
                dec.id,
                dec.defaultPrimary,
                dec.defaultSecondary
              );
              return (
                <button
                  key={dec.id}
                  type="button"
                  disabled={!canAddMore}
                  onClick={() => onAddDecoration(dec)}
                  title={`Add ${dec.label}`}
                  className="flex flex-col items-center justify-center p-1.5 border border-[#EFECE5] hover:border-[#8C5E3C] hover:bg-[#FAF7F2] disabled:opacity-40 rounded-md transition-colors cursor-pointer"
                >
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt={dec.label}
                      className="w-8 h-8 object-contain"
                    />
                  )}
                  <span className="mt-1 text-[9.5px] font-medium text-zinc-700 leading-tight text-center truncate w-full">
                    {dec.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Panel Layer List */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-600">
          <span className="inline-flex items-center gap-1">
            <Layers className="w-3 h-3" />
            <span>Layers on This Panel ({panelElements.length})</span>
          </span>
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

        {panelElements.length === 0 ? (
          <p className="text-[11px] text-zinc-500 py-2">
            No custom elements on this panel yet. Click <strong>Add Text</strong>, upload a logo, or pick a Christmas decoration above.
          </p>
        ) : (
          <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
            {panelElements.map((el) => {
              const isSelected = el.id === selectedElementId;
              const label =
                el.kind === 'text'
                  ? (el.text || 'Text').replace(/\n/g, ' ').slice(0, 26)
                  : el.kind === 'logo'
                    ? el.assetName || 'Logo'
                    : CHRISTMAS_DECORATIONS.find((d) => d.id === el.decorationId)
                        ?.label ?? 'Decoration';
              return (
                <div
                  key={el.id}
                  onClick={() => onSelectElement(el.id)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-zinc-900 bg-[#FAF7F2] text-zinc-900'
                      : 'border-[#EFECE5] bg-white text-zinc-700 hover:bg-[#FAF9F6]'
                  }`}
                >
                  <span className="truncate font-medium">{label}</span>
                  <span className="text-[10px] text-zinc-400 shrink-0 uppercase">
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
