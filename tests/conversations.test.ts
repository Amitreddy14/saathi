/**
 * End-to-end conversations through the pure state machine, with fake speech input.
 * These are the acceptance tests for the prototype's one core flow.
 */
import { describe, expect, it } from 'vitest';
import { submitApplication } from '../src/api/mockApi';
import { initialSession, step, type MachineEvent, type Session, type TapAction } from '../src/flow/machine';
import type { Lang, Utterance } from '../src/flow/types';

type Input =
  | string
  | { text: string; conf: number | null }
  | { silence: true }
  | { tap: TapAction }
  | { tapLang: Lang };

interface Run {
  session: Session;
  /** Every caption Saathi showed, in order. */
  lines: string[];
  /** Captions from the last turn only. */
  last: string[];
  lastSay: Utterance[];
  listen: boolean;
}

async function drive(script: Input[], opts: { failSubmit?: boolean } = {}): Promise<Run> {
  let session = initialSession();
  const lines: string[] = [];
  let last: string[] = [];
  let lastSay: Utterance[] = [];
  let listen = false;

  const apply = async (event: MachineEvent): Promise<void> => {
    const r = step(session, event);
    session = r.session;
    lastSay = r.say;
    last = r.say.map((u) => u.show);
    lines.push(...last);
    listen = r.listen;
    if (r.effect?.type === 'SUBMIT') {
      const result = await submitApplication(r.effect.record, { delayMs: 0, random: () => 0.123456, fail: opts.failSubmit ?? false });
      const r2 = step(session, { type: 'SUBMIT_RESULT', result });
      session = r2.session;
      lastSay = r2.say;
      last = r2.say.map((u) => u.show);
      lines.push(...last);
      listen = r2.listen;
    }
  };

  await apply({ type: 'START' });
  for (const input of script) {
    if (typeof input === 'string') await apply({ type: 'HEARD', text: input, confidence: 0.9 });
    else if ('silence' in input) await apply({ type: 'SILENCE' });
    else if ('tap' in input) await apply({ type: 'TAP', action: input.tap });
    else if ('tapLang' in input) await apply({ type: 'TAP_LANG', lang: input.tapLang });
    else await apply({ type: 'HEARD', text: input.text, confidence: input.conf });
  }
  return { session, lines, last, lastSay, listen };
}

/* ---------------------------------------------------------------- reusable prefixes */

const HINDI_TO_AGE = ['हिंदी', 'मेरे पिताजी को पेंशन चाहिए', 'हां'];
const HINDI_TO_SUMMARY = [
  ...HINDI_TO_AGE,
  'छिहत्तर साल', 'हां जी',
  'उत्तर प्रदेश', 'हां',
  'नहीं',
  'पचास हजार से कम', 'हां',
  'हां',
  'रामलाल वर्मा', 'हां',
  'रामपुर', 'हां',
  'चार पांच दो एक', 'हां',
];

/* ---------------------------------------------------------------- happy paths */

describe('happy path: Hindi, Ramesh applies for his father', () => {
  it('reaches DONE with every field confirmed', async () => {
    const r = await drive([...HINDI_TO_SUMMARY, 'हां']);
    expect(r.session.state).toBe('DONE');
    expect(r.session.applicant).toEqual({
      relation: 'father', gender: 'male', age: 76, stateCode: 'UP', land: false, incomeBand: 'lt50k',
    });
    expect(r.session.form).toEqual({ name: 'रामलाल वर्मा', village: 'रामपुर', bank4: '4521' });
    expect(r.session.schemeId).toBe('OAP-01');
    expect(r.session.reference).toBe('211110');
    expect(r.listen).toBe(false);
  });

  it('says the key lines in Hindi', async () => {
    const r = await drive([...HINDI_TO_SUMMARY, 'हां']);
    expect(r.lines).toContain('मैंने सुना: पिताजी के लिए। क्या यह सही है?');
    expect(r.lines).toContain('पिताजी की उम्र कितनी है?');
    expect(r.lines).toContain('मैंने सुना: 76 साल। क्या यह सही है?');
    expect(r.lines).toContain('अच्छी खबर: पिताजी वृद्धावस्था पेंशन के लिए योग्य हैं।');
    expect(r.lines).toContain('इसके लिए तीन कागज चाहिए: आधार कार्ड, बैंक पासबुक, और उम्र का प्रमाण।');
    expect(r.last.join(' ')).toContain('2 1 1 1 1 0');
  });

  it('speaks numbers as words while showing digits', async () => {
    const r = await drive([...HINDI_TO_AGE, 'छिहत्तर साल']);
    expect(r.lastSay[0]?.speak).toBe('मैंने सुना: छिहत्तर साल। क्या यह सही है?');
    expect(r.lastSay[0]?.show).toBe('मैंने सुना: 76 साल। क्या यह सही है?');
  });
});

