import type { QuestionOption } from '../../types/french';

interface McqOptionListProps {
  options: QuestionOption[];
  selectedValue: string;
  eliminatedOptions: Array<QuestionOption['key']>;
  correctAnswer: string;
  resolved: boolean;
  onSelect: (key: QuestionOption['key']) => void;
}

const OPTION_KEY_TO_NUM: Record<QuestionOption['key'], string> = {
  A: '1',
  B: '2',
  C: '3',
  D: '4',
};

export function McqOptionList({
  options,
  selectedValue,
  eliminatedOptions,
  correctAnswer,
  resolved,
  onSelect,
}: McqOptionListProps) {
  return (
    <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Các lựa chọn">
      {options.map((opt) => {
        const isEliminated = eliminatedOptions.includes(opt.key);
        const isSelected = selectedValue.toUpperCase() === opt.key;
        const isCorrectOpt = resolved && opt.key === correctAnswer;

        let styleClass =
          'border-border-editorial bg-surface text-ink hover:border-ink-muted';
        if (isCorrectOpt) {
          styleClass = 'border-success/50 bg-success-soft text-ink font-medium';
        } else if (isEliminated) {
          styleClass = 'border-border-subtle bg-paper text-ink-muted line-through opacity-55';
        } else if (isSelected) {
          styleClass = 'border-accent bg-accent-soft text-ink font-medium';
        }

        return (
          <button
            key={opt.key}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={resolved || isEliminated}
            onClick={() => onSelect(opt.key)}
            className={`flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-left disabled:cursor-not-allowed ${styleClass}`}
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border-editorial bg-paper font-mono text-xs text-ink-muted">
              {OPTION_KEY_TO_NUM[opt.key]}
            </span>
            <span className="font-serif text-base">
              <strong className="mr-1.5 font-sans text-sm font-medium">{opt.key}.</strong>
              {opt.text}
            </span>
          </button>
        );
      })}
    </div>
  );
}
