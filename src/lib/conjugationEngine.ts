import type {
  ConjugationTenseKey,
  FrenchSubject,
  PolarityFilter,
  StudyQuestion,
  VerbConjugationEntry,
} from '../types/french';

export type PolarityMode = 'affirmative' | 'negative';

export interface ConjugationPromptSpec {
  verb: VerbConjugationEntry;
  subject: FrenchSubject;
  tense: ConjugationTenseKey;
  polarity: PolarityMode;
}

export interface ConjugationCombination {
  verb: VerbConjugationEntry;
  subject: FrenchSubject;
  tense: ConjugationTenseKey;
  polarity: PolarityMode;
}

export const CONJUGATION_TENSE_LABELS: Record<ConjugationTenseKey, string> = {
  futur_simple: 'Futur simple',
  futur_proche: 'Futur proche',
  imparfait: 'Imparfait',
  passe_compose: 'Passé composé',
};

export const CONJUGATION_TENSES: ConjugationTenseKey[] = [
  'futur_simple',
  'futur_proche',
  'imparfait',
  'passe_compose',
];

export const FRENCH_SUBJECTS: FrenchSubject[] = [
  'je',
  'tu',
  'il',
  'elle',
  'nous',
  'vous',
  'ils',
  'elles',
];

/**
 * Checks whether a French verb form starts with a vowel or mute h,
 * triggering elision for `je -> j'` and `ne -> n'`.
 */
export function startsWithVowelOrMuteH(word: string): boolean {
  return /^[aàâäeéèêëhiîïoôöuùûüy]/i.test(word.trim());
}

/**
 * Combines a subject pronoun with an affirmative conjugated verb phrase,
 * applying `je -> j'` elision when required.
 */
export function formatAffirmativeWithSubject(subject: FrenchSubject, verbForm: string): string {
  const trimmed = verbForm.trim();
  if (subject === 'je' && startsWithVowelOrMuteH(trimmed)) {
    return `j'${trimmed}`;
  }
  return `${subject} ${trimmed}`;
}

/**
 * Inserts `ne ... pas` / `n' ... pas` around the first conjugated verb/auxiliary word.
 */
export function buildNegativeVerbForm(affirmativeForm: string): string {
  const parts = affirmativeForm.trim().split(/\s+/);
  const firstWord = parts[0] ?? '';
  const rest = parts.slice(1).join(' ');
  const nePrefix = startsWithVowelOrMuteH(firstWord) ? `n'${firstWord}` : `ne ${firstWord}`;
  return rest ? `${nePrefix} pas ${rest}` : `${nePrefix} pas`;
}

function getAgreementVariants(
  baseVerbForm: string,
  subject: FrenchSubject,
  verb: VerbConjugationEntry,
  tense: ConjugationTenseKey
): string[] {
  if (tense !== 'passe_compose' || verb.auxiliary !== 'être') {
    return [baseVerbForm];
  }

  if (subject === 'je' || subject === 'tu') {
    return [baseVerbForm, `${baseVerbForm}e`];
  }

  if ((subject === 'nous' || subject === 'vous') && baseVerbForm.endsWith('s')) {
    const singularMasc = baseVerbForm.slice(0, -1);
    return [baseVerbForm, singularMasc, `${singularMasc}e`, `${singularMasc}es`];
  }

  return [baseVerbForm];
}

