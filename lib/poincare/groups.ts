/**
 * Finitely presented groups, for the Poincaré Conjecture demos.
 *
 * A presentation ⟨g₁, …, gₙ | r₁, …, rₖ⟩ lists generators and relators (words that equal the
 * identity). Words are arrays of non-zero integers: generator i (0-based) is i + 1 and its inverse is
 * −(i + 1). This file does three things with them:
 *   - free reduction and printing (`reduce`, `formatWord`, `parseWord`);
 *   - the abelianisation (first homology H₁) by Smith normal form of the exponent-sum matrix
 *     (`abelianise`), which is what Poincaré's 1900 claim relied on;
 *   - Todd–Coxeter coset enumeration (`enumerateCosets`), which finds the order of a finite group
 *     from its presentation: 120 for ⟨s, t | (st)² = s³ = t⁵⟩, the binary icosahedral group that is
 *     the fundamental group of Poincaré's homology sphere.
 */

export type Word = number[];

export interface Presentation {
  /** Generator names, for example ['a', 'b']. */
  generators: string[];
  relators: Word[];
}

/** Cancel adjacent x x⁻¹ pairs until none are left. */
export function reduce(w: readonly number[]): Word {
  const out: number[] = [];
  for (const x of w) {
    if (out.length && out[out.length - 1] === -x) out.pop();
    else out.push(x);
  }
  return out;
}

/** Cyclically reduce: also cancel a first letter against the last. */
export function cyclicallyReduce(w: readonly number[]): Word {
  const r = reduce(w);
  let i = 0;
  let j = r.length - 1;
  while (i < j && r[i] === -r[j]) {
    i++;
    j--;
  }
  return r.slice(i, j + 1);
}

function inverseWord(w: readonly number[]): Word {
  return w
    .slice()
    .reverse()
    .map((x) => -x);
}

const SUPER: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const superscript = (n: number) =>
  String(n)
    .split('')
    .map((c) => SUPER[c] ?? c)
    .join('');

/** A word written with powers: [1, 1, 1, −2] with names ['a', 'b'] → "a³b⁻¹"; the empty word → "1". */
export function formatWord(w: readonly number[], names: readonly string[]): string {
  if (w.length === 0) return '1';
  let out = '';
  let i = 0;
  while (i < w.length) {
    let j = i;
    while (j < w.length && w[j] === w[i]) j++;
    const g = Math.abs(w[i]) - 1;
    const power = (j - i) * Math.sign(w[i]);
    out += (names[g] ?? `g${g + 1}`) + (power === 1 ? '' : superscript(power));
    i = j;
  }
  return out;
}

/**
 * Parse a word such as "aba⁻¹b⁻¹", "a b A B" (capital = inverse), "a^3 b^-1", "a'b'" or "(ab)^2"
 * over the given single-letter generator names. Returns the word or an error message with the
 * position.
 */
export function parseWord(text: string, names: readonly string[]): { word: Word } | { error: string } {
  const s = text.replace(/(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, minus: string, digits: string) => `^${minus ? '-' : ''}${digits.split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')}`);
  let pos = 0;
  const fail = (msg: string) => ({ error: `${msg} at position ${pos + 1}` });
  const skip = () => {
    while (pos < s.length && /\s|·|\*/.test(s[pos])) pos++;
  };
  const exponent = (): number | null => {
    skip();
    if (s[pos] === "'") {
      pos++;
      return -1;
    }
    if (s[pos] !== '^') return 1;
    pos++;
    skip();
    const m = /^(\^)?(-?)\s*(\d+)/.exec(s.slice(pos));
    if (!m) return null;
    pos += m[0].length;
    const n = Number(m[3]);
    if (n > 1000) return null;
    return m[2] ? -n : n;
  };
  const power = (w: Word, e: number): Word => {
    const base = e < 0 ? inverseWord(w) : w;
    const out: number[] = [];
    for (let k = 0; k < Math.abs(e); k++) out.push(...base);
    return out;
  };
  const seq = (depth: number): Word | { error: string } => {
    const out: number[] = [];
    for (;;) {
      skip();
      if (pos >= s.length) break;
      const c = s[pos];
      if (c === ')') {
        if (depth === 0) return fail('unexpected “)”');
        break;
      }
      if (c === '(') {
        pos++;
        const inner = seq(depth + 1);
        if (!Array.isArray(inner)) return inner;
        skip();
        if (s[pos] !== ')') return fail('missing “)”');
        pos++;
        const e = exponent();
        if (e === null) return fail('bad exponent');
        out.push(...power(inner, e));
        continue;
      }
      let g = names.indexOf(c);
      let inv = false;
      if (g < 0 && c !== c.toLowerCase()) {
        g = names.indexOf(c.toLowerCase());
        inv = g >= 0;
      }
      if (g < 0) return fail(`unknown letter “${c}”`);
      pos++;
      const e = exponent();
      if (e === null) return fail('bad exponent');
      out.push(...power([inv ? -(g + 1) : g + 1], e));
    }
    return out;
  };
  const w = seq(0);
  if (!Array.isArray(w)) return w;
  if (pos < s.length) return fail('unexpected “)”');
  return { word: w };
}

