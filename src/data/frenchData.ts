import { resolveConjugationQuestionById } from '../lib/conjugationEngine';
import type {
  ExerciseSectionId,
  GrammarReference,
  GrammarTrap,
  IrregularParticiple,
  PassageData,
  PracticeCategoryId,
  StudyQuestion,
  StudySet,
  VocabCategory,
} from '../types/french';
import { ex1Set } from './sets/ex1';
import { ex2Set, verbConjugationDb } from './sets/ex2';

export { verbConjugationDb };

export const studySets: StudySet[] = [ex1Set, ex2Set];

export const allQuestions: StudyQuestion[] = studySets.flatMap((set) => set.questions);

function dedupeIrregularParticiples(items: IrregularParticiple[]): IrregularParticiple[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.infinitive)) {
      return false;
    }
    seen.add(item.infinitive);
    return true;
  });
}

function mergeGrammarTraps(traps: GrammarTrap[]): GrammarTrap[] {
  const byId = new Map<string, GrammarTrap>();
  for (const trap of traps) {
    const existing = byId.get(trap.id);
    if (!existing) {
      byId.set(trap.id, {
        ...trap,
        rules: [...trap.rules],
        examples: [...trap.examples],
      });
      continue;
    }
    for (const rule of trap.rules) {
      if (!existing.rules.includes(rule)) {
        existing.rules.push(rule);
      }
    }
    for (const example of trap.examples) {
      if (!existing.examples.includes(example)) {
        existing.examples.push(example);
      }
    }
  }
  return Array.from(byId.values());
}

export const combinedGrammar: GrammarReference = {
  tenses: studySets.flatMap((set) => set.grammar.tenses),
  futurGeneralRule: studySets[0].grammar.futurGeneralRule,
  futurIrregulars: studySets.flatMap((set) => set.grammar.futurIrregulars),
  imparfaitSpecial: studySets[0].grammar.imparfaitSpecial,
  passeComposeEtre: studySets[0].grammar.passeComposeEtre,
  irregularParticiples: dedupeIrregularParticiples(
    studySets.flatMap((set) => set.grammar.irregularParticiples)
  ),
  traps: mergeGrammarTraps(studySets.flatMap((set) => set.grammar.traps)),
};

export const combinedVocabulary: VocabCategory[] = studySets.flatMap((set) => set.vocabulary);

export const PRACTICE_CATEGORY_META: Array<{ id: PracticeCategoryId; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'conjugation', label: 'Chia động từ' },
  { id: 'mcq', label: 'Trắc nghiệm' },
  { id: 'fill', label: 'Điền từ' },
  { id: 'error-correction', label: 'Tìm lỗi sai' },
];

const SECTION_TO_CATEGORY: Record<ExerciseSectionId, Exclude<PracticeCategoryId, 'all'>> = {
  b1: 'mcq',
  b2: 'mcq',
  b3a: 'fill',
  b3b: 'fill',
  b4: 'fill',
  b5: 'error-correction',
  conj: 'conjugation',
};

export function getPracticeCategory(
  question: StudyQuestion,
): Exclude<PracticeCategoryId, 'all'> {
  return SECTION_TO_CATEGORY[question.sectionId];
}

export function getPassageById(passageId?: string): PassageData | undefined {
  if (!passageId) return undefined;
  for (const set of studySets) {
    const found = set.passages.find((p) => p.id === passageId);
    if (found) return found;
  }
  return undefined;
}

export function getQuestionById(questionId: string): StudyQuestion | undefined {
  return (
    allQuestions.find((q) => q.id === questionId) ??
    resolveConjugationQuestionById(questionId, verbConjugationDb)
  );
}
