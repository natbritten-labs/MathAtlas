/**
 * The word problem for groups (posed by Max Dehn, 1911): given a finite presentation ⟨generators |
 * relators⟩ and a word in the generators, is the word equal to the identity? Pyotr Novikov (1955)
 * and William Boone (1958) independently found finitely presented groups whose word problem is
 * undecidable.
 *
 * Two partial methods, both bounded so a page stays responsive:
 *  - Todd–Coxeter coset enumeration (J. A. Todd and H. S. M. Coxeter, "A practical method for
 *    enumerating cosets of a finite abstract group", Proc. Edinburgh Math. Soc. 5, 1936), here the
 *    HLT strategy with coincidence handling, enumerating the cosets of the trivial subgroup. If it
 *    closes, the group is finite, its order is the number of cosets, and any word is decided by
 *    tracing it through the table. In an infinite group it never closes, and it gives up at a cap.
 *  - A bounded search that proves a word trivial by inserting relators and cancelling, which finds
 *    a proof whenever there is a short enough one, and otherwise gives up.
 *
 * Generators are lower-case letters; their inverses are the upper-case letters (A = a⁻¹).
 */

export class PresentationError extends Error {}

export interface Presentation {
  /** Generator letters, e.g. ['a', 'b']. */
  gens: string[];
  /** Relators as words over gens and their inverses (upper case), each equal to the identity. */
  relators: string[];
}

const MAX_GENS = 4;

/** Expand powers and brackets: "(ab)^3" → "ababab", "a^-2" → "AA". */
export function expandWord(text: string): string {
  let i = 0;
  const s = text.replace(/\s+/g, '').replace(/⁻¹/g, '^-1').replace(/[−–]/g, '-');
  const inverse = (w: string) =>
    w
      .split('')
      .reverse()
      .map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()))
      .join('');
  const seq = (): string => {
    let out = '';
    while (i < s.length && s[i] !== ')') {
      let piece: string;
      if (s[i] === '(') {
        i++;
        piece = seq();
        if (s[i] !== ')') throw new PresentationError('missing )');
        i++;
      } else if (/[a-zA-Z]/.test(s[i])) piece = s[i++];
      else if (s[i] === '1') {
        i++;
        piece = '';
      } else throw new PresentationError(`unexpected “${s[i]}”`);
      if (s[i] === '^') {
        i++;
        const m = /^-?\d+/.exec(s.slice(i));
        if (!m) throw new PresentationError('a power must be a whole number');
        i += m[0].length;
        const n = Number(m[0]);
        if (Math.abs(n) > 30) throw new PresentationError('keep powers between −30 and 30');
        piece = (n < 0 ? inverse(piece) : piece).repeat(Math.abs(n));
      }
      out += piece;
      if (out.length > 200) throw new PresentationError('keep words to 200 letters');
    }
    return out;
  };
  const w = seq();
  if (i < s.length) throw new PresentationError('unmatched )');
  return w;
}

/** Cancel adjacent x X pairs. */
export function freeReduce(w: string): string {
  const out: string[] = [];
  for (const c of w) {
    const top = out[out.length - 1];
    if (top !== undefined && top !== c && top.toLowerCase() === c.toLowerCase()) out.pop();
    else out.push(c);
  }
  return out.join('');
}

/**
 * Parse relators separated by commas, such as "a^2, b^3, (ab)^5". An "=" in a relator means
 * "left times the inverse of right", so "bab^-1 = a^2" is allowed.
 */
export function parsePresentation(text: string): Presentation {
  const parts = text
    .split(/[,;\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) throw new PresentationError('type some relators, like a^2, b^3, (ab)^5');
  if (parts.length > 8) throw new PresentationError('at most 8 relators');
  const relators = parts.map((p) => {
    const sides = p.split('=');
    if (sides.length > 2) throw new PresentationError('one = per relator');
    const left = expandWord(sides[0]);
    const right = sides.length === 2 ? expandWord(sides[1]) : '';
    const inv = right
      .split('')
      .reverse()
      .map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()))
      .join('');
    return freeReduce(left + inv);
  });
  const gens = [...new Set(relators.join('').toLowerCase().split(''))].sort();
  if (gens.length === 0) throw new PresentationError('the relators are all trivial');
  if (gens.length > MAX_GENS) throw new PresentationError(`use at most ${MAX_GENS} generators`);
  return { gens, relators: relators.filter(Boolean) };
}

export interface CosetProgress {
  status: 'running' | 'closed' | 'gave-up';
  /** Live cosets now (the group's order once closed). */
  live: number;
  /** Cosets defined in all. */
  defined: number;
}

