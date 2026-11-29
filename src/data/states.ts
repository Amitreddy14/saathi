/**
 * Indian states and union territories with names in English, Hindi and Tamil, plus the
 * short forms and old names people actually say ("UP", "Orissa", "Pondicherry").
 * Tamil names are best-effort and should be checked by a native speaker.
 */
import { levenshtein, normalizeText, phoneticKey, scriptOf } from '../flow/text';
import type { Localized } from '../flow/types';

export interface IndianState {
  code: string;
  name: Localized;
  aliases: readonly string[];
}

export const STATES: readonly IndianState[] = [
  { code: 'AP', name: { en: 'Andhra Pradesh', hi: 'आंध्र प्रदेश', ta: 'ஆந்திரப் பிரதேசம்' }, aliases: ['andhra', 'आंध्र', 'ஆந்திரா'] },
  { code: 'AR', name: { en: 'Arunachal Pradesh', hi: 'अरुणाचल प्रदेश', ta: 'அருணாச்சலப் பிரதேசம்' }, aliases: ['arunachal'] },
  { code: 'AS', name: { en: 'Assam', hi: 'असम', ta: 'அசாம்' }, aliases: ['asam'] },
  { code: 'BR', name: { en: 'Bihar', hi: 'बिहार', ta: 'பீகார்' }, aliases: [] },
  { code: 'CG', name: { en: 'Chhattisgarh', hi: 'छत्तीसगढ़', ta: 'சத்தீஸ்கர்' }, aliases: ['chattisgarh', 'chhatisgarh'] },
  { code: 'GA', name: { en: 'Goa', hi: 'गोवा', ta: 'கோவா' }, aliases: [] },
  { code: 'GJ', name: { en: 'Gujarat', hi: 'गुजरात', ta: 'குஜராத்' }, aliases: ['gujrat'] },
  { code: 'HR', name: { en: 'Haryana', hi: 'हरियाणा', ta: 'ஹரியானா' }, aliases: [] },
  { code: 'HP', name: { en: 'Himachal Pradesh', hi: 'हिमाचल प्रदेश', ta: 'இமாச்சலப் பிரதேசம்' }, aliases: ['himachal', 'हिमाचल'] },
  { code: 'JH', name: { en: 'Jharkhand', hi: 'झारखंड', ta: 'ஜார்க்கண்ட்' }, aliases: ['jharkhand', 'झारखण्ड'] },
  { code: 'KA', name: { en: 'Karnataka', hi: 'कर्नाटक', ta: 'கர்நாடகா' }, aliases: [] },
  { code: 'KL', name: { en: 'Kerala', hi: 'केरल', ta: 'கேரளா' }, aliases: ['keral', 'केरला'] },
  { code: 'MP', name: { en: 'Madhya Pradesh', hi: 'मध्य प्रदेश', ta: 'மத்தியப் பிரதேசம்' }, aliases: ['mp', 'm p', 'एमपी'] },
  { code: 'MH', name: { en: 'Maharashtra', hi: 'महाराष्ट्र', ta: 'மகாராஷ்டிரா' }, aliases: ['maharastra'] },
  { code: 'MN', name: { en: 'Manipur', hi: 'मणिपुर', ta: 'மணிப்பூர்' }, aliases: [] },
  { code: 'ML', name: { en: 'Meghalaya', hi: 'मेघालय', ta: 'மேகாலயா' }, aliases: [] },
  { code: 'MZ', name: { en: 'Mizoram', hi: 'मिजोरम', ta: 'மிசோரம்' }, aliases: [] },
  { code: 'NL', name: { en: 'Nagaland', hi: 'नागालैंड', ta: 'நாகாலாந்து' }, aliases: [] },
  { code: 'OD', name: { en: 'Odisha', hi: 'ओडिशा', ta: 'ஒடிசா' }, aliases: ['orissa', 'उड़ीसा', 'ओड़िशा'] },
  { code: 'PB', name: { en: 'Punjab', hi: 'पंजाब', ta: 'பஞ்சாப்' }, aliases: [] },
  { code: 'RJ', name: { en: 'Rajasthan', hi: 'राजस्थान', ta: 'ராஜஸ்தான்' }, aliases: [] },
  { code: 'SK', name: { en: 'Sikkim', hi: 'सिक्किम', ta: 'சிக்கிம்' }, aliases: [] },
  { code: 'TN', name: { en: 'Tamil Nadu', hi: 'तमिलनाडु', ta: 'தமிழ்நாடு' }, aliases: ['tamilnadu', 'tamil naadu', 'tn', 'तमिल नाडु'] },
  { code: 'TS', name: { en: 'Telangana', hi: 'तेलंगाना', ta: 'தெலங்கானா' }, aliases: ['telengana', 'தெலுங்கானா'] },
  { code: 'TR', name: { en: 'Tripura', hi: 'त्रिपुरा', ta: 'திரிபுரா' }, aliases: [] },
  { code: 'UP', name: { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', ta: 'உத்தரப் பிரதேசம்' }, aliases: ['up', 'u p', 'यूपी', 'यू पी'] },
  { code: 'UK', name: { en: 'Uttarakhand', hi: 'उत्तराखंड', ta: 'உத்தராகண்ட்' }, aliases: ['uttaranchal', 'उत्तराखण्ड'] },
  { code: 'WB', name: { en: 'West Bengal', hi: 'पश्चिम बंगाल', ta: 'மேற்கு வங்காளம்' }, aliases: ['bengal', 'bangal', 'बंगाल', 'வங்காளம்'] },
  { code: 'AN', name: { en: 'Andaman and Nicobar', hi: 'अंडमान और निकोबार', ta: 'அந்தமான் நிக்கோபார்' }, aliases: ['andaman', 'अंडमान'] },
  { code: 'CH', name: { en: 'Chandigarh', hi: 'चंडीगढ़', ta: 'சண்டிகர்' }, aliases: [] },
  { code: 'DN', name: { en: 'Dadra Nagar Haveli and Daman Diu', hi: 'दादरा नगर हवेली और दमन दीव', ta: 'தாத்ரா நகர் ஹவேலி டாமன் டையூ' }, aliases: ['daman', 'diu', 'dadra'] },
  { code: 'DL', name: { en: 'Delhi', hi: 'दिल्ली', ta: 'டெல்லி' }, aliases: ['dilli', 'new delhi', 'நியூ டெல்லி'] },
  { code: 'JK', name: { en: 'Jammu and Kashmir', hi: 'जम्मू और कश्मीर', ta: 'ஜம்மு காஷ்மீர்' }, aliases: ['jammu', 'kashmir', 'जम्मू', 'कश्मीर'] },
  { code: 'LA', name: { en: 'Ladakh', hi: 'लद्दाख', ta: 'லடாக்' }, aliases: [] },
  { code: 'LD', name: { en: 'Lakshadweep', hi: 'लक्षद्वीप', ta: 'லட்சத்தீவு' }, aliases: [] },
  { code: 'PY', name: { en: 'Puducherry', hi: 'पुडुचेरी', ta: 'புதுச்சேரி' }, aliases: ['pondicherry', 'pondy', 'पांडिचेरी', 'பாண்டிச்சேரி'] },
];

interface Candidate {
  code: string;
  /** Matching key: phonetic key without spaces (Latin) or normalised text without spaces (Indic). */
  key: string;
  latin: boolean;
}

const squash = (s: string): string => s.replace(/\s+/g, '');

function keyOf(form: string): { key: string; latin: boolean } {
  const n = normalizeText(form);
  const latin = scriptOf(squash(n)) === 'latn';
  return { key: latin ? squash(n.split(' ').map(phoneticKey).join('')) : squash(n), latin };
}

const CANDIDATES: readonly Candidate[] = STATES.flatMap((s) =>
  [s.name.en, s.name.hi, s.name.ta, ...s.aliases].map((form) => ({ code: s.code, ...keyOf(form) })),
);

export function stateByCode(code: string): IndianState | undefined {
  return STATES.find((s) => s.code === code);
}

export interface StateMatch {
  code: string;
  /** False when the match needed fuzzy spelling correction; such matches are always confirmed. */
  exact: boolean;
}

/**
 * Find the state named in an utterance such as "मैं उत्तर प्रदेश में रहता हूं",
 * "தமிழ்நாட்டில் இருக்கேன்" or "UP se hoon".
 */
export function matchState(text: string): StateMatch | null {
  const tokens = normalizeText(text).split(' ').filter(Boolean);
  if (tokens.length === 0) return null;
  // Windows of 1–4 consecutive tokens, squashed, in both key spaces.
  const windows: { key: string; latin: boolean; size: number }[] = [];
  for (let size = 1; size <= Math.min(4, tokens.length); size++) {
    for (let i = 0; i + size <= tokens.length; i++) {
      const slice = tokens.slice(i, i + size);
      const latin = slice.every((t) => scriptOf(t) === 'latn');
      windows.push({ key: latin ? squash(slice.map(phoneticKey).join('')) : squash(slice.join('')), latin, size });
    }
  }

  // 1. Exact window match, longest candidate wins ("uttar pradesh" over "pradesh").
  let best: Candidate | null = null;
  for (const c of CANDIDATES) {
    const hit = windows.some((w) => {
      if (w.latin !== c.latin) return false;
      if (w.key === c.key) return true;
      // Tamil and Hindi case endings: தமிழ்நாட்டில் → தமிழ்நாடு, केरला में
      return !c.latin && c.key.length >= 5 && w.key.startsWith(c.key.slice(0, -2));
    });
    if (hit && c.key.length >= 2 && (!best || c.key.length > best.key.length)) best = c;
  }
  if (best) return { code: best.code, exact: true };

  // 2. Fuzzy match for misheard spellings ("rajastan", "maharashtr").
  let fuzzy: { code: string; distance: number } | null = null;
  for (const c of CANDIDATES) {
    if (c.key.length < 5) continue;
    const allowed = Math.floor(c.key.length / 5);
    for (const w of windows) {
      if (w.latin !== c.latin) continue;
      const d = levenshtein(w.key, c.key);
      if (d <= allowed && (!fuzzy || d < fuzzy.distance)) fuzzy = { code: c.code, distance: d };
    }
  }
  return fuzzy ? { code: fuzzy.code, exact: false } : null;
}