function buildGuidedHint(spec: ConjugationPromptSpec): string {
  const { verb, subject, tense, polarity } = spec;
  const parts: string[] = [];

  if (tense === 'futur_proche') {
    parts.push('Futur proche dùng cấu trúc aller (hiện tại) + nguyên mẫu');
  } else if (tense === 'futur_simple') {
    parts.push(`Futur simple ngôi ${subject} ghép gốc tương lai với đuôi tương ứng`);
  } else if (tense === 'imparfait') {
    parts.push(`Imparfait ngôi ${subject} dùng gốc ngôi nous hiện tại + đuôi quá khứ miêu tả`);
  } else {
    const auxNote =
      verb.auxiliary === 'être'
        ? `chia với trợ động từ être (lưu ý hợp giống/số cho chủ ngữ ${subject})`
        : 'chia với trợ động từ avoir';
    parts.push(`Passé composé của ${verb.infinitive} ${auxNote}`);
  }

  if (polarity === 'negative') {
    parts.push("thể phủ định kẹp ne ... pas (hoặc n' ... pas trước nguyên âm) quanh động từ chia đầu tiên");
  }

  if (verb.impersonal) {
    parts.push('động từ vô nhân xưng chỉ dùng với ngôi il');
  }

  return `${parts.join('; ')}. (${verb.note})`;
}

/**
 * Builds a complete StudyQuestion for a single conjugation drill card so it
 * seamlessly reuses evaluateAnswer, submitAttempt, and QuestionFeedback.
 */
export function buildConjugationDrillQuestion(spec: ConjugationPromptSpec): StudyQuestion {
  const { verb, subject, tense, polarity } = spec;
  const baseAffirmative = verb.conjugations[tense][subject];
  if (!baseAffirmative) {
    throw new Error(
      `Missing conjugation for ${verb.infinitive} (${tense}, ${subject})`
    );
  }

  const variants = getAgreementVariants(baseAffirmative, subject, verb, tense);
  const verbForms =
    polarity === 'negative' ? variants.map((form) => buildNegativeVerbForm(form)) : variants;

  const fullForms = verbForms.map((vf) =>
    polarity === 'negative'
      ? `${subject} ${vf}`
      : formatAffirmativeWithSubject(subject, vf)
  );

  const canonicalFull = fullForms[0];
  const canonicalVerbOnly = verbForms[0];
  const acceptedAnswers = Array.from(new Set([...fullForms, ...verbForms]));

  const polarityLabel = polarity === 'negative' ? 'Phủ định' : 'Khẳng định';
  const tenseLabel = CONJUGATION_TENSE_LABELS[tense];
  const negationTip =
    polarity === 'negative'
      ? " (nhớ kẹp ne/n' ... pas quanh động từ chia đầu tiên)"
      : '';

  return {
    id: `conj-${verb.infinitive}-${tense}-${subject}-${polarity}`,
    setId: 'ex2',
    sectionId: 'b1',
    sectionTitle: `Chia động từ — ${tenseLabel}`,
    indexInSection: 1,
    type: 'conjugation',
    prompt: `${subject} + ${verb.infinitive} (${tenseLabel} • ${polarityLabel})`,
    verbInfinitive: verb.infinitive,
    correctAnswer: canonicalFull,
    acceptedAnswers,
    signalKeywords: [tenseLabel, polarityLabel],
    guidedHint: buildGuidedHint(spec),
    sourceExplanation: `${canonicalFull} (hoặc ${canonicalVerbOnly}) — ${verb.note}`,
    explanation: `${canonicalFull}${negationTip}. ${verb.note}`,
  };
}

/**
 * Generates all valid (verb, subject, tense, polarity) combinations for the given filters.
 */
export function buildConjugationPool(
  verbs: readonly VerbConjugationEntry[],
  tenseFilter: ConjugationTenseKey | 'all',
  polarityFilter: PolarityFilter
): ConjugationCombination[] {
  const tenses: ConjugationTenseKey[] =
    tenseFilter === 'all' ? CONJUGATION_TENSES : [tenseFilter];
  const polarities: PolarityMode[] =
    polarityFilter === 'all' ? ['affirmative', 'negative'] : [polarityFilter];

  const pool: ConjugationCombination[] = [];
  for (const verb of verbs) {
    for (const tense of tenses) {
      const subjectMap = verb.conjugations[tense];
      for (const subject of FRENCH_SUBJECTS) {
        if (!subjectMap[subject]) continue;
        for (const polarity of polarities) {
          pool.push({ verb, subject, tense, polarity });
        }
      }
    }
  }
  return pool;
}
