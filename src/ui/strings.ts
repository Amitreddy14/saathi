/**
 * Interface text (buttons, labels, notices) in Hindi, Tamil and English.
 * Spoken lines live in flow/prompts.ts; this file is only what is shown on screen.
 * Tamil is best-effort and should be checked by a native speaker.
 */
import type { HandoffReason } from '../flow/machine';
import type { Lang, Localized, Relation } from '../flow/types';
import type { Notice, Phase } from '../voice/controller';

type L = Localized;

export const UI = {
  appName: { hi: 'साथी', ta: 'சாத்தி', en: 'Saathi' },
  start: { hi: 'बोलना शुरू करें', ta: 'பேசத் தொடங்குங்கள்', en: 'Start speaking' },
  welcomeLead: {
    hi: 'हिंदी, तमिल या अंग्रेज़ी में बोलकर पेंशन का आवेदन करें। पढ़ना या लिखना ज़रूरी नहीं।',
    ta: 'தமிழ், இந்தி அல்லது ஆங்கிலத்தில் பேசியே ஓய்வூதியத்துக்கு விண்ணப்பிக்கலாம். படிக்கவோ எழுதவோ தேவையில்லை.',
    en: 'Apply for a pension by speaking Hindi, Tamil or English. No reading or typing needed.',
  },
  welcomeSmall: {
    hi: 'Chrome या Edge में चलता है। आपके जवाब सेव नहीं होते।',
    ta: 'Chrome அல்லது Edge-இல் இயங்கும். உங்கள் பதில்கள் சேமிக்கப்படாது.',
    en: 'Works in Chrome or Edge. Your answers are not saved.',
  },
  demoCaption: {
    hi: 'आप जो बोलते हैं, वह फॉर्म पर अपने-आप लिखा जाता है।',
    ta: 'நீங்கள் பேசுவது படிவத்தில் தானாகப் பதிவாகிறது.',
    en: 'As you answer, the form fills itself.',
  },
  chooseLanguage: { hi: 'भाषा चुनें', ta: 'மொழியைத் தேர்ந்தெடுங்கள்', en: 'Choose a language' },
  yes: { hi: 'हां', ta: 'ஆமாம்', en: 'Yes' },
  no: { hi: 'नहीं', ta: 'இல்லை', en: 'No' },
  typeInstead: { hi: 'लिखकर जवाब दें', ta: 'எழுதிப் பதில் சொல்லுங்கள்', en: 'Type your answer' },
  send: { hi: 'भेजें', ta: 'அனுப்பு', en: 'Send' },
  youSaid: { hi: 'आपने कहा', ta: 'நீங்கள் சொன்னது', en: 'You said' },
  help: { hi: 'मदद', ta: 'உதவி', en: 'Help' },
  human: { hi: 'व्यक्ति से बात करें', ta: 'ஊழியரிடம் பேசுங்கள்', en: 'Talk to a person' },
  back: { hi: 'पिछला सवाल', ta: 'முந்தைய கேள்வி', en: 'Previous question' },
  repeat: { hi: 'फिर से सुनें', ta: 'மீண்டும் கேளுங்கள்', en: 'Hear again' },
  retryMic: { hi: 'माइक फिर से चालू करें', ta: 'மைக்கை மீண்டும் இயக்கு', en: 'Retry microphone' },
  startAgain: { hi: 'नया आवेदन शुरू करें', ta: 'புதிய விண்ணப்பம் தொடங்கு', en: 'Start a new application' },
  slipTitle: { hi: 'पेंशन आवेदन', ta: 'ஓய்வூதிய விண்ணப்பம்', en: 'Pension application' },
  slipEmpty: {
    hi: 'आप जो जवाब पक्का करेंगे, वह यहां लिखा जाएगा।',
    ta: 'நீங்கள் உறுதிசெய்யும் பதில்கள் இங்கே பதிவாகும்.',
    en: 'Each answer you confirm is written here.',
  },
  checking: { hi: 'जांच रहे हैं', ta: 'சரிபார்க்கிறது', en: 'Checking' },
  stamped: { hi: 'जमा हुआ', ta: 'அனுப்பப்பட்டது', en: 'Submitted' },
  receipt: { hi: 'रसीद संख्या', ta: 'ரசீது எண்', en: 'Receipt number' },
  documentsToBring: { hi: 'साथ लाने वाले कागज', ta: 'கொண்டு வர வேண்டிய ஆவணங்கள்', en: 'Documents to bring' },
  handoffTitle: {
    hi: 'आपको जन सेवा केंद्र से जोड़ रहे हैं',
    ta: 'உங்களை பொது சேவை மையத்துடன் இணைக்கிறோம்',
    en: 'Connecting you to the Common Service Centre',
  },
  handoffBody: {
    hi: 'आपकी अब तक की जानकारी ऑपरेटर के पास भेज दी गई है। आपको दोबारा शुरू से नहीं बताना पड़ेगा।',
    ta: 'இதுவரை நீங்கள் சொன்ன விவரங்கள் ஊழியருக்கு அனுப்பப்பட்டுள்ளன. மீண்டும் முதலில் இருந்து சொல்ல வேண்டியதில்லை.',
    en: 'What you have told Saathi so far has been passed to the operator, so you will not need to start over.',
  },
  endTitle: { hi: 'आवेदन शुरू नहीं किया गया', ta: 'விண்ணப்பம் தொடங்கப்படவில்லை', en: 'Application not started' },
  endBody: { hi: 'जब चाहें, साथी से फिर बात करें।', ta: 'எப்போது வேண்டுமானாலும் சாத்தியிடம் மீண்டும் பேசுங்கள்.', en: 'Talk to Saathi again whenever you are ready.' },
} satisfies Record<string, L>;

