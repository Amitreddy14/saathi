/**
 * Every line Saathi says, in Hindi (Devanagari), Tamil (Tamil script) and English.
 * Native script is used because TTS voices read it far better than romanised text.
 * Tamil lines are best-effort and should be reviewed by a native speaker.
 *
 * Each placeholder value has two forms: `speak` (words for the voice) and `show`
 * (digits and names for the caption), so "76" is spoken as "छिहत्तर" but shown as "76".
 */
import { schemeById, type DocumentInfo } from '../data/schemes';
import { stateByCode } from '../data/states';
import { digitsToWords, numberToWords } from './numbers';
import type { ApplicationForm, Gender, IncomeBand, Lang, Localized, Relation, SchemeId, Utterance } from './types';

export interface Spoken {
  speak: string;
  show: string;
}

export type PromptId =
  | 'GREET' | 'CONSENT' | 'LANG_HI' | 'LANG_TA' | 'LANG_EN' | 'LANG_SET'
  | 'NEED' | 'NEED_HINT' | 'WHO' | 'GENDER' | 'AGE' | 'STATE' | 'WIDOW' | 'LAND' | 'INCOME'
  | 'CONFIRM' | 'GUESS' | 'ACK' | 'SAY_AGAIN' | 'NOHEAR' | 'NOISE' | 'NOT_UNDERSTOOD' | 'YESNO_ONLY'
  | 'INVALID_AGE' | 'INVALID_STATE' | 'INVALID_BANK4_FEW' | 'INVALID_BANK4_MANY' | 'INVALID_INCOME'
  | 'INVALID_NAME' | 'INVALID_VILLAGE' | 'OFFTOPIC'
  | 'RESULT' | 'NO_MATCH' | 'DOCS' | 'START'
  | 'NAME' | 'VILLAGE' | 'BANK4' | 'SUMMARY' | 'SUMMARY_FIX' | 'SUBMITTING' | 'DONE' | 'SUBMIT_FAIL'
  | 'HELP' | 'HANDOFF' | 'PAUSED' | 'GOING_BACK' | 'END_NO' | 'TOO_MANY_TRIES';

type Template = Localized | ((rel: Relation) => Localized);

const byRel = (self: Localized, other: (rel: Relation) => Localized) => (rel: Relation): Localized =>
  rel === 'self' ? self : other(rel);

const PARENT: Record<'father' | 'mother', Localized> = {
  father: { hi: 'पिताजी', ta: 'அப்பா', en: 'your father' },
  mother: { hi: 'माताजी', ta: 'அம்மா', en: 'your mother' },
};
const parent = (rel: Relation): Localized => PARENT[rel === 'mother' ? 'mother' : 'father'];

