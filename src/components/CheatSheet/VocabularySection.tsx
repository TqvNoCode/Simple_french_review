import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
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
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories
      .map((cat) => ({
        ...cat,
        subGroups: cat.subGroups
          .map((sg) => ({
            ...sg,
            items: sg.items.filter(
              (item) =>
                item.french.toLowerCase().includes(q) ||
                item.vietnamese.toLowerCase().includes(q),
            ),
          }))
          .filter((sg) => sg.items.length > 0),
      }))
      .filter((cat) => cat.subGroups.length > 0);
  }, [categories, query]);

  return (
    <section aria-labelledby="heading-vocab" className="space-y-5">
      <div className="rounded-lg border border-border-editorial bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="heading-vocab" className="font-serif text-xl font-semibold text-ink">
            Kho từ vựng trọng tâm &amp; mở rộng (48 mục)
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              aria-label="Tìm kiếm từ vựng tiếng Pháp hoặc tiếng Việt"
              placeholder="Tìm từ (vd: parapluie, đường trơn)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-md border border-border-editorial bg-paper py-1.5 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div role="status" className="rounded-lg border border-border-editorial bg-surface p-8 text-center text-sm text-ink-muted">
          Không tìm thấy từ vựng khớp với &ldquo;{query}&rdquo;.
        </div>
      ) : (
        filtered.map((category) => (
          <section key={category.id} className="rounded-lg border border-border-editorial bg-surface p-4 sm:p-6">
            <h3 className="font-serif text-lg font-semibold text-ink">{category.title}</h3>
            <div className="mt-4 space-y-4">
              {category.subGroups.map((group) => (
                <div key={group.id}>
                  <h4 className="font-mono text-xs font-semibold tracking-wide text-ink-muted uppercase">
                    {group.label}
                  </h4>
                  <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {group.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-col justify-between gap-1.5 rounded-md border border-border-editorial bg-paper px-3 py-2.5"
                      >
                        <span className="font-serif text-base font-medium text-ink">
                          {item.french}
                        </span>
                        <RecallCell
                          cellId={`vocab-${item.id}`}
                          activeRecall={activeRecall}
                          isRevealed={revealedKeys.has(`vocab-${item.id}`)}
                          onToggle={onToggleCell}
                          placeholder="Dò nghĩa tiếng Việt"
                        >
                          <span className="text-sm text-ink-muted">{item.vietnamese}</span>
                        </RecallCell>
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
