/** Rows of cells, each 0 or 1. A cell looks at itself and its two neighbours, so a rule is a number from 0 to 255: bit 4l + 2c + r is the answer for the cells l, c, r. */
export type Row = Uint8Array<ArrayBuffer>;
export const answer = (rule: number, l: number, c: number, r: number) => (rule >> (4 * l + 2 * c + r)) & 1;

/** One step on a ring, where the two ends are neighbours. */
export function stepRing(rule: number, row: Row, out: Row = new Uint8Array(row.length)): Row {
  const n = row.length;
  for (let i = 0; i < n; i++) out[i] = answer(rule, row[i ? i - 1 : n - 1], row[i], row[i + 1 < n ? i + 1 : 0]);
  return out;
}
export function historyRing(rule: number, first: Row, steps: number): Row[] {
  const out = [first];
  for (let t = 0; t < steps; t++) out.push(stepRing(rule, out[t]));
  return out;
}

/** The same rule seen in a mirror, and with 0 and 1 exchanged. */
export function mirrorRule(rule: number): number {
  let out = 0;
  for (let k = 0; k < 8; k++) if ((rule >> (((k & 1) << 2) | (k & 2) | (k >> 2))) & 1) out |= 1 << k;
  return out;
}
export function swapRule(rule: number): number {
  let out = 0;
  for (let k = 0; k < 8; k++) if (!((rule >> (7 - k)) & 1)) out |= 1 << k;
  return out;
}
export const family = (rule: number): number[] => [...new Set([rule, mirrorRule(rule), swapRule(rule), mirrorRule(swapRule(rule))])].sort((a, b) => a - b);

/**
 * The middle column of a rule from a single 1, on an unlimited row. 32 cells are worked out at once; n steps cost
 * about n²/32 operations. Yields after each `slice` steps so that a page can stay responsive.
 */
export function* middleColumn(rule: number, steps: number, slice = 256): Generator<Uint8Array, Uint8Array> {
  const words = 2 * Math.ceil((steps + 34) / 32) + 1;
  const mid = words >> 1;
  let row = new Int32Array(words);
  let out = new Int32Array(words);
  row[mid] = 1;
  const bits = new Uint8Array(steps + 1);
  bits[0] = 1;
  const t = Array.from({ length: 8 }, (_, k) => ((rule >> k) & 1 ? -1 : 0));
  // What an empty background turns into, for rules that fill it.
  let ground = 0;
  for (let s = 1; s <= steps; s++) {
    const reach = Math.min(mid, (s >> 5) + 1);
    const nextGround = ground ? t[7] : t[0];
    if (nextGround !== ground || ground) out.fill(nextGround);
    for (let i = mid - reach; i <= mid + reach; i++) {
      const c = row[i];
      const w = i > 0 ? row[i - 1] : ground;
      const e = i + 1 < words ? row[i + 1] : ground;
      const l = (c << 1) | (w >>> 31);
      const r = (c >>> 1) | (e << 31);
      out[i] = rule === 30 ? l ^ (c | r) : (t[7] & l & c & r) | (t[6] & l & c & ~r) | (t[5] & l & ~c & r) | (t[4] & l & ~c & ~r) | (t[3] & ~l & c & r) | (t[2] & ~l & c & ~r) | (t[1] & ~l & ~c & r) | (t[0] & ~l & ~c & ~r);
    }
    ground = nextGround;
    [row, out] = [out, row];
    bits[s] = row[mid] & 1;
    if (s % slice === 0) yield bits.subarray(0, s + 1);
  }
  return bits;
}

