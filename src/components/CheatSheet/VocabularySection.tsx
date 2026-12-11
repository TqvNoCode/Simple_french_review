import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { stripDiacritics } from '../../lib/answerEvaluator';
import type { VocabCategory } from '../../types/french';
import { RecallCell } from './RecallCell';

interface VocabularySectionProps {
  categories: VocabCategory[];
  activeRecall: boolean;
  revealedKeys: Set<string>;
  onToggleCell: (cellId: string) => void;
}

export function VocabularySection({
  categories,
  activeRecall,
  revealedKeys,
  onToggleCell,
}: VocabularySectionProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = stripDiacritics(query.trim().toLowerCase());
    if (!q) return categories;
    return categories
      .map((cat) => ({
        ...cat,
        subGroups: cat.subGroups
          .map((sg) => ({
            ...sg,
            items: sg.items.filter(
              (item) =>
                stripDiacritics(item.french.toLowerCase()).includes(q) ||
                stripDiacritics(item.vietnamese.toLowerCase()).includes(q),
            ),
          }))
          .filter((sg) => sg.items.length > 0),
      }))
      .filter((cat) => cat.subGroups.length > 0);
  }, [categories, query]);

  return (
    <section aria-labelledby="heading-vocab" className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="heading-vocab" className="font-serif text-xl font-medium text-ink">
          Kho từ vựng trọng tâm &amp; mở rộng (48 mục)
        </h2>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-ink-muted" aria-hidden="true" />
          <input
            type="search"
            maxLength={80}
            aria-label="Tìm kiếm từ vựng tiếng Pháp hoặc tiếng Việt"
            placeholder="Tìm từ (vd: parapluie, đường trơn)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-md border border-border-editorial bg-surface py-1.5 pr-3 pl-9 text-base text-ink placeholder:text-ink-muted focus:border-accent sm:text-sm"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div role="status" className="rounded-lg border border-border-editorial bg-surface p-8 text-center text-sm text-ink-muted">
          Không tìm thấy từ vựng khớp với &ldquo;{query}&rdquo;.
        </div>
      ) : (
        filtered.map((category) => (
          <section key={category.id} className="rounded-lg border border-border-editorial bg-surface p-5 sm:p-6">
            <h3 className="font-serif text-lg font-medium text-ink">{category.title}</h3>
            <div className="mt-4 space-y-5">
              {category.subGroups.map((group) => (
                <div key={group.id}>
                  <h4 className="border-b border-border-editorial pb-1.5 text-xs font-medium text-ink-muted">
                    {group.label}
                  </h4>
                  <ul className="divide-y divide-border-subtle">
                    {group.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-col justify-between gap-1.5 py-2.5 sm:flex-row sm:items-center sm:gap-6"
                      >
                        <span lang="fr" className="font-serif text-base text-ink break-words">
                          {item.french}
                        </span>
                        <div className="sm:min-w-[14rem] sm:text-right">
                          <RecallCell
                            cellId={`vocab-${item.id}`}
                            activeRecall={activeRecall}
                            isRevealed={revealedKeys.has(`vocab-${item.id}`)}
                            onToggle={onToggleCell}
                            placeholder="Dò nghĩa tiếng Việt"
                          >
                            <span className="text-sm text-ink-muted">{item.vietnamese}</span>
                          </RecallCell>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))
      )}
    </section>
  );
}
