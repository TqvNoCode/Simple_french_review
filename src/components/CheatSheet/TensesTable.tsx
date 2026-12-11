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
    <section aria-labelledby="heading-tenses" className="rounded-lg border border-border-editorial bg-surface p-5 sm:p-6">
      <h2 id="heading-tenses" className="font-serif text-xl font-medium text-ink">
        1. Bảng so sánh nhanh &amp; Dấu hiệu nhận biết 4 thì
      </h2>
      <div className="mt-4">
        <table className="block w-full text-left text-sm md:table md:border-collapse">
          <thead className="hidden md:table-header-group">
            <tr className="border-b border-border-editorial text-xs font-medium text-ink-muted">
              <th className="py-2.5 pr-4">Thì (Temps)</th>
              <th className="py-2.5 pr-4">Công thức cơ bản</th>
              <th className="py-2.5 pr-4">Cách dùng chính</th>
              <th className="py-2.5">Dấu hiệu nhận biết (Mots-clés)</th>
            </tr>
          </thead>
          <tbody className="block divide-y divide-border-subtle md:table-row-group">
            {grammar.tenses.map((row) => (
              <tr key={row.id} className="block py-4 first:pt-1 last:pb-0 md:table-row md:py-0 md:align-top">
                <td className="block py-1 md:table-cell md:py-3.5 md:pr-4">
                  <div lang="fr" className="font-serif text-base font-medium text-ink">{row.tense}</div>
                  <div className="text-xs italic text-ink-muted">{row.frenchLabel}</div>
                </td>
                <td className="block py-1.5 md:table-cell md:py-3.5 md:pr-4">
                  <span className="mb-1 block text-xs font-medium text-ink-muted md:hidden">Công thức cơ bản</span>
                  <RecallCell
                    cellId={`tense-formula-${row.id}`}
                    activeRecall={activeRecall}
                    isRevealed={revealedKeys.has(`tense-formula-${row.id}`)}
                    onToggle={onToggleCell}
                    placeholder="Dò công thức"
                  >
                    <span className="font-mono text-xs text-accent">{row.formula}</span>
                  </RecallCell>
                </td>
                <td className="block py-1.5 leading-relaxed text-ink md:table-cell md:py-3.5 md:pr-4">
                  <span className="mb-0.5 block text-xs font-medium text-ink-muted md:hidden">Cách dùng chính</span>
                  {row.usage}
                </td>
                <td className="block py-1.5 md:table-cell md:py-3.5">
                  <span className="mb-1 block text-xs font-medium text-ink-muted md:hidden">Dấu hiệu nhận biết</span>
                  <RecallCell
                    cellId={`tense-kw-${row.id}`}
                    activeRecall={activeRecall}
                    isRevealed={revealedKeys.has(`tense-kw-${row.id}`)}
                    onToggle={onToggleCell}
                    placeholder="Dò dấu hiệu"
                  >
                    <span lang="fr" className="font-serif italic text-ink">{row.keywords}</span>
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
