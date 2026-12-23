import React, { useEffect, useState } from 'react';
import { Redo2, Undo2 } from 'lucide-react';
import type { CardCustomization, CardProposal } from '../data/cardProposals';
import type { CardElement, PanelKey } from '../data/cardElements';
import { CardPanelArtwork } from './CardPanelArtwork';

interface CardStudioPreviewProps {
  proposal: CardProposal;
  custom: CardCustomization;
  focusSection?: 'cover' | 'back' | 'inside';
  focusRequestKey?: number;
  selectedElementId?: string | null;
  selectedElementIds?: string[];
  showSafeGuides?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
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

type PreviewMode = 'print-sheet' | 'folded';
type FoldedFace = 'outside' | 'back' | 'inside';

export const CardStudioPreview: React.FC<CardStudioPreviewProps> = ({
  proposal,
  custom,
  focusSection,
  focusRequestKey = 0,
  selectedElementId = null,
  selectedElementIds,
  showSafeGuides = false,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onSelectElement,
  onUpdateElement,
  onUpdateElements,
  onCommitElementSnapshot,
}) => {
  const [previewMode, setPreviewMode] = useState<PreviewMode>('print-sheet');
  const [foldedFace, setFoldedFace] = useState<FoldedFace>('outside');
  const [showRawLongEdgeFlip, setShowRawLongEdgeFlip] = useState(false);

  useEffect(() => {
    if (focusSection === 'inside') {
      setFoldedFace('inside');
    } else if (focusSection === 'back') {
      setFoldedFace('back');
    } else if (focusSection === 'cover') {
      setFoldedFace('outside');
    }
  }, [focusSection]);

  useEffect(() => {
    if (focusRequestKey > 0) {
      setPreviewMode('folded');
      if (focusSection === 'inside') setFoldedFace('inside');
      else if (focusSection === 'back') setFoldedFace('back');
      else setFoldedFace('outside');
    }
  }, [focusRequestKey, focusSection]);

  const isTopFold = custom.foldLayout === 'top-fold';
  const isDoubleSided = custom.printSides === 'double-sided';
  const pdfNeedsPage2Flip =
    isDoubleSided &&
    (isTopFold
      ? custom.duplexFlip === 'short-edge'
      : custom.duplexFlip === 'long-edge');
  const rotatePreviewPage2 = pdfNeedsPage2Flip && showRawLongEdgeFlip;
  const cardDimensions = isTopFold ? '8.5 × 5.5 in' : '5.5 × 8.5 in';
  const cardAspectClass = isTopFold ? 'aspect-[8.5/5.5]' : 'aspect-[5.5/8.5]';

  return (
    <div className="flex flex-col">
      {/* Studio View Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5DFD5]">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg">
            <button
              type="button"
              onClick={() => setPreviewMode('print-sheet')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                previewMode === 'print-sheet'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              8.5 × 11 Flat Sheet
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('folded')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                previewMode === 'folded'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              After Folding ({cardDimensions})
            </button>
          </div>

          {(onUndo || onRedo) && (
            <div className="flex items-center gap-0.5 p-1 bg-[#EFECE5] rounded-lg">
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                title="Undo (Ctrl/Cmd+Z)"
                aria-label="Undo"
                className="p-1.5 text-zinc-700 hover:bg-white disabled:opacity-35 rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                title="Redo (Ctrl/Cmd+Shift+Z)"
                aria-label="Redo"
                className="p-1.5 text-zinc-700 hover:bg-white disabled:opacity-35 rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {previewMode === 'folded' ? (
          <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg">
            <button
              type="button"
              onClick={() => setFoldedFace('outside')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                foldedFace === 'outside'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Front (Closed)
            </button>
            <button
              type="button"
              onClick={() => setFoldedFace('back')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                foldedFace === 'back'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Back (Closed)
            </button>
            <button
              type="button"
              onClick={() => setFoldedFace('inside')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                foldedFace === 'inside'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Inside (Open)
            </button>
          </div>
        ) : (
          pdfNeedsPage2Flip && (
            <button
              type="button"
              onClick={() => setShowRawLongEdgeFlip((v) => !v)}
              className="px-2.5 py-1.5 text-[11px] font-medium text-stone-600 hover:text-stone-900 bg-[#EFECE5] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showRawLongEdgeFlip
                ? 'Show Page 2 Readable'
                : 'Inspect 180° PDF Print Flip'}
            </button>
          )
        )}
      </div>

      {/* Preview Stage */}
      <div className="mt-5 bg-[#EFECE5] border border-[#E2DDD2] rounded-xl p-6 sm:p-8 flex flex-col items-center justify-center min-h-[540px]">
        {previewMode === 'print-sheet' ? (
          isTopFold ? (
            /* Top-Fold 8.5 x 11 Portrait Flat Sheet(s) */
            <div
              className={`w-full grid grid-cols-1 ${
                isDoubleSided ? 'sm:grid-cols-2 max-w-[740px]' : 'max-w-[380px]'
              } gap-6`}
            >
              <div>
                <div className="flex items-center justify-between text-[11px] text-stone-500 mb-2">
                  <span className="font-medium text-stone-700">
                    {isDoubleSided
                      ? 'Page 1 · Outside (8.5 × 11)'
                      : 'Full 8.5 × 11 Flat Sheet'}
                  </span>
                  <span>Back (180°) / Front</span>
                </div>
                <div className="relative w-full aspect-[8.5/11] grid grid-rows-2 bg-white shadow-md border border-stone-200 overflow-hidden">
                  <CardPanelArtwork
                    proposal={proposal}
                    custom={custom}
                    panel="back"
                    rotated180
                    compact
                  />
                  <CardPanelArtwork
                    proposal={proposal}
                    custom={custom}
                    panel="front"
                    compact
                  />
                  {custom.showFoldGuides && (
                    <div className="absolute inset-x-0 top-1/2 -translate-y-px border-t border-dashed border-stone-400/80 pointer-events-none" />
                  )}
                </div>
              </div>

              {isDoubleSided && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-stone-500 mb-2">
                    <span className="font-medium text-stone-700">
                      Page 2 · Inside (8.5 × 11)
                    </span>
                    <span>
                      {pdfNeedsPage2Flip
                        ? showRawLongEdgeFlip
                          ? '180° PDF Print View'
                          : `${custom.duplexFlip === 'short-edge' ? 'Short-Edge' : 'Long-Edge'} (Readable)`
                        : `${custom.duplexFlip === 'short-edge' ? 'Short-Edge' : 'Long-Edge'} Upright`}
                    </span>
                  </div>
                  <div className="relative w-full aspect-[8.5/11] grid grid-rows-2 bg-white shadow-md border border-stone-200 overflow-hidden">
                    {rotatePreviewPage2 ? (
                      <>
                        <CardPanelArtwork
                          proposal={proposal}
                          custom={custom}
                          panel="insideMain"
                          rotated180
                          compact
                        />
                        <CardPanelArtwork
                          proposal={proposal}
                          custom={custom}
                          panel="insideTopOrLeft"
                          rotated180
                          compact
                        />
                      </>
                    ) : (
                      <>
                        <CardPanelArtwork
                          proposal={proposal}
                          custom={custom}
                          panel="insideTopOrLeft"
                          compact
                        />
                        <CardPanelArtwork
                          proposal={proposal}
                          custom={custom}
                          panel="insideMain"
                          compact
                        />
                      </>
                    )}
                    {custom.showFoldGuides && (
                      <div className="absolute inset-x-0 top-1/2 -translate-y-px border-t border-dashed border-stone-400/80 pointer-events-none" />
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Book-Fold 11 x 8.5 Landscape Flat Sheet(s) */
            <div className="w-full max-w-[600px] space-y-6">
              <div>
                <div className="flex items-center justify-between text-xs text-stone-500 mb-2">
                  <span className="font-medium text-stone-700">
                    {isDoubleSided
                      ? 'Page 1 of 2 · Outside Sheet (11 × 8.5)'
                      : 'Full 11 × 8.5 Flat Sheet'}
                  </span>
                  <span>Back (Left) · Front (Right)</span>
                </div>
                <div className="relative w-full aspect-[11/8.5] grid grid-cols-2 bg-white shadow-md border border-stone-200 overflow-hidden">
                  <CardPanelArtwork
                    proposal={proposal}
                    custom={custom}
                    panel="back"
                    compact
                  />
                  <CardPanelArtwork
                    proposal={proposal}
                    custom={custom}
                    panel="front"
                    compact
                  />
                  {custom.showFoldGuides && (
                    <div className="absolute inset-y-0 left-1/2 -translate-x-px border-l border-dashed border-stone-400/80 pointer-events-none" />
                  )}
                </div>
              </div>

              {isDoubleSided && (
                <div>
                  <div className="flex items-center justify-between text-xs text-stone-500 mb-2">
                    <span className="font-medium text-stone-700">
                      Page 2 of 2 · Inside Sheet (11 × 8.5)
                    </span>
                    <span>
                      {pdfNeedsPage2Flip
                        ? showRawLongEdgeFlip
                          ? '180° PDF Print View'
                          : `${custom.duplexFlip === 'short-edge' ? 'Short-Edge' : 'Long-Edge'} (Readable)`
                        : `${custom.duplexFlip === 'short-edge' ? 'Short-Edge' : 'Long-Edge'} Upright`}
                    </span>
                  </div>
                  <div className="relative w-full aspect-[11/8.5] grid grid-cols-2 bg-white shadow-md border border-stone-200 overflow-hidden">
                    {rotatePreviewPage2 ? (
                      <>
                        <CardPanelArtwork
                          proposal={proposal}
                          custom={custom}
                          panel="insideMain"
                          rotated180
                          compact
                        />
                        <CardPanelArtwork
                          proposal={proposal}
                          custom={custom}
                          panel="insideTopOrLeft"
                          rotated180
                          compact
                        />
                      </>
                    ) : (
                      <>
                        <CardPanelArtwork
                          proposal={proposal}
                          custom={custom}
                          panel="insideTopOrLeft"
                          compact
                        />
                        <CardPanelArtwork
                          proposal={proposal}
                          custom={custom}
                          panel="insideMain"
                          compact
                        />
                      </>
                    )}
                    {custom.showFoldGuides && (
                      <div className="absolute inset-y-0 left-1/2 -translate-x-px border-l border-dashed border-stone-400/80 pointer-events-none" />
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        ) : foldedFace === 'back' ? (
          <div className="w-full flex flex-col items-center">
            <div
              className={`w-full ${
                isTopFold ? 'max-w-[540px]' : 'max-w-[355px]'
              } ${cardAspectClass} shadow-[0_20px_45px_-15px_rgba(28,25,23,0.18)] border border-stone-200/80 transition-all duration-200`}
            >
              <CardPanelArtwork
                proposal={proposal}
                custom={custom}
                panel="back"
                interactive={Boolean(onUpdateElement)}
                showSafeGuides={showSafeGuides}
                selectedElementId={selectedElementId}
                selectedElementIds={selectedElementIds}
                onSelectElement={onSelectElement}
                onUpdateElement={onUpdateElement}
                onUpdateElements={onUpdateElements}
                onCommitElementSnapshot={onCommitElementSnapshot}
              />
            </div>
            <p className="mt-4 text-xs text-stone-500 text-center">
              Back cover ({cardDimensions}, upright after folding) ·{' '}
              <button
                type="button"
                onClick={() => setFoldedFace('outside')}
                className="underline underline-offset-2 text-stone-800 hover:text-[#8C5E3C] font-medium cursor-pointer"
              >
                View closed front
              </button>
            </p>
          </div>
        ) : foldedFace === 'outside' ? (
          <div className="w-full flex flex-col items-center">
            <div
              className={`w-full ${
                isTopFold ? 'max-w-[540px]' : 'max-w-[355px]'
              } ${cardAspectClass} shadow-[0_20px_45px_-15px_rgba(28,25,23,0.18)] border border-stone-200/80 transition-all duration-200`}
            >
              <CardPanelArtwork
                proposal={proposal}
                custom={custom}
                panel="front"
                interactive={Boolean(onUpdateElement)}
                showSafeGuides={showSafeGuides}
                selectedElementId={selectedElementId}
                selectedElementIds={selectedElementIds}
                onSelectElement={onSelectElement}
                onUpdateElement={onUpdateElement}
                onUpdateElements={onUpdateElements}
                onCommitElementSnapshot={onCommitElementSnapshot}
              />
            </div>
            <p className="mt-4 text-xs text-stone-500 text-center">
              Closed card ({cardDimensions}) with symmetric 0.45 in margins ·{' '}
              <button
                type="button"
                onClick={() => setFoldedFace('inside')}
                className="underline underline-offset-2 text-stone-800 hover:text-[#8C5E3C] font-medium cursor-pointer"
              >
                Preview open inside
              </button>
            </p>
          </div>
        ) : isTopFold ? (
          /* Top-Fold Open Inside Spread */
          <div className="w-full flex flex-col items-center">
            <div className="w-full max-w-[460px] flex flex-col shadow-[0_20px_45px_-15px_rgba(28,25,23,0.18)] border border-stone-200/80 bg-white">
              <div className="aspect-[8.5/5.5] relative border-b border-stone-200/90">
                {isDoubleSided ? (
                  <CardPanelArtwork
                    proposal={proposal}
                    custom={custom}
                    panel="insideTopOrLeft"
                    compact
                    interactive={Boolean(onUpdateElement)}
                    showSafeGuides={showSafeGuides}
                    selectedElementId={selectedElementId}
                    selectedElementIds={selectedElementIds}
                    onSelectElement={onSelectElement}
                    onUpdateElement={onUpdateElement}
                    onUpdateElements={onUpdateElements}
                    onCommitElementSnapshot={onCommitElementSnapshot}
                  />
                ) : (
                  <div className="w-full h-full bg-white" />
                )}
                <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-black/[0.045] to-transparent pointer-events-none" />
              </div>
              <div className="aspect-[8.5/5.5] relative">
                {isDoubleSided ? (
                  <CardPanelArtwork
                    proposal={proposal}
                    custom={custom}
                    panel="insideMain"
                    compact
                    interactive={Boolean(onUpdateElement)}
                    showSafeGuides={showSafeGuides}
                    selectedElementId={selectedElementId}
                    selectedElementIds={selectedElementIds}
                    onSelectElement={onSelectElement}
                    onUpdateElement={onUpdateElement}
                    onUpdateElements={onUpdateElements}
                    onCommitElementSnapshot={onCommitElementSnapshot}
                  />
                ) : (
                  <div className="w-full h-full bg-white flex items-center justify-center">
                    <span className="text-xs text-stone-300">
                      Blank inside for your handwritten message
                    </span>
                  </div>
                )}
                <div className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-black/[0.045] to-transparent pointer-events-none" />
              </div>
            </div>
            <p className="mt-4 text-xs text-stone-500 text-center">
              Open inside spread (readable as folded) ·{' '}
              <button
                type="button"
                onClick={() => setFoldedFace('outside')}
                className="underline underline-offset-2 text-stone-800 hover:text-[#8C5E3C] font-medium cursor-pointer"
              >
                View closed front
              </button>
            </p>
          </div>
        ) : (
          /* Book-Fold Open Inside Spread */
          <div className="w-full flex flex-col items-center">
            <div className="w-full max-w-[660px] grid grid-cols-2 shadow-[0_20px_45px_-15px_rgba(28,25,23,0.18)] border border-stone-200/80 bg-white">
              <div className="aspect-[5.5/8.5] relative border-r border-stone-200/90">
                {isDoubleSided ? (
                  <CardPanelArtwork
                    proposal={proposal}
                    custom={custom}
                    panel="insideTopOrLeft"
                    interactive={Boolean(onUpdateElement)}
                    showSafeGuides={showSafeGuides}
                    selectedElementId={selectedElementId}
                    selectedElementIds={selectedElementIds}
                    onSelectElement={onSelectElement}
                    onUpdateElement={onUpdateElement}
                    onUpdateElements={onUpdateElements}
                    onCommitElementSnapshot={onCommitElementSnapshot}
                  />
                ) : (
                  <div className="w-full h-full bg-white" />
                )}
                <div className="absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-black/[0.045] to-transparent pointer-events-none" />
              </div>
              <div className="aspect-[5.5/8.5] relative">
                {isDoubleSided ? (
                  <CardPanelArtwork
                    proposal={proposal}
                    custom={custom}
                    panel="insideMain"
                    interactive={Boolean(onUpdateElement)}
                    showSafeGuides={showSafeGuides}
                    selectedElementId={selectedElementId}
                    selectedElementIds={selectedElementIds}
                    onSelectElement={onSelectElement}
                    onUpdateElement={onUpdateElement}
                    onUpdateElements={onUpdateElements}
                    onCommitElementSnapshot={onCommitElementSnapshot}
                  />
                ) : (
                  <div className="w-full h-full bg-white flex items-center justify-center px-6 text-center">
                    <span className="text-xs text-stone-300">
                      Blank inside for your handwritten message
                    </span>
                  </div>
                )}
                <div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/[0.045] to-transparent pointer-events-none" />
              </div>
            </div>
            <p className="mt-4 text-xs text-stone-500 text-center">
              Open inside spread (readable as folded) ·{' '}
              <button
                type="button"
                onClick={() => setFoldedFace('outside')}
                className="underline underline-offset-2 text-stone-800 hover:text-[#8C5E3C] font-medium cursor-pointer"
              >
                View closed front
              </button>
            </p>
          </div>
        )}
      </div>

      {/* Unboxed Spec Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
        <div>
          <span>Flat sheet: 8.5 × 11 in</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>Safe margin: 0.45 in all sides</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>Folds to {cardDimensions}</span>
        </div>
        <span>Recommended: {proposal.paperSpec}</span>
      </div>
    </div>
  );
};
