import React from 'react';
import { Sparkles, BookmarkPlus, Save } from 'lucide-react';
import {
  CURATED_PALETTES,
  type BorderStyle,
  type CardPalette,
  type CardProposal,
  type WideCoverStyle,
} from '../data/cardProposals';

interface DesignStyleCustomizerProps {
  proposal: CardProposal;
  isSignedIn: boolean;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  onUpdateDesign: (patch: Partial<CardProposal>) => void;
  onUpdatePalette: (patch: Partial<CardPalette>) => void;
  onSaveCurrent: () => void;
  onSaveAsNew: () => void;
  onOpenRemixGenerator: () => void;
}

export const DesignStyleCustomizer: React.FC<DesignStyleCustomizerProps> = ({
  proposal,
  isSignedIn,
  isSaving,
  hasUnsavedChanges,
  onUpdateDesign,
  onUpdatePalette,
  onSaveCurrent,
  onSaveAsNew,
  onOpenRemixGenerator,
}) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="design-name"
            className="block text-xs font-semibold text-zinc-700 mb-1"
          >
            Design Name
          </label>
          <input
            id="design-name"
            type="text"
            maxLength={80}
            value={proposal.name}
            onChange={(e) =>
              onUpdateDesign({
                name: e.target.value,
                shortLabel: e.target.value.slice(0, 28) || 'Custom Card',
              })
            }
            className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DFD9CE] rounded-lg focus:outline-none focus:border-zinc-900"
          />
        </div>

        <div>
          <label
            htmlFor="design-tagline"
            className="block text-xs font-semibold text-zinc-700 mb-1"
          >
            Style Tagline
          </label>
          <input
            id="design-tagline"
            type="text"
            maxLength={100}
            value={proposal.tagline}
            onChange={(e) => onUpdateDesign({ tagline: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DFD9CE] rounded-lg focus:outline-none focus:border-zinc-900"
          />
        </div>
      </div>

      {/* Color Palette Swatches */}
      <div>
        <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
          Color Palette
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {CURATED_PALETTES.map((preset) => {
            const isSelected =
              preset.palette.ink.toLowerCase() ===
                proposal.palette.ink.toLowerCase() &&
              preset.palette.accent.toLowerCase() ===
                proposal.palette.accent.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdatePalette(preset.palette)}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-zinc-900 bg-[#FAF7F2]'
                    : 'border-[#E2DDD2] bg-[#FAF9F6] hover:border-zinc-400'
                }`}
              >
                <span className="flex items-center shrink-0">
                  <span
                    className="w-3 h-3 rounded-xs border border-black/10"
                    style={{ backgroundColor: preset.palette.ink }}
                  />
                  <span
                    className="w-3 h-3 rounded-xs -ml-1 border border-black/10"
                    style={{ backgroundColor: preset.palette.accent }}
                  />
                </span>
                <span className="text-[11px] font-medium text-zinc-800 truncate">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Fine-Grained Color Pickers */}
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#FAF9F6] border border-[#E2DDD2] rounded-md cursor-pointer">
            <span className="text-[11px] font-medium text-zinc-700">Ink</span>
            <input
              type="color"
              value={proposal.palette.ink}
              onChange={(e) => onUpdatePalette({ ink: e.target.value })}
              className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
            />
          </label>
          <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#FAF9F6] border border-[#E2DDD2] rounded-md cursor-pointer">
            <span className="text-[11px] font-medium text-zinc-700">Accent</span>
            <input
              type="color"
              value={proposal.palette.accent}
              onChange={(e) => onUpdatePalette({ accent: e.target.value })}
              className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
            />
          </label>
          <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#FAF9F6] border border-[#E2DDD2] rounded-md cursor-pointer">
            <span className="text-[11px] font-medium text-zinc-700">Frame</span>
            <input
              type="color"
              value={proposal.palette.hairline}
              onChange={(e) => onUpdatePalette({ hairline: e.target.value })}
              className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
            />
          </label>
        </div>
      </div>

      {/* Border Style & Cover Composition */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
            Frame Border Style
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFECE5] rounded-md">
            {(
              [
                { id: 'single', label: 'Single' },
                { id: 'double', label: 'Double' },
                { id: 'none', label: 'None' },
              ] as { id: BorderStyle; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateDesign({ borderStyle: opt.id })}
                className={`px-2 py-1.5 text-[11px] font-medium rounded transition-colors cursor-pointer text-center whitespace-nowrap ${
                  proposal.borderStyle === opt.id
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
            Horizontal Cover Layout
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFECE5] rounded-md">
            {(
              [
                { id: 'left-split', label: 'Side Split' },
                { id: 'bottom-arch', label: 'Bottom Arch' },
              ] as { id: WideCoverStyle; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateDesign({ wideCoverStyle: opt.id })}
                className={`px-2 py-1.5 text-[11px] font-medium rounded transition-colors cursor-pointer text-center whitespace-nowrap ${
                  proposal.wideCoverStyle === opt.id
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Artwork Zoom Slider */}
      <div>
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="font-semibold text-zinc-700">Artwork Framing Zoom</span>
          <span className="text-zinc-500 font-medium">
            {(proposal.artworkScale ?? 1.1).toFixed(2)}×
          </span>
        </div>
        <input
          type="range"
          min={1.0}
          max={1.45}
          step={0.02}
          value={proposal.artworkScale ?? 1.1}
          onChange={(e) =>
            onUpdateDesign({ artworkScale: Number(e.target.value) })
          }
          className="w-full accent-zinc-900 cursor-pointer"
        />
      </div>

      {/* Save / Variation / Remix Actions */}
      <div className="pt-2 border-t border-[#EFECE5] space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSaveCurrent}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {isSaving
                ? 'Saving...'
                : isSignedIn
                  ? hasUnsavedChanges
                    ? 'Save Changes'
                    : 'Saved'
                  : 'Sign In to Save'}
            </span>
          </button>

          <button
            type="button"
            onClick={onSaveAsNew}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-800 bg-[#F4F1EA] hover:bg-[#E9E4DA] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Save Copy</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenRemixGenerator}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#8C5E3C] bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#E2DDD2] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Generate New Design or Remix This Style</span>
        </button>
      </div>
    </div>
  );
};
