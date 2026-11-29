import type { Phase, InputMode } from '../voice/controller';

interface Props {
  phase: Phase;
  mode: InputMode;
  label: string;
  onPress: () => void;
}

function MicIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect x="17" y="6" width="14" height="24" rx="7" />
      <path d="M11 22a13 13 0 0 0 26 0" fill="none" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M24 35v7" fill="none" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M8 19h8l10-8v26l-10-8H8z" />
      <path d="M32 17a10 10 0 0 1 0 14M36.5 12a16 16 0 0 1 0 24" fill="none" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect x="14" y="10" width="7" height="28" rx="2" />
      <rect x="27" y="10" width="7" height="28" rx="2" />
    </svg>
  );
}

/**
 * The one big control. Its colour says who is talking: indigo when Saathi speaks,
 * marigold when Saathi is listening.
 */
export function MicButton({ phase, mode, label, onPress }: Props) {
  const look = mode === 'tap' && phase !== 'speaking' ? 'tap' : phase;
  return (
    <button
      type="button"
      className={`mic mic--${look}`}
      onClick={onPress}
      disabled={phase === 'finished' || phase === 'thinking'}
      aria-label={label}
    >
      <span className="mic__ring" aria-hidden="true" />
      {phase === 'speaking' ? <SpeakerIcon /> : phase === 'paused' ? <PauseIcon /> : <MicIcon />}
    </button>
  );
}
