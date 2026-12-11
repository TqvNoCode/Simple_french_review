import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  allQuestions,
  combinedGrammar,
  getPassageById,
  studySets,
  verbConjugationDb,
} from '../src/data/frenchData';
import { ex1Set } from '../src/data/sets/ex1';
import { ex2Set } from '../src/data/sets/ex2';

const STUDY_DATA_DIR = path.resolve(process.cwd(), 'study_data');
const EX1_PATH = path.join(STUDY_DATA_DIR, 'EX1.md');
const EX2_PATH = path.join(STUDY_DATA_DIR, 'EX2.md');
const EX1_MD = fs.readFileSync(EX1_PATH, 'utf8');
const EX2_MD = fs.readFileSync(EX2_PATH, 'utf8');

function extractSection(markdown: string, startHeading: string, endHeading?: string): string {
  const startIdx = markdown.indexOf(startHeading);
  expect(startIdx).toBeGreaterThanOrEqual(0);
  if (!endHeading) {
    return markdown.slice(startIdx);
  }
  const endIdx = markdown.indexOf(endHeading, startIdx + startHeading.length);
  expect(endIdx).toBeGreaterThan(startIdx);
  return markdown.slice(startIdx, endIdx);
}

describe('study_data directory & EX1.md 100% lossless integrity', () => {
  it('registers every markdown file inside study_data/', () => {
    const mdFiles = fs.readdirSync(STUDY_DATA_DIR).filter((f) => f.endsWith('.md'));
    expect(mdFiles.length).toBeGreaterThanOrEqual(1);

    const registeredFiles = new Set(studySets.map((s) => path.basename(s.sourceFile)));
    for (const file of mdFiles) {
      expect(registeredFiles.has(file)).toBe(true);
    }
  });

  it('matches exact question counts from study_data/EX1.md (60 total)', () => {
    const b1Text = extractSection(EX1_MD, '### BÀI 1:', '### BÀI 2:');
    const b2Text = extractSection(EX1_MD, '### BÀI 2:', '### BÀI 3:');
    const b3aText = extractSection(EX1_MD, '#### Đoạn A:', '#### Đoạn B:');
    const b3bText = extractSection(EX1_MD, '#### Đoạn B:', '### BÀI 4:');
    const b4Text = extractSection(EX1_MD, '### BÀI 4:', '### BÀI 5:');
    const b5Text = extractSection(EX1_MD, '### BÀI 5:', '## PHẦN 4:');

    const countMatches = (text: string, regex: RegExp): number => (text.match(regex) ?? []).length;

    const mdB1Count = countMatches(b1Text, /^\d+\.\s/gm);
    const mdB2Count = countMatches(b2Text, /^\d+\.\s/gm);
    const mdB3aCount = countMatches(b3aText, /\(\d+\.\s+[^)]+\)\s*_{3,}/g);
    const mdB3bCount = countMatches(b3bText, /\(\d+\.\s+[^)]+\)\s*_{3,}/g);
    const mdB4Count = countMatches(b4Text, /\(\d+\)\s*_{3,}/g);
    const mdB5Count = countMatches(b5Text, /^\d+\.\s/gm);

    expect(mdB1Count).toBe(15);
    expect(mdB2Count).toBe(10);
    expect(mdB3aCount).toBe(10);
    expect(mdB3bCount).toBe(10);
    expect(mdB4Count).toBe(10);
    expect(mdB5Count).toBe(5);

    const bySection = (sectionId: string) =>
      ex1Set.questions.filter((q) => q.sectionId === sectionId);

    expect(bySection('b1')).toHaveLength(mdB1Count);
    expect(bySection('b2')).toHaveLength(mdB2Count);
    expect(bySection('b3a')).toHaveLength(mdB3aCount);
    expect(bySection('b3b')).toHaveLength(mdB3bCount);
    expect(bySection('b4')).toHaveLength(mdB4Count);
    expect(bySection('b5')).toHaveLength(mdB5Count);
    expect(ex1Set.questions).toHaveLength(60);

    // Also verify Answer Key section in Phần 4 matches counts
    const ansB1 = extractSection(EX1_MD, '### Đáp án Bài 1', '### Đáp án Bài 2');
    const ansB2 = extractSection(EX1_MD, '### Đáp án Bài 2', '### Đáp án Bài 3');
    const ansB5 = extractSection(EX1_MD, '### Đáp án Bài 5');
    expect(countMatches(ansB1, /^\d+\.\s/gm)).toBe(15);
    expect(countMatches(ansB2, /^\d+\.\s/gm)).toBe(10);
    expect(countMatches(ansB5, /^\d+\.\s/gm)).toBe(5);

    // Bài 4 word bank parity (10 words separated by '–')
    const b4Passage = ex1Set.passages.find((p) => p.id === 'ex1-b4');
    expect(b4Passage?.wordBank).toHaveLength(10);
    for (const word of b4Passage?.wordBank ?? []) {
      expect(b4Text).toContain(word);
    }
  });

  it('preserves 100% of grammar tables & vocabulary items from Phần 1 & Phần 2', () => {
    expect(ex1Set.grammar.tenses).toHaveLength(4);
    expect(ex1Set.grammar.futurIrregulars).toHaveLength(14);
    expect(ex1Set.grammar.imparfaitSpecial.forms).toHaveLength(6);
    expect(ex1Set.grammar.passeComposeEtre.vandertrampVerbs).toHaveLength(16);
    expect(ex1Set.grammar.irregularParticiples).toHaveLength(12);
    expect(ex1Set.grammar.traps).toHaveLength(3);

    const allVocab = ex1Set.vocabulary.flatMap((cat) =>
      cat.subGroups.flatMap((sg) => sg.items),
    );
    expect(ex1Set.vocabulary).toHaveLength(3);
    expect(allVocab).toHaveLength(48);

    // Verify every Futur irregular stem and irregular past participle appears in EX1.md
    for (const verb of ex1Set.grammar.futurIrregulars) {
      expect(EX1_MD).toContain(verb.infinitive);
      expect(EX1_MD).toContain(verb.stem);
    }
    for (const pp of ex1Set.grammar.irregularParticiples) {
      expect(EX1_MD).toContain(pp.infinitive);
      expect(EX1_MD).toContain(pp.participle);
    }
    for (const verb of ex1Set.grammar.passeComposeEtre.vandertrampVerbs) {
      expect(EX1_MD).toContain(verb);
    }
    for (const vocab of allVocab) {
      expect(EX1_MD).toContain(vocab.french);
      expect(EX1_MD).toContain(vocab.vietnamese);
    }
  });

  it('has unique IDs, non-empty answers/hints/explanations, and valid MCQ options for all questions', () => {
    const ids = new Set<string>();

    for (const q of allQuestions) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);

      expect(q.prompt.trim().length).toBeGreaterThan(0);
      expect(q.correctAnswer.trim().length).toBeGreaterThan(0);
      expect(q.acceptedAnswers.length).toBeGreaterThanOrEqual(1);
      expect(q.acceptedAnswers).toContain(q.correctAnswer);
      expect(q.guidedHint.trim().length).toBeGreaterThan(0);
      expect(q.sourceExplanation.trim().length).toBeGreaterThan(0);
      expect(q.explanation.trim().length).toBeGreaterThan(0);

      // Signal keywords must exist verbatim inside prompt or passage
      expect(q.signalKeywords.length).toBeGreaterThanOrEqual(1);
      const passage = getPassageById(q.passageId);
      const searchableText = `${q.prompt}\n${passage?.template ?? ''}`.toLowerCase();
      for (const kw of q.signalKeywords) {
        expect(searchableText).toContain(kw.toLowerCase());
      }

      if (q.type === 'mcq') {
        expect(q.options).toHaveLength(4);
        const keys = q.options?.map((o) => o.key);
        expect(keys).toEqual(['A', 'B', 'C', 'D']);
        expect(['A', 'B', 'C', 'D']).toContain(q.correctAnswer);
      }

      if (q.passageId) {
        expect(passage).toBeDefined();
        expect(q.blankNumber).toBeDefined();
        expect(passage?.template).toContain(`{{${q.blankNumber}}}`);
      }
    }
  });

  it('preserves French diacritics and key exam tokens verbatim', () => {
    const serialized = JSON.stringify(ex1Set);
    const criticalTokens = [
      'é',
      'è',
      'ê',
      'à',
      'ù',
      'ç',
      'ô',
      'î',
      'sœur',
      'dîner',
      'achèterai',
      'étages',
      'américaine',
      'est rentrée',
      'est arrivée',
      'a freiné',
      'a glissé',
      'est tombée',
      'est allée',
      'était',
      'dû',
      'reçu',
      'été',
      'Đà Nẵng',
      'Hué',
      'Hanoï',
    ];

    for (const token of criticalTokens) {
      expect(EX1_MD).toContain(token);
      expect(serialized).toContain(token);
    }
  });

  it('extracts 100% of net-new EX2.md Bài 1B, grammar additions, and 18-verb JSON verbatim without duplicates', () => {
    const b1bText = extractSection(EX2_MD, '### BÀI 1B:', '### BÀI 2:');
    const mdB1bCount = (b1bText.match(/^\s*\d+\.\s/gm) ?? []).length;
    expect(mdB1bCount).toBe(15);
    expect(ex2Set.questions).toHaveLength(mdB1bCount);

    const ansB1b = extractSection(EX2_MD, '### Đáp án Bài 1B', '### Đáp án Bài 2');
    expect((ansB1b.match(/^\s*\d+\.\s/gm) ?? []).length).toBe(15);

    // Combined deduplicated question pool: 60 (EX1) + 15 (EX2 net-new) = 75, zero duplicate prompts
    expect(allQuestions).toHaveLength(75);
    const normalizedPrompts = new Set(allQuestions.map((q) => q.prompt.trim().toLowerCase()));
    expect(normalizedPrompts.size).toBe(75);

    // Combined irregular participles: 12 (EX1) + 3 (boire/lire/écrire) = 15
    expect(combinedGrammar.irregularParticiples).toHaveLength(15);
    expect(combinedGrammar.irregularParticiples.map((p) => p.infinitive)).toEqual(
      expect.arrayContaining(['boire', 'lire', 'écrire'])
    );

    // Trap #2 negation preserves net-new Futur simple / Imparfait example from EX2.md
    const trapNeg = combinedGrammar.traps.find((t) => t.id === 'trap-negation');
    expect(trapNeg?.examples).toContain('Futur simple / Imparfait: Je ne viendrai pas / Je ne voulais pas.');

    // Verbatim JSON block match for PHẦN 5 18-verb conjugation DB
    const jsonMatch = EX2_MD.match(/```json\s*([\s\S]*?)\s*```/);
    expect(jsonMatch).not.toBeNull();
    const parsedDb = JSON.parse(jsonMatch![1]);
    expect(parsedDb).toHaveLength(18);
    expect(verbConjugationDb).toEqual(parsedDb);
  });

  it('contains zero raw markdown syntax or tense-spoiler prefixes across all study questions', () => {
    const forbiddenMarkdownOrSpoiler = /[*`$]|\((?:[^)]*(?:khẳng định|phủ định)[^)]*)\)/i;
    for (const q of allQuestions) {
      expect(q.prompt).not.toMatch(forbiddenMarkdownOrSpoiler);
      expect(q.guidedHint).not.toMatch(/[*`$]/);
      expect(q.sourceExplanation).not.toMatch(/[*`$]/);
      expect(q.explanation).not.toMatch(/[*`$]/);
      for (const opt of q.options ?? []) {
        expect(opt.text).not.toMatch(/[*`$]/);
      }
    }
  });
});
