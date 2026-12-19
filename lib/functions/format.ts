/** Number text for the Functions demos: short, with real minus signs and never NaN or Infinity. */

const SUP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
};

/** An integer as superscript digits. */
export const superscript = (n: number) => String(n).replace(/[-\d]/g, (d) => SUP[d]);

/** About `digits` significant figures: 0.3333, 12.5, −4, 1.2 × 10⁹; "no value" when undefined. */
export function show(v: number, digits = 4): string {
  if (!Number.isFinite(v)) return 'no value';
  const r = Number(v.toPrecision(digits));
  if (r === 0) return '0';
  const a = Math.abs(r);
  if (a >= 1e7 || a < 1e-4) {
    const [m, e] = r.toExponential().split('e');
    const power = `10${superscript(Number(e))}`;
    const text = Math.abs(Number(m)) === 1 ? power : `${m.replace('-', '')} × ${power}`;
    return r < 0 ? `−${text}` : text;
  }
  const text = a >= 10_000 ? a.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(a);
  return r < 0 ? `−${text}` : text;
}

/** A fixed number of decimals with a real minus sign; −0.00 prints as 0.00. */
export function fixed(v: number, decimals = 2): string {
  if (!Number.isFinite(v)) return 'no value';
  const s = v.toFixed(decimals);
  return Number(s) === 0 ? (0).toFixed(decimals) : s.replace('-', '−');
}

/** " + 3", " − 2.5" or "" for zero: the tail of a formula. */
export function plus(v: number, digits = 4): string {
  const s = show(v, digits);
  return s === '0' ? '' : s.startsWith('−') ? ` − ${s.slice(1)}` : ` + ${s}`;
}

/** A coefficient in front of `unit`: 1 → "x", −1 → "−x", 2.5 → "2.5x", 0 → "0". */
export function times(v: number, unit: string, digits = 4): string {
  const s = show(v, digits);
  if (s === '0') return '0';
  if (s === '1') return unit;
  if (s === '−1') return `−${unit}`;
  return `${s}${unit}`;
}

/** y = mx + c, tidied: "2x − 3", "−x", "5". */
export function lineText(m: number, c: number, x = 'x', digits = 4): string {
  const head = times(m, x, digits);
  if (head === '0') return show(c, digits);
  return head + plus(c, digits);
}

/** a₀ + a₁x + …, given lowest power first and printed highest first. */
export function polyText(coefs: readonly number[], digits = 4, x = 'x'): string {
  let out = '';
  for (let k = coefs.length - 1; k >= 0; k--) {
    const s = show(coefs[k], digits);
    if (s === '0') continue;
    const unit = k === 0 ? '' : k === 1 ? x : `${x}${superscript(k)}`;
    const negative = s.startsWith('−');
    const size = negative ? s.slice(1) : s;
    const term = size === '1' && unit ? unit : `${size}${unit}`;
    out += out ? ` ${negative ? '−' : '+'} ${term}` : `${negative ? '−' : ''}${term}`;
  }
  return out || '0';
}
