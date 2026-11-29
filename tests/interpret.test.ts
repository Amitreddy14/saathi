import { describe, expect, it } from 'vitest';
import { interpret } from '../src/flow/interpret';

describe('yes / no', () => {
  it.each([
    ['हां', 'yes'], ['हाँ जी', 'yes'], ['हां सही है', 'yes'], ['haan', 'yes'], ['ji', 'yes'], ['yes', 'yes'],
    ['ஆமாம்', 'yes'], ['சரி', 'yes'], ['ok', 'yes'], ['theek hai', 'yes'],
    ['नहीं', 'no'], ['ना', 'no'], ['गलत है', 'no'], ['nahi', 'no'], ['no', 'no'], ['இல்லை', 'no'], ['illai', 'no'],
    ['हां नहीं', 'ambiguous'],
    ['ज़मीन है', 'yes'], ['जमीन नहीं है', 'no'],
    ['पेंशन', null],
  ])('"%s" → %s', (input, expected) => {
    expect(interpret(input).answer).toBe(expected);
  });

  it('a correction carries the new value', () => {
    const u = interpret('नहीं, 67 साल');
    expect(u.answer).toBe('no');
    expect(u.numbers.map((g) => g.value)).toEqual([67]);
  });
});

describe('need and relation (mixed languages)', () => {
  it.each([
    ['मेरे पिताजी को पेंशन चाहिए', 'pension', 'father'],
    ['Mere father ko pension chahiye', 'pension', 'father'],
    ['mere pitaji ko pension chahiye', 'pension', 'father'],
    ['எனக்கு பென்ஷன் வேண்டும்', 'pension', 'self'],
    ['Enakku pension apply pannanum', 'pension', 'self'],
    ['அம்மாவுக்கு ஓய்வூதியம் வேண்டும்', 'pension', 'mother'],
    ['I need a pension for my mother', 'pension', 'mother'],
    ['mujhe ration card chahiye', 'ration', 'self'],
  ])('"%s"', (input, need, relation) => {
    const u = interpret(input);
    expect(u.need).toBe(need);
    expect(u.relation).toBe(relation);
  });

  it('parent wins over self words in the same sentence', () => {
    expect(interpret('मुझे मेरी मां के लिए पेंशन चाहिए').relation).toBe('mother');
  });
});

describe('commands', () => {
  it.each([
    ['इंसान से बात करनी है', 'human'],
    ['I want to talk to a real person', 'human'],
    ['ruko', 'wait'],
    ['वापस', 'back'],
    ['dobara bolo', 'repeat'],
    ['madad', 'help'],
    ['உதவி', 'help'],
  ])('"%s" → %s', (input, command) => {
    expect(interpret(input).command).toBe(command);
  });

  it('"help" inside a real answer is not a command', () => {
    const u = interpret('pension ke liye madad chahiye');
    expect(u.command).toBeNull();
    expect(u.need).toBe('pension');
  });

  it('"back" inside a long sentence is not a command', () => {
    expect(interpret('my father came back from the village yesterday').command).toBeNull();
  });
});

describe('income', () => {
  it.each([
    ['पचास हजार से कम', 'lt50k'],
    ['pachaas hazaar se kam', 'lt50k'],
    ['साठ हज़ार', '50k-1l'],
    ['60000', '50k-1l'],
    ['ek se do lakh', '1l-2l'],
    ['डेढ़ लाख', '1l-2l'],
    ['दो लाख से ज्यादा', 'gt2l'],
    ['महीने के पांच हजार', '50k-1l'],
    ['monthly 3000', 'lt50k'],
    ['ஐம்பதாயிரம்', '50k-1l'],
    ['ஒரு லட்சம்', '50k-1l'],
    ['कोई कमाई नहीं', 'lt50k'],
    ['no income', 'lt50k'],
    ['pachaas', null],
  ])('"%s" → %s', (input, band) => {
    expect(interpret(input).income).toBe(band);
  });
});

describe('states', () => {
  it.each([
    ['मैं उत्तर प्रदेश में रहता हूं', 'UP'],
    ['UP se hoon', 'UP'],
    ['tamil nadu', 'TN'],
    ['தமிழ்நாடு', 'TN'],
    ['தமிழ்நாட்டில் இருக்கேன்', 'TN'],
    ['बिहार', 'BR'],
    ['Orissa', 'OD'],
    ['Pondicherry', 'PY'],
    ['मध्य प्रदेश', 'MP'],
    ['West Bengal', 'WB'],
    ['rajastan', 'RJ'],
  ])('"%s" → %s', (input, code) => {
    expect(interpret(input).state?.code).toBe(code);
  });

  it('fuzzy matches are marked as not exact', () => {
    expect(interpret('rajastan').state).toEqual({ code: 'RJ', exact: false });
    expect(interpret('rajasthan').state).toEqual({ code: 'RJ', exact: true });
  });

  it('no state in unrelated speech', () => {
    expect(interpret('mujhe pension chahiye').state).toBeNull();
  });
});

describe('language detection', () => {
  it.each([
    ['हिंदी', 'hi'], ['hindi', 'hi'], ['तमिल', 'ta'], ['தமிழ்', 'ta'], ['english', 'en'], ['इंग्लिश', 'en'],
  ])('"%s" → %s', (input, lang) => {
    expect(interpret(input).langChoice).toBe(lang);
  });

  it('reads the script of the words', () => {
    expect(interpret('मुझे पेंशन चाहिए').scriptLang).toBe('hi');
    expect(interpret('எனக்கு வேண்டும்').scriptLang).toBe('ta');
    expect(interpret('I need help').scriptLang).toBe('en');
  });

  it('gender', () => {
    expect(interpret('मैं महिला हूं').gender).toBe('female');
    expect(interpret('पुरुष').gender).toBe('male');
    expect(interpret('பெண்').gender).toBe('female');
  });
});