describe('happy path: Tamil, Lakshmi (widow) applies for herself', () => {
  it('asks gender and widow questions and matches the widow pension', async () => {
    const r = await drive([
      'தமிழ்',
      'எனக்கு ஓய்வூதியம் வேண்டும்',
      'எனக்கு', 'ஆமாம்',
      'பெண்', 'ஆமாம்',
      'ஐம்பத்தெட்டு', 'சரி',
      'தமிழ்நாடு', 'ஆமாம்',
      'ஆமாம்',
      'இல்லை',
      'ஐம்பதாயிரம்', 'ஆமாம்',
      'ஆமாம்',
      'லட்சுமி', 'ஆமாம்',
      'மதுரை', 'ஆமாம்',
      'ஒன்று இரண்டு மூன்று நான்கு', 'ஆமாம்',
      'ஆமாம்',
    ]);
    expect(r.session.lang).toBe('ta');
    expect(r.session.applicant).toMatchObject({ relation: 'self', gender: 'female', age: 58, stateCode: 'TN', widow: true, land: false, incomeBand: '50k-1l' });
    expect(r.session.schemeId).toBe('WID-01');
    expect(r.session.form).toEqual({ name: 'லட்சுமி', village: 'மதுரை', bank4: '1234' });
    expect(r.session.state).toBe('DONE');
    expect(r.lines).toContain('நீங்கள் கணவரை இழந்தவரா? ஆமாம் அல்லது இல்லை சொல்லுங்கள்.');
  });
});

describe('happy path: Hinglish speaker using English', () => {
  it('handles mixed words, number words and "double five"', async () => {
    const r = await drive([
      'English',
      'Mere father ko pension chahiye', 'yes',
      'seventy six saal', 'haan',
      'UP', 'yes',
      'no',
      'ek lakh', 'ok',
      'yes',
      "my father's name is Ramlal", 'yes',
      'Rampur', 'yes',
      'double five two one', 'yes',
      'yes',
    ]);
    expect(r.session.lang).toBe('en');
    expect(r.session.applicant).toMatchObject({ age: 76, stateCode: 'UP', incomeBand: '50k-1l' });
    expect(r.session.form).toEqual({ name: 'Ramlal', village: 'Rampur', bank4: '5521' });
    expect(r.session.state).toBe('DONE');
    expect(r.lines).toContain('How old is your father?');
  });

  it('a first sentence in Hindi script picks Hindi and the need at once', async () => {
    const r = await drive(['मुझे पेंशन चाहिए']);
    expect(r.session.lang).toBe('hi');
    expect(r.session.need).toBe('pension');
    expect(r.session.state).toBe('WHO');
  });

  it('language buttons work', async () => {
    const r = await drive([{ tapLang: 'ta' }]);
    expect(r.session.lang).toBe('ta');
    expect(r.session.state).toBe('NEED');
  });
});

/* ---------------------------------------------------------------- confirmation and confidence */

