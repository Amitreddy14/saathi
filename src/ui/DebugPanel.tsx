/**
 * Hidden diagnostics, opened by a long press on the Saathi wordmark. Shows what the
 * recognizer heard, its confidence, the state and the voices in use: enough to tune
 * thresholds on a real device. Shows session data only; nothing is sent anywhere.
 */
import type { Lang } from '../flow/types';
import type { Snapshot } from '../voice/controller';

interface Props {
  snap: Snapshot;
  voiceNames: Record<Lang, string | null>;
  onClose: () => void;
}

export function DebugPanel({ snap, voiceNames, onClose }: Props) {
  const s = snap.session;
  return (
    <aside className="debug" aria-label="Diagnostics">
      <header className="debug__head">
        <h2>Diagnostics</h2>
        <button type="button" className="button button--small" onClick={onClose}>
          Close
        </button>
      </header>
      <table className="debug__facts">
        <tbody>
          <tr><th>Phase</th><td>{snap.phase}</td></tr>
          <tr><th>State</th><td>{s.state}{s.pending ? ` (checking ${s.pending.field})` : ''}</td></tr>
          <tr><th>Language</th><td>{s.lang}</td></tr>
          <tr><th>Input</th><td>{snap.mode}</td></tr>
          <tr><th>Notice</th><td>{snap.notice ?? 'none'}</td></tr>
          <tr><th>Hindi voice</th><td>{voiceNames.hi ?? 'none'}</td></tr>
          <tr><th>Tamil voice</th><td>{voiceNames.ta ?? 'none'}</td></tr>
          <tr><th>English voice</th><td>{voiceNames.en ?? 'none'}</td></tr>
          <tr><th>Retries</th><td>{JSON.stringify(s.retries)} misses {s.misses}</td></tr>
        </tbody>
      </table>
      <ol className="debug__log">
        {s.log.slice(-14).map((l) => (
          <li key={l.turn}>
            <b>{l.state}</b> {l.heard !== undefined && <>heard “{l.heard}” ({l.confidence === null ? 'no confidence' : l.confidence?.toFixed(2)}) </>}
            {l.said.length > 0 && <span className="debug__said">said: {l.said.join(' / ')}</span>}
          </li>
        ))}
      </ol>
    </aside>
  );
}
