/**
 * The paper application slip. Every value the user confirms is written onto it with a
 * green stamp; the value being checked shows in marigold. At the end the receipt
 * number is stamped across it.
 */
import { schemeById } from '../data/schemes';
import type { Session } from '../flow/machine';
import { incomeRangeShow, phraseState } from '../flow/prompts';
import type { Lang } from '../flow/types';
import { FIELD, RELATION_VALUE, UI, YESNO_VALUE, t } from './strings';

interface Row {
  key: keyof typeof FIELD;
  value: string;
  pending?: boolean;
}

function rows(s: Session, lang: Lang): Row[] {
  const a = s.applicant;
  const f = s.form;
  const out: Row[] = [];
  if (a.relation) out.push({ key: 'relation', value: t(RELATION_VALUE[a.relation], lang) });
  if (a.relation === 'self' && a.gender) out.push({ key: 'gender', value: a.gender === 'female' ? t({ hi: 'महिला', ta: 'பெண்', en: 'Woman' }, lang) : t({ hi: 'पुरुष', ta: 'ஆண்', en: 'Man' }, lang) });
  if (a.age !== undefined) out.push({ key: 'age', value: String(a.age) });
  if (a.stateCode) out.push({ key: 'state', value: phraseState(a.stateCode, lang).show });
  if (a.widow !== undefined) out.push({ key: 'widow', value: t(YESNO_VALUE[a.widow ? 'yes' : 'no'], lang) });
  if (a.land !== undefined) out.push({ key: 'land', value: t(YESNO_VALUE[a.land ? 'yes' : 'no'], lang) });
  if (a.incomeBand) out.push({ key: 'income', value: incomeRangeShow(a.incomeBand) });
  if (s.schemeId) out.push({ key: 'scheme', value: schemeById(s.schemeId).name[lang] });
  if (f.name) out.push({ key: 'name', value: f.name });
  if (f.village) out.push({ key: 'village', value: f.village });
  if (f.bank4) out.push({ key: 'bank4', value: `XXXX ${f.bank4}` });

  const p = s.pending;
  if (p) {
    const fieldKey: Record<typeof p.field, keyof typeof FIELD> = {
      WHO: 'relation', GENDER: 'gender', AGE: 'age', STATE: 'state', INCOME: 'income', NAME: 'name', VILLAGE: 'village', BANK4: 'bank4',
    };
    const key = fieldKey[p.field];
    const existing = out.findIndex((r) => r.key === key);
    const value = p.field === 'INCOME' ? incomeRangeShow(p.value) : p.field === 'AGE' ? String(p.value) : p.display.show;
    const row: Row = { key, value, pending: true };
    if (existing >= 0) out[existing] = row;
    else out.push(row);
  }
  return out;
}

function today(lang: Lang): string {
  const locale = lang === 'hi' ? 'hi-IN' : lang === 'ta' ? 'ta-IN' : 'en-IN';
  return new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function ApplicationSlip({ session, lang }: { session: Session; lang: Lang }) {
  const list = rows(session, lang);
  const scheme = session.schemeId ? schemeById(session.schemeId) : null;
  const showDocs = scheme && ['RESULT', 'NAME', 'VILLAGE', 'BANK4', 'SUMMARY', 'SUMMARY_FIX', 'SUBMITTING', 'DONE'].includes(session.state);

  return (
    <article className="slip" aria-label={t(UI.slipTitle, lang)}>
      <header className="slip__head">
        <h2>{t(UI.slipTitle, lang)}</h2>
        <span className="slip__date">{today(lang)}</span>
      </header>

      {list.length === 0 ? (
        <p className="slip__empty">{t(UI.slipEmpty, lang)}</p>
      ) : (
        <dl className="slip__rows">
          {list.map((r) => (
            <div key={`${r.key}-${r.pending ? 'p' : 'c'}-${r.value}`} className={`slip__row${r.pending ? ' slip__row--pending' : ''}`}>
              <dt>{t(FIELD[r.key], lang)}</dt>
              <dd>
                <span className="slip__value">{r.value}</span>
                {r.pending ? (
                  <span className="slip__checking">{t(UI.checking, lang)}</span>
                ) : (
                  <span className="slip__tick" aria-hidden="true">✓</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {showDocs && scheme && (
        <section className="slip__docs">
          <h3>{t(UI.documentsToBring, lang)}</h3>
          <ul>
            {scheme.documents.map((d) => (
              <li key={d.id}>{d.name[lang]}</li>
            ))}
          </ul>
        </section>
      )}

      {session.state === 'DONE' && session.reference && (
        <div className="stamp" role="status">
          <span className="stamp__word">{t(UI.stamped, lang)}</span>
          <span className="stamp__label">{t(UI.receipt, lang)}</span>
          <span className="stamp__number">{session.reference}</span>
        </div>
      )}
    </article>
  );
}
