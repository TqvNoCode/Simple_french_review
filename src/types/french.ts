export type ExerciseSectionId = 'b1' | 'b2' | 'b3a' | 'b3b' | 'b4' | 'b5' | 'conj';

export type PracticeCategoryId =
  | 'all'
  | 'mcq'
  | 'fill'
  | 'error-correction'
  | 'conjugation';

export type QuestionType = 'mcq' | 'conjugation' | 'fill-blank' | 'error-correction';

export interface TenseComparisonRow {
  id: string;
  tense: string;
  frenchLabel: string;
  formula: string;
  usage: string;
  keywords: string;
}

export interface FuturIrregularVerb {
  infinitive: string;
  note?: string;
  stem: string;
  examples: string;
  meaning: string;
}

export interface ImparfaitSpecial {
  verb: string;
  stem: string;
  forms: string[];
  note: string;
}

export interface PasseComposeEtreRule {
  title: string;
  summary: string;
  reflexiveExample: string;
  vandertrampVerbs: string[];
  agreementRule: string;
  agreementExamples: string[];
}

export interface IrregularParticiple {
  infinitive: string;
  participle: string;
}

export interface GrammarTrap {
  id: string;
  title: string;
  rules: string[];
  examples: string[];
}

export interface GrammarReference {
  tenses: TenseComparisonRow[];
  futurGeneralRule: string;
  futurIrregulars: FuturIrregularVerb[];
  imparfaitSpecial: ImparfaitSpecial;
  passeComposeEtre: PasseComposeEtreRule;
  irregularParticiples: IrregularParticiple[];
  traps: GrammarTrap[];
}

export interface VocabItem {
  id: string;
  french: string;
  vietnamese: string;
}

export interface VocabSubGroup {
  id: string;
  label: string;
  items: VocabItem[];
}

export interface VocabCategory {
  id: string;
  title: string;
  subGroups: VocabSubGroup[];
}

export interface PassageData {
  id: string;
  sectionId: 'b3a' | 'b3b' | 'b4';
  title: string;
  subtitle: string;
  template: string;
  verbHints?: Record<number, string>;
  wordBank?: string[];
}

export interface QuestionOption {
  key: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface StudyQuestion {
  id: string;
  setId: string;
  sectionId: ExerciseSectionId;
  sectionTitle: string;
  indexInSection: number;
  type: QuestionType;
  prompt: string;
  passageId?: string;
  blankNumber?: number;
  verbInfinitive?: string;
  options?: QuestionOption[];
  errorSpan?: string;
  correctAnswer: string;
  acceptedAnswers: string[];
  signalKeywords: string[];
  guidedHint: string;
  sourceExplanation: string;
  explanation: string;
}

export interface StudySet {
  id: string;
  label: string;
  sourceFile: string;
  title: string;
  intro: string;
  grammar: GrammarReference;
  vocabulary: VocabCategory[];
  passages: PassageData[];
  questions: StudyQuestion[];
}

export type ConjugationTenseKey =
  | 'futur_simple'
  | 'futur_proche'
  | 'imparfait'
  | 'passe_compose';

export type FrenchSubject =
  | 'je'
  | 'tu'
  | 'il'
  | 'elle'
  | 'nous'
  | 'vous'
  | 'ils'
  | 'elles';

export type PolarityFilter = 'all' | 'affirmative' | 'negative';

export interface VerbConjugationEntry {
  infinitive: string;
  meaning: string;
  auxiliary: 'avoir' | 'être';
  impersonal?: boolean;
  conjugations: Record<ConjugationTenseKey, Partial<Record<FrenchSubject, string>>>;
  note: string;
}

