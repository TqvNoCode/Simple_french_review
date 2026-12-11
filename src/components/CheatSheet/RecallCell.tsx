import { Eye, EyeOff } from 'lucide-react';
import type { ReactNode } from 'react';

interface RecallCellProps {
  cellId: string;
  activeRecall: boolean;
  isRevealed: boolean;
  onToggle: (cellId: string) => void;
  children: ReactNode;
  placeholder?: string;
}

export function RecallCell({
  cellId,
  activeRecall,
  isRevealed,
  onToggle,
  children,
  placeholder = 'Bấm để dò',
}: RecallCellProps) {
  if (!activeRecall) {
    return <>{children}</>;
  }

  return (
    <button
      type="button"
      onClick={() => onToggle(cellId)}
      aria-pressed={isRevealed}
      aria-label={isRevealed ? 'Ẩn lại nội dung' : `Hiện nội dung: ${placeholder}`}
      className={`group inline-flex w-full items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-left transition-colors ${
        isRevealed
          ? 'border-border-editorial bg-accent-soft text-ink'
          : 'border-dashed border-ink-muted bg-surface-muted text-ink-muted hover:border-accent hover:text-accent'
      }`}
    >
      <span className="min-w-0 flex-1">{isRevealed ? children : <span className="text-xs font-medium">{placeholder}</span>}</span>
      {isRevealed ? (
        <EyeOff className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
      ) : (
        <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}
