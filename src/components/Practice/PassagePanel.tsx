import { Fragment } from 'react';
import type { PassageData } from '../../types/french';

interface PassagePanelProps {
  passage: PassageData;
  activeBlankNumber?: number;
  filledAnswers: Record<number, string>;
  onSelectWordBankWord?: (word: string) => void;
}

export function PassagePanel({
  passage,
  activeBlankNumber,
  filledAnswers,
  onSelectWordBankWord,
}: PassagePanelProps) {
  const paragraphs = passage.template.split('\n\n');
  const usedWords = new Set(Object.values(filledAnswers).map((w) => w.toLowerCase()));

  const renderParagraph = (paragraph: string) => {
    const parts = paragraph.split(/(\{\{\d+\}\})/g);
    return parts.map((part, idx) => {
      const match = part.match(/^\{\{(\d+)\}\}$/);
      if (!match) {
        return <Fragment key={idx}>{part}</Fragment>;
      }
      const blankNum = Number(match[1]);
      const filled = filledAnswers[blankNum];
      const isCurrent = blankNum === activeBlankNumber;

      if (filled) {
        return (
          <span
            key={idx}
            className={`mx-0.5 inline-block rounded border px-1.5 py-0.5 font-serif text-sm font-semibold ${
              isCurrent
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-success bg-success-soft text-success'
            }`}
          >
            ({blankNum}) {filled}
          </span>
        );
      }

      return (
        <span
          key={idx}
          className={`mx-0.5 inline-block min-w-[3.5rem] rounded border px-1.5 py-0.5 text-center font-mono text-xs ${
            isCurrent
              ? 'border-accent bg-accent-soft font-semibold text-accent'
              : 'border-dashed border-ink-muted bg-paper text-ink-muted'
          }`}
        >
          ({blankNum}) ____
        </span>
      );
    });
  };

  return (
    <aside
      aria-label={passage.title}
      className="rounded-lg border border-border-editorial bg-surface p-4 sm:p-5"
    >
      <div className="border-b border-border-editorial pb-2.5">
        <h2 className="font-serif text-lg font-semibold text-ink">{passage.title}</h2>
        <p className="text-xs text-ink-muted">{passage.subtitle}</p>
      </div>

      {passage.wordBank && (
        <div className="mt-3 rounded-md border border-border-editorial bg-paper p-3">
          <p className="font-mono text-xs font-medium text-ink-muted">
            Kho từ cho sẵn (bấm để điền nhanh, mỗi từ dùng 1 lần):
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {passage.wordBank.map((word) => {
              const isUsed = usedWords.has(word.toLowerCase());
              return (
                <button
                  key={word}
                  type="button"
                  disabled={!onSelectWordBankWord}
                  onClick={() => onSelectWordBankWord?.(word)}
                  className={`rounded border px-2.5 py-1 font-serif text-sm transition-colors ${
                    isUsed
                      ? 'border-border-editorial bg-surface-muted text-ink-muted line-through'
                      : 'border-border-editorial bg-surface text-ink hover:border-accent hover:text-accent'
                  }`}
                >
                  {word}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-3.5 space-y-3 font-serif text-base leading-relaxed text-ink">
        {paragraphs.map((p, idx) => (
          <p key={idx}>{renderParagraph(p)}</p>
        ))}
      </div>
    </aside>
  );
}
