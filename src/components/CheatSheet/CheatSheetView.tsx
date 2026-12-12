import { useMemo } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { CheatSheetSection, CheatSheetTabState } from '../../lib/practiceSession';
import type { GrammarReference, VocabCategory } from '../../types/french';
import { IrregularVerbsSection } from './IrregularVerbsSection';
import { TensesTable } from './TensesTable';
import { TrapsSection } from './TrapsSection';
import { VocabularySection } from './VocabularySection';

interface CheatSheetViewProps {
  grammar: GrammarReference;
  vocabulary: VocabCategory[];
  tabState: CheatSheetTabState;
  onChangeTabState: (updater: (prev: CheatSheetTabState) => CheatSheetTabState) => void;
}

export function CheatSheetView({
  grammar,
  vocabulary,
  tabState,
  onChangeTabState,
}: CheatSheetViewProps) {
  const { section, activeRecall, revealedKeys } = tabState;
  const revealedKeySet = useMemo(() => new Set(revealedKeys), [revealedKeys]);

  const allCellIds = useMemo(() => {
    const ids: string[] = [];
    for (const row of grammar.tenses) {
      ids.push(`tense-formula-${row.id}`, `tense-kw-${row.id}`);
    }
    for (const verb of grammar.futurIrregulars) {
      ids.push(`futur-stem-${verb.infinitive}`, `futur-ex-${verb.infinitive}`);
    }
    ids.push('imparfait-etre');
    for (const pp of grammar.irregularParticiples) {
      ids.push(`pp-${pp.infinitive}`);
    }
    for (const trap of grammar.traps) {
      ids.push(`trap-${trap.id}`);
    }
    for (const cat of vocabulary) {
      for (const sg of cat.subGroups) {
        for (const item of sg.items) {
          ids.push(`vocab-${item.id}`);
        }
      }
    }
    return ids;
  }, [grammar, vocabulary]);

  const totalVocab = useMemo(
    () =>
      vocabulary.reduce(
        (acc, cat) => acc + cat.subGroups.reduce((s, sg) => s + sg.items.length, 0),
        0,
      ),
    [vocabulary],
  );

  const handleToggleCell = (cellId: string) => {
    onChangeTabState((prev) => {
      const next = new Set(prev.revealedKeys);
      if (next.has(cellId)) {
        next.delete(cellId);
      } else {
        next.add(cellId);
      }
      return { ...prev, revealedKeys: Array.from(next) };
    });
  };

  const handleToggleRecallMode = () => {
    onChangeTabState((prev) => {
      const nextRecall = !prev.activeRecall;
      return {
        ...prev,
        activeRecall: nextRecall,
        revealedKeys: nextRecall ? [] : prev.revealedKeys,
      };
    });
  };

  const subTabs: Array<{ id: CheatSheetSection; label: string }> = [
    { id: 'tenses', label: '4 Thì & Dấu hiệu' },
    { id: 'irregulars', label: 'Bất quy tắc' },
    { id: 'traps', label: '3 Bẫy đề thi' },
    { id: 'vocabulary', label: `Từ vựng (${totalVocab})` },
  ];

  return (
    <div className="space-y-5">
      <div className="print-hide flex flex-col gap-3 border-b border-border-editorial pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {subTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTabState((prev) => ({ ...prev, section: tab.id }))}
              aria-pressed={section === tab.id}
              className={`min-h-11 rounded-md border px-3 py-1.5 text-sm sm:min-h-9 ${
                section === tab.id
                  ? 'border-border-editorial bg-surface font-medium text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleRecallMode}
            aria-pressed={activeRecall}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium sm:min-h-9 ${
              activeRecall
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-border-editorial bg-surface text-ink-muted hover:border-ink-muted hover:text-ink'
            }`}
          >
            {activeRecall ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            Chế độ tự dò
          </button>

          {activeRecall && (
            <>
              <button
                type="button"
                onClick={() => onChangeTabState((prev) => ({ ...prev, revealedKeys: [...allCellIds] }))}
                className="min-h-11 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink sm:min-h-8 sm:px-2 sm:py-1"
              >
                Hiện tất cả
              </button>
              <button
                type="button"
                onClick={() => onChangeTabState((prev) => ({ ...prev, revealedKeys: [] }))}
                className="min-h-11 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink sm:min-h-8 sm:px-2 sm:py-1"
              >
                Ẩn tất cả
              </button>
            </>
          )}
        </div>
      </div>

      {section === 'tenses' && (
        <TensesTable
          grammar={grammar}
          activeRecall={activeRecall}
          revealedKeys={revealedKeySet}
          onToggleCell={handleToggleCell}
        />
      )}
      {section === 'irregulars' && (
        <IrregularVerbsSection
          grammar={grammar}
          activeRecall={activeRecall}
          revealedKeys={revealedKeySet}
          onToggleCell={handleToggleCell}
        />
      )}
      {section === 'traps' && (
        <TrapsSection
          grammar={grammar}
          activeRecall={activeRecall}
          revealedKeys={revealedKeySet}
          onToggleCell={handleToggleCell}
        />
      )}
      {section === 'vocabulary' && (
        <VocabularySection
          categories={vocabulary}
          activeRecall={activeRecall}
          revealedKeys={revealedKeySet}
          onToggleCell={handleToggleCell}
        />
      )}
    </div>
  );
}
