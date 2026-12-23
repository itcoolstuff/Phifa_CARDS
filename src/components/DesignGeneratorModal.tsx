import React, { useState } from 'react';
import { Sparkles, X, Loader2 } from 'lucide-react';
import {
  AI_DESIGN_PROMPTS,
  type CardPalette,
  type CardProposal,
  type WideCoverStyle,
} from '../data/cardProposals';

export interface GeneratedDesignResult {
  name: string;
  shortLabel: string;
  tagline: string;
  rationale: string;
  paperSpec: string;
  wideCoverStyle: WideCoverStyle;
  borderStyle: 'single' | 'double' | 'none';
  coverImage: string;
  palette: CardPalette;
  promptUsed: string;
}

interface DesignGeneratorModalProps {
  isOpen: boolean;
  baseProposal: CardProposal | null;
  onClose: () => void;
  onGenerated: (result: GeneratedDesignResult) => Promise<void> | void;
}

export const DesignGeneratorModal: React.FC<DesignGeneratorModalProps> = ({
  isOpen,
  baseProposal,
  onClose,
  onGenerated,
}) => {
  const [prompt, setPrompt] = useState('');
  const [layoutPref, setLayoutPref] = useState<'auto' | WideCoverStyle>('auto');
  const [useRemixContext, setUseRemixContext] = useState(Boolean(baseProposal));
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async (overridePrompt?: string) => {
    const finalPrompt = (overridePrompt ?? prompt).trim();
    if (finalPrompt.length < 2) {
      setErrorMsg('Please describe the floral, botanical, or stationery style you want.');
      return;
    }

    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const response = await fetch('/api/designs/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: finalPrompt,
          stylePreference: layoutPref,
          currentDesignContext:
            useRemixContext && baseProposal
              ? {
                  name: baseProposal.name,
                  accentColor: baseProposal.palette.accent,
                  wideCoverStyle: baseProposal.wideCoverStyle,
                }
              : undefined,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.design) {
        throw new Error(
          data?.error ||
            `Could not generate the new card design (HTTP ${response.status}). Please try again.`
        );
      }

      await onGenerated({
        ...data.design,
        promptUsed: finalPrompt,
      });
      setPrompt('');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to generate design right now.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="generator-modal-title"
    >
      <div className="bg-white border border-[#E2DDD2] rounded-xl max-w-xl w-full p-6 sm:p-7 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFECE5]">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#8C5E3C]">
              On-Demand Stationery Studio
            </p>
            <h2
              id="generator-modal-title"
              className="font-display text-2xl font-semibold text-zinc-900 mt-0.5"
            >
              Generate a New Card Design
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isGenerating}
            className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition-colors cursor-pointer"
            aria-label="Close generator"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label
            htmlFor="ai-design-prompt"
            className="block text-xs font-semibold text-zinc-700 mb-1.5"
          >
            Describe the artwork, flowers, colors, or mood
          </label>
          <textarea
            id="ai-design-prompt"
            rows={3}
            maxLength={400}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Floating champagne gold balloons, watercolor birthday cake with candles, or festive floral confetti arch..."
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#DFD9CE] rounded-lg focus:outline-none focus:border-zinc-900 leading-relaxed resize-none"
          />
        </div>

        {/* Curated Quick-Start Prompts */}
        <div>
          <span className="block text-[11px] font-semibold text-zinc-600 mb-1.5">
            Quick Ideas (Click to try)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {AI_DESIGN_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={isGenerating}
                onClick={() => setPrompt(item.prompt)}
                className="px-3 py-2 text-left text-xs font-medium text-zinc-700 bg-[#FAF9F6] hover:bg-[#EFECE5] border border-[#E2DDD2] rounded-lg transition-colors cursor-pointer truncate"
                title={item.prompt}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Layout & Remix Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <span className="block text-[11px] font-semibold text-zinc-600 mb-1">
              Cover Composition
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFECE5] rounded-md">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'left-split', label: 'Side Split' },
                  { id: 'bottom-arch', label: 'Bottom Arch' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLayoutPref(opt.id)}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded transition-colors cursor-pointer text-center whitespace-nowrap ${
                    layoutPref === opt.id
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {baseProposal && (
            <label className="flex items-center gap-2.5 px-3 py-2 bg-[#FAF9F6] border border-[#E2DDD2] rounded-lg cursor-pointer self-end">
              <input
                type="checkbox"
                checked={useRemixContext}
                onChange={(e) => setUseRemixContext(e.target.checked)}
                className="w-4 h-4 accent-zinc-900 rounded"
              />
              <span className="text-xs text-zinc-700 leading-snug">
                Inspire from <strong>{baseProposal.shortLabel}</strong>
              </span>
            </label>
          )}
        </div>

        {errorMsg && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {errorMsg}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EFECE5]">
          <button
            type="button"
            onClick={onClose}
            disabled={isGenerating}
            className="px-4 py-2 text-xs font-medium text-zinc-700 bg-[#F4F1EA] hover:bg-[#E9E4DA] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={isGenerating || prompt.trim().length < 2}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#8C5E3C] hover:bg-[#754D30] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Composing Artwork...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Generate & Save Design</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