export const STAGES: readonly L[] = [
  { hi: 'शुरुआत', ta: 'தொடக்கம்', en: 'Start' },
  { hi: 'सवाल', ta: 'கேள்விகள்', en: 'Questions' },
  { hi: 'योजना', ta: 'திட்டம்', en: 'Scheme' },
  { hi: 'फॉर्म', ta: 'படிவம்', en: 'Form' },
  { hi: 'जमा', ta: 'அனுப்புதல்', en: 'Submit' },
];

export const STATUS: Record<Phase, L> & { tapMode: L } = {
  idle: { hi: 'बोलने के लिए माइक दबाइए', ta: 'பேச மைக்கை அழுத்துங்கள்', en: 'Tap the mic to speak' },
  speaking: { hi: 'साथी बोल रहा है। अभी जवाब देने के लिए दबाइए', ta: 'சாத்தி பேசுகிறது. இப்போதே பதில் சொல்ல அழுத்துங்கள்', en: 'Saathi is speaking. Tap to answer now' },
  listening: { hi: 'सुन रहा हूं, अब बोलिए', ta: 'கேட்கிறேன், இப்போது பேசுங்கள்', en: 'Listening, speak now' },
  thinking: { hi: 'एक पल', ta: 'ஒரு நொடி', en: 'One moment' },
  paused: { hi: 'रुका हुआ है। जारी रखने के लिए दबाइए', ta: 'நிறுத்தப்பட்டது. தொடர அழுத்துங்கள்', en: 'Paused. Tap to continue' },
  finished: { hi: 'बातचीत पूरी हुई', ta: 'உரையாடல் முடிந்தது', en: 'Conversation finished' },
  tapMode: { hi: 'बटन दबाकर या लिखकर जवाब दें', ta: 'பொத்தான் அழுத்தியோ எழுதியோ பதில் சொல்லுங்கள்', en: 'Answer with the buttons or by typing' },
};

export const FIELD: Record<'relation' | 'gender' | 'age' | 'state' | 'widow' | 'land' | 'income' | 'scheme' | 'name' | 'village' | 'bank4', L> = {
  relation: { hi: 'किसके लिए', ta: 'யாருக்காக', en: 'For' },
  gender: { hi: 'लिंग', ta: 'பாலினம்', en: 'Gender' },
  age: { hi: 'उम्र', ta: 'வயது', en: 'Age' },
  state: { hi: 'राज्य', ta: 'மாநிலம்', en: 'State' },
  widow: { hi: 'विधवा', ta: 'கணவரை இழந்தவர்', en: 'Widowed' },
  land: { hi: 'जमीन', ta: 'நிலம்', en: 'Land' },
  income: { hi: 'सालाना कमाई', ta: 'ஆண்டு வருமானம்', en: 'Yearly income' },
  scheme: { hi: 'योजना', ta: 'திட்டம்', en: 'Scheme' },
  name: { hi: 'नाम', ta: 'பெயர்', en: 'Name' },
  village: { hi: 'गांव', ta: 'ஊர்', en: 'Village' },
  bank4: { hi: 'बैंक के आखिरी अंक', ta: 'வங்கிக் கடைசி எண்கள்', en: 'Bank, last digits' },
};

export const RELATION_VALUE: Record<Relation, L> = {
  self: { hi: 'खुद', ta: 'தானே', en: 'Self' },
  father: { hi: 'पिताजी', ta: 'அப்பா', en: 'Father' },
  mother: { hi: 'माताजी', ta: 'அம்மா', en: 'Mother' },
};

export const YESNO_VALUE: Record<'yes' | 'no', L> = {
  yes: { hi: 'हां', ta: 'ஆமாம்', en: 'Yes' },
  no: { hi: 'नहीं', ta: 'இல்லை', en: 'No' },
};

