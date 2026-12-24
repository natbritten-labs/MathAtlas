/**
 * Check-digit schemes, and an exhaustive test of which slips each one notices. Everything works on
 * strings of digits with the check digit last (IBANs are letters and digits with the checks third
 * and fourth). All sample numbers are published specimens or made up.
 */

export type SchemeId = 'isbn10' | 'isbn13' | 'luhn' | 'damm' | 'iban';

export interface Scheme {
  id: SchemeId;
  name: string;
  where: string;
  sample: string;
  /** Characters allowed at position i. */
  alphabet: (i: number, length: number) => string;
  /** Plain statement of the rule. */
  rule: string;
  valid: (s: string) => boolean;
  /** One number per character showing what it adds, and the remainder that must come out. */
  working: (s: string) => { terms: number[]; total: number; modulus: number; remainder: number; target: number } | null;
  lengthOk: (n: number) => boolean;
}

const DIGITS = '0123456789';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Weighted sum schemes share one implementation. X counts ten. */
const value = (c: string) => (c === 'X' ? 10 : Number(c));

const luhnTerm = (d: number, fromRight: number) => (fromRight % 2 === 1 ? (d > 4 ? 2 * d - 9 : 2 * d) : d);

/** The quasigroup from Damm's 2004 thesis, as widely published. Row = running value, column = next digit. */
const DAMM = [
  '0317598642', '7092154863', '4206871359', '1750983426', '6123045978',
  '3674209581', '5869720134', '8945362017', '9438617205', '2581436790',
];

function weighted(weight: (i: number, n: number) => number, modulus: number, term = (d: number, w: number) => d * w) {
  return (s: string) => {
    const terms = Array.from(s, (c, i) => term(value(c), weight(i, s.length)));
    const total = terms.reduce((a, b) => a + b, 0);
    return { terms, total, modulus, remainder: total % modulus, target: 0 };
  };
}

const passes = (w: ReturnType<Scheme['working']>) => w !== null && w.remainder === w.target;

const isbn10 = weighted((i) => 10 - i, 11);
const isbn13 = weighted((i) => (i % 2 ? 3 : 1), 10);
const luhn = weighted((i, n) => n - 1 - i, 10, luhnTerm);

/** Remainder of an IBAN on division by 97, after moving the first four characters to the end and turning letters into 10 … 35. */
export function ibanRemainder(s: string): number {
  let r = 0;
  for (const c of s.slice(4) + s.slice(0, 4)) {
    const v = parseInt(c, 36);
    r = (r * (v > 9 ? 100 : 10) + v) % 97;
  }
  return r;
}

export const SCHEMES: readonly Scheme[] = [
  {
    id: 'isbn10', name: 'ISBN-10', where: 'books published before 2007',
    // The number used in most worked examples of the check.
    sample: '0306406152',
    alphabet: (i, n) => (i === n - 1 ? `${DIGITS}X` : DIGITS),
    rule: 'Multiply the digits by 10, 9, 8, … 1. The total must divide by 11. An X in last place counts ten.',
    valid: (s) => passes(isbn10(s)), working: isbn10, lengthOk: (n) => n === 10,
  },
  {
    id: 'isbn13', name: 'ISBN-13', where: 'books today, and every EAN-13 grocery barcode',
    sample: '9780306406157',
    alphabet: () => DIGITS,
    rule: 'Multiply the digits by 1, 3, 1, 3, … The total must divide by 10.',
    valid: (s) => passes(isbn13(s)), working: isbn13, lengthOk: (n) => n === 13,
  },
  {
    id: 'luhn', name: 'Luhn', where: 'payment cards and many account numbers',
    // Made up: the example worked through in descriptions of the algorithm, not a card number.
    sample: '79927398713',
    alphabet: () => DIGITS,
    rule: 'From the end, double every second digit, taking 9 off any result above 9. The total must divide by 10.',
    valid: (s) => passes(luhn(s)), working: luhn, lengthOk: (n) => n >= 2 && n <= 19,
  },
  {
    id: 'damm', name: 'Damm', where: 'a 2004 scheme built to catch every swap',
    sample: '5724',
    alphabet: () => DIGITS,
    rule: 'Walk through a 10 × 10 table: the running value picks the row, the next digit picks the column. The walk must end on 0.',
    valid: (s) => Array.from(s).reduce((r, c) => Number(DAMM[r][Number(c)]), 0) === 0,
    working: (s) => {
      let r = 0;
      const terms = Array.from(s, (c) => (r = Number(DAMM[r][Number(c)])));
      return { terms, total: r, modulus: 10, remainder: r, target: 0 };
    },
    lengthOk: (n) => n >= 2 && n <= 19,
  },
  {
    id: 'iban', name: 'IBAN', where: 'international bank account numbers',
    // Specimen from the SWIFT IBAN Registry for the United Kingdom.
    sample: 'GB29NWBK60161331926819',
    alphabet: (i) => (i < 2 ? LETTERS : i < 4 ? DIGITS : LETTERS + DIGITS),
    rule: 'Move the first four characters to the end, write A as 10, B as 11, … Z as 35. The long number must leave 1 on division by 97.',
    valid: (s) => ibanRemainder(s) === 1,
    working: () => null,
    lengthOk: (n) => n >= 15 && n <= 34,
  },
];

