/** Text formatting shared by the Skolem Problem demos. */

const SUB = '₀₁₂₃₄₅₆₇₈₉';

export const sub = (n: number): string =>
  String(n)
    .split('')
    .map((d) => SUB[Number(d)])
    .join('');

/** "u(n+3) = 2u(n+2) − 4u(n+1) + 4u(n)" for coefficients a₁…a_k. */
export function formatRecurrence(coeffs: readonly (number | bigint)[], name = 'u'): string {
  const k = coeffs.length;
  const shift = (j: number) => (j === 0 ? 'n' : `n+${j}`);
  const parts: string[] = [];
  coeffs.forEach((c0, i) => {
    const c = Number(c0);
    if (c === 0) return;
    const mag = Math.abs(c);
    const term = `${mag === 1 ? '' : mag}${name}(${shift(k - 1 - i)})`;
    if (!parts.length) parts.push(c < 0 ? `−${term}` : term);
    else parts.push(c < 0 ? `− ${term}` : `+ ${term}`);
  });
  return `${name}(${shift(k)}) = ${parts.length ? parts.join(' ') : '0'}`;
}

/** Starting values as "u(0) = 0, u(1) = 0, u(2) = 1". */
export function formatInit(init: readonly (number | bigint)[], name = 'u'): string {
  return init.map((v, i) => `${name}(${i}) = ${String(v).replace('-', '−')}`).join(', ');
}

/** A float in plain or scientific form, with a proper minus sign. */
export function num(x: number, digits = 3): string {
  if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '–';
  const a = Math.abs(x);
  let s: string;
  if (a !== 0 && (a >= 1e6 || a < 1e-3)) {
    const e = Math.floor(Math.log10(a));
    const m = x / 10 ** e;
    s = `${m.toFixed(digits - 1)} × 10${sup(e)}`;
  } else s = Number(x.toFixed(digits)).toString();
  return s.replace(/^-/, '−');
}

export const sup = (n: number): string =>
  String(n)
    .split('')
    .map((d) => (d === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]))
    .join('');

/** 10^e for display, e.g. "10⁶", or the plain number when small. */
export function tenTo(e: number): string {
  if (e <= 4) return Math.round(10 ** e).toLocaleString('en-US');
  return `10${sup(Math.round(e))}`;
}

export const grouped = (n: number): string => Math.round(n).toLocaleString('en-US');

export const plural = (n: number, word: string, many = `${word}s`): string => `${n.toLocaleString('en-US')} ${n === 1 ? word : many}`;
