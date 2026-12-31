import React from 'react';

interface OutOfMovesModalProps {
  open: boolean;
  canUndo: boolean;
  onUndo: () => void;
  onNewDeal: () => void;
  onDismiss: () => void;
}

export const OutOfMovesModal: React.FC<OutOfMovesModalProps> = ({
  open,
  canUndo,
  onUndo,
  onNewDeal,
  onDismiss,
}) => {
  if (!open) return null;

  return (
    <div
      onClick={onDismiss}
      className="fixed inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center z-40 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="No More Moves Left"
        onClick={(e) => e.stopPropagation()}
        className="bg-emerald-950 border-2 border-amber-500/70 rounded-xl p-7 max-w-md w-full text-center shadow-2xl"
      >
        <div className="text-3xl mb-2">♠</div>
        <h2 className="text-2xl font-bold text-amber-300 mb-2">No More Moves Left</h2>
        <p className="text-emerald-100/90 text-sm mb-6 leading-relaxed">
          There are no legal moves remaining on the board. Step back with{' '}
          <strong>Undo</strong> to try a different branch, or start a fresh deal.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {canUndo && (
            <button
              onClick={onUndo}
              className="px-4 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-amber-100 font-semibold border border-amber-400/40 cursor-pointer"
            >
              ↩ Undo Last Move
            </button>
          )}
          <button
            onClick={onNewDeal}
            className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold cursor-pointer"
          >
            New Deal
          </button>
          <button
            onClick={onDismiss}
            className="px-3.5 py-2.5 rounded-lg bg-black/30 hover:bg-black/45 text-emerald-200/80 text-xs cursor-pointer"
          >
            Inspect Board
          </button>
        </div>
      </div>
    </div>
  );
};