// ---------------------------------------------------------------------------------------------
// Abelianisation by Smith normal form

/** The exponent-sum matrix: row r, column g = how many times generator g appears in relator r (with sign). */
export function exponentSums(p: Presentation): number[][] {
  return p.relators.map((r) => {
    const row = new Array<number>(p.generators.length).fill(0);
    for (const x of r) row[Math.abs(x) - 1] += Math.sign(x);
    return row;
  });
}

/**
 * The invariant factors of an integer matrix (the non-zero diagonal of its Smith normal form, each
 * dividing the next), computed with exact integer row and column operations. Entries are kept as
 * numbers; the matrices here are small, and an entry beyond 2⁵³ throws rather than silently rounds.
 */
export function smithInvariants(m: readonly (readonly number[])[]): number[] {
  const a = m.map((r) => r.slice());
  const rows = a.length;
  const cols = rows ? a[0].length : 0;
  const out: number[] = [];
  const check = (x: number) => {
    if (!Number.isSafeInteger(x)) throw new RangeError('entry too large for exact arithmetic');
    return x;
  };
  let t = 0;
  while (t < rows && t < cols) {
    // Pivot: the smallest non-zero |entry| in the remaining block.
    let pr = -1;
    let pc = -1;
    let best = Infinity;
    for (let i = t; i < rows; i++)
      for (let j = t; j < cols; j++)
        if (a[i][j] !== 0 && Math.abs(a[i][j]) < best) {
          best = Math.abs(a[i][j]);
          pr = i;
          pc = j;
        }
    if (pr < 0) break;
    [a[t], a[pr]] = [a[pr], a[t]];
    for (const row of a) [row[t], row[pc]] = [row[pc], row[t]];
    let clean = false;
    while (!clean) {
      clean = true;
      for (let i = t + 1; i < rows; i++) {
        const q = Math.trunc(a[i][t] / a[t][t]);
        if (q) for (let j = t; j < cols; j++) a[i][j] = check(a[i][j] - q * a[t][j]);
        if (a[i][t] !== 0) {
          clean = false;
          [a[t], a[i]] = [a[i], a[t]];
        }
      }
      for (let j = t + 1; j < cols; j++) {
        const q = Math.trunc(a[t][j] / a[t][t]);
        if (q) for (let i = t; i < rows; i++) a[i][j] = check(a[i][j] - q * a[i][t]);
        if (a[t][j] !== 0) {
          clean = false;
          for (const row of a) [row[t], row[j]] = [row[j], row[t]];
        }
      }
      if (clean) {
        // The pivot must divide every remaining entry; if not, add that row and continue.
        outer: for (let i = t + 1; i < rows; i++)
          for (let j = t + 1; j < cols; j++)
            if (a[i][j] % a[t][t] !== 0) {
              for (let k = t; k < cols; k++) a[t][k] = check(a[t][k] + a[i][k]);
              clean = false;
              break outer;
            }
      }
    }
    out.push(Math.abs(a[t][t]));
    t++;
  }
  return out;
}

export interface AbelianGroup {
  /** Number of ℤ summands. */
  rank: number;
  /** Torsion orders greater than 1, each dividing the next. */
  torsion: number[];
}

/** The abelianisation G/[G, G] (= H₁ for the space whose fundamental group G is). */
export function abelianise(p: Presentation): AbelianGroup {
  const inv = p.relators.length ? smithInvariants(exponentSums(p)) : [];
  return { rank: p.generators.length - inv.length, torsion: inv.filter((d) => d > 1) };
}

/** "ℤ² ⊕ ℤ/2", "0" for the trivial group. */
export function formatAbelian(g: AbelianGroup): string {
  const parts: string[] = [];
  if (g.rank === 1) parts.push('ℤ');
  else if (g.rank > 1) parts.push(`ℤ${superscript(g.rank)}`);
  for (const d of g.torsion) parts.push(`ℤ/${d}`);
  return parts.length ? parts.join(' ⊕ ') : '0';
}

// ---------------------------------------------------------------------------------------------
// Todd–Coxeter coset enumeration

export interface CosetResult {
  /** The index of the subgroup (the order of the group when the subgroup is trivial), or null if the enumeration gave up. */
  index: number | null;
  /** The finished coset table: table[c][k] is the coset c·x, columns ordered g₁, g₁⁻¹, g₂, g₂⁻¹, … */
  table: number[][] | null;
  /** Cosets defined along the way (a measure of the work done). */
  defined: number;
}

/**
 * Enumerate the cosets of the subgroup generated by `subgroup` in the group presented by `p`
 * (Felsch-free HLT strategy with coincidence handling). With no subgroup generators the index is the
 * order of the group. Gives up (index null) after `maxCosets` cosets have been defined, which is how
 * an infinite group shows itself.
 */
