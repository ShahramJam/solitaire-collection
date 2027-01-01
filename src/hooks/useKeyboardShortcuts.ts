import { useEffect } from 'react';

interface ShortcutHandlers {
  anyModalOpen: boolean;
  canUndo: boolean;
  canRedo: boolean;
  canAutoComplete: boolean;
  canHint: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onAutoComplete: () => void;
  onHint: () => void;
  onCloseModals: () => void;
}

export function useKeyboardShortcuts({
  anyModalOpen,
  canUndo,
  canRedo,
  canAutoComplete,
  canHint,
  onUndo,
  onRedo,
  onAutoComplete,
  onHint,
  onCloseModals,
}: ShortcutHandlers) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && Array.of('INPUT', 'TEXTAREA', 'SELECT').includes(target.tagName)) return;

      if (e.key === 'Escape' && anyModalOpen) {
        e.preventDefault();
        onCloseModals();
        return;
      }

      if (anyModalOpen) return;
      if (target && typeof target.closest === 'function' && target.closest('button, [role="button"], input, textarea, select, [contenteditable="true"]')) return;

      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        if (canRedo) {
          e.preventDefault();
          onRedo();
        }
      } else if ((e.key === 'z' || e.key === 'Z') && !e.altKey) {
        if (canUndo) {
          e.preventDefault();
          onUndo();
        }
      } else if (e.key === ' ' && canAutoComplete) {
        e.preventDefault();
        onAutoComplete();
      } else if ((e.key === 'h' || e.key === 'H') && canHint) {
        e.preventDefault();
        onHint();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anyModalOpen, canUndo, canRedo, canAutoComplete, canHint, onUndo, onRedo, onAutoComplete, onHint, onCloseModals]);
}
