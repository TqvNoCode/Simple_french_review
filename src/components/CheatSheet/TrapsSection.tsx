import type { GrammarReference } from '../../types/french';
import { RecallCell } from './RecallCell';

interface TrapsSectionProps {
  grammar: GrammarReference;
  activeRecall: boolean;
  revealedKeys: Set<string>;
  onToggleCell: (cellId: string) => void;
}

export function TrapsSection({
  grammar,
  activeRecall,
  revealedKeys,
  onToggleCell,
}: TrapsSectionProps) {
  return (
    <section aria-labelledby="heading-traps" className="rounded-lg border border-border-editorial bg-surface p-4 sm:p-6">
      <h2 id="heading-traps" className="font-serif text-xl font-semibold text-ink">
        3. Ba &ldquo;bẫy&rdquo; ngữ pháp kinh điển trong đề thi
      </h2>
      <div className="mt-4 space-y-4">
        {grammar.traps.map((trap, idx) => (
          <article key={trap.id} className="rounded-md border border-border-editorial bg-paper p-4">
            <h3 className="font-serif text-lg font-semibold text-ink">
              {idx + 1}. {trap.title}
            </h3>
            <ul className="mt-2 space-y-1 text-sm text-ink">
              {trap.rules.map((rule) => (
                <li key={rule} className="font-medium">
                  • {rule}
                </li>
              ))}
            </ul>
            <div className="mt-2.5">
              <RecallCell
                cellId={`trap-${trap.id}`}
                activeRecall={activeRecall}
                isRevealed={revealedKeys.has(`trap-${trap.id}`)}
                onToggle={onToggleCell}
                placeholder="Dò ví dụ minh họa"
              >
                <div className="space-y-1 font-serif text-sm italic text-ink-muted">
                  {trap.examples.map((ex) => (
                    <p key={ex}>{ex}</p>
                  ))}
                </div>
              </RecallCell>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
