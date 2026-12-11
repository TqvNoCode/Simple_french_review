import { useMemo, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { StudySet } from '../../types/french';
import { IrregularVerbsSection } from './IrregularVerbsSection';
import { TensesTable } from './TensesTable';
import { TrapsSection } from './TrapsSection';
import { VocabularySection } from './VocabularySection';

interface CheatSheetViewProps {
  studySet: StudySet;
}

type CheatSheetSection = 'tenses' | 'irregulars' | 'traps' | 'vocabulary';

export function CheatSheetView({ studySet }: CheatSheetViewProps) {
  const [section, setSection] = useState<CheatSheetSection>('tenses');
  const [activeRecall, setActiveRecall] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(() => new Set());

  const allCellIds = useMemo(() => {
    const ids: string[] = [];
    for (const row of studySet.grammar.tenses) {
      ids.push(`tense-formula-${row.id}`, `tense-kw-${row.id}`);
    }
    for (const verb of studySet.grammar.futurIrregulars) {
      ids.push(`futur-stem-${verb.infinitive}`, `futur-ex-${verb.infinitive}`);
    }
    ids.push('imparfait-etre');
    for (const pp of studySet.grammar.irregularParticiples) {
      ids.push(`pp-${pp.infinitive}`);
    }
    for (const trap of studySet.grammar.traps) {
      ids.push(`trap-${trap.id}`);
    }
    for (const cat of studySet.vocabulary) {
      for (const sg of cat.subGroups) {
        for (const item of sg.items) {
          ids.push(`vocab-${item.id}`);
        }
      }
    }
    return ids;
  }, [studySet]);

  const totalVocab = useMemo(
    () =>
      studySet.vocabulary.reduce(
        (acc, cat) => acc + cat.subGroups.reduce((s, sg) => s + sg.items.length, 0),
        0,
      ),
    [studySet],
  );

  const handleToggleCell = (cellId: string) => {
    setRevealedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(cellId)) {
        next.delete(cellId);
      } else {
        next.add(cellId);
      }
      return next;
    });
  };

  const handleToggleRecallMode = () => {
    setActiveRecall((prev) => {
      const next = !prev;
      if (next) {
        setRevealedKeys(new Set());
      }
      return next;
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
        <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {subTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              aria-pressed={section === tab.id}
              className={`min-h-11 shrink-0 rounded-md border px-3 py-1.5 text-sm sm:min-h-9 ${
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
                onClick={() => setRevealedKeys(new Set(allCellIds))}
                className="min-h-11 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink sm:min-h-8 sm:px-2 sm:py-1"
              >
                Hiện tất cả
              </button>
              <button
                type="button"
                onClick={() => setRevealedKeys(new Set())}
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
          grammar={studySet.grammar}
          activeRecall={activeRecall}
          revealedKeys={revealedKeys}
          onToggleCell={handleToggleCell}
        />
      )}
      {section === 'irregulars' && (
        <IrregularVerbsSection
          grammar={studySet.grammar}
          activeRecall={activeRecall}
          revealedKeys={revealedKeys}
          onToggleCell={handleToggleCell}
        />
      )}
      {section === 'traps' && (
        <TrapsSection
          grammar={studySet.grammar}
          activeRecall={activeRecall}
          revealedKeys={revealedKeys}
          onToggleCell={handleToggleCell}
        />
      )}
      {section === 'vocabulary' && (
        <VocabularySection
          categories={studySet.vocabulary}
          activeRecall={activeRecall}
          revealedKeys={revealedKeys}
          onToggleCell={handleToggleCell}
        />
      )}
    </div>
  );
}
