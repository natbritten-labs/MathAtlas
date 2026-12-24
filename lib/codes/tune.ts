/** A short tune for the disc demos, written for this page: a rising broken chord with soft overtones. */
export const TUNE_RATE = 44100;
const NOTES = [220, 277.18, 329.63, 440, 554.37, 440, 329.63, 277.18];
const NOTE_SECONDS = 0.25;

/** Sample i of the tune, as a 16-bit integer. */
export function tuneSample(i: number): number {
  const t = i / TUNE_RATE;
  const k = Math.floor(t / NOTE_SECONDS);
  const f = NOTES[k % NOTES.length];
  const u = t - k * NOTE_SECONDS;
  const envelope = Math.min(1, u / 0.01) * Math.exp(-3 * u) * Math.min(1, (NOTE_SECONDS - u) / 0.01);
  const w = 2 * Math.PI * f * u;
  return Math.round(15000 * envelope * (Math.sin(w) + 0.4 * Math.sin(2 * w) + 0.15 * Math.sin(3 * w)));
}
