/**
 * String matching: the naive algorithm, Knuth–Morris–Pratt, Rabin–Karp and Boyer–Moore–Horspool.
 * Each counts its character comparisons (Rabin–Karp also its hash checks and false alarms) and can
 * record the alignments it tries, so a demo can replay them. Strings are handled as arrays of code
 * points, so accented letters count as one character.
 */

interface Attempt {
  /** Where the pattern's first character sits in the text. */
  shift: number;
  /** Characters compared at this shift, in the order compared (pattern indices). */
  compared: number[];
  /** Whether the whole pattern matched here. */
  match: boolean;
  /** Rabin–Karp only: did the window's hash equal the pattern's? */
  hashHit?: boolean;
}

export interface MatchRun {
  matches: number[];
  comparisons: number;
  attempts: Attempt[];
  /** Attempts beyond this many are counted but not kept. */
  truncated: boolean;
}

const chars = (s: string) => Array.from(s);
const MAX_ATTEMPTS = 5000;

function recorder(record: boolean) {
  const run: MatchRun = { matches: [], comparisons: 0, attempts: [], truncated: false };
  const keep = (a: Attempt) => {
    if (!record) return;
    if (run.attempts.length < MAX_ATTEMPTS) run.attempts.push(a);
    else run.truncated = true;
  };
  return { run, keep };
}

/** Try every shift, comparing left to right until a mismatch. */
export function naiveSearch(text: string, pattern: string, record = false): MatchRun {
  const T = chars(text);
  const P = chars(pattern);
  const { run, keep } = recorder(record);
  if (!P.length) return run;
  for (let s = 0; s + P.length <= T.length; s++) {
    const compared: number[] = [];
    let j = 0;
    while (j < P.length) {
      run.comparisons++;
      compared.push(j);
      if (T[s + j] !== P[j]) break;
      j++;
    }
    const match = j === P.length;
    if (match) run.matches.push(s);
    keep({ shift: s, compared, match });
  }
  return run;
}

/**
 * The KMP failure function: fail[j] is the length of the longest proper prefix of P[0..j] that is
 * also a suffix of it. After matching j characters and then failing, the pattern can slide so that
 * fail[j − 1] characters stay matched.
 */
export function failureFunction(pattern: string): number[] {
  const P = chars(pattern);
  const fail = new Array<number>(P.length).fill(0);
  let k = 0;
  for (let j = 1; j < P.length; j++) {
    while (k > 0 && P[j] !== P[k]) k = fail[k - 1];
    if (P[j] === P[k]) k++;
    fail[j] = k;
  }
  return fail;
}

/** Knuth–Morris–Pratt: never moves backwards in the text, so at most 2·|text| comparisons. */
export function kmpSearch(text: string, pattern: string, record = false): MatchRun {
  const T = chars(text);
  const P = chars(pattern);
  const { run, keep } = recorder(record);
  if (!P.length) return run;
  const fail = failureFunction(pattern);
  let j = 0;
  let compared: number[] = [];
  for (let i = 0; i < T.length; i++) {
    for (;;) {
      run.comparisons++;
      compared.push(j);
      if (T[i] === P[j]) break;
      if (j === 0) break;
      // Mismatch after j matches: record this alignment and slide the pattern.
      keep({ shift: i - j, compared, match: false });
      j = fail[j - 1];
      compared = [];
    }
    if (T[i] === P[j]) {
      j++;
      if (j === P.length) {
        run.matches.push(i - P.length + 1);
        keep({ shift: i - P.length + 1, compared, match: true });
        j = fail[j - 1];
        compared = [];
      }
    } else {
      keep({ shift: i, compared, match: false });
      compared = [];
    }
  }
  return run;
}

export interface RabinKarpRun extends MatchRun {
  /** Windows whose hash matched the pattern's but whose text did not. */
  spurious: number;
  hashChecks: number;
}

/**
 * Rabin–Karp: compare a rolling hash of each window with the pattern's hash (base `base`, modulo
 * `modulus`, clamped to 2..2³¹ − 1), and check the characters only when the hashes agree.
 */
export function rabinKarpSearch(text: string, pattern: string, modulus = 1_000_003, base = 256, record = false): RabinKarpRun {
  const T = chars(text).map((c) => c.codePointAt(0)!);
  const P = chars(pattern).map((c) => c.codePointAt(0)!);
  const out: RabinKarpRun = { matches: [], comparisons: 0, attempts: [], truncated: false, spurious: 0, hashChecks: 0 };
  const m = P.length;
  if (!m || m > T.length) return out;
  // Hashes stay below 2³¹ so sums of two never lose precision; products go through BigInt when needed.
  const q = Math.min(2147483647, Math.max(2, Math.floor(modulus)));
  const exact = q * Math.max(q, base) < Number.MAX_SAFE_INTEGER;
  const mulmod = (a: number, b: number) => (exact ? (a * b) % q : Number((BigInt(a) * BigInt(b)) % BigInt(q)));
  let high = 1;
  for (let k = 1; k < m; k++) high = mulmod(high, base);
  let hp = 0;
  let ht = 0;
  for (let k = 0; k < m; k++) {
    hp = (mulmod(hp, base) + (P[k] % q)) % q;
    ht = (mulmod(ht, base) + (T[k] % q)) % q;
  }
  for (let s = 0; s + m <= T.length; s++) {
    out.hashChecks++;
    const hashHit = ht === hp;
    const compared: number[] = [];
    let match = false;
    if (hashHit) {
      let j = 0;
      while (j < m) {
        out.comparisons++;
        compared.push(j);
        if (T[s + j] !== P[j]) break;
        j++;
      }
      match = j === m;
      if (match) out.matches.push(s);
      else out.spurious++;
    }
    if (record) {
      if (out.attempts.length < MAX_ATTEMPTS) out.attempts.push({ shift: s, compared, match, hashHit });
      else out.truncated = true;
    }
    if (s + m < T.length) {
      ht = (ht - mulmod(T[s] % q, high) + q) % q;
      ht = (mulmod(ht, base) + (T[s + m] % q)) % q;
    }
  }
  return out;
}

/**
 * Boyer–Moore–Horspool (1980): compare right to left, and on a mismatch shift by how far the text
 * character under the pattern's last position is from the pattern's end.
 */
export function horspoolSearch(text: string, pattern: string, record = false): MatchRun {
  const T = chars(text);
  const P = chars(pattern);
  const { run, keep } = recorder(record);
  const m = P.length;
  if (!m) return run;
  const shift = new Map<string, number>();
  for (let k = 0; k < m - 1; k++) shift.set(P[k], m - 1 - k);
  let s = 0;
  while (s + m <= T.length) {
    const compared: number[] = [];
    let j = m - 1;
    while (j >= 0) {
      run.comparisons++;
      compared.push(j);
      if (T[s + j] !== P[j]) break;
      j--;
    }
    const match = j < 0;
    if (match) run.matches.push(s);
    keep({ shift: s, compared, match });
    s += shift.get(T[s + m - 1]) ?? m;
  }
  return run;
}
