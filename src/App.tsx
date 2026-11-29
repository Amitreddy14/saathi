import { useEffect, useRef, useState } from 'react';
import type { StateId } from './flow/machine';
import { STAGE_OF } from './flow/machine';
import { LANGS, type Lang } from './flow/types';
import { ApplicationSlip } from './ui/ApplicationSlip';
import { DebugPanel } from './ui/DebugPanel';
import { MicButton } from './ui/MicButton';
import { Ended, Handoff, Welcome } from './ui/Screens';
import { LANGUAGE_NAME, NOTICE, STAGES, STATUS, UI, t } from './ui/strings';
import { useConversation } from './voice/useConversation';

const YES_NO_STATES: ReadonlySet<StateId> = new Set<StateId>(['WIDOW', 'LAND', 'RESULT', 'SUMMARY']);
const TERMINAL: ReadonlySet<StateId> = new Set<StateId>(['DONE', 'FALLBACK', 'END']);

export function App() {
  const { snap, controller } = useConversation();
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const [debugOpen, setDebugOpen] = useState(() => new URLSearchParams(window.location.search).has('debug'));
  const [starting, setStarting] = useState(false);
  const pressTimer = useRef<number | null>(null);

  const s = snap.session;
  const lang: Lang = s.state === 'IDLE' || s.state === 'LANG' ? 'hi' : s.lang;
  const started = s.state !== 'IDLE';
  const terminal = TERMINAL.has(s.state);
  const stage = STAGE_OF[s.state];
  const showYesNo = !terminal && (s.pending !== null || YES_NO_STATES.has(s.state));
  const showTyping = !terminal && s.state !== 'LANG' && (snap.mode === 'tap' || typing);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.altKey && e.key.toLowerCase() === 'd') setDebugOpen((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const startPress = (): void => {
    pressTimer.current = window.setTimeout(() => setDebugOpen((v) => !v), 700);
  };
  const endPress = (): void => {
    if (pressTimer.current !== null) window.clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };

  const onStart = async (): Promise<void> => {
    setStarting(true);
    try {
      await controller.start();
    } finally {
      setStarting(false);
    }
  };

  const onMic = (): void => {
    if (snap.mode === 'tap') {
      controller.retryVoice();
      return;
    }
    switch (snap.phase) {
      case 'speaking':
      case 'idle':
        controller.interrupt();
        break;
      case 'listening':
        controller.stop();
        break;
      case 'paused':
        void controller.tap('resume');
        break;
      default:
        break;
    }
  };

  const status = snap.mode === 'tap' && snap.phase === 'idle' ? STATUS.tapMode : STATUS[snap.phase];

  return (
    <div className="app">
      <header className="topbar">
        <span
          className="wordmark"
          onPointerDown={startPress}
          onPointerUp={endPress}
          onPointerLeave={endPress}
          title="Saathi"
        >
          <span lang="hi">साथी</span>
          <span className="wordmark__latin">Saathi</span>
        </span>
        {started && !terminal && (
          <nav className="langs" aria-label={t(UI.chooseLanguage, lang)}>
            {LANGS.map((l) => (
              <button
                key={l}
                type="button"
                lang={l}
                className={`langs__btn${s.lang === l && s.state !== 'LANG' ? ' langs__btn--on' : ''}`}
                aria-pressed={s.lang === l && s.state !== 'LANG'}
                onClick={() => void controller.tapLanguage(l)}
              >
                {LANGUAGE_NAME[l]}
              </button>
            ))}
          </nav>
        )}
      </header>

      {!started ? (
        <Welcome onStart={() => void onStart()} disabled={starting} />
      ) : (
        <main className="stage">
          <section className="talk" aria-label="Conversation">
            {stage > 0 && (
              <ol className="progress" aria-label="Progress">
                {STAGES.map((label, i) => (
                  <li key={i} className={i + 1 < stage ? 'progress__done' : i + 1 === stage ? 'progress__now' : ''} aria-current={i + 1 === stage ? 'step' : undefined}>
                    <span className="progress__bar" />
                    <span className="progress__label">{t(label, lang)}</span>
                  </li>
                ))}
              </ol>
            )}

            {snap.notice && (
              <p className={`notice${snap.notice === 'no-voice-for-language' ? ' notice--soft' : ''}`} role="alert">
                {t(NOTICE[snap.notice], lang)}
              </p>
            )}

            {s.state !== 'FALLBACK' && s.state !== 'END' && (
              <p className="saathi-line" aria-live="polite" lang={snap.saathi?.lang ?? lang}>
                {snap.saathi?.show ?? ''}
              </p>
            )}

            {snap.heard && !terminal && (
              <p className={`heard${snap.heard.final ? '' : ' heard--live'}`} aria-live="polite">
                <span className="heard__label">{t(UI.youSaid, lang)}</span>
                <span className="heard__text">{snap.heard.text}</span>
              </p>
            )}

            {s.state === 'LANG' && (
              <div className="choices" role="group" aria-label={UI.chooseLanguage.en}>
                {LANGS.map((l) => (
                  <button key={l} type="button" lang={l} className="button button--choice" onClick={() => void controller.tapLanguage(l)}>
                    {LANGUAGE_NAME[l]}
                  </button>
                ))}
              </div>
            )}

            {s.state === 'FALLBACK' && <Handoff session={s} lang={lang} onRestart={() => void controller.restart()} />}
            {s.state === 'END' && <Ended lang={lang} onRestart={() => void controller.restart()} />}

            {!terminal && (
              <div className="controls">
                <MicButton phase={snap.phase} mode={snap.mode} label={snap.mode === 'tap' ? t(UI.retryMic, lang) : t(status, lang)} onPress={onMic} />
                <p className="status" aria-live="polite">{t(status, lang)}</p>

                {showYesNo && (
                  <div className="choices">
                    <button type="button" className="button button--yes" onClick={() => void controller.tap('yes')}>
                      {t(UI.yes, lang)}
                    </button>
                    <button type="button" className="button button--no" onClick={() => void controller.tap('no')}>
                      {t(UI.no, lang)}
                    </button>
                  </div>
                )}

                {showTyping ? (
                  <form
                    className="typebox"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void controller.typeAnswer(typed);
                      setTyped('');
                    }}
                  >
                    <label className="visually-hidden" htmlFor="typed">{t(UI.typeInstead, lang)}</label>
                    <input id="typed" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t(UI.typeInstead, lang)} autoComplete="off" maxLength={200} />
                    <button type="submit" className="button">{t(UI.send, lang)}</button>
                  </form>
                ) : (
                  s.state !== 'LANG' && (
                    <button type="button" className="linkish" onClick={() => setTyping(true)}>
                      {t(UI.typeInstead, lang)}
                    </button>
                  )
                )}

                {s.state !== 'LANG' && (
                  <div className="secondary">
                    <button type="button" className="linkish" onClick={() => void controller.tap('back')}>{t(UI.back, lang)}</button>
                    <button type="button" className="linkish" onClick={() => void controller.tap('repeat')}>{t(UI.repeat, lang)}</button>
                    <button type="button" className="linkish" onClick={() => void controller.tap('help')}>{t(UI.help, lang)}</button>
                    <button type="button" className="linkish linkish--human" onClick={() => void controller.tap('human')}>{t(UI.human, lang)}</button>
                  </div>
                )}
              </div>
            )}

            {s.state === 'DONE' && (
              <button type="button" className="button button--primary again" onClick={() => void controller.restart()}>
                {t(UI.startAgain, lang)}
              </button>
            )}
          </section>

          <aside className="paper">
            <ApplicationSlip session={s} lang={lang} />
          </aside>
        </main>
      )}

      {debugOpen && <DebugPanel snap={snap} voiceNames={controller.voiceNames()} onClose={() => setDebugOpen(false)} />}
    </div>
  );
}
