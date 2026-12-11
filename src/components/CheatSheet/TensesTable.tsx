import type { GrammarReference } from '../../types/french';
import { RecallCell } from './RecallCell';

interface TensesTableProps {
  grammar: GrammarReference;
  activeRecall: boolean;
  revealedKeys: Set<string>;
  onToggleCell: (cellId: string) => void;
}

export function TensesTable({
  grammar,
  activeRecall,
  revealedKeys,
  onToggleCell,
}: TensesTableProps) {
  return (
    <section aria-labelledby="heading-tenses" className="rounded-lg border border-border-editorial bg-surface p-4 sm:p-6">
      <h2 id="heading-tenses" className="font-serif text-xl font-semibold text-ink">
        1. Bảng so sánh nhanh &amp; Dấu hiệu nhận biết 4 thì
      </h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-editorial text-xs font-semibold tracking-wide text-ink-muted uppercase">
              <th className="py-2.5 pr-4">Thì (Temps)</th>
              <th className="py-2.5 pr-4">Công thức cơ bản</th>
              <th className="py-2.5 pr-4">Cách dùng chính</th>
              <th className="py-2.5">Dấu hiệu nhận biết (Mots-clés)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-editorial">
            {grammar.tenses.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="py-3 pr-4">
                  <div className="font-serif text-base font-semibold text-ink">{row.tense}</div>
                  <div className="text-xs italic text-ink-muted">{row.frenchLabel}</div>
                </td>
                <td className="py-3 pr-4">
                  <RecallCell
                    cellId={`tense-formula-${row.id}`}
                    activeRecall={activeRecall}
                    isRevealed={revealedKeys.has(`tense-formula-${row.id}`)}
                    onToggle={onToggleCell}
                    placeholder="Dò công thức"
                  >
                    <span className="font-mono text-xs font-medium text-accent">{row.formula}</span>
                  </RecallCell>
                </td>
                <td className="py-3 pr-4 text-ink">{row.usage}</td>
                <td className="py-3">
                  <RecallCell
                    cellId={`tense-kw-${row.id}`}
                    activeRecall={activeRecall}
                    isRevealed={revealedKeys.has(`tense-kw-${row.id}`)}
                    onToggle={onToggleCell}
                    placeholder="Dò dấu hiệu"
                  >
                    <span className="font-serif italic text-ink">{row.keywords}</span>
                  </RecallCell>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
