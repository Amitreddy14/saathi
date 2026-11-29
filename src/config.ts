/**
 * Optional build-time settings (see .env.example). Every value has a safe default,
 * so the app starts with no .env file and no keys.
 */
function num(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

const env: Record<string, unknown> = (import.meta as { env?: Record<string, unknown> }).env ?? {};

export const CONFIG = {
  submitDelayMs: num(env.VITE_SUBMIT_DELAY_MS, 800, 0, 10000),
  silenceMs: num(env.VITE_SILENCE_TIMEOUT_S, 6, 2, 20) * 1000,
  maxTurnMs: 15000,
} as const;
