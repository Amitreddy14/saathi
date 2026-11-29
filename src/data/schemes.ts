/**
 * Mock welfare schemes for the prototype.
 *
 * IMPORTANT: these rules are placeholders that let the prototype demonstrate matching.
 * They are NOT real government eligibility rules and must be replaced with a state's
 * actual rules before any real use.
 */
import type { IncomeBand, Localized, Need, SchemeId } from '../flow/types';

export interface DocumentInfo {
  id: string;
  name: Localized;
}

export interface SchemeRule {
  needs: readonly Need[];
  minAge?: number;
  requiresFemale?: boolean;
  requiresWidow?: boolean;
  incomeBands: readonly IncomeBand[];
}

export interface Scheme {
  id: SchemeId;
  name: Localized;
  rule: SchemeRule;
  documents: readonly [DocumentInfo, DocumentInfo, DocumentInfo];
  /** Lower number = more specific; offered first when several match. */
  priority: number;
}

const DOC = {
  aadhaar: { id: 'aadhaar', name: { hi: 'आधार कार्ड', ta: 'ஆதார் அட்டை', en: 'Aadhaar card' } },
  passbook: { id: 'passbook', name: { hi: 'बैंक पासबुक', ta: 'வங்கிப் பாஸ்புக்', en: 'bank passbook' } },
  ageProof: { id: 'age-proof', name: { hi: 'उम्र का प्रमाण', ta: 'வயதுச் சான்று', en: 'proof of age' } },
  deathCert: { id: 'death-cert', name: { hi: 'पति का मृत्यु प्रमाण पत्र', ta: 'கணவரின் இறப்புச் சான்றிதழ்', en: "husband's death certificate" } },
  addressProof: { id: 'address-proof', name: { hi: 'पते का प्रमाण', ta: 'முகவரிச் சான்று', en: 'proof of address' } },
  familyPhoto: { id: 'family-photo', name: { hi: 'परिवार की फोटो', ta: 'குடும்பப் புகைப்படம்', en: 'family photo' } },
} as const satisfies Record<string, DocumentInfo>;

export const SCHEMES: readonly Scheme[] = [
  {
    id: 'WID-01',
    name: { hi: 'विधवा पेंशन', ta: 'விதவை ஓய்வூதியம்', en: 'Widow Pension' },
    rule: { needs: ['pension'], minAge: 40, requiresFemale: true, requiresWidow: true, incomeBands: ['lt50k', '50k-1l'] },
    documents: [DOC.aadhaar, DOC.passbook, DOC.deathCert],
    priority: 1,
  },
  {
    id: 'OAP-01',
    name: { hi: 'वृद्धावस्था पेंशन', ta: 'முதியோர் ஓய்வூதியம்', en: 'Old-Age Pension' },
    rule: { needs: ['pension'], minAge: 60, incomeBands: ['lt50k', '50k-1l'] },
    documents: [DOC.aadhaar, DOC.passbook, DOC.ageProof],
    priority: 2,
  },
  {
    id: 'RAT-01',
    name: { hi: 'राशन कार्ड सहायता', ta: 'ரேஷன் அட்டை உதவி', en: 'Ration Card Support' },
    rule: { needs: ['ration', 'pension'], incomeBands: ['lt50k', '50k-1l', '1l-2l'] },
    documents: [DOC.aadhaar, DOC.addressProof, DOC.familyPhoto],
    priority: 3,
  },
];

export function schemeById(id: SchemeId): Scheme {
  const scheme = SCHEMES.find((s) => s.id === id);
  if (!scheme) throw new Error(`Unknown scheme ${id}`);
  return scheme;
}