/** Simple tests of a string of bits against a fair coin: how many standard deviations each count is away from what a coin gives on average. */
export function coinTests(bits: ArrayLike<number>): { name: string; found: number; expected: number; sigmas: number }[] {
  const n = bits.length;
  if (n < 16) return [];
  let ones = 0;
  let runs = 1;
  for (let i = 0; i < n; i++) {
    ones += bits[i];
    if (i && bits[i] !== bits[i - 1]) runs++;
  }
  const out = [
    { name: 'ones', found: ones, expected: n / 2, sigmas: (ones - n / 2) / Math.sqrt(n / 4) },
    { name: 'changes from one bit to the next', found: runs - 1, expected: (n - 1) / 2, sigmas: (runs - 1 - (n - 1) / 2) / Math.sqrt((n - 1) / 4) },
  ];
  const blocks = Math.floor(n / 4);
  const count = new Array<number>(16).fill(0);
  for (let i = 0; i < blocks; i++) count[8 * bits[4 * i] + 4 * bits[4 * i + 1] + 2 * bits[4 * i + 2] + bits[4 * i + 3]]++;
  const chi = count.reduce((s, c) => s + (c - blocks / 16) ** 2 / (blocks / 16), 0);
  out.push({ name: 'spread over the 16 blocks of four (chi-square)', found: chi, expected: 15, sigmas: (chi - 15) / Math.sqrt(30) });
  let same = 0;
  for (let i = 8; i < n; i++) if (bits[i] === bits[i - 8]) same++;
  out.push({ name: 'bits equal to the bit eight earlier', found: same, expected: (n - 8) / 2, sigmas: (same - (n - 8) / 2) / Math.sqrt((n - 8) / 4) });
  return out;
}

/** Steps before a ring comes back to a row it has had before, and the length of the loop it is then in (Brent’s method). Null if neither is found within `limit` steps. Bit i of `first` is cell i. */
export function ringCycle(rule: number, first: number, width: number, limit = 1e7): { before: number; loop: number } | null {
  const full = width === 32 ? -1 : (1 << width) - 1;
  const t = Array.from({ length: 8 }, (_, k) => ((rule >> k) & 1 ? full : 0));
  const go = (c: number) => {
    const l = ((c << 1) | (c >>> (width - 1))) & full;
    const r = ((c >>> 1) | (c << (width - 1))) & full;
    return (t[7] & l & c & r) | (t[6] & l & c & ~r) | (t[5] & l & ~c & r) | (t[4] & l & ~c & ~r) | (t[3] & ~l & c & r) | (t[2] & ~l & c & ~r) | (t[1] & ~l & ~c & r) | (t[0] & ~l & ~c & ~r);
  };
  let power = 1;
  let loop = 1;
  let slow = first;
  let fast = go(first);
  for (let i = 0; slow !== fast; i++) {
    if (i > limit) return null;
    if (power === loop) {
      slow = fast;
      power *= 2;
      loop = 0;
    }
    fast = go(fast);
    loop++;
  }
  let [a, b] = [first, first];
  for (let i = 0; i < loop; i++) b = go(b);
  let before = 0;
  while (a !== b) {
    a = go(a);
    b = go(b);
    before++;
  }
  return { before, loop };
}

/**
 * Rule 30 run sideways. A new cell is l XOR (c OR r), so l = new XOR (c OR r): two neighbouring columns fix the one to
 * their left. `at` and `right` are columns of length T; the answer has length T − 1.
 */
export function columnToTheLeft(at: Row, right: Row): Row {
  return Uint8Array.from({ length: at.length - 1 }, (_, t) => at[t + 1] ^ (at[t] | right[t]));
}

/**
 * Finds a ring of `width` cells whose cell 0 gives the bits `keys` under Rule 30, by trying only its right half
 * (after Meier and Staffelbach, 1991): that half and the known column give the column beside it, and the sideways rule
 * then gives everything on the left. Yields the number of halves tried now and then.
 */