const PROMPTS: Record<PromptId, Template> = {
  GREET: {
    hi: 'नमस्ते, मैं साथी हूं। मैं बोलकर पेंशन का आवेदन भरने में आपकी मदद करूंगा।',
    ta: 'வணக்கம், நான் சாத்தி. பேசியே ஓய்வூதியத்துக்கு விண்ணப்பிக்க உதவுவேன்.',
    en: 'Hello, I am Saathi. I will help you apply for a pension, just by speaking.',
  },
  CONSENT: {
    hi: 'आपके जवाब सिर्फ इस आवेदन के लिए हैं। कुछ भी सेव नहीं होगा।',
    ta: 'உங்கள் பதில்கள் இந்த விண்ணப்பத்துக்கு மட்டுமே. எதுவும் சேமிக்கப்படாது.',
    en: 'Your answers are used only for this application. Nothing is saved.',
  },
  LANG_HI: { hi: 'हिंदी के लिए बोलिए, हिंदी।', ta: 'हिंदी के लिए बोलिए, हिंदी।', en: 'हिंदी के लिए बोलिए, हिंदी।' },
  LANG_TA: { hi: 'தமிழுக்கு, தமிழ் என்று சொல்லுங்கள்.', ta: 'தமிழுக்கு, தமிழ் என்று சொல்லுங்கள்.', en: 'தமிழுக்கு, தமிழ் என்று சொல்லுங்கள்.' },
  LANG_EN: { hi: 'For English, say English.', ta: 'For English, say English.', en: 'For English, say English.' },
  LANG_SET: {
    hi: 'ठीक है, हम हिंदी में बात करेंगे।',
    ta: 'சரி, நாம் தமிழில் பேசுவோம்.',
    en: 'Okay, we will talk in English.',
  },
  NEED: {
    hi: 'आपको किस काम में मदद चाहिए?',
    ta: 'உங்களுக்கு என்ன உதவி வேண்டும்?',
    en: 'What do you need help with?',
  },
  NEED_HINT: {
    hi: 'जैसे बोलिए: मुझे पेंशन चाहिए।',
    ta: 'உதாரணமாக, எனக்கு ஓய்வூதியம் வேண்டும் என்று சொல்லுங்கள்.',
    en: 'For example, say: I need a pension.',
  },
  WHO: {
    hi: 'यह आवेदन किसके लिए है? आपके लिए, पिताजी के लिए, या माताजी के लिए?',
    ta: 'இது யாருக்காக? உங்களுக்கா, அப்பாவுக்கா, அம்மாவுக்கா?',
    en: 'Who is this for? You, your father, or your mother?',
  },
  GENDER: {
    hi: 'आप महिला हैं या पुरुष?',
    ta: 'நீங்கள் பெண்ணா, ஆணா?',
    en: 'Are you a woman or a man?',
  },
  AGE: byRel(
    { hi: 'आपकी उम्र कितनी है?', ta: 'உங்கள் வயது என்ன?', en: 'How old are you?' },
    (rel) => ({
      hi: `${parent(rel).hi} की उम्र कितनी है?`,
      ta: `${parent(rel).ta}வின் வயது என்ன?`,
      en: `How old is ${parent(rel).en}?`,
    }),
  ),
  STATE: {
    hi: 'आप किस राज्य में रहते हैं?',
    ta: 'நீங்கள் எந்த மாநிலத்தில் வசிக்கிறீர்கள்?',
    en: 'Which state do you live in?',
  },
  WIDOW: byRel(
    { hi: 'क्या आप विधवा हैं? हां या ना बोलिए।', ta: 'நீங்கள் கணவரை இழந்தவரா? ஆமாம் அல்லது இல்லை சொல்லுங்கள்.', en: 'Are you a widow? Please say yes or no.' },
    () => ({
      hi: 'क्या माताजी विधवा हैं? हां या ना बोलिए।',
      ta: 'அம்மா கணவரை இழந்தவரா? ஆமாம் அல்லது இல்லை சொல்லுங்கள்.',
      en: 'Is your mother a widow? Please say yes or no.',
    }),
  ),
  LAND: byRel(
    { hi: 'क्या आपके नाम पर जमीन है? हां या ना।', ta: 'உங்கள் பெயரில் நிலம் இருக்கிறதா? ஆமாம் அல்லது இல்லை.', en: 'Is there any land in your name? Yes or no.' },
    (rel) => ({
      hi: `क्या ${parent(rel).hi} के नाम पर जमीन है? हां या ना।`,
      ta: `${parent(rel).ta}வின் பெயரில் நிலம் இருக்கிறதா? ஆமாம் அல்லது இல்லை.`,
      en: `Is there any land in ${parent(rel).en}'s name? Yes or no.`,
    }),
  ),
  INCOME: {
    hi: 'पूरे परिवार की साल भर की कमाई कितनी है? जैसे पचास हजार, या एक लाख।',
    ta: 'குடும்பத்தின் ஆண்டு வருமானம் எவ்வளவு? உதாரணமாக ஐம்பதாயிரம், அல்லது ஒரு லட்சம்.',
    en: 'What is the whole family’s yearly income? For example, fifty thousand, or one lakh.',
  },
  CONFIRM: {
    hi: 'मैंने सुना: {value}। क्या यह सही है?',
    ta: 'நான் கேட்டது: {value}. இது சரியா?',
    en: 'I heard: {value}. Is that right?',
  },
  GUESS: {
    hi: 'शायद आपने कहा: {value}। क्या यह सही है?',
    ta: 'நீங்கள் சொன்னது {value} என்று நினைக்கிறேன். சரியா?',
    en: 'I think you said: {value}. Is that right?',
  },
  ACK: { hi: 'ठीक है: {value}।', ta: 'சரி: {value}.', en: 'Okay: {value}.' },
  SAY_AGAIN: {
    hi: 'ठीक है, कृपया फिर से बोलिए।',
    ta: 'சரி, மறுபடியும் சொல்லுங்கள்.',
    en: 'Okay, please say it again.',
  },
  NOHEAR: {
    hi: 'मुझे आवाज नहीं आई। कृपया दोबारा बोलिए।',
    ta: 'எனக்குக் கேட்கவில்லை. மறுபடியும் சொல்லுங்கள்.',
    en: 'I could not hear you. Please say it again.',
  },
  NOISE: {
    hi: 'आवाज साफ नहीं आई। थोड़ा पास आकर बोलिए।',
    ta: 'குரல் தெளிவாக இல்லை. கொஞ்சம் அருகில் வந்து பேசுங்கள்.',
    en: 'Your voice was not clear. Please come a little closer and speak.',
  },
  NOT_UNDERSTOOD: {
    hi: 'मैं समझ नहीं पाया। कृपया फिर से बोलिए।',
    ta: 'எனக்குப் புரியவில்லை. மறுபடியும் சொல்லுங்கள்.',
    en: 'I did not understand. Please say it again.',
  },
  YESNO_ONLY: {
    hi: 'कृपया सिर्फ हां या ना बोलिए।',
    ta: 'ஆமாம் அல்லது இல்லை என்று மட்டும் சொல்லுங்கள்.',
    en: 'Please say just yes or no.',
  },
  INVALID_AGE: {
    hi: 'उम्र 18 से 110 साल के बीच होनी चाहिए।',
    ta: 'வயது 18 முதல் 110 வரை இருக்க வேண்டும்.',
    en: 'The age should be between 18 and 110.',
  },
  INVALID_STATE: {
    hi: 'मुझे यह राज्य नहीं मिला। राज्य का नाम फिर से बोलिए।',
    ta: 'இந்த மாநிலம் கிடைக்கவில்லை. மாநிலத்தின் பெயரை மறுபடியும் சொல்லுங்கள்.',
    en: 'I could not find that state. Please say the state name again.',
  },
  INVALID_BANK4_FEW: {
    hi: 'चार अंक चाहिए। कृपया एक-एक करके चार अंक बोलिए।',
    ta: 'நான்கு எண்கள் வேண்டும். ஒவ்வொன்றாக நான்கு எண்களைச் சொல்லுங்கள்.',
    en: 'I need four digits. Please say four digits, one by one.',
  },
  INVALID_BANK4_MANY: {
    hi: 'पूरा खाता नंबर मत बोलिए। सिर्फ आखिरी चार अंक बोलिए।',
    ta: 'முழு கணக்கு எண் வேண்டாம். கடைசி நான்கு எண்களை மட்டும் சொல்லுங்கள்.',
    en: 'Please do not say the full account number. Only the last four digits.',
  },
  INVALID_INCOME: {
    hi: 'कृपया रकम बोलिए, जैसे साठ हजार।',
    ta: 'தொகையைச் சொல்லுங்கள், உதாரணமாக அறுபதாயிரம்.',
    en: 'Please say an amount, like sixty thousand.',
  },
  INVALID_NAME: {
    hi: 'कृपया सिर्फ नाम बोलिए।',
    ta: 'பெயரை மட்டும் சொல்லுங்கள்.',
    en: 'Please say just the name.',
  },
  INVALID_VILLAGE: {
    hi: 'कृपया सिर्फ गांव या शहर का नाम बोलिए।',
    ta: 'ஊரின் பெயரை மட்டும் சொல்லுங்கள்.',
    en: 'Please say just the name of the village or town.',
  },
  OFFTOPIC: {
    hi: 'मैं अभी सिर्फ पेंशन और राशन के आवेदन में मदद कर सकता हूं।',
    ta: 'இப்போது ஓய்வூதியம், ரேஷன் விண்ணப்பத்தில் மட்டுமே உதவ முடியும்.',
    en: 'Right now I can only help with pension and ration applications.',
  },
  RESULT: byRel(
    { hi: 'अच्छी खबर: आप {scheme} के लिए योग्य हैं।', ta: 'நல்ல செய்தி: நீங்கள் {scheme} பெறத் தகுதியானவர்.', en: 'Good news: you qualify for the {scheme}.' },
    (rel) => ({
      hi: `अच्छी खबर: ${parent(rel).hi} {scheme} के लिए योग्य हैं।`,
      ta: `நல்ல செய்தி: ${parent(rel).ta} {scheme} பெறத் தகுதியானவர்.`,
      en: `Good news: ${parent(rel).en} qualifies for the {scheme}.`,
    }),
  ),
  NO_MATCH: {
    hi: 'माफ कीजिए, इन जवाबों से कोई योजना नहीं मिली। मैं आपको केंद्र से जोड़ता हूं।',
    ta: 'மன்னிக்கவும், இந்தப் பதில்களுக்கு எந்தத் திட்டமும் பொருந்தவில்லை. உங்களை மையத்துடன் இணைக்கிறேன்.',
    en: 'Sorry, no scheme matches these answers. I will connect you to the centre.',
  },
  DOCS: {
    hi: 'इसके लिए तीन कागज चाहिए: {d1}, {d2}, और {d3}।',
    ta: 'இதற்கு மூன்று ஆவணங்கள் வேண்டும்: {d1}, {d2}, {d3}.',
    en: 'You will need three documents: {d1}, {d2}, and {d3}.',
  },
  START: {
    hi: 'क्या आवेदन शुरू करें?',
    ta: 'விண்ணப்பத்தைத் தொடங்கலாமா?',
    en: 'Shall we start the application?',
  },
  NAME: byRel(
    { hi: 'आपका पूरा नाम क्या है?', ta: 'உங்கள் முழுப் பெயர் என்ன?', en: 'What is your full name?' },
    (rel) => ({
      hi: `${parent(rel).hi} का पूरा नाम क्या है?`,
      ta: `${parent(rel).ta}வின் முழுப் பெயர் என்ன?`,
      en: `What is ${parent(rel).en}'s full name?`,
    }),
  ),
  VILLAGE: {
    hi: 'आपके गांव या शहर का नाम क्या है?',
    ta: 'உங்கள் ஊரின் பெயர் என்ன?',
    en: 'What is the name of your village or town?',
  },
  BANK4: {
    hi: 'बैंक खाते के आखिरी चार अंक बोलिए।',
    ta: 'வங்கிக் கணக்கின் கடைசி நான்கு எண்களைச் சொல்லுங்கள்.',
    en: 'Please say the last four digits of the bank account.',
  },
  SUMMARY: {
    hi: 'मैं पढ़कर सुनाता हूं। {fields}। सब सही है? जमा करने के लिए हां बोलिए।',
    ta: 'நான் படிக்கிறேன். {fields}. எல்லாம் சரியா? அனுப்ப ஆமாம் சொல்லுங்கள்.',
    en: 'Let me read it back. {fields}. Is everything correct? Say yes to submit.',
  },
  SUMMARY_FIX: {
    hi: 'क्या गलत है? नाम, गांव, या बैंक के अंक?',
    ta: 'எது தவறு? பெயர், ஊர், அல்லது வங்கி எண்?',
    en: 'What is wrong? The name, the village, or the bank digits?',
  },
  SUBMITTING: {
    hi: 'आवेदन जमा हो रहा है, कृपया रुकिए।',
    ta: 'விண்ணப்பம் அனுப்பப்படுகிறது, காத்திருங்கள்.',
    en: 'Submitting the application, please wait.',
  },
  DONE: {
    hi: 'आपका आवेदन जमा हो गया। आपकी रसीद संख्या है: {ref}। नतीजा आने पर हम फोन करेंगे।',
    ta: 'உங்கள் விண்ணப்பம் அனுப்பப்பட்டது. ரசீது எண்: {ref}. முடிவு வந்ததும் அழைப்போம்.',
    en: 'Your application is submitted. Your receipt number is {ref}. We will call you with the result.',
  },
  SUBMIT_FAIL: {
    hi: 'अभी आवेदन जमा नहीं हो पाया। मैं आपको केंद्र से जोड़ता हूं।',
    ta: 'இப்போது விண்ணப்பம் அனுப்ப முடியவில்லை. உங்களை மையத்துடன் இணைக்கிறேன்.',
    en: 'The application could not be submitted right now. I will connect you to the centre.',
  },
  HELP: {
    hi: 'आप कभी भी रुको, वापस, या इंसान से बात बोल सकते हैं।',
    ta: 'எப்போது வேண்டுமானாலும் காத்திரு, பின்னால், அல்லது அதிகாரி என்று சொல்லலாம்.',
    en: 'You can say wait, back, or talk to a person at any time.',
  },
  HANDOFF: {
    hi: 'मैं आपको जन सेवा केंद्र के व्यक्ति से जोड़ रहा हूं। आपकी जानकारी उनके पास है।',
    ta: 'உங்களை பொது சேவை மைய ஊழியருடன் இணைக்கிறேன். உங்கள் விவரங்கள் அவரிடம் உள்ளன.',
    en: 'I am connecting you to a person at the Common Service Centre. Your details are with them.',
  },
  PAUSED: {
    hi: 'ठीक है, मैं रुकता हूं। तैयार हों तो बटन दबाइए।',
    ta: 'சரி, காத்திருக்கிறேன். தயாரானதும் பொத்தானை அழுத்துங்கள்.',
    en: 'Okay, I will wait. Tap the button when you are ready.',
  },
  GOING_BACK: {
    hi: 'ठीक है, पिछला सवाल।',
    ta: 'சரி, முந்தைய கேள்வி.',
    en: 'Okay, the previous question.',
  },
  END_NO: {
    hi: 'ठीक है। जब चाहें दोबारा बात कीजिए। धन्यवाद।',
    ta: 'சரி. எப்போது வேண்டுமானாலும் மீண்டும் பேசுங்கள். நன்றி.',
    en: 'Okay. Talk to me again any time. Thank you.',
  },
  TOO_MANY_TRIES: {
    hi: 'माफ कीजिए, मुझे ठीक से समझ नहीं आ रहा।',
    ta: 'மன்னிக்கவும், எனக்குச் சரியாகப் புரியவில்லை.',
    en: 'Sorry, I am having trouble understanding.',
  },
};

