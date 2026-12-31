import { useEffect } from 'react';

interface ShortcutHandlers {
  anyModalOpen: boolean;
  canUndo: boolean;
  canAutoComplete: boolean;
  canHint: boolean;
  onUndo: () => void;
  onAutoComplete: () => void;
  onHint: () => void;
  onCloseModals: () => void;
}

export function useKeyboardShortcuts({
  anyModalOpen,
  canUndo,
  canAutoComplete,
  canHint,
  onUndo,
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

      if ((e.key === 'z' || e.key === 'Z') && !e.altKey) {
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
  }, [anyModalOpen, canUndo, canAutoComplete, canHint, onUndo, onAutoComplete, onHint, onCloseModals]);
}