/** HLT coset enumeration over the trivial subgroup, in chunks. */
export class CosetEnumeration {
  /** table[c * cols + col]: the coset c·x, or −1. Columns: a, A, b, B, … */
  private table: Int32Array;
  private parent: Int32Array;
  private n = 1;
  private cap: number;
  private current = 0;
  private status: CosetProgress['status'] = 'running';
  private readonly cols: number;
  private readonly rels: number[][];

  constructor(
    readonly pres: Presentation,
    readonly maxCosets = 20_000,
  ) {
    this.cols = pres.gens.length * 2;
    this.cap = maxCosets;
    this.table = new Int32Array(maxCosets * this.cols).fill(-1);
    this.parent = new Int32Array(maxCosets);
    for (let i = 0; i < maxCosets; i++) this.parent[i] = i;
    this.rels = pres.relators.map((r) => r.split('').map((c) => this.col(c)));
  }

  /** Column of a letter: generator g at 2g, its inverse at 2g + 1. */
  col(c: string): number {
    const g = this.pres.gens.indexOf(c.toLowerCase());
    if (g < 0) return -1;
    return 2 * g + (c === c.toLowerCase() ? 0 : 1);
  }

  private inv(x: number) {
    return x ^ 1;
  }

  private find(c: number): number {
    while (this.parent[c] !== c) {
      this.parent[c] = this.parent[this.parent[c]];
      c = this.parent[c];
    }
    return c;
  }

  private alive(c: number) {
    return this.parent[c] === c;
  }

  private define(c: number, x: number): boolean {
    if (this.n >= this.cap) {
      this.status = 'gave-up';
      return false;
    }
    const d = this.n++;
    this.table[c * this.cols + x] = d;
    this.table[d * this.cols + this.inv(x)] = c;
    return true;
  }

  private coincidence(a: number, b: number) {
    const queue: number[] = [];
    const merge = (x: number, y: number) => {
      x = this.find(x);
      y = this.find(y);
      if (x === y) return;
      if (x > y) [x, y] = [y, x];
      this.parent[y] = x;
      queue.push(y);
    };
    merge(a, b);
    for (let q = 0; q < queue.length; q++) {
      const e = queue[q];
      for (let x = 0; x < this.cols; x++) {
        const f = this.table[e * this.cols + x];
        if (f < 0) continue;
        // Remove the back edge from f, then copy the edge to e's representative.
        if (this.table[f * this.cols + this.inv(x)] === e) this.table[f * this.cols + this.inv(x)] = -1;
        const e1 = this.find(e);
        const f1 = this.find(f);
        const g = this.table[e1 * this.cols + x];
        if (g >= 0) merge(f1, g);
        else {
          const h = this.table[f1 * this.cols + this.inv(x)];
          if (h >= 0) merge(e1, h);
          else {
            this.table[e1 * this.cols + x] = f1;
            this.table[f1 * this.cols + this.inv(x)] = e1;
          }
        }
      }
    }
  }

  /** Scan relator r from coset c, defining cosets to complete it. */
  private scanAndFill(c: number, r: number[]) {
    const cols = this.cols;
    let f = c;
    let b = c;
    let i = 0;
    let j = r.length - 1;
    for (;;) {
      while (i <= j && this.table[f * cols + r[i]] >= 0) f = this.table[f * cols + r[i++]];
      if (i > j) {
        if (f !== c) this.coincidence(f, c);
        return;
      }
      while (j >= i && this.table[b * cols + this.inv(r[j])] >= 0) b = this.table[b * cols + this.inv(r[j--])];
      if (j < i) {
        this.coincidence(f, b);
        return;
      }
      if (i === j) {
        // Deduction: one gap left.
        this.table[f * cols + r[i]] = b;
        this.table[b * cols + this.inv(r[i])] = f;
        return;
      }
      if (!this.define(f, r[i])) return;
    }
  }

  /** Process up to `budget` cosets. */
  advance(budget = 200): CosetProgress {
    let work = 0;
    while (this.status === 'running' && work < budget) {
      if (this.current >= this.n) {
        this.status = 'closed';
        break;
      }
      const c = this.current;
      work++;
      if (this.alive(c)) {
        for (const r of this.rels) {
          if (!this.alive(c) || this.status !== 'running') break;
          this.scanAndFill(c, r);
        }
        for (let x = 0; x < this.cols && this.alive(c) && this.status === 'running'; x++) if (this.table[c * this.cols + x] < 0) this.define(c, x);
      }
      this.current++;
    }
    return this.progress();
  }

  progress(): CosetProgress {
    let live = 0;
    for (let c = 0; c < this.n; c++) if (this.alive(c)) live++;
    return { status: this.status, live, defined: this.n };
  }

