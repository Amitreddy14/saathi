import { describe, expect, it } from 'vitest';
import { matchSchemes, submitApplication, type ApplicationRecord } from '../src/api/mockApi';
import { interpret } from '../src/flow/interpret';
import { PROMPT_IDS, phraseAge, phraseDigits, phraseIncome, phraseSummary, utter } from '../src/flow/prompts';
import { LANGS, type Applicant } from '../src/flow/types';
import { validateAge, validateBank4, validateName, validateVillage } from '../src/flow/validators';

describe('validators', () => {
  it('age', () => {
    expect(validateAge(interpret('76 साल'))).toEqual({ ok: true, value: 76 });
    expect(validateAge(interpret('छिहत्तर'))).toEqual({ ok: true, value: 76 });
    expect(validateAge(interpret('12'))).toEqual({ ok: false, reason: 'age_range' });
    expect(validateAge(interpret('pata nahi'))).toEqual({ ok: false, reason: 'missing' });
  });

  it('bank: only four digits, never the full account number', () => {
    expect(validateBank4(interpret('चार पांच दो एक'))).toEqual({ ok: true, value: '4521' });
    expect(validateBank4(interpret('4 5'))).toEqual({ ok: false, reason: 'bank_too_few' });
    expect(validateBank4(interpret('3021 4588 9921'))).toEqual({ ok: false, reason: 'bank_too_many' });
  });

  it('name strips filler words', () => {
    expect(validateName(interpret('मेरा नाम रमेश कुमार है'))).toEqual({ ok: true, value: 'रमेश कुमार' });
    expect(validateName(interpret('my name is ramesh kumar'))).toEqual({ ok: true, value: 'Ramesh Kumar' });
    expect(validateName(interpret('पिताजी का नाम रामलाल है'))).toEqual({ ok: true, value: 'रामलाल' });
    expect(validateName(interpret('என் பெயர் லட்சுமி'))).toEqual({ ok: true, value: 'லட்சுமி' });
    expect(validateName(interpret('है')).ok).toBe(false);
  });

  it('village strips filler words', () => {
    expect(validateVillage(interpret('मेरे गांव का नाम रामपुर है'))).toEqual({ ok: true, value: 'रामपुर' });
    expect(validateVillage(interpret('I am from Rampur village'))).toEqual({ ok: true, value: 'Rampur' });
  });
});

const base: Applicant = { relation: 'father', gender: 'male', age: 76, stateCode: 'UP', land: false, incomeBand: 'lt50k' };

describe('scheme matching (mock rules)', () => {
  it('old father on low income → old-age pension first', () => {
    expect(matchSchemes(base, 'pension').map((s) => s.id)).toEqual(['OAP-01', 'RAT-01']);
  });
  it('widowed mother aged 58 → widow pension', () => {
    const a: Applicant = { ...base, relation: 'mother', gender: 'female', age: 58, widow: true };
    expect(matchSchemes(a, 'pension')[0]?.id).toBe('WID-01');
  });
  it('young applicant asking for pension → ration support only', () => {
    expect(matchSchemes({ ...base, age: 35 }, 'pension').map((s) => s.id)).toEqual(['RAT-01']);
  });
  it('high income → nothing', () => {
    expect(matchSchemes({ ...base, incomeBand: 'gt2l' }, 'pension')).toEqual([]);
  });
});

describe('submitApplication', () => {
  const rec: ApplicationRecord = {
    schemeId: 'OAP-01', need: 'pension', lang: 'hi', applicant: base,
    form: { name: 'रामलाल', village: 'रामपुर', bank4: '4521' },
  };
  const fast = { delayMs: 0, random: () => 0.5 };

  it('returns a six-digit reference', async () => {
    const res = await submitApplication(rec, fast);
    expect(res).toMatchObject({ ok: true, reference: '550000' });
  });
  it('rejects a full account number', async () => {
    const res = await submitApplication({ ...rec, form: { ...rec.form, bank4: '302145889921' } }, fast);
    expect(res).toEqual({ ok: false, error: 'invalid_application', detail: 'bank4' });
  });
  it('re-checks eligibility on the server side', async () => {
    const res = await submitApplication({ ...rec, applicant: { ...base, age: 30 } }, fast);
    expect(res).toEqual({ ok: false, error: 'not_eligible' });
  });
  it('reports an outage', async () => {
    expect(await submitApplication(rec, { ...fast, fail: true })).toEqual({ ok: false, error: 'service_unavailable' });
  });
});

describe('prompts', () => {
  it('every prompt exists in every language with no unfilled placeholders after filling', () => {
    for (const id of PROMPT_IDS) {
      for (const lang of LANGS) {
        for (const rel of ['self', 'father', 'mother'] as const) {
          const u = utter(id, lang, {
            rel,
            vars: { value: 'X', scheme: 'X', d1: 'X', d2: 'X', d3: 'X', fields: 'X', ref: 'X' },
          });
          expect(u.speak.trim().length, `${id}/${lang}`).toBeGreaterThan(0);
          expect(u.speak, `${id}/${lang}`).not.toMatch(/\{\w+\}/);
        }
      }
    }
  });

  it('single questions stay under 20 spoken words', () => {
    const questions = ['NEED', 'WHO', 'GENDER', 'AGE', 'STATE', 'WIDOW', 'LAND', 'INCOME', 'START', 'NAME', 'VILLAGE', 'BANK4'] as const;
    for (const id of questions) {
      for (const lang of LANGS) {
        const words = utter(id, lang, { rel: 'father' }).speak.split(/\s+/).length;
        expect(words, `${id}/${lang}`).toBeLessThanOrEqual(20);
      }
    }
  });

  it('speaks numbers as words but shows digits', () => {
    expect(phraseAge(76, 'hi')).toEqual({ speak: 'छिहत्तर साल', show: '76 साल' });
    expect(phraseAge(76, 'ta')).toEqual({ speak: 'எழுபத்தாறு வயது', show: '76 வயது' });
    expect(phraseDigits('4521', 'en')).toEqual({ speak: 'four, five, two, one', show: '4 5 2 1' });
    expect(utter('CONFIRM', 'hi', { vars: { value: phraseAge(76, 'hi') } })).toEqual({
      lang: 'hi', speak: 'मैंने सुना: छिहत्तर साल। क्या यह सही है?', show: 'मैंने सुना: 76 साल। क्या यह सही है?',
    });
  });

  it('language menu lines are spoken in their own language', () => {
    expect(utter('LANG_TA', 'hi').lang).toBe('ta');
    expect(utter('LANG_EN', 'hi').lang).toBe('en');
  });

  it('income and summary phrases', () => {
    expect(phraseIncome('lt50k', 'en').speak).toBe('under fifty thousand, a year');
    expect(phraseSummary({ name: 'Ramesh Kumar', village: 'Rampur', bank4: '4521' }, 'en').show)
      .toBe('Name: Ramesh Kumar · Village: Rampur · Last bank digits: 4 5 2 1');
  });
});
