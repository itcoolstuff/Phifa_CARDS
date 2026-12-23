import React, { useMemo, useState } from 'react';
import {
  Check,
  Loader2,
  RefreshCw,
  Shuffle,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type { CardCustomization, CardProposal } from '../data/cardProposals';
import type { StoredLogoAsset } from '../services/assetStore';
import {
  ASSISTANT_PALETTES,
  buildSurpriseRequest,
  composeCardProposals,
  type AssistantLayout,
  type AssistantOccasion,
  type AssistantStyle,
  type ComposedCardProposal,
} from '../utils/designAssistant';
import { CardPanelArtwork } from './CardPanelArtwork';

interface DesignAssistantModalProps {
  isOpen: boolean;
  activeProposal: CardProposal;
  activeCustom: CardCustomization;
  logoAssets: StoredLogoAsset[];
  onClose: () => void;
  onApplyToCurrent: (
    proposal: ComposedCardProposal,
    options: { keepCurrentText: boolean; keepCurrentLogo: boolean }
  ) => void;
  onSaveAsNewCard: (proposal: ComposedCardProposal) => Promise<void> | void;
}

const OCCASION_OPTIONS: { id: AssistantOccasion; label: string }[] = [
  { id: 'christmas', label: 'Christmas' },
  { id: 'new-year', label: 'New Year' },
  { id: 'birthday', label: 'Birthday' },
  { id: 'wedding', label: 'Wedding' },
  { id: 'floral', label: 'Floral' },
  { id: 'thank-you', label: 'Thank You' },
];

const STYLE_OPTIONS: { id: AssistantStyle; label: string }[] = [
  { id: 'elegant-gold', label: 'Elegant Gold' },
  { id: 'minimalist', label: 'Minimalist' },
  { id: 'festive-classic', label: 'Festive' },
  { id: 'colorful-playful', label: 'Colorful' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'romantic', label: 'Romantic' },
];

const LAYOUT_OPTIONS: { id: AssistantLayout; label: string }[] = [
  { id: 'auto', label: 'Mixed (4 Layouts)' },
  { id: 'centered', label: 'Centered Classic' },
  { id: 'corner-framed', label: 'Framed Corners' },
  { id: 'split', label: 'Side Split' },
  { id: 'arch-minimal', label: 'Minimal Whitespace' },
];

const PROMPT_EXAMPLES = [
  'Create an elegant Christmas card with gold decorations and a large tree.',
  'Make a modern minimalist Christmas card with plenty of white space.',
  'Create a colorful birthday card for a child with balloons and confetti.',
  'Design a sophisticated New Year greeting with gold typography.',
];

export const DesignAssistantModal: React.FC<DesignAssistantModalProps> = ({
  isOpen,
  activeProposal,
  activeCustom,
  logoAssets,
  onClose,
  onApplyToCurrent,
  onSaveAsNewCard,
}) => {
  const isWide = activeCustom.foldLayout === 'top-fold';
  const [prompt, setPrompt] = useState(
    'Create an elegant Christmas card with gold decorations and a large tree.'
  );
  const [occasion, setOccasion] = useState<AssistantOccasion>(
    activeProposal.collection === 'christmas'
      ? 'christmas'
      : activeProposal.collection === 'floral'
        ? 'floral'
        : 'birthday'
  );
  const [style, setStyle] = useState<AssistantStyle>('elegant-gold');
  const [layout, setLayout] = useState<AssistantLayout>('auto');
  const [preferredPalette, setPreferredPalette] = useState<string>('');
  const [customHeadline, setCustomHeadline] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [selectedLogoId, setSelectedLogoId] = useState<string>('');
  const [keepCurrentText, setKeepCurrentText] = useState(false);
  const [keepCurrentLogo, setKeepCurrentLogo] = useState(true);
  const [seedOffset, setSeedOffset] = useState(0);
  const [proposals, setProposals] = useState<ComposedCardProposal[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [engineNote, setEngineNote] = useState<string | null>(null);

  const lockedCount = useMemo(
    () => (activeCustom.elements ?? []).filter((el) => el.locked).length,
    [activeCustom.elements]
  );

  if (!isOpen) return null;

  const selectedLogoAsset =
    logoAssets.find((a) => a.id === selectedLogoId) ?? null;
  const selectedProposal = proposals[selectedIdx] ?? null;

  const handleGenerate = async (nextSeed = seedOffset, surprise = false) => {
    setIsGenerating(true);
    setEngineNote(null);

    const request = surprise
      ? buildSurpriseRequest(isWide, selectedLogoAsset)
      : {
          prompt,
          occasion,
          style,
          layout,
          preferredPalette: preferredPalette || undefined,
          customHeadline: customHeadline.trim() || undefined,
          customMessage: customMessage.trim() || undefined,
          logoAsset: selectedLogoAsset,
          logoPanel: 'back' as const,
          isWide,
          seedOffset: nextSeed,
        };

    try {
      const localList = composeCardProposals(request);
      // Optionally ask server-side Gemini composer if GEMINI_API_KEY is configured
      let finalProposals = localList;
      let usedGemini = false;
      try {
        const res = await fetch('/api/designs/compose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: request.prompt,
            occasion: request.occasion,
            style: request.style,
            layout: request.layout,
            headline: request.customHeadline,
            message: request.customMessage,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.suggestions) && data.suggestions.length > 0) {
            finalProposals = localList.map((prop, i) => {
              const s = data.suggestions[i];
              if (!s) return prop;
              return {
                ...prop,
                title: String(s.title ?? prop.title).slice(0, 60),
                rationale: String(s.rationale ?? prop.rationale).slice(0, 220),
                defaultHeadline: String(
                  request.customHeadline || s.headline || prop.defaultHeadline
                ).slice(0, 60),
                defaultSubtitle: String(
                  request.customMessage || s.subtitle || prop.defaultSubtitle
                ).slice(0, 120),
                sourceEngine: 'gemini' as const,
              };
            });
            usedGemini = true;
            setEngineNote('Composed with Gemini AI copy + editable vector layouts.');
          }
        }
      } catch {
        // Silently stay on local Smart Composer when API key is not configured
      }

      if (!usedGemini) {
        setEngineNote(
          'Composed locally with the built-in Smart Composer (no paid API key required). Every object stays 100% editable.'
        );
      }
      setProposals(finalProposals);
      setSelectedIdx(0);
      setSeedOffset(nextSeed);
    } finally {
      setIsGenerating(false);
    }
  };

  const buildPreviewCard = (p: ComposedCardProposal): { proposal: CardProposal; custom: CardCustomization } => ({
    proposal: {
      ...activeProposal,
      id: p.id,
      slug: p.id,
      name: p.title,
      shortLabel: p.layoutName,
      coverImage: p.coverImage,
      borderStyle: p.borderStyle,
      palette: p.palette,
      defaultCoverKicker: p.defaultKicker,
      defaultCoverHeadline: p.defaultHeadline,
      defaultCoverSubtitle: p.defaultSubtitle,
    },
    custom: {
      ...activeCustom,
      coverKicker: '',
      coverHeadline: '',
      coverSubtitle: '',
      bossName: '',
      elements: p.elements,
    },
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-assistant-title"
    >
      <div className="bg-white border border-[#E2DDD2] rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-5 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-3.5 border-b border-[#EFECE5]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C5E3C]">
              Editable Object Composer
            </p>
            <h2
              id="ai-assistant-title"
              className="font-display text-2xl font-semibold text-zinc-900 mt-0.5"
            >
              AI Design Assistant
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Generates 4 distinct variations made from separate, editable text boxes, decorations, frames, and logo references.
              {lockedCount > 0 && ` Your ${lockedCount} locked element(s) will never be altered.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-md cursor-pointer"
            aria-label="Close AI Design Assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Prompt & Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-3">
            <div>
              <label
                htmlFor="assistant-prompt"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Describe the card you want
              </label>
              <textarea
                id="assistant-prompt"
                rows={2}
                maxLength={400}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Elegant Christmas card with gold decorations and a large tree..."
                className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DFD9CE] rounded-lg focus:outline-none focus:border-zinc-900 resize-none"
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {PROMPT_EXAMPLES.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPrompt(ex)}
                    className="px-2 py-0.5 text-[10px] font-medium text-zinc-600 bg-[#F4F1EA] hover:bg-[#E9E4DA] rounded cursor-pointer truncate max-w-[230px]"
                    title={ex}
                  >
                    {ex.replace(/^(Create|Make|Design) (a|an) /i, '')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                  Custom Title (supports &#123;&#123;name&#125;&#125;)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={customHeadline}
                  onChange={(e) => setCustomHeadline(e.target.value)}
                  placeholder="Optional override..."
                  className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#DFD9CE] rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                  Subtitle / Short Message
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Optional short wish..."
                  className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#DFD9CE] rounded-md"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-2.5 content-start">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                Occasion
              </label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value as AssistantOccasion)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#DFD9CE] rounded-md"
              >
                {OCCASION_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                Design Style
              </label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as AssistantStyle)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#DFD9CE] rounded-md"
              >
                {STYLE_OPTIONS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                Color Palette
              </label>
              <select
                value={preferredPalette}
                onChange={(e) => setPreferredPalette(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#DFD9CE] rounded-md"
              >
                <option value="">Auto-Match Prompt</option>
                {ASSISTANT_PALETTES.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                Layout Priority
              </label>
              <select
                value={layout}
                onChange={(e) => setLayout(e.target.value as AssistantLayout)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#DFD9CE] rounded-md"
              >
                {LAYOUT_OPTIONS.map((l) => (
                  <option key={l.id} value={l.id}>{l.label}</option>
                ))}
              </select>
            </div>
            {logoAssets.length > 0 && (
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                  Include Logo (Placed on Back)
                </label>
                <select
                  value={selectedLogoId}
                  onChange={(e) => setSelectedLogoId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#DFD9CE] rounded-md"
                >
                  <option value="">None</option>
                  {logoAssets.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Generate Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={keepCurrentText}
                onChange={(e) => setKeepCurrentText(e.target.checked)}
                className="w-3.5 h-3.5 accent-zinc-900 rounded"
              />
              <span>Keep current text</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={keepCurrentLogo}
                onChange={(e) => setKeepCurrentLogo(e.target.checked)}
                className="w-3.5 h-3.5 accent-zinc-900 rounded"
              />
              <span>Keep current logo</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void handleGenerate(seedOffset + 3, true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-800 bg-[#F4F1EA] hover:bg-[#E9E4DA] rounded-lg cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Surprise Me</span>
            </button>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void handleGenerate(proposals.length > 0 ? seedOffset + 1 : 0, false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#8C5E3C] hover:bg-[#754D30] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Composing...</span>
                </>
              ) : proposals.length > 0 ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Generate 4 More</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Generate 4 Designs</span>
                </>
              )}
            </button>
          </div>
        </div>

        {engineNote && (
          <p className="text-[11px] text-zinc-600 bg-[#FAF9F6] border border-[#E5DFD5] rounded-md px-3 py-1.5">
            {engineNote}
          </p>
        )}

        {/* 4 Editable Proposal Previews */}
        {proposals.length > 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {proposals.map((prop, idx) => {
                const isSelected = idx === selectedIdx;
                const preview = buildPreviewCard(prop);
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-zinc-900 bg-[#FAF7F2] ring-1 ring-zinc-900'
                        : 'border-[#E2DDD2] bg-white hover:border-[#8C5E3C]'
                    }`}
                  >
                    <div
                      className={`w-full ${
                        isWide ? 'aspect-[8.5/5.5]' : 'aspect-[5.5/8.5] max-w-[200px] mx-auto'
                      } border border-stone-200 overflow-hidden bg-white`}
                    >
                      <CardPanelArtwork
                        proposal={preview.proposal}
                        custom={preview.custom}
                        panel="front"
                        compact
                      />
                    </div>
                    <div className="mt-2.5 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-zinc-900">
                          {prop.title}
                        </p>
                        <p className="text-[10.5px] text-zinc-500 mt-0.5 leading-snug">
                          {prop.rationale}
                        </p>
                      </div>
                      {isSelected && (
                        <span className="p-1 bg-zinc-900 text-white rounded-full shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[10px] font-medium text-zinc-400">
                      {prop.elements.length} editable object(s)
                    </p>
                  </button>
                );
              })}
            </div>

            {selectedProposal && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFECE5]">
                <p className="text-[11px] text-zinc-500">
                  Applying never overwrites your saved Firestore card until you click Save. You can always Undo.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void onSaveAsNewCard(selectedProposal);
                      onClose();
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-zinc-900 bg-[#F4F1EA] hover:bg-[#E9E4DA] rounded-lg cursor-pointer"
                  >
                    Save as New Card
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyToCurrent(selectedProposal, {
                        keepCurrentText,
                        keepCurrentLogo,
                      });
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Apply to Current Card</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