export function enumerateCosets(p: Presentation, subgroup: readonly Word[] = [], maxCosets = 200000): CosetResult {
  const ng = p.generators.length;
  const cols = 2 * ng;
  const col = (x: number) => (x > 0 ? 2 * (x - 1) : 2 * (-x - 1) + 1);
  const invCol = (c: number) => c ^ 1;
  const relators = p.relators.map(cyclicallyReduce).filter((r) => r.length > 0);
  if (ng === 0) return { index: 1, table: [[]], defined: 1 };

  const table: Int32Array[] = [];
  const parent: number[] = [];
  const newRow = () => new Int32Array(cols).fill(-1);
  table.push(newRow());
  parent.push(0);
  let defined = 1;
  let gaveUp = false;

  const find = (c: number): number => {
    let r = c;
    while (parent[r] !== r) r = parent[r];
    while (parent[c] !== r) {
      const n = parent[c];
      parent[c] = r;
      c = n;
    }
    return r;
  };

  const define = (c: number, k: number): number => {
    if (table.length >= maxCosets) {
      gaveUp = true;
      return -1;
    }
    const d = table.length;
    table.push(newRow());
    parent.push(d);
    defined++;
    table[c][k] = d;
    table[d][invCol(k)] = c;
    return d;
  };

  const coincidence = (a0: number, b0: number) => {
    const queue: [number, number][] = [[a0, b0]];
    while (queue.length) {
      let [a, b] = queue.pop()!;
      a = find(a);
      b = find(b);
      if (a === b) continue;
      if (b < a) [a, b] = [b, a];
      parent[b] = a;
      for (let k = 0; k < cols; k++) {
        const tb = table[b][k];
        if (tb < 0) continue;
        table[b][k] = -1;
        const back = table[tb][invCol(k)];
        if (back === b) table[tb][invCol(k)] = -1;
        const ta = table[a][k];
        if (ta < 0) {
          table[a][k] = tb;
          if (table[tb][invCol(k)] < 0) table[tb][invCol(k)] = a;
        } else queue.push([ta, tb]);
      }
    }
  };

  /** Scan word w from coset c, defining new cosets as needed (HLT), and close it up. */
  const scanAndFill = (c: number, w: readonly number[]) => {
    for (;;) {
      if (gaveUp) return;
      const start = find(c);
      let f = start;
      let i = 0;
      let b = start;
      let j = w.length - 1;
      while (i <= j) {
        const nf = table[f][col(w[i])];
        if (nf < 0) break;
        f = find(nf);
        i++;
      }
      if (i > j) {
        if (f !== b) coincidence(f, b);
        return;
      }
      while (j >= i) {
        const nb = table[b][invCol(col(w[j]))];
        if (nb < 0) break;
        b = find(nb);
        j--;
      }
      if (j < i) {
        coincidence(f, b);
        return;
      }
      if (i === j) {
        // Deduction: one gap closes it.
        table[f][col(w[i])] = b;
        table[b][invCol(col(w[i]))] = f;
        return;
      }
      if (define(f, col(w[i])) < 0) return;
    }
  };

  for (const h of subgroup) scanAndFill(0, reduce(h));
  for (let c = 0; c < table.length && !gaveUp; c++) {
    if (find(c) !== c) continue;
    for (const r of relators) {
      if (find(c) !== c) break;
      scanAndFill(c, r);
    }
    if (find(c) !== c) continue;
    for (let k = 0; k < cols && !gaveUp; k++) if (table[c][k] < 0) define(c, k);
  }
  if (gaveUp) return { index: null, table: null, defined };

  // Compact the live cosets.
  const live: number[] = [];
  const idx = new Map<number, number>();
  for (let c = 0; c < table.length; c++)
    if (find(c) === c) {
      idx.set(c, live.length);
      live.push(c);
    }
  const out = live.map((c) => Array.from(table[c], (d) => idx.get(find(d)) ?? -1));
  return { index: live.length, table: out, defined };
}

/** Named presentations used across the module. */
export const PRESENTATIONS = {
  trivial: { generators: [], relators: [] } as Presentation,
  integers: { generators: ['a'], relators: [] } as Presentation,
  torus: { generators: ['a', 'b'], relators: [[1, 2, -1, -2]] } as Presentation,
  freeTwo: { generators: ['a', 'b'], relators: [] } as Presentation,
  /** The binary icosahedral group, π₁ of the Poincaré homology sphere: order 120, perfect. */
  binaryIcosahedral: { generators: ['s', 't'], relators: [[1, 2, 1, 2, -1, -1, -1], [1, 1, 1, -2, -2, -2, -2, -2]] } as Presentation,
  /** ℤ/p, π₁ of the lens space L(p, q). */
  cyclic: (p: number): Presentation => ({ generators: ['a'], relators: [new Array(p).fill(1)] }),
} as const;
