import { initialSession, type Session } from '../flow/machine';
import type { Lang } from '../flow/types';
import { ApplicationSlip } from './ApplicationSlip';
import { HANDOFF_REASON, UI, t } from './strings';

/** A sample slip on the welcome screen: shows what happens before anyone speaks. */
function demoSession(): Session {
  return {
    ...initialSession(),
    state: 'INCOME',
    lang: 'hi',
    need: 'pension',
    applicant: { relation: 'father', gender: 'male', age: 76, stateCode: 'UP', land: false },
    pending: { field: 'INCOME', value: 'lt50k', display: { speak: '', show: '' } },
  };
}

export function Welcome({ onStart, disabled }: { onStart: () => void; disabled: boolean }) {
  return (
    <section className="welcome">
      <div className="welcome__text">
        <h1 className="welcome__greeting">
          <span lang="hi">बोलिए।</span>
          <span lang="ta">பேசுங்கள்.</span>
          <span lang="en">Just speak.</span>
        </h1>
        <p className="welcome__lead">{UI.welcomeLead.en}</p>
        <p className="welcome__lead welcome__lead--second" lang="hi">{UI.welcomeLead.hi}</p>
        <button type="button" className="button button--primary welcome__start" onClick={onStart} disabled={disabled}>
          <span lang="hi">{UI.start.hi}</span>
          <span className="welcome__start-en">{UI.start.en}</span>
        </button>
        <p className="welcome__small">{UI.welcomeSmall.en}</p>
      </div>
      <figure className="welcome__demo" aria-hidden="true">
        <ApplicationSlip session={demoSession()} lang="hi" />
        <figcaption className="welcome__caption">{UI.demoCaption.en}</figcaption>
      </figure>
    </section>
  );
}

export function Handoff({ session, lang, onRestart }: { session: Session; lang: Lang; onRestart: () => void }) {
  return (
    <section className="handoff" role="status">
      <h2>{t(UI.handoffTitle, lang)}</h2>
      {session.handoffReason && <p className="handoff__reason">{t(HANDOFF_REASON[session.handoffReason], lang)}</p>}
      <p>{t(UI.handoffBody, lang)}</p>
      <button type="button" className="button" onClick={onRestart}>
        {t(UI.startAgain, lang)}
      </button>
    </section>
  );
}

export function Ended({ lang, onRestart }: { lang: Lang; onRestart: () => void }) {
  return (
    <section className="handoff handoff--calm" role="status">
      <h2>{t(UI.endTitle, lang)}</h2>
      <p>{t(UI.endBody, lang)}</p>
      <button type="button" className="button" onClick={onRestart}>
        {t(UI.startAgain, lang)}
      </button>
    </section>
  );
}
