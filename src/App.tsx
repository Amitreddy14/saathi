// Phase 3 test harness: a plain screen to try the real microphone and voices.
// Phase 4 replaces this with the designed interface.
import { useState } from 'react';
import { useConversation } from './voice/useConversation';

export function App() {
  const { snap, controller } = useConversation();
  const [typed, setTyped] = useState('');
  const started = snap.session.state !== 'IDLE';

  return (
    <main className="shell">
      <h1 className="brand">Saathi</h1>
      <p>
        phase: <b>{snap.phase}</b> · state: <b>{snap.session.state}</b> · lang: <b>{snap.session.lang}</b> · mode: <b>{snap.mode}</b>
      </p>
      <p>
        voices: hi {String(snap.voices.hi)} · ta {String(snap.voices.ta)} · en {String(snap.voices.en)}
        {snap.notice ? ` · notice: ${snap.notice}` : ''}
      </p>
      <p className="tagline">Saathi: {snap.saathi?.show ?? '—'}</p>
      <p className="tagline">Heard: {snap.heard ? `${snap.heard.text}${snap.heard.final ? '' : ' …'}` : '—'}</p>
      {!started && <button onClick={() => void controller.start()}>Start</button>}
      {started && <button onClick={() => controller.interrupt()}>Speak now</button>}{' '}
      <button onClick={() => void controller.tap('yes')}>Yes</button>{' '}
      <button onClick={() => void controller.tap('no')}>No</button>{' '}
      <button onClick={() => void controller.tap('resume')}>Resume</button>{' '}
      <button onClick={() => controller.retryVoice()}>Retry mic</button>{' '}
      <button onClick={() => void controller.restart()}>Restart</button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void controller.typeAnswer(typed);
          setTyped('');
        }}
      >
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="type an answer" />
      </form>
      <pre style={{ fontSize: 12, whiteSpace: 'pre-wrap' }}>
        {snap.session.log.slice(-8).map((l) => `${l.turn} ${l.state} ${l.heard ?? ''} (${l.confidence ?? '-'}) → ${l.said.join(' | ')}`).join('\n')}
      </pre>
    </main>
  );
}
