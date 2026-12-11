import { FRENCH_ACCENT_CHARS } from '../../lib/answerEvaluator';

interface AccentToolbarProps {
  onInsertAccent: (char: string) => void;
  disabled?: boolean;
}

export function AccentToolbar({ onInsertAccent, disabled = false }: AccentToolbarProps) {
  return (
    <div className="space-y-1.5" role="group" aria-label="Thanh chèn nhanh dấu tiếng Pháp">
      <span className="block font-mono text-xs text-ink-muted sm:inline sm:mr-2">
        Dấu tiếng Pháp:
      </span>
      <div className="grid grid-cols-4 gap-2 sm:inline-flex sm:flex-wrap sm:items-center sm:gap-1.5">
        {FRENCH_ACCENT_CHARS.map((char) => (
          <button
            key={char}
            type="button"
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsertAccent(char)}
            aria-label={`Chèn ký tự ${char}`}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-border-editorial bg-paper px-2.5 py-1.5 font-serif text-lg font-medium text-ink hover:border-accent hover:bg-accent-soft hover:text-accent active:border-accent active:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-9 sm:min-w-9 sm:px-2 sm:py-1 sm:text-base"
          >
            {char}
          </button>
        ))}
      </div>
    </div>
  );
}
