/** "What comes next" drawn as arrows, and the laws that make such a drawing the counting numbers. */
export interface Arrows {
  /** next[k] is where the arrow from k goes, or null when there is none. */
  next: (number | null)[];
  zero: number;
}
export interface Report {
  /** Every dot has an arrow. */ total: boolean; missing: number[];
  /** No arrow leads to 0. */ fresh: boolean; intoZero: number[];
  /** No two arrows meet. */ separate: boolean; meet: [number, number] | null;
  /** Counting from 0 gets everywhere. */ reached: number[]; unreached: number[];
}
export function inspect({ next, zero }: Arrows): Report {
  const missing = next.flatMap((v, i) => (v === null ? [i] : []));
  const intoZero = next.flatMap((v, i) => (v === zero ? [i] : []));
  let meet: [number, number] | null = null;
  for (let i = 0; i < next.length && !meet; i++) for (let j = i + 1; j < next.length && !meet; j++) if (next[i] !== null && next[i] === next[j]) meet = [i, j];
  const seen = new Set<number>();
  for (let at: number | null = zero; at !== null && !seen.has(at); at = next[at]) seen.add(at);
  const all = next.map((_, i) => i);
  return { total: !missing.length, missing, fresh: !intoZero.length, intoZero, separate: !meet, meet, reached: [...seen], unreached: all.filter((i) => !seen.has(i)) };
}

/** Level 0: next. Level 1: +. Level 2: ×. Level 3: powers. Level 4: towers. Each repeats the one below. */
export interface Ladder { value: bigint | null; /** Decimal digits, when the value itself is too long to write. */ digits: number | null; steps: bigint | null; expand: string }
const [B0, B1] = [BigInt(0), BigInt(1)];
function pow(a: bigint, k: bigint): bigint {
  let r = B1;
  let b = a;
  for (let e = k; e > B0; e /= BigInt(2)) {
    if (e % BigInt(2)) r *= b;
    b *= b;
  }
  return r;
}
const MARKS = ['', '+', '×', '^', '↑↑'];
export function climb(level: number, a: number, b: number): Ladder {
  const [A, B] = [BigInt(a), BigInt(b)];
  const repeat = (n: number, mark: string) => (n <= 0 ? '' : Array.from({ length: Math.min(n, 9) }, () => a).join(` ${mark} `) + (n > 9 ? ` ${mark} …` : ''));
  if (level === 1) return { value: A + B, digits: null, steps: B, expand: `${a}${' + 1'.repeat(Math.min(b, 9))}${b > 9 ? ' + …' : ''}` };
  if (level === 2) return { value: A * B, digits: null, steps: A * B, expand: b ? repeat(b, MARKS[1]) : '0' };
  if (level === 3) return { value: pow(A, B), digits: null, steps: pow(A, B), expand: b ? repeat(b, MARKS[2]) : '1' };
  // A tower of b copies of a.
  let v: bigint | null = B1;
  let digits: number | null = null;
  for (let k = 0; k < b; k++) {
    if (v === null) { digits = null; return { value: null, digits, steps: null, expand: tower(a, b) }; }
    if (Number(v) * Math.log10(Math.max(1, a)) > 3000) { digits = Math.floor(Number(v) * Math.log10(a)) + 1; v = null; } else v = pow(A, v);
  }
  return { value: v, digits, steps: v, expand: tower(a, b) };
}
const tower = (a: number, b: number): string => (b === 0 ? '1' : Array.from({ length: Math.min(b, 6) }, () => a).join('^') + (b > 6 ? '^…' : ''));

export interface Claim { id: string; text: string; holds: (n: number) => boolean; /** The step from n to n + 1, tested by itself. */ step: (n: number) => boolean; base: string; stepText: string; proved: boolean; /** The first case. */ from: number }
const isPrime = (n: number): boolean => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
export const CLAIMS: readonly Claim[] = [
  { id: 'odd', text: 'The first n odd numbers add up to n²', holds: (n) => { let s = 0; for (let k = 0; k < n; k++) s += 2 * k + 1; return s === n * n; }, step: (n) => n * n + 2 * n + 1 === (n + 1) ** 2, base: 'No odd numbers at all add up to 0 = 0².', stepText: 'If the first n make n², the next one is 2n + 1, and n² + 2n + 1 = (n + 1)².', proved: true, from: 0 },
  { id: 'euler', text: 'n² + n + 41 is a prime', holds: (n) => isPrime(n * n + n + 41), step: (n) => !isPrime(n * n + n + 41) || isPrime((n + 1) ** 2 + n + 42), base: '0 + 0 + 41 = 41 is a prime.', stepText: 'Nobody can give a reason why the next one should follow, and there is none. The first failure is at n = 40, where 40² + 40 + 41 = 41².', proved: false, from: 0 },
  { id: 'shift', text: 'n = n + 1', holds: () => false, step: () => true, base: '0 = 1 is false.', stepText: 'If n = n + 1, add 1 to both sides: n + 1 = n + 2. So the step is sound, though no single case is true.', proved: false, from: 0 },
  { id: 'regions', text: 'n points on a circle, all joined, cut it into 2ⁿ⁻¹ regions', holds: (n) => 1 + (n * (n - 1)) / 2 + (n * (n - 1) * (n - 2) * (n - 3)) / 24 === 2 ** (n - 1), step: (n) => { const r = (m: number) => 1 + (m * (m - 1)) / 2 + (m * (m - 1) * (m - 2) * (m - 3)) / 24; return r(n) !== 2 ** (n - 1) || r(n + 1) === 2 ** n; }, base: 'One point makes no cut, so there is 1 region, and 2⁰ = 1.', stepText: 'Five cases agree, and still there is no step. Six points in general position make 31 regions, not 32.', proved: false, from: 1 },
];
