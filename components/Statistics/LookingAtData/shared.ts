/** Small formatting helpers shared by the Looking at Data demos. */

/** A decimal with a real minus sign and a fixed number of places; −0 prints as 0. */
export function fixed(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '–';
  const text = Math.abs(v).toFixed(digits);
  return v < 0 && Number(text) !== 0 ? `−${text}` : text;
}

/** 1228 → "1,228". */
export function count(v: number): string {
  return Math.round(v).toLocaleString('en-US');
}

/** A value on a logarithmic slider running from 0 to 100. */
export function fromLogSlider(t: number, lo: number, hi: number): number {
  return lo * Math.pow(hi / lo, t / 100);
}

/** The slider position (0 to 100) of a value on a logarithmic slider. */
export function toLogSlider(v: number, lo: number, hi: number): number {
  return Math.min(100, Math.max(0, (100 * Math.log(v / lo)) / Math.log(hi / lo)));
}

/** Round tick values covering [lo, hi], about `target` of them. */
export function niceTicks(lo: number, hi: number, target = 6): number[] {
  const raw = (hi - lo) / target;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step - 1e-9) * step; t <= hi + 1e-9; t += step) ticks.push(Math.round(t / step) * step);
  return ticks;
}