export type Vars = Record<string, string | Spoken>;

/** Build one spoken line with its caption. */
export function utter(id: PromptId, lang: Lang, opts: { rel?: Relation; vars?: Vars } = {}): Utterance {
  const template = PROMPTS[id];
  const localized = typeof template === 'function' ? template(opts.rel ?? 'self') : template;
  let speak = localized[lang];
  let show = localized[lang];
  for (const [key, value] of Object.entries(opts.vars ?? {})) {
    const v: Spoken = typeof value === 'string' ? { speak: value, show: value } : value;
    speak = speak.split(`{${key}}`).join(v.speak);
    show = show.split(`{${key}}`).join(v.show);
  }
  // The trilingual language prompts are always spoken in their own language.
  const ownLang: Partial<Record<PromptId, Lang>> = { LANG_HI: 'hi', LANG_TA: 'ta', LANG_EN: 'en' };
  return { lang: ownLang[id] ?? lang, speak, show };
}

/** For tests: every prompt id. */
export const PROMPT_IDS = Object.keys(PROMPTS) as PromptId[];

/* ------------------------------------------------------------------ value phrases */

const YEARS: Localized = { hi: 'साल', ta: 'வயது', en: 'years' };

export function phraseAge(age: number, lang: Lang): Spoken {
  return { speak: `${numberToWords(age, lang)} ${YEARS[lang]}`, show: `${age} ${YEARS[lang]}` };
}