export function* breakKey(keys: Row, width: number): Generator<number, { ring: Row; tried: number } | null> {
  const half = Math.floor(width / 2);
  const far = width - half - 1;
  const total = 2 ** half;
  const T = far + 1;
  if (keys.length < T) return null;
  for (let guess = 0; guess < total; guess++) {
    if (guess && guess % 512 === 0) yield guess;
    // Cells 1..half now; the triangle they and the known column decide, down to where the left would show.
    let cells = Uint8Array.from({ length: half + 1 }, (_, i) => (i === 0 ? keys[0] : (guess >> (i - 1)) & 1));
    const right = [cells[1] ?? 0];
    for (let t = 1; t < T && cells.length > 2; t++) {
      const next = new Uint8Array(cells.length - 1);
      next[0] = keys[t];
      for (let i = 1; i < next.length; i++) next[i] = cells[i - 1] ^ (cells[i] | cells[i + 1]);
      cells = next;
      right.push(cells[1]);
    }
    const ring = new Uint8Array(width);
    ring[0] = keys[0];
    for (let i = 1; i <= half; i++) ring[i] = (guess >> (i - 1)) & 1;
    // Each column to the left is known for one step less.
    let [a, b] = [keys.slice(0, right.length + 1), Uint8Array.from(right)];
    let c = 0;
    for (; c < far && b.length > 0 && a.length > 1; c++) {
      const l = columnToTheLeft(a.subarray(0, Math.min(a.length, b.length + 1)), b);
      ring[width - 1 - c] = l[0];
      b = a.slice(0, l.length);
      a = l;
      if (a.length < 2) {
        c++;
        break;
      }
      b = b.slice(0, a.length - 1);
    }
    if (c < far) {
      // The triangle was one column short: try both values of what is left.
      for (let rest = 0; rest < 2 ** (far - c); rest++) {
        for (let k = c; k < far; k++) ring[width - 1 - k] = (rest >> (k - c)) & 1;
        if (gives(ring, keys)) return { ring: ring.slice(), tried: guess + 1 };
      }
    } else if (gives(ring, keys)) return { ring, tried: guess + 1 };
  }
  return null;
}
function gives(ring: Row, keys: Row): boolean {
  let row = ring;
  for (let t = 0; t < keys.length; t++) {
    if (row[0] !== keys[t]) return false;
    row = stepRing(30, row);
  }
  return true;
}
/** The bits that cell 0 of a ring shows under Rule 30. */
export function keyStream(ring: Row, length: number): Row {
  const out = new Uint8Array(length);
  let a: Row = ring.slice();
  let b: Row = new Uint8Array(ring.length);
  for (let t = 0; t < length; t++) {
    out[t] = a[0];
    stepRing(30, a, b);
    [a, b] = [b, a];
  }
  return out;
}

/**
 * Whether every row has a parent, and whether every row has exactly one, on the unlimited row (after Amoroso and
 * Patt, 1972). Reading a row from left to right, keep the set of possible last two cells of a parent. If the set can
 * become empty, the cells read so far have no parent. If two different parents can ever run side by side and give the
 * same row, the rule cannot be run backwards.
 */
export function reversibility(rule: number): { everyRowHasParent: boolean; orphan: string | null; reversible: boolean } {
  const go = (set: number, out: number) => {
    let next = 0;
    for (let p = 0; p < 4; p++) if ((set >> p) & 1) for (let r = 0; r < 2; r++) if (answer(rule, p >> 1, p & 1, r) === out) next |= 1 << (((p & 1) << 1) | r);
    return next;
  };
  const from = new Map<number, string>([[15, '']]);
  const queue = [15];
  let orphan: string | null = null;
  while (queue.length && orphan === null) {
    const s = queue.shift()!;
    for (let o = 0; o < 2; o++) {
      const n = go(s, o);
      const word = from.get(s)! + o;
      if (n === 0) {
        orphan = word;
        break;
      }
      if (!from.has(n)) {
        from.set(n, word);
        queue.push(n);
      }
    }
  }
  // Pairs of parents that give the same row: two endless paths that differ somewhere mean two parents of one row.
  const edges: number[][] = Array.from({ length: 16 }, () => []);
  for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
    if (answer(rule, p >> 1, p & 1, a) === answer(rule, q >> 1, q & 1, b)) edges[4 * p + q].push(4 * (((p & 1) << 1) | a) + (((q & 1) << 1) | b));
  }
  const alive = new Set(Array.from({ length: 16 }, (_, i) => i));
  for (let changed = true; changed; ) {
    changed = false;
    for (const s of alive) {
      const into = [...alive].some((x) => edges[x].includes(s));
      const on = edges[s].some((x) => alive.has(x));
      if (!into || !on) {
        alive.delete(s);
        changed = true;
      }
    }
  }
  const reversible = [...alive].every((s) => s >> 2 === (s & 3));
  return { everyRowHasParent: orphan === null, orphan, reversible };
}
/** Every row of `out.length` cells that the rule turns into `out` (with one extra cell at each end). */
export function parentsOf(rule: number, out: readonly number[]): number[][] {
  let list: number[][] = [[0, 0], [0, 1], [1, 0], [1, 1]];
  for (const o of out) list = list.flatMap((p) => [0, 1].filter((r) => answer(rule, p[p.length - 2], p[p.length - 1], r) === o).map((r) => [...p, r]));
  return list;
}

