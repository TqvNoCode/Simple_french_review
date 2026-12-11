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
            data-testid={`passage-blank-${blankNum}`}
            className={`mx-0.5 inline-block rounded border px-1.5 py-0.5 align-baseline font-serif text-sm font-medium ${
              isCurrent
                ? 'border-accent/40 bg-accent-soft text-accent'
                : 'border-success/35 bg-success-soft text-success'
            }`}
          >
            {filled}
          </span>
        );
      }

      return (
        <span
          key={idx}
          data-testid={`passage-blank-${blankNum}`}
          className={`mx-0.5 inline-block min-w-[2.75rem] border-b px-1 py-0.5 text-center align-baseline font-mono text-xs ${
            isCurrent
              ? 'border-b-2 border-accent bg-accent-soft/60 font-medium text-accent'
              : 'border-dashed border-ink-muted/50 text-ink-muted'
          }`}
        >
          ____
        </span>
      );
    });
  };

  return (
    <aside
      aria-label={passage.title}
      className="rounded-lg border border-border-editorial bg-surface p-5 sm:p-6"
    >
      <div className="border-b border-border-subtle pb-3">
        <h2 className="font-serif text-lg font-medium text-ink">{passage.title}</h2>
        <p className="mt-0.5 text-xs text-ink-muted">{passage.subtitle}</p>
      </div>

      {passage.wordBank && (
        <div className="mt-3.5 border-b border-border-subtle pb-3.5">
          <p className="text-xs text-ink-muted">
            Kho từ cho sẵn (bấm để điền nhanh, mỗi từ dùng 1 lần):
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {passage.wordBank.map((word) => {
              const isUsed = usedWords.has(word.toLowerCase());
              return (
                <button
                  key={word}
                  type="button"
                  lang="fr"
                  disabled={!onSelectWordBankWord}
                  onClick={() => onSelectWordBankWord?.(word)}
                  className={`rounded border px-2.5 py-1 font-serif text-sm ${
                    isUsed
                      ? 'border-border-subtle bg-paper text-ink-muted line-through'
                      : 'border-border-editorial bg-paper text-ink hover:border-accent hover:text-accent'
                  }`}
                >
                  {word}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div lang="fr" className="mt-4 space-y-3.5 font-serif text-[1.0625rem] leading-relaxed text-ink break-words">
        {paragraphs.map((p, idx) => (
          <p key={idx}>{renderParagraph(p)}</p>
        ))}
      </div>
    </aside>
  );
}