export function phraseDigits(digits: string, lang: Lang): Spoken {
  return { speak: digitsToWords(digits, lang), show: digits.split('').join(' ') };
}

const INCOME: Record<IncomeBand, Localized> = {
  lt50k: { hi: 'पचास हजार से कम', ta: 'ஐம்பதாயிரத்துக்குக் கீழ்', en: 'under fifty thousand' },
  '50k-1l': { hi: 'पचास हजार से एक लाख के बीच', ta: 'ஐம்பதாயிரம் முதல் ஒரு லட்சம் வரை', en: 'fifty thousand to one lakh' },
  '1l-2l': { hi: 'एक से दो लाख के बीच', ta: 'ஒன்று முதல் இரண்டு லட்சம் வரை', en: 'one to two lakh' },
  gt2l: { hi: 'दो लाख से ज्यादा', ta: 'இரண்டு லட்சத்துக்கு மேல்', en: 'above two lakh' },
};
const INCOME_SHOW: Record<IncomeBand, string> = {
  lt50k: '< ₹50,000', '50k-1l': '₹50,000 – ₹1,00,000', '1l-2l': '₹1,00,000 – ₹2,00,000', gt2l: '> ₹2,00,000',
};
const PER_YEAR: Localized = { hi: 'सालाना', ta: 'ஆண்டுக்கு', en: 'a year' };

