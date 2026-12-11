import { describe, expect, it } from 'vitest';
import { getQuestionById, verbConjugationDb } from '../src/data/frenchData';
import { evaluateAnswer } from '../src/lib/answerEvaluator';
import {
  buildConjugationDrillQuestion,
  buildConjugationPool,
  buildNegativeVerbForm,
  formatAffirmativeWithSubject,
  generateRandomConjugationSet,
  parseConjugationQuestionId,
  resolveConjugationQuestionById,
  startsWithVowelOrMuteH,
} from '../src/lib/conjugationEngine';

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

  it('formats unified PracticeView prompts with ne <verb> pas for negative and supports full or verb-only answers', () => {
    const aller = verbConjugationDb.find((v) => v.infinitive === 'aller')!;
    const negQ = buildConjugationDrillQuestion({
      verb: aller,
      subject: 'je',
      tense: 'futur_simple',
      polarity: 'negative',
      indexInSection: 3,
    });

    expect(negQ.sectionId).toBe('conj');
    expect(negQ.prompt).toBe('[Futur simple] je ______ (ne aller pas)');
    expect(negQ.verbInfinitive).toBe('ne aller pas');
    expect(negQ.indexInSection).toBe(3);
    expect(negQ.correctAnswer).toBe("je n'irai pas");
    expect(evaluateAnswer("je n'irai pas", negQ).status).toBe('exact');
    expect(evaluateAnswer("n'irai pas", negQ).status).toBe('exact');
    expect(evaluateAnswer('je ne vais pas', negQ).status).toBe('wrong');

    const voir = verbConjugationDb.find((v) => v.infinitive === 'voir')!;
    const affQ = buildConjugationDrillQuestion({
      verb: voir,
      subject: 'elle',
      tense: 'imparfait',
      polarity: 'affirmative',
    });
    expect(affQ.prompt).toBe('[Imparfait] elle ______ (voir)');
    expect(affQ.correctAnswer).toBe('elle voyait');
  });

  it('reconstructs persisted conjugation IDs via resolveConjugationQuestionById and getQuestionById', () => {
    const id = 'conj-aller-futur_simple-je-negative';
    const spec = parseConjugationQuestionId(id, verbConjugationDb);
    expect(spec?.verb.infinitive).toBe('aller');
    expect(spec?.tense).toBe('futur_simple');
    expect(spec?.subject).toBe('je');
    expect(spec?.polarity).toBe('negative');

    const resolved = resolveConjugationQuestionById(id, verbConjugationDb);
    expect(resolved?.correctAnswer).toBe("je n'irai pas");
    expect(resolved?.prompt).toBe('[Futur simple] je ______ (ne aller pas)');
    expect(getQuestionById(id)?.correctAnswer).toBe("je n'irai pas");

    expect(parseConjugationQuestionId('ex1-b1-q01', verbConjugationDb)).toBeUndefined();
    expect(parseConjugationQuestionId('conj-unknown-futur_simple-je-affirmative', verbConjugationDb)).toBeUndefined();
    expect(parseConjugationQuestionId('conj-falloir-futur_simple-nous-affirmative', verbConjugationDb)).toBeUndefined();
  });

  it('generates 18 machine-chosen random conjugation questions with pinned IDs and impersonal il constraint', () => {
    let seed = 7;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const pinnedId = 'conj-être-passe_compose-nous-negative';
    const generated = generateRandomConjugationSet(verbConjugationDb, rng, [pinnedId, 'ex1-b1-q01']);
    expect(generated).toHaveLength(18);
    expect(generated.every((q) => q.sectionId === 'conj' && q.type === 'conjugation')).toBe(true);
    expect(generated[0].id).toBe(pinnedId);
    expect(generated[0].prompt).toBe('[Passé composé] nous ______ (ne être pas)');

    const falloirQ = generated.find((q) => q.verbInfinitive?.includes('falloir'));
    const pleuvoirQ = generated.find((q) => q.verbInfinitive?.includes('pleuvoir'));
    expect(falloirQ?.prompt).toContain('] il ______');
    expect(pleuvoirQ?.prompt).toContain('] il ______');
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
    expect(fullPool).toHaveLength(1040);

    const falloirItems = fullPool.filter((item) => item.verb.infinitive === 'falloir');
    expect(falloirItems).toHaveLength(8);
    expect(falloirItems.every((item) => item.subject === 'il')).toBe(true);
  });
});
