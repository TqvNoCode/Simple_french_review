import { useEffect } from 'react';
import type { QuestionOption } from '../types/french';

interface UseKeyboardShortcutsOptions {
  enabled: boolean;
  isMcq: boolean;
  onSelectMcqOption: (key: QuestionOption['key']) => void;
  onEnter: () => void;
  onToggleHint: () => void;
}

const NUMBER_TO_OPTION: Record<string, QuestionOption['key']> = {
  '1': 'A',
  '2': 'B',
  '3': 'C',
  '4': 'D',
};

function isTextInputElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function useKeyboardShortcuts({
  enabled,
  isMcq,
  onSelectMcqOption,
  onEnter,
  onToggleHint,
}: UseKeyboardShortcutsOptions) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.ctrlKey || event.metaKey) return;

      const inTextInput = isTextInputElement(event.target);

      if (event.key.toLowerCase() === 'h' && (!inTextInput || event.altKey)) {
        event.preventDefault();
        onToggleHint();
        return;
      }

      if (isMcq && !inTextInput && !event.altKey && NUMBER_TO_OPTION[event.key]) {
        event.preventDefault();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        onSelectMcqOption(NUMBER_TO_OPTION[event.key]);
        return;
      }

      if (event.key === 'Enter' && !event.altKey) {
        if (event.target instanceof HTMLButtonElement) {
          const isCheckedRadio =
            event.target.getAttribute('role') === 'radio' &&
            event.target.getAttribute('aria-checked') === 'true';
          if (!isCheckedRadio) {
            return;
          }
        } else if (event.target instanceof HTMLAnchorElement) {
          return;
        }
        event.preventDefault();
        onEnter();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, isMcq, onEnter, onSelectMcqOption, onToggleHint]);
}
