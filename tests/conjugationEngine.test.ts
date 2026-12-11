import { describe, expect, it } from 'vitest';
import { verbConjugationDb } from '../src/data/frenchData';
import {
  buildConjugationDrillQuestion,
  buildConjugationPool,
  buildNegativeVerbForm,
  formatAffirmativeWithSubject,
  startsWithVowelOrMuteH,
} from '../src/lib/conjugationEngine';
import { evaluateAnswer } from '../src/lib/answerEvaluator';

describe('conjugationEngine', () => {
  it('detects vowel and mute h for elision', () => {
    expect(startsWithVowelOrMuteH('irai')).toBe(true);
    expect(startsWithVowelOrMuteH('étais')).toBe(true);
    expect(startsWithVowelOrMuteH('allons')).toBe(true);
    expect(startsWithVowelOrMuteH('vais')).toBe(false);
    expect(startsWithVowelOrMuteH('serai')).toBe(false);
  });

  it('applies je -> j elision in affirmative forms', () => {
    expect(formatAffirmativeWithSubject('je', 'irai')).toBe("j'irai");
    expect(formatAffirmativeWithSubject('je', 'ai été')).toBe("j'ai été");
    expect(formatAffirmativeWithSubject('je', 'vais être')).toBe('je vais être');
    expect(formatAffirmativeWithSubject('tu', 'iras')).toBe('tu iras');
  });

  it('places ne/n ... pas correctly across all 4 tenses', () => {
    expect(buildNegativeVerbForm('serai')).toBe('ne serai pas');
    expect(buildNegativeVerbForm('irai')).toBe("n'irai pas");
    expect(buildNegativeVerbForm('vais aller')).toBe('ne vais pas aller');
    expect(buildNegativeVerbForm('allons être')).toBe("n'allons pas être");
    expect(buildNegativeVerbForm('étais')).toBe("n'étais pas");
    expect(buildNegativeVerbForm('ai bu')).toBe("n'ai pas bu");
    expect(buildNegativeVerbForm('suis allé')).toBe('ne suis pas allé');
    expect(buildNegativeVerbForm('a fallu')).toBe("n'a pas fallu");
  });

  it('builds conjugation drill questions supporting both full and verb-only answers', () => {
    const aller = verbConjugationDb.find((v) => v.infinitive === 'aller')!;
    const q = buildConjugationDrillQuestion({
      verb: aller,
      subject: 'je',
      tense: 'futur_simple',
      polarity: 'negative',
    });

    expect(q.correctAnswer).toBe("je n'irai pas");
    expect(evaluateAnswer("je n'irai pas", q).status).toBe('exact');
    expect(evaluateAnswer("n'irai pas", q).status).toBe('exact');
    expect(evaluateAnswer('je ne vais pas', q).status).toBe('wrong');
  });

  it('accepts feminine/plural agreement variants for être verbs and catches missing accents', () => {
    const partir = verbConjugationDb.find((v) => v.infinitive === 'partir')!;
    const qJe = buildConjugationDrillQuestion({
      verb: partir,
      subject: 'je',
      tense: 'passe_compose',
      polarity: 'affirmative',
    });
    expect(evaluateAnswer('je suis parti', qJe).status).toBe('exact');
    expect(evaluateAnswer('je suis partie', qJe).status).toBe('exact');

    const qNous = buildConjugationDrillQuestion({
      verb: partir,
      subject: 'nous',
      tense: 'passe_compose',
      polarity: 'affirmative',
    });
    expect(evaluateAnswer('nous sommes partis', qNous).status).toBe('exact');
    expect(evaluateAnswer('nous sommes parties', qNous).status).toBe('exact');

    const acheter = verbConjugationDb.find((v) => v.infinitive === 'acheter')!;
    const qAcheter = buildConjugationDrillQuestion({
      verb: acheter,
      subject: 'ils',
      tense: 'futur_simple',
      polarity: 'affirmative',
    });
    const accentRes = evaluateAnswer('ils acheteront', qAcheter);
    expect(accentRes.status).toBe('accent-mismatch');
  });

  it('respects impersonal verbs having only il subject in the pool', () => {
    const fullPool = buildConjugationPool(verbConjugationDb, 'all', 'all');
    // 16 personal verbs * 8 subjects * 4 tenses * 2 polarities = 1024
    // 2 impersonal verbs * 1 subject * 4 tenses * 2 polarities = 16
    expect(fullPool).toHaveLength(1040);

    const falloirItems = fullPool.filter((item) => item.verb.infinitive === 'falloir');
    expect(falloirItems).toHaveLength(8);
    expect(falloirItems.every((item) => item.subject === 'il')).toBe(true);
  });
});
