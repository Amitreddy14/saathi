/**
 * Shared vocabulary. Every concept lists the forms people actually say, in native
 * script (what Chrome's hi-IN / ta-IN recognizers return), romanised, and English,
 * because users mix languages freely ("Mere father ko pension chahiye").
 *
 * Matching rules (see text.ts): Latin forms match by spelling-tolerant key, short forms
 * (< 3 letters) only as whole words, Tamil forms also match with case suffixes
 * (அம்மாவுக்கு matches அம்மா).
 */

export type Concept =
  | 'YES' | 'NO' | 'HAS'
  | 'HELP' | 'HUMAN' | 'WAIT' | 'BACK' | 'REPEAT'
  | 'PENSION' | 'RATION'
  | 'SELF' | 'FATHER' | 'MOTHER'
  | 'FEMALE' | 'MALE'
  | 'LANG_HI' | 'LANG_TA' | 'LANG_EN'
  | 'BELOW' | 'ABOVE' | 'MONTHLY' | 'NO_INCOME'
  | 'FIELD_NAME' | 'FIELD_VILLAGE' | 'FIELD_BANK';

export const LEXICON: Record<Concept, readonly string[]> = {
  YES: [
    'हां', 'हा', 'जी', 'जी हां', 'हांजी', 'सही', 'ठीक', 'बिल्कुल', 'बिलकुल', 'सही है',
    'haan', 'han', 'ha', 'haanji', 'ji', 'sahi', 'theek', 'thik', 'bilkul',
    'yes', 'yeah', 'yep', 'ok', 'okay', 'correct', 'right', 'sure', 'yes please',
    'ஆமா', 'ஆமாம்', 'ஆம்', 'சரி', 'சரிதான்', 'ஓகே', 'aama', 'aamaam', 'aam', 'sari', 'seri',
  ],
  NO: [
    'नहीं', 'नही', 'ना', 'न', 'गलत', 'नहीं जी',
    'nahi', 'nahin', 'nai', 'na', 'galat', 'no', 'nope', 'wrong', 'not right', 'incorrect',
    'இல்லை', 'இல்ல', 'வேண்டாம்', 'தப்பு', 'தவறு', 'illai', 'illa', 'vendam', 'thappu', 'thavaru',
  ],
  /** "There is" — counts as yes for questions like "do they own land?" unless a no is present. */
  HAS: ['है', 'हैं', 'hai', 'hain', 'has', 'have', 'there is', 'இருக்கு', 'இருக்கிறது', 'உண்டு', 'irukku', 'undu'],

  HELP: ['मदद', 'सहायता', 'हेल्प', 'madad', 'sahayata', 'help', 'உதவி', 'udhavi', 'uthavi'],
  HUMAN: [
    'इंसान', 'इन्सान', 'अधिकारी', 'ऑपरेटर', 'कर्मचारी', 'किसी से बात',
    'insaan', 'insan', 'human', 'person', 'operator', 'officer', 'agent', 'adhikari', 'real person',
    'மனிதர்', 'அதிகாரி', 'ஆபரேட்டர்', 'ஊழியர்', 'manidhar', 'athikari',
  ],
  WAIT: ['रुको', 'रुकिए', 'रुकिये', 'ठहरो', 'एक मिनट', 'ruko', 'rukiye', 'wait', 'hold on', 'one minute', 'ek minute',
    'காத்திரு', 'காத்திருங்கள்', 'இருங்க', 'ஒரு நிமிஷம்', 'kaathiru', 'irunga'],
  BACK: ['वापस', 'पीछे', 'पिछला', 'wapas', 'vapas', 'piche', 'back', 'go back', 'previous',
    'பின்னால்', 'முந்தைய', 'pinnaal', 'pinnadi'],
  REPEAT: ['फिर से', 'दोबारा', 'फिर बोलो', 'dobara', 'phir se', 'fir se', 'repeat', 'again', 'pardon', 'say again',
    'மறுபடி', 'மறுபடியும்', 'மீண்டும்', 'marubadi', 'meendum'],

  PENSION: ['पेंशन', 'पेन्शन', 'पैंशन', 'वृद्धावस्था', 'विधवा पेंशन', 'pension', 'penshan', 'old age',
    'ஓய்வூதியம்', 'பென்ஷன்', 'பென்சன்', 'oyvuthiyam'],
  RATION: ['राशन', 'ration', 'ration card', 'ரேஷன்', 'ரேசன்', 'ரேஷன் கார்டு'],

  SELF: [
    'मेरे लिए', 'मेरी', 'मुझे', 'मैं', 'खुद', 'अपने लिए', 'स्वयं', 'अपना',
    'mere liye', 'mujhe', 'main', 'khud', 'apne liye', 'myself', 'me', 'self', 'for me', 'mine',
    'எனக்கு', 'நான்', 'என்னுடைய', 'எனக்குத்தான்', 'enakku', 'naan',
  ],
  FATHER: ['पिता', 'पिताजी', 'पापा', 'बाप', 'बापू', 'अब्बा', 'बाबा', 'बाबूजी',
    'pita', 'pitaji', 'papa', 'baap', 'bapu', 'abba', 'baba', 'babuji', 'father', 'dad', 'daddy',
    'அப்பா', 'தந்தை', 'appa', 'thanthai'],
  MOTHER: ['माता', 'माताजी', 'मां', 'मम्मी', 'अम्मा', 'अम्मी', 'माई',
    'mata', 'mataji', 'maa', 'ma', 'mummy', 'mommy', 'ammi', 'mother', 'mom', 'mum',
    'அம்மா', 'தாய்', 'amma', 'thaai'],

  FEMALE: ['महिला', 'औरत', 'स्त्री', 'लड़की', 'mahila', 'aurat', 'female', 'woman', 'lady', 'பெண்', 'penn'],
  MALE: ['पुरुष', 'आदमी', 'मर्द', 'लड़का', 'purush', 'aadmi', 'mard', 'male', 'man', 'gent', 'ஆண்', 'aan'],

  LANG_HI: ['हिंदी', 'हिन्दी', 'hindi', 'ஹிந்தி', 'இந்தி'],
  LANG_TA: ['तमिल', 'tamil', 'thamizh', 'tamizh', 'தமிழ்', 'தமிழில்'],
  LANG_EN: ['इंग्लिश', 'अंग्रेजी', 'english', 'angrezi', 'ஆங்கிலம்', 'இங்கிலீஷ்', 'ingilish'],

  BELOW: ['कम', 'से कम', 'नीचे', 'kam', 'less', 'below', 'under', 'neeche', 'within', 'less than',
    'கீழ்', 'கீழே', 'குறைவு', 'கம்மி', 'keezh', 'kuraivu', 'kammi'],
  ABOVE: ['ज्यादा', 'अधिक', 'ऊपर', 'zyada', 'jyada', 'jada', 'adhik', 'more', 'above', 'over', 'upar', 'more than',
    'மேல்', 'மேலே', 'அதிகம்', 'mel', 'mela', 'adhigam'],
  MONTHLY: ['महीना', 'महीने', 'मासिक', 'mahina', 'mahine', 'month', 'monthly', 'per month', 'masik',
    'மாதம்', 'மாசம்', 'மாதத்துக்கு', 'maadham', 'maasam'],
  NO_INCOME: ['कोई कमाई नहीं', 'कमाई नहीं', 'कुछ नहीं', 'koi kamai nahi', 'kamai nahi', 'kuch nahi', 'no income', 'nothing', 'zero income',
    'வருமானம் இல்லை', 'ஒன்றும் இல்லை', 'எதுவும் இல்லை'],

  FIELD_NAME: ['नाम', 'naam', 'name', 'பெயர்', 'peyar'],
  FIELD_VILLAGE: ['गांव', 'गाव', 'शहर', 'पता', 'gaon', 'gaav', 'gav', 'village', 'town', 'shahar', 'ஊர்', 'கிராமம்', 'ooru', 'oor'],
  FIELD_BANK: ['बैंक', 'खाता', 'अंक', 'नंबर', 'bank', 'account', 'digits', 'khata', 'number', 'வங்கி', 'கணக்கு', 'எண்', 'vangi', 'kanakku'],
};