/** Compact rupee range for the application slip, e.g. "< ₹50,000". */
export function incomeRangeShow(band: IncomeBand): string {
  return INCOME_SHOW[band];
}

export function phraseIncome(band: IncomeBand, lang: Lang): Spoken {
  return { speak: `${INCOME[band][lang]}, ${PER_YEAR[lang]}`, show: `${INCOME_SHOW[band]} / ${PER_YEAR[lang]}` };
}

export function phraseState(code: string, lang: Lang): Spoken {
  const name = stateByCode(code)?.name[lang] ?? code;
  return { speak: name, show: name };
}

const RELATION: Record<Relation, Localized> = {
  self: { hi: 'आपके लिए', ta: 'உங்களுக்காக', en: 'for you' },
  father: { hi: 'पिताजी के लिए', ta: 'அப்பாவுக்காக', en: 'for your father' },
  mother: { hi: 'माताजी के लिए', ta: 'அம்மாவுக்காக', en: 'for your mother' },
};
export function phraseRelation(rel: Relation, lang: Lang): Spoken {
  return { speak: RELATION[rel][lang], show: RELATION[rel][lang] };
}

const GENDER: Record<Gender, Localized> = {
  female: { hi: 'महिला', ta: 'பெண்', en: 'woman' },
  male: { hi: 'पुरुष', ta: 'ஆண்', en: 'man' },
};
export function phraseGender(g: Gender, lang: Lang): Spoken {
  return { speak: GENDER[g][lang], show: GENDER[g][lang] };
}