  /** Once closed: trace a word from the identity coset; it is trivial iff it comes back. */
  isIdentity(word: string): boolean | null {
    if (this.status !== 'closed') return null;
    let c = 0;
    for (const ch of word) {
      const x = this.col(ch);
      if (x < 0) return null;
      c = this.find(this.table[c * this.cols + x]);
      if (c < 0) return null;
    }
    return c === 0;
  }
}

/** Run coset enumeration to the end (or its cap). */
export function enumerateCosets(pres: Presentation, maxCosets = 20_000): { progress: CosetProgress; enumeration: CosetEnumeration } {
  const e = new CosetEnumeration(pres, maxCosets);
  let p = e.advance(Number.MAX_SAFE_INTEGER);
  while (p.status === 'running') p = e.advance(Number.MAX_SAFE_INTEGER);
  return { progress: p, enumeration: e };
}

export interface TrivialityProgress {
  status: 'searching' | 'trivial' | 'gave-up';
  /** Words reached. */
  explored: number;
  /** When trivial: the words from the start to the empty word, one relator insertion apart. */
  chain: string[] | null;
}

/**
 * Breadth-first search for a proof that a word equals the identity: insert a cyclic rotation of a
 * relator or its inverse anywhere and cancel, until the word is empty. Words longer than
 * `maxLength` and searches past `maxStates` words give up.
 */
export class TrivialitySearch {
  private readonly moves: string[];
  private readonly seen = new Map<string, string | null>();
  private readonly queue: string[] = [];
  private head = 0;
  private status: TrivialityProgress['status'] = 'searching';
  private chain: string[] | null = null;
  private capped = false;

  constructor(
    readonly pres: Presentation,
    word: string,
    readonly maxLength = 24,
    readonly maxStates = 60_000,
  ) {
    const invert = (w: string) =>
      w
        .split('')
        .reverse()
        .map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()))
        .join('');
    const set = new Set<string>();
    for (const r of pres.relators)
      for (const w of [r, invert(r)]) for (let k = 0; k < w.length; k++) set.add(w.slice(k) + w.slice(0, k));
    this.moves = [...set];
    const start = freeReduce(word);
    this.seen.set(start, null);
    this.queue.push(start);
    if (start === '') this.finish('');
  }

  private finish(w: string) {
    const chain: string[] = [];
    for (let x: string | null = w; x !== null; x = this.seen.get(x) ?? null) chain.push(x);
    this.chain = chain.reverse();
    this.status = 'trivial';
  }

  advance(budget = 2000): TrivialityProgress {
    let work = 0;
    while (this.status === 'searching' && work < budget) {
      if (this.head >= this.queue.length) {
        this.status = 'gave-up';
        break;
      }
      const w = this.queue[this.head++];
      for (const m of this.moves) {
        for (let p = 0; p <= w.length; p++) {
          work++;
          const next = freeReduce(w.slice(0, p) + m + w.slice(p));
          if (next.length > this.maxLength) {
            this.capped = true;
            continue;
          }
          if (this.seen.has(next)) continue;
          if (this.seen.size >= this.maxStates) {
            this.capped = true;
            continue;
          }
          this.seen.set(next, w);
          if (next === '') {
            this.finish(next);
            return this.progress();
          }
          this.queue.push(next);
        }
      }
    }
    return this.progress();
  }

  progress(): TrivialityProgress {
    return { status: this.status, explored: this.seen.size, chain: this.chain };
  }
}

export interface GroupPreset {
  id: string;
  label: string;
  relators: string;
  word: string;
  note: string;
}

export const GROUP_PRESETS: GroupPreset[] = [
  { id: 's3', label: 'S₃', relators: 'a^2, b^3, (ab)^2', word: 'abab', note: 'The symmetries of a triangle.' },
  { id: 'a5', label: 'A₅', relators: 'a^2, b^3, (ab)^5', word: '(ab)^5', note: 'The rotations of an icosahedron.' },
  {
    id: 'trivial',
    label: 'Trivial in disguise',
    relators: 'aba^-1 = b^2, bab^-1 = a^2',
    word: 'a',
    note: 'Two innocent-looking relations that force both generators to be the identity.',
  },
  { id: 'z2', label: 'ℤ²', relators: 'ab = ba', word: 'abAB', note: 'Commuting generators: the grid of integer points, an infinite group.' },
  { id: 'bs', label: 'Baumslag–Solitar', relators: 'bab^-1 = a^2', word: 'b^2 a b^-2 a^-4', note: 'BS(1, 2), an infinite group in which b doubles a.' },
];