describe('confirmation and confidence policy', () => {
  it('low-confidence values are offered as a guess', async () => {
    const r = await drive([...HINDI_TO_AGE, { text: '76', conf: 0.5 }]);
    expect(r.last[0]).toBe('शायद आपने कहा: 76 साल। क्या यह सही है?');
  });

  it('a low-confidence "yes" is not accepted', async () => {
    const r = await drive([...HINDI_TO_AGE, '76', { text: 'हां', conf: 0.5 }]);
    expect(r.session.applicant.age).toBeUndefined();
    expect(r.session.state).toBe('AGE');
  });

  it('very low confidence counts as not heard', async () => {
    const r = await drive([...HINDI_TO_AGE, { text: 'kuch', conf: 0.2 }]);
    expect(r.last[0]).toBe('आवाज साफ नहीं आई। थोड़ा पास आकर बोलिए।');
  });

  it('missing confidence (some browsers) still confirms', async () => {
    const r = await drive([...HINDI_TO_AGE, { text: '76', conf: null }, { text: 'हां', conf: null }]);
    expect(r.session.applicant.age).toBe(76);
  });

  it('"no, 67" replaces the value and asks again', async () => {
    const r = await drive([...HINDI_TO_AGE, '76', 'नहीं, 67 साल']);
    expect(r.session.pending).toMatchObject({ field: 'AGE', value: 67 });
    expect(r.last[0]).toBe('मैंने सुना: 67 साल। क्या यह सही है?');
  });

  it('three corrections on one field hand over to a human, keeping the data', async () => {
    const r = await drive([...HINDI_TO_AGE, '76', 'नहीं 67', 'नहीं 68', 'नहीं 69']);
    expect(r.session.state).toBe('FALLBACK');
    expect(r.session.handoffReason).toBe('too_many_tries');
    expect(r.session.applicant.relation).toBe('father');
    expect(r.session.need).toBe('pension');
  });

  it('an age out of range is explained', async () => {
    const r = await drive([...HINDI_TO_AGE, '12 साल']);
    expect(r.last[0]).toBe('उम्र 18 से 110 साल के बीच होनी चाहिए।');
  });

  it('a fuzzy state match is offered as a guess', async () => {
    const r = await drive(['English', 'pension for my father', 'yes', '70', 'yes', 'rajastan']);
    expect(r.last[0]).toBe('I think you said: Rajasthan. Is that right?');
  });
});

/* ---------------------------------------------------------------- failure paths */

describe('failure paths', () => {
  it('three silences hand over to a human', async () => {
    const r = await drive([...HINDI_TO_AGE, { silence: true }, { silence: true }, { silence: true }]);
    expect(r.session.state).toBe('FALLBACK');
    expect(r.session.handoffReason).toBe('no_voice');
  });

  it('one silence asks again', async () => {
    const r = await drive([...HINDI_TO_AGE, { silence: true }]);
    expect(r.last).toEqual(['मुझे आवाज नहीं आई। कृपया दोबारा बोलिए।', 'पिताजी की उम्र कितनी है?']);
  });

  it('"insaan" reaches a human from any step', async () => {
    const r = await drive([...HINDI_TO_AGE, 'मुझे इंसान से बात करनी है']);
    expect(r.session.state).toBe('FALLBACK');
    expect(r.session.handoffReason).toBe('user_asked');
  });

  it('off-topic three times in a row hands over', async () => {
    const r = await drive(['हिंदी', 'आज मौसम कैसा है', 'क्रिकेट स्कोर', 'गाना बजाओ']);
    expect(r.session.state).toBe('FALLBACK');
    expect(r.session.handoffReason).toBe('off_topic');
  });

  it('no matching scheme hands over', async () => {
    const r = await drive([...HINDI_TO_AGE, '76', 'हां', 'बिहार', 'हां', 'हां', 'तीन लाख', 'हां']);
    expect(r.session.state).toBe('FALLBACK');
    expect(r.session.handoffReason).toBe('no_match');
  });

  it('a full account number is refused and nothing is stored', async () => {
    const r = await drive([...HINDI_TO_SUMMARY.slice(0, -2), '3021 4588 9921 4521']);
    expect(r.last[0]).toBe('पूरा खाता नंबर मत बोलिए। सिर्फ आखिरी चार अंक बोलिए।');
    expect(r.session.form.bank4).toBeUndefined();
    expect(r.session.pending).toBeNull();
  });

  it('submit outage hands over with the case kept', async () => {
    const r = await drive([...HINDI_TO_SUMMARY, 'हां'], { failSubmit: true });
    expect(r.session.state).toBe('FALLBACK');
    expect(r.session.handoffReason).toBe('submit_failed');
    expect(r.session.form.bank4).toBe('4521');
  });

  it('saying no at the result ends politely', async () => {
    const r = await drive([...HINDI_TO_AGE, '76', 'हां', 'बिहार', 'हां', 'नहीं', 'पचास हजार', 'हां', 'नहीं']);
    expect(r.session.state).toBe('END');
  });
});