export const LANGUAGE_NAME: Record<Lang, string> = { hi: 'हिंदी', ta: 'தமிழ்', en: 'English' };

export const NOTICE: Record<Notice, L> = {
  'not-allowed': {
    hi: 'माइक बंद है। पता-पट्टी में ताले के निशान से माइक की अनुमति दें, फिर "माइक फिर से चालू करें" दबाएं। तब तक बटन या लिखकर जवाब दे सकते हैं।',
    ta: 'மைக் அனுமதி இல்லை. முகவரிப் பட்டையில் பூட்டுக் குறியிலிருந்து அனுமதியுங்கள். அதுவரை பொத்தான் அல்லது எழுத்து மூலம் பதில் சொல்லலாம்.',
    en: 'The microphone is blocked. Allow it from the lock icon in the address bar, then tap Retry microphone. Until then you can answer with the buttons or by typing.',
  },
  'no-microphone': {
    hi: 'कोई माइक नहीं मिला। माइक जोड़ें, या लिखकर जवाब दें।',
    ta: 'மைக் கிடைக்கவில்லை. மைக்கை இணைக்கவும், அல்லது எழுதிப் பதில் சொல்லுங்கள்.',
    en: 'No microphone was found. Connect one, or answer by typing.',
  },
  network: {
    hi: 'आवाज़ पहचानने की सेवा तक नहीं पहुंच पाए। इंटरनेट जांचें, या लिखकर जवाब दें।',
    ta: 'குரல் அறியும் சேவையை அடைய முடியவில்லை. இணையத்தைச் சரிபாருங்கள், அல்லது எழுதிப் பதில் சொல்லுங்கள்.',
    en: 'The speech service could not be reached. Check the internet connection, or answer by typing.',
  },
  unsupported: {
    hi: 'यह ब्राउज़र आवाज़ नहीं सुन सकता। Chrome या Edge खोलें, या लिखकर जवाब दें।',
    ta: 'இந்த உலாவி குரலைக் கேட்க முடியாது. Chrome அல்லது Edge-ஐத் திறக்கவும், அல்லது எழுதிப் பதில் சொல்லுங்கள்.',
    en: 'This browser cannot listen. Open Chrome or Edge, or answer by typing.',
  },
  unknown: {
    hi: 'माइक में कुछ गड़बड़ हुई। "माइक फिर से चालू करें" दबाएं।',
    ta: 'மைக்கில் சிக்கல். மைக்கை மீண்டும் இயக்குங்கள்.',
    en: 'Something went wrong with the microphone. Tap Retry microphone.',
  },
  'no-voice-for-language': {
    hi: 'इस ब्राउज़र में इस भाषा की आवाज़ नहीं है, इसलिए साथी की बात लिखकर दिखाई जा रही है। तमिल सुनने के लिए Microsoft Edge में खोलें।',
    ta: 'இந்த உலாவியில் தமிழ் குரல் இல்லை, அதனால் சாத்தியின் வரிகள் எழுத்தாகக் காட்டப்படுகின்றன. தமிழில் கேட்க Microsoft Edge-இல் திறக்கவும்.',
    en: 'This browser has no voice for this language, so Saathi’s words are shown as text. For spoken Tamil, open Saathi in Microsoft Edge.',
  },
};

export const HANDOFF_REASON: Record<HandoffReason, L> = {
  user_asked: { hi: 'आपने व्यक्ति से बात करनी चाही।', ta: 'நீங்கள் ஊழியரிடம் பேச விரும்பினீர்கள்.', en: 'You asked to talk to a person.' },
  too_many_tries: { hi: 'एक जवाब बार-बार समझ नहीं आया।', ta: 'ஒரு பதில் பலமுறை புரியவில்லை.', en: 'One answer could not be understood after several tries.' },
  no_voice: { hi: 'आवाज़ कई बार सुनाई नहीं दी।', ta: 'குரல் பலமுறை கேட்கவில்லை.', en: 'Saathi could not hear you several times.' },
  off_topic: { hi: 'साथी अभी केवल पेंशन और राशन में मदद करता है।', ta: 'சாத்தி இப்போது ஓய்வூதியம், ரேஷனுக்கு மட்டுமே உதவும்.', en: 'Saathi currently helps only with pension and ration applications.' },
  no_match: { hi: 'इन जवाबों से कोई योजना नहीं मिली।', ta: 'இந்தப் பதில்களுக்கு எந்தத் திட்டமும் பொருந்தவில்லை.', en: 'No scheme matched these answers.' },
  submit_failed: { hi: 'आवेदन अभी जमा नहीं हो पाया।', ta: 'விண்ணப்பம் இப்போது அனுப்ப முடியவில்லை.', en: 'The application could not be submitted right now.' },
};

export function t(text: L, lang: Lang): string {
  return text[lang];
}
