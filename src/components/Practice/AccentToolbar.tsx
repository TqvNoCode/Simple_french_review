import { FRENCH_ACCENT_CHARS } from '../../lib/answerEvaluator';

interface AccentToolbarProps {
  onInsertAccent: (char: string) => void;
  disabled?: boolean;
}

export function AccentToolbar({ onInsertAccent, disabled = false }: AccentToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Thanh chèn nhanh dấu tiếng Pháp">
      <span className="mr-1 font-mono text-xs text-ink-muted">Dấu tiếng Pháp:</span>
      {FRENCH_ACCENT_CHARS.map((char) => (
        <button
          key={char}
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onInsertAccent(char)}
          aria-label={`Chèn ký tự ${char}`}
          className="min-w-[2.1rem] rounded border border-border-editorial bg-paper px-2 py-1 font-serif text-base font-medium text-ink transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent disabled:cursor-not-allowed disabled:opacity-45"
        >
          {char}
        </button>
      ))}
    </div>
  );
}
