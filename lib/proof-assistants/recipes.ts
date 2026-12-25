/** Functions on numbers given by two lines: what to do at 0, and how to get from one number to the next. */
export interface Part {
  text: string;
  says: string;
  /** Computes with m, the smaller number k and the answer for it, ih. */
  f: (m: number, k: number, ih: number) => number;
}
export const STARTS: readonly Part[] = [
  { text: '0', says: 'Start with 0', f: () => 0 },
  { text: '1', says: 'Start with 1', f: () => 1 },
  { text: 'm', says: 'Start with m', f: (m) => m },
];
export const STEPS: readonly Part[] = [
  { text: 'Nat.succ ih', says: 'one more', f: (_, __, ih) => ih + 1 },
  { text: 'ih + m', says: 'add m', f: (m, _, ih) => ih + m },
  { text: 'ih * m', says: 'multiply by m', f: (m, _, ih) => ih * m },
  { text: 'ih + ih', says: 'double it', f: (_, __, ih) => ih + ih },
  { text: 'ih + k', says: 'add the step number', f: (_, k, ih) => ih + k },
  { text: 'ih * Nat.succ k', says: 'multiply by the step number plus one', f: (_, k, ih) => ih * (k + 1) },
  { text: 'k', says: 'forget it, answer with the step number', f: (_, k) => k },
  { text: 'ih', says: 'leave it as it is', f: (_, __, ih) => ih },
];
export const recipe = (start: Part, step: Part, m: number, n: number): number => {
  let v = start.f(m, 0, 0);
  for (let k = 0; k < n; k++) v = step.f(m, k, v);
  return v;
};
export const sourceOf = (start: Part, step: Part, name = 'mine'): string => `def ${name} (m n : Nat) : Nat := match n with\n  | zero => ${start.text}\n  | succ k ih => ${step.text}`;
const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1));
const KNOWN: readonly { name: string; f: (m: number, n: number) => number }[] = [
  { name: 'addition, m + n', f: (m, n) => m + n },
  { name: 'multiplication, m · n', f: (m, n) => m * n },
  { name: 'powers, mⁿ', f: (m, n) => m ** n },
  { name: 'factorials, n!', f: (_, n) => factorial(n) },
  { name: 'powers of 2, 2ⁿ', f: (_, n) => 2 ** n },
  { name: 'doubling m again and again, m · 2ⁿ', f: (m, n) => m * 2 ** n },
  { name: 'm · n!', f: (m, n) => m * factorial(n) },
  { name: 'm · mⁿ', f: (m, n) => m ** (n + 1) },
  { name: 'm · (n + 1)', f: (m, n) => m * (n + 1) },
  { name: 'm · n + 1', f: (m, n) => m * n + 1 },
  { name: 'the triangular numbers, 0 + 1 + … + (n − 1)', f: (_, n) => (n * (n - 1)) / 2 },
  { name: 'one more than a triangular number', f: (_, n) => 1 + (n * (n - 1)) / 2 },
  { name: 'm plus a triangular number', f: (m, n) => m + (n * (n - 1)) / 2 },
  { name: 'n itself', f: (_, n) => n },
  { name: 'n + 1', f: (_, n) => n + 1 },
  { name: 'the number before n, with 0 before 0', f: (_, n) => Math.max(0, n - 1) },
  { name: '1 at 0, and otherwise the number before n', f: (_, n) => (n ? n - 1 : 1) },
  { name: 'm at 0, and otherwise the number before n', f: (m, n) => (n ? n - 1 : m) },
  { name: 'always 0', f: () => 0 },
  { name: 'always 1', f: () => 1 },
  { name: 'm, whatever n is', f: (m) => m },
];
/** The usual name of a function, judged by its values up to 6. The formulas are proved nowhere here. */
export const nameOf = (start: Part, step: Part): string =>
  KNOWN.find((k) => [0, 1, 2, 3, 4, 5, 6].every((m) => [0, 1, 2, 3, 4, 5, 6].every((n) => k.f(m, n) === recipe(start, step, m, n))))?.name ?? 'a function without a common name';