/* ---------------------------------------------------------------- global commands */

describe('global commands', () => {
  it('help in the first question gives an example', async () => {
    const r = await drive(['हिंदी', 'मदद']);
    expect(r.session.state).toBe('NEED');
    expect(r.last).toContain('जैसे बोलिए: मुझे पेंशन चाहिए।');
  });

  it('wait pauses listening and resume asks again', async () => {
    const paused = await drive([...HINDI_TO_AGE, 'रुको']);
    expect(paused.listen).toBe(false);
    expect(paused.session.paused).toBe(true);
    const resumed = await drive([...HINDI_TO_AGE, 'रुको', { tap: 'resume' }]);
    expect(resumed.listen).toBe(true);
    expect(resumed.last).toEqual(['पिताजी की उम्र कितनी है?']);
  });

  it('back returns to the previous question', async () => {
    const r = await drive([...HINDI_TO_AGE, '76', 'हां', 'वापस']);
    expect(r.session.state).toBe('AGE');
    expect(r.last).toEqual(['ठीक है, पिछला सवाल।', 'पिताजी की उम्र कितनी है?']);
  });

  it('saying a language name switches language mid-way', async () => {
    const r = await drive([...HINDI_TO_AGE, 'English']);
    expect(r.session.lang).toBe('en');
    expect(r.last).toEqual(['Okay, we will talk in English.', 'How old is your father?']);
  });

  it('tap buttons answer yes/no', async () => {
    const r = await drive([...HINDI_TO_AGE, '76', { tap: 'yes' }]);
    expect(r.session.applicant.age).toBe(76);
  });
});

/* ---------------------------------------------------------------- summary corrections */

describe('summary', () => {
  it('reads every form field back', async () => {
    const r = await drive(HINDI_TO_SUMMARY);
    expect(r.session.state).toBe('SUMMARY');
    expect(r.last[0]).toBe('मैं पढ़कर सुनाता हूं। नाम: रामलाल वर्मा · गांव: रामपुर · बैंक के आखिरी अंक: 4 5 2 1। सब सही है? जमा करने के लिए हां बोलिए।');
  });

  it('"naam galat hai" jumps to the name and returns to the summary', async () => {
    const r = await drive([...HINDI_TO_SUMMARY, 'नहीं, नाम गलत है', 'रामलाल शर्मा', 'हां']);
    expect(r.session.state).toBe('SUMMARY');
    expect(r.session.form.name).toBe('रामलाल शर्मा');
    expect(r.session.form.village).toBe('रामपुर');
  });

  it('a plain "no" asks which field is wrong', async () => {
    const r = await drive([...HINDI_TO_SUMMARY, 'नहीं']);
    expect(r.session.state).toBe('SUMMARY_FIX');
    const fix = await drive([...HINDI_TO_SUMMARY, 'नहीं', 'गांव', 'सीतापुर', 'हां', 'हां']);
    expect(fix.session.form.village).toBe('सीतापुर');
    expect(fix.session.state).toBe('DONE');
  });
});

describe('branching', () => {
  it('a mother is asked the widow question; a father is not', async () => {
    const mother = await drive(['English', 'pension for my mother', 'yes', '70', 'yes', 'Kerala', 'yes']);
    expect(mother.session.state).toBe('WIDOW');
    const father = await drive(['English', 'pension for my father', 'yes', '70', 'yes', 'Kerala', 'yes']);
    expect(father.session.state).toBe('LAND');
  });

  it('the speaker applying for themselves is asked their gender', async () => {
    const r = await drive(['English', 'I need a pension', 'for me', 'yes']);
    expect(r.session.state).toBe('GENDER');
  });
});