export const schemeOf = (id: SchemeId): Scheme => SCHEMES.find((s) => s.id === id)!;

/** What is wrong with the typed text for this scheme, or null when it can be checked. */
export function inputProblem(scheme: Scheme, s: string): string | null {
  if (!scheme.lengthOk(s.length)) return `${scheme.name} numbers have ${{ isbn10: '10', isbn13: '13', luhn: '2 to 19', damm: '2 to 19', iban: '15 to 34' }[scheme.id]} characters; this has ${s.length}`;
  for (let i = 0; i < s.length; i++) if (!scheme.alphabet(i, s.length).includes(s[i])) return `“${s[i]}” cannot stand in place ${i + 1}`;
  return null;
}

/** Fix the check digits so the number becomes valid, or null when no digit works (ISBN-10 always has one, thanks to X). */
export function repairCheck(scheme: Scheme, s: string): string | null {
  if (scheme.id === 'iban') {
    const blank = `${s.slice(0, 2)}00${s.slice(4)}`;
    return s.slice(0, 2) + String(98 - ibanRemainder(blank)).padStart(2, '0') + s.slice(4);
  }
  for (const c of scheme.alphabet(s.length - 1, s.length)) if (scheme.valid(s.slice(0, -1) + c)) return s.slice(0, -1) + c;
  return null;
}

export interface SlipReport {
  /** For each place, the replacement characters that would go unnoticed. */
  missedChanges: string[];
  changes: number;
  missedChangeCount: number;
  /** For each adjacent pair, whether swapping it goes unnoticed; null when the two are equal or the swap is not writable. */
  swaps: ('caught' | 'missed' | null)[];
  swapCount: number;
  missedSwapCount: number;
}

/** Try every single-character slip and every swap of neighbours on one valid number. */
export function trySlips(scheme: Scheme, s: string): SlipReport {
  let changes = 0;
  const missedChanges = Array.from(s, (was, i) => {
    let missed = '';
    for (const c of scheme.alphabet(i, s.length)) {
      if (c === was) continue;
      changes++;
      if (scheme.valid(s.slice(0, i) + c + s.slice(i + 1))) missed += c;
    }
    return missed;
  });
  const swaps = Array.from({ length: s.length - 1 }, (_, i) => {
    const t = s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2);
    if (s[i] === s[i + 1] || !scheme.alphabet(i, s.length).includes(s[i + 1]) || !scheme.alphabet(i + 1, s.length).includes(s[i])) return null;
    return scheme.valid(t) ? ('missed' as const) : ('caught' as const);
  });
  return {
    missedChanges, changes, missedChangeCount: missedChanges.reduce((n, m) => n + m.length, 0),
    swaps, swapCount: swaps.filter(Boolean).length, missedSwapCount: swaps.filter((x) => x === 'missed').length,
  };
}

/** How a weighted-sum scheme of your own fares: the share of all digit changes and neighbour swaps it catches. */
export function rateWeights(weights: readonly number[], modulus: number): { changes: number; swaps: number; badPlaces: number[]; badPairs: number[] } {
  const badPlaces: number[] = [];
  const badPairs: number[] = [];
  let caught = 0;
  let caughtSwaps = 0;
  // Changing digit a to b alters the sum by w(b − a); swapping neighbours a, b by (w₁ − w₂)(b − a).
  weights.forEach((w, i) => {
    let here = 0;
    for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) if (a !== b && (w * (b - a)) % modulus !== 0) here++;
    caught += here;
    if (here < 90) badPlaces.push(i);
    if (i === 0) return;
    let pair = 0;
    for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) if (a !== b && ((weights[i - 1] - w) * (b - a)) % modulus !== 0) pair++;
    caughtSwaps += pair;
    if (pair < 90) badPairs.push(i - 1);
  });
  return { changes: caught / (90 * weights.length), swaps: caughtSwaps / (90 * (weights.length - 1)), badPlaces, badPairs };
}

/** A made-up valid number. IBANs copy the British shape: country, checks, four letters, fourteen digits. */
export function randomValid(scheme: Scheme, rng: () => number): string {
  const pick = (from: string) => from[Math.floor(rng() * from.length)];
  const many = (n: number, from: string) => Array.from({ length: n }, () => pick(from)).join('');
  const raw = scheme.id === 'iban' ? `GB00${many(4, LETTERS)}${many(14, DIGITS)}` : scheme.id === 'isbn13' ? `978${many(10, DIGITS)}` : many(scheme.id === 'isbn10' ? 10 : scheme.id === 'damm' ? 6 : 8, DIGITS);
  return repairCheck(scheme, raw)!;
}