/**
 * Whether one rule can act out another: replace each 0 and 1 by a block of `size` cells, run the host for `size` steps,
 * and the blocks have become the blocks of the guest’s next row.
 */
export function blockCodes(host: number, size: number): { guest: number; zero: number; one: number }[] {
  const n = 2 ** size;
  const run = (word: number) => {
    let len = 3 * size;
    let w = word;
    for (let t = 0; t < size; t++) {
      let out = 0;
      for (let i = len - 2; i >= 1; i--) out = (out << 1) | ((host >> ((w >> (i - 1)) & 7)) & 1);
      w = out;
      len -= 2;
    }
    return w;
  };
  const out: { guest: number; zero: number; one: number }[] = [];
  const memo = new Map<number, number>();
  const block = (a: number, b: number, c: number) => {
    const word = ((a << (2 * size)) | (b << size) | c) >>> 0;
    let v = memo.get(word);
    if (v === undefined) memo.set(word, (v = run(word)));
    return v;
  };
  for (let zero = 0; zero < n; zero++) {
    const zz = block(zero, zero, zero);
    for (let one = 0; one < n; one++) {
      if (one === zero || (zz !== zero && zz !== one)) continue;
      let guest = 0;
      let ok = true;
      for (let k = 0; k < 8 && ok; k++) {
        const v = block(k & 4 ? one : zero, k & 2 ? one : zero, k & 1 ? one : zero);
        if (v === one) guest |= 1 << k;
        else if (v !== zero) ok = false;
      }
      if (ok) out.push({ guest, zero, one });
    }
  }
  return out;
}

/** Three colours, 0 to 2: the new colour depends only on the sum of a cell and its two neighbours (0 to 6), and `code` lists the seven answers in base 3. */
export const TOTALISTIC = 2187;
export function stepTotalistic(code: number, row: Row, out: Row = new Uint8Array(row.length)): Row {
  const n = row.length;
  const table = totalisticTable(code);
  for (let i = 0; i < n; i++) out[i] = table[row[i ? i - 1 : n - 1] + row[i] + row[i + 1 < n ? i + 1 : 0]];
  return out;
}
export const totalisticTable = (code: number): number[] => Array.from({ length: 7 }, (_, s) => Math.floor(code / 3 ** s) % 3);
export const totalisticCode = (table: readonly number[]): number => table.reduce((sum, v, s) => sum + v * 3 ** s, 0);

/**
 * A vote with no counting: the rule of Gács, Kurdyumov and Levin (1978). A 0 takes the majority of itself and the cells
 * one and three to its left, a 1 of itself and the cells one and three to its right.
 */
export function stepVote(row: Row, out: Row = new Uint8Array(row.length)): Row {
  const n = row.length;
  for (let i = 0; i < n; i++) {
    const d = row[i] ? 1 : n - 1;
    out[i] = row[i] + row[(i + d) % n] + row[(i + 3 * d) % n] >= 2 ? 1 : 0;
  }
  return out;
}
/** The obvious try: every cell takes the majority of the seven cells around it. */
export function stepMajority(row: Row, out: Row = new Uint8Array(row.length)): Row {
  const n = row.length;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let d = -3; d <= 3; d++) s += row[(i + d + n) % n];
    out[i] = s >= 4 ? 1 : 0;
  }
  return out;
}