const WIDOW_YN: Record<'yes' | 'no', Localized> = {
  yes: { hi: 'विधवा हैं', ta: 'கணவரை இழந்தவர்', en: 'widowed' },
  no: { hi: 'विधवा नहीं हैं', ta: 'கணவரை இழக்கவில்லை', en: 'not widowed' },
};
const LAND_YN: Record<'yes' | 'no', Localized> = {
  yes: { hi: 'जमीन है', ta: 'நிலம் உள்ளது', en: 'owns land' },
  no: { hi: 'जमीन नहीं है', ta: 'நிலம் இல்லை', en: 'no land' },
};
export function phraseYesNo(field: 'widow' | 'land', value: boolean, lang: Lang): Spoken {
  const table = field === 'widow' ? WIDOW_YN : LAND_YN;
  const text = table[value ? 'yes' : 'no'][lang];
  return { speak: text, show: text };
}

export function phraseScheme(id: SchemeId, lang: Lang): Spoken {
  const name = schemeById(id).name[lang];
  return { speak: name, show: name };
}

export function docVars(docs: readonly DocumentInfo[], lang: Lang): Vars {
  return Object.fromEntries(docs.map((d, i) => [`d${i + 1}`, d.name[lang]]));
}

const FIELD_LABEL: Record<'name' | 'village' | 'bank4', Localized> = {
  name: { hi: 'नाम', ta: 'பெயர்', en: 'Name' },
  village: { hi: 'गांव', ta: 'ஊர்', en: 'Village' },
  bank4: { hi: 'बैंक के आखिरी अंक', ta: 'வங்கிக் கணக்கின் கடைசி எண்கள்', en: 'Last bank digits' },
};
export function fieldLabel(field: 'name' | 'village' | 'bank4', lang: Lang): string {
  return FIELD_LABEL[field][lang];
}

export function phraseSummary(form: ApplicationForm, lang: Lang): Spoken {
  const parts: Spoken[] = [];
  if (form.name) parts.push({ speak: `${FIELD_LABEL.name[lang]}: ${form.name}`, show: `${FIELD_LABEL.name[lang]}: ${form.name}` });
  if (form.village) parts.push({ speak: `${FIELD_LABEL.village[lang]}: ${form.village}`, show: `${FIELD_LABEL.village[lang]}: ${form.village}` });
  if (form.bank4) {
    const d = phraseDigits(form.bank4, lang);
    parts.push({ speak: `${FIELD_LABEL.bank4[lang]}: ${d.speak}`, show: `${FIELD_LABEL.bank4[lang]}: ${d.show}` });
  }
  return { speak: parts.map((p) => p.speak).join('; '), show: parts.map((p) => p.show).join(' · ') };
}
