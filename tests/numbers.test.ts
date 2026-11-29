import { describe, expect, it } from 'vitest';
import { digitsToWords, extractDigitSequence, extractNumbers, numberToWords } from '../src/flow/numbers';
import type { Lang } from '../src/flow/types';

describe('extractNumbers: digits', () => {
  it.each([
    ['76', [76]],
    ['पिताजी 76 साल के हैं', [76]],
    ['७६ साल', [76]],
    ['1,50,000', [150000]],
    ['60,000 rupees', [60000]],
    ['1.5 lakh', [150000]],
    ['50k', [50000]],
  ])('%s → %j', (input, expected) => {
    expect(extractNumbers(input)).toEqual(expected);
  });
});

describe('extractNumbers: Hindi', () => {
  it.each([
    ['छिहत्तर', [76]],
    ['छिहत्तर साल', [76]],
    ['सत्तर', [70]],
    ['पैंसठ साल के हैं', [65]],
    ['chhihattar saal', [76]],
    ['chihattar', [76]],
    ['sattar', [70]],
    ['saath', [60]],
    ['saat', [7]],
    ['पचास हजार', [50000]],
    ['पचास हज़ार', [50000]],
    ['ek lakh pachaas hazaar', [150000]],
    ['डेढ़ लाख', [150000]],
    ['ढाई लाख', [250000]],
    ['साढ़े तीन लाख', [350000]],
    ['एक सौ पांच', [105]],
    ['ek se do lakh', [1, 200000]],
  ])('%s → %j', (input, expected) => {
    expect(extractNumbers(input)).toEqual(expected);
  });
});

describe('extractNumbers: Tamil', () => {
  it.each([
    ['எழுபத்தாறு', [76]],
    ['எழுபது', [70]],
    ['அறுபத்தைந்து வயது', [65]],
    ['எழுபத்தி ஆறு', [76]],
    ['ஐம்பதாயிரம்', [50000]],
    ['ஒரு லட்சம்', [100000]],
    ['இரண்டு லட்சம்', [200000]],
    ['ezhupathi aaru', [76]],
    ['ezhubathu', [70]],
  ])('%s → %j', (input, expected) => {
    expect(extractNumbers(input)).toEqual(expected);
  });
});

describe('extractNumbers: English and mixed', () => {
  it.each([
    ['seventy six', [76]],
    ['seventy six saal', [76]],
    ['sixty thousand', [60000]],
    ['two lakh', [200000]],
    ['one hundred and five', [100, 5]],
    ['father is 68 years', [68]],
  ])('%s → %j', (input, expected) => {
    expect(extractNumbers(input)).toEqual(expected);
  });
});

describe('extractDigitSequence', () => {
  it.each([
    ['4 5 2 1', '4521'],
    ['4521', '4521'],
    ['45 21', '4521'],
    ['चार पांच दो एक', '4521'],
    ['chaar paanch do ek', '4521'],
    ['நான்கு ஐந்து இரண்டு ஒன்று', '4521'],
    ['four five two one', '4521'],
    ['double five two one', '5521'],
    ['zero zero seven one', '0071'],
    ['last digits are 9 3 3 0', '9330'],
  ])('%s → %s', (input, expected) => {
    expect(extractDigitSequence(input)).toBe(expected);
  });
});

describe('numberToWords round-trips through the parser', () => {
  const langs: Lang[] = ['hi', 'ta', 'en'];
  for (const lang of langs) {
    it(`${lang}: every age 18–110 reads back and parses to itself`, () => {
      for (let n = 18; n <= 110; n++) {
        const words = numberToWords(n, lang);
        expect(extractNumbers(words), `${lang} ${n} "${words}"`).toEqual([n]);
      }
    });
  }

  it('speaks digits one by one', () => {
    expect(digitsToWords('4521', 'hi')).toBe('चार, पांच, दो, एक');
    expect(digitsToWords('4521', 'en')).toBe('four, five, two, one');
    expect(digitsToWords('4521', 'ta')).toBe('நான்கு, ஐந்து, இரண்டு, ஒன்று');
  });
});
