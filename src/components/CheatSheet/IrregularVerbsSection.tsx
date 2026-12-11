import type { GrammarReference } from '../../types/french';
import { RecallCell } from './RecallCell';

interface IrregularVerbsSectionProps {
  grammar: GrammarReference;
  activeRecall: boolean;
  revealedKeys: Set<string>;
  onToggleCell: (cellId: string) => void;
}

export function IrregularVerbsSection({
  grammar,
  activeRecall,
  revealedKeys,
  onToggleCell,
}: IrregularVerbsSectionProps) {
  return (
    <div className="space-y-6">
      <section aria-labelledby="heading-futur-irreg" className="rounded-lg border border-border-editorial bg-surface p-5 sm:p-6">
        <h2 id="heading-futur-irreg" className="font-serif text-xl font-medium text-ink">
          2A. Bảng gốc bất quy tắc ở Futur simple (14 động từ)
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          <strong className="font-medium text-ink">Quy tắc chung:</strong> {grammar.futurGeneralRule}
        </p>
        <div className="mt-4">
          <table className="block w-full text-left text-sm md:table md:border-collapse">
            <thead className="hidden md:table-header-group">
              <tr className="border-b border-border-editorial text-xs font-medium text-ink-muted">
                <th className="py-2.5 pr-4">Nguyên mẫu</th>
                <th className="py-2.5 pr-4">Gốc Futur simple</th>
                <th className="py-2.5 pr-4">Ví dụ (ngôi je / il)</th>
                <th className="py-2.5">Nghĩa</th>
              </tr>
            </thead>
            <tbody className="block divide-y divide-border-subtle md:table-row-group">
              {grammar.futurIrregulars.map((verb) => (
                <tr key={verb.infinitive} className="block py-3.5 first:pt-1 last:pb-0 md:table-row md:py-0 md:align-middle">
                  <td className="block py-1 md:table-cell md:py-2.5 md:pr-4">
                    <span lang="fr" className="font-serif text-base font-medium text-ink">{verb.infinitive}</span>
                    {verb.note && <span className="ml-1.5 text-xs italic text-ink-muted">({verb.note})</span>}
                    <span className="ml-2 text-xs text-ink-muted md:hidden">— {verb.meaning}</span>
                  </td>
                  <td className="block py-1 md:table-cell md:py-2.5 md:pr-4">
                    <span className="mb-1 block text-xs text-ink-muted md:hidden">Gốc Futur simple</span>
                    <RecallCell
                      cellId={`futur-stem-${verb.infinitive}`}
                      activeRecall={activeRecall}
                      isRevealed={revealedKeys.has(`futur-stem-${verb.infinitive}`)}
                      onToggle={onToggleCell}
                      placeholder="Dò gốc"
                    >
                      <code lang="fr" className="font-mono text-sm font-medium text-accent">{verb.stem}</code>
                    </RecallCell>
                  </td>
                  <td className="block py-1 md:table-cell md:py-2.5 md:pr-4">
                    <span className="mb-1 block text-xs text-ink-muted md:hidden">Ví dụ (ngôi je / il)</span>
                    <RecallCell
                      cellId={`futur-ex-${verb.infinitive}`}
                      activeRecall={activeRecall}
                      isRevealed={revealedKeys.has(`futur-ex-${verb.infinitive}`)}
                      onToggle={onToggleCell}
                      placeholder="Dò ví dụ"
                    >
                      <span lang="fr" className="font-serif text-ink">{verb.examples}</span>
                    </RecallCell>
                  </td>
                  <td className="hidden py-2.5 text-ink-muted md:table-cell">{verb.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="heading-imparfait-pc" className="rounded-lg border border-border-editorial bg-surface p-5 sm:p-6">
        <h2 id="heading-imparfait-pc" className="font-serif text-xl font-medium text-ink">
          2B. Lưu ý đặc biệt ở Imparfait &amp; Passé composé
        </h2>

        <div className="mt-4 divide-y divide-border-subtle text-sm">
          <div className="pb-5">
            <h3 className="font-medium text-ink">Imparfait ({grammar.imparfaitSpecial.verb})</h3>
            <p className="mt-1 text-ink-muted">{grammar.imparfaitSpecial.note}</p>
            <div className="mt-2.5">
              <RecallCell
                cellId="imparfait-etre"
                activeRecall={activeRecall}
                isRevealed={revealedKeys.has('imparfait-etre')}
                onToggle={onToggleCell}
                placeholder="Dò 6 ngôi của être"
              >
                <span lang="fr" className="font-serif text-ink">{grammar.imparfaitSpecial.forms.join(' · ')}</span>
              </RecallCell>
            </div>
          </div>

          <div className="py-5">
            <h3 className="font-medium text-ink">{grammar.passeComposeEtre.title}</h3>
            <p className="mt-1 text-ink-muted">
              {grammar.passeComposeEtre.summary} Động từ phản thân:{' '}
              <em className="font-serif">{grammar.passeComposeEtre.reflexiveExample}</em>
            </p>
            <p lang="fr" className="mt-2.5 font-serif text-base leading-relaxed text-ink">
              {grammar.passeComposeEtre.vandertrampVerbs.join(' · ')}
            </p>
            <p className="mt-2.5 text-ink">
              <strong className="font-medium">{grammar.passeComposeEtre.agreementRule}</strong>{' '}
              <span className="font-serif italic text-ink-muted">
                ({grammar.passeComposeEtre.agreementExamples.join(', ')})
              </span>
            </p>
          </div>

          <div className="pt-5">
            <h3 className="font-medium text-ink">
              Phân từ quá khứ (Participe passé) bất quy tắc ({grammar.irregularParticiples.length} động từ)
            </h3>
            <dl className="mt-3 grid grid-cols-1 gap-x-8 divide-y divide-border-subtle sm:grid-cols-2 md:grid-cols-3">
              {grammar.irregularParticiples.map((pp) => (
                <div key={pp.infinitive} className="flex items-center justify-between gap-3 py-2.5">
                  <dt lang="fr" className="font-serif text-base text-ink-muted">{pp.infinitive}</dt>
                  <dd className="min-w-[4.5rem] text-right">
                    <RecallCell
                      cellId={`pp-${pp.infinitive}`}
                      activeRecall={activeRecall}
                      isRevealed={revealedKeys.has(`pp-${pp.infinitive}`)}
                      onToggle={onToggleCell}
                      placeholder="Dò PP"
                    >
                      <span lang="fr" className="font-serif text-base font-medium text-accent">{pp.participle}</span>
                    </RecallCell>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
