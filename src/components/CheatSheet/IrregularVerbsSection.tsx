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
      <section aria-labelledby="heading-futur-irreg" className="rounded-lg border border-border-editorial bg-surface p-4 sm:p-6">
        <h2 id="heading-futur-irreg" className="font-serif text-xl font-semibold text-ink">
          2A. Bảng gốc bất quy tắc ở Futur simple (14 động từ)
        </h2>
        <p className="mt-2 text-sm text-ink-muted">
          <strong className="text-ink">Quy tắc chung:</strong> {grammar.futurGeneralRule}
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-editorial text-xs font-semibold tracking-wide text-ink-muted uppercase">
                <th className="py-2.5 pr-4">Nguyên mẫu</th>
                <th className="py-2.5 pr-4">Gốc Futur simple</th>
                <th className="py-2.5 pr-4">Ví dụ (ngôi je / il)</th>
                <th className="py-2.5">Nghĩa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-editorial">
              {grammar.futurIrregulars.map((verb) => (
                <tr key={verb.infinitive} className="align-middle">
                  <td className="py-2.5 pr-4">
                    <span className="font-serif text-base font-semibold text-ink">{verb.infinitive}</span>
                    {verb.note && <span className="ml-1.5 text-xs italic text-ink-muted">({verb.note})</span>}
                  </td>
                  <td className="py-2.5 pr-4">
                    <RecallCell
                      cellId={`futur-stem-${verb.infinitive}`}
                      activeRecall={activeRecall}
                      isRevealed={revealedKeys.has(`futur-stem-${verb.infinitive}`)}
                      onToggle={onToggleCell}
                      placeholder="Dò gốc"
                    >
                      <code className="font-mono text-sm font-semibold text-accent">{verb.stem}</code>
                    </RecallCell>
                  </td>
                  <td className="py-2.5 pr-4">
                    <RecallCell
                      cellId={`futur-ex-${verb.infinitive}`}
                      activeRecall={activeRecall}
                      isRevealed={revealedKeys.has(`futur-ex-${verb.infinitive}`)}
                      onToggle={onToggleCell}
                      placeholder="Dò ví dụ"
                    >
                      <span className="font-serif text-ink">{verb.examples}</span>
                    </RecallCell>
                  </td>
                  <td className="py-2.5 text-ink-muted">{verb.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="heading-imparfait-pc" className="rounded-lg border border-border-editorial bg-surface p-4 sm:p-6">
        <h2 id="heading-imparfait-pc" className="font-serif text-xl font-semibold text-ink">
          2B. Lưu ý đặc biệt ở Imparfait &amp; Passé composé
        </h2>

        <div className="mt-4 space-y-4 text-sm">
          <div className="rounded-md border border-border-editorial bg-paper p-3.5">
            <h3 className="font-semibold text-ink">Imparfait ({grammar.imparfaitSpecial.verb})</h3>
            <p className="mt-1 text-ink-muted">{grammar.imparfaitSpecial.note}</p>
            <div className="mt-2">
              <RecallCell
                cellId="imparfait-etre"
                activeRecall={activeRecall}
                isRevealed={revealedKeys.has('imparfait-etre')}
                onToggle={onToggleCell}
                placeholder="Dò 6 ngôi của être"
              >
                <span className="font-serif text-ink">{grammar.imparfaitSpecial.forms.join(' · ')}</span>
              </RecallCell>
            </div>
          </div>

          <div className="rounded-md border border-border-editorial bg-paper p-3.5">
            <h3 className="font-semibold text-ink">{grammar.passeComposeEtre.title}</h3>
            <p className="mt-1 text-ink-muted">
              {grammar.passeComposeEtre.summary} Động từ phản thân:{' '}
              <em className="font-serif">{grammar.passeComposeEtre.reflexiveExample}</em>
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {grammar.passeComposeEtre.vandertrampVerbs.map((v) => (
                <span key={v} className="rounded border border-border-editorial bg-surface px-2 py-0.5 font-serif text-xs font-medium text-ink">
                  {v}
                </span>
              ))}
            </div>
            <p className="mt-2.5 text-ink">
              <strong>{grammar.passeComposeEtre.agreementRule}</strong>{' '}
              <span className="font-serif italic text-ink-muted">
                ({grammar.passeComposeEtre.agreementExamples.join(', ')})
              </span>
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-ink">Phân từ quá khứ (Participe passé) bất quy tắc (12 động từ)</h3>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {grammar.irregularParticiples.map((pp) => (
                <div key={pp.infinitive} className="rounded-md border border-border-editorial bg-paper p-2.5">
                  <div className="font-serif text-sm font-medium text-ink-muted">{pp.infinitive} →</div>
                  <div className="mt-1">
                    <RecallCell
                      cellId={`pp-${pp.infinitive}`}
                      activeRecall={activeRecall}
                      isRevealed={revealedKeys.has(`pp-${pp.infinitive}`)}
                      onToggle={onToggleCell}
                      placeholder="Dò PP"
                    >
                      <span className="font-serif text-base font-semibold text-accent">{pp.participle}</span>
                    </RecallCell>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
