/** Three ways to see quadratic reciprocity: Eisenstein's points, Zolotarev's shuffles and the table of primes. */

/** 1 when a is a square mod the odd prime p, −1 when not, 0 when p divides a. p below 2^26. */
export function legendre(a: number, p: number): number {
  let [r, b] = [1, ((a % p) + p) % p];
  if (!b) return 0;
  for (let e = (p - 1) / 2; e; e >>= 1, b = (b * b) % p) if (e & 1) r = (r * b) % p;
  return r === 1 ? 1 : -1;
}

/** Points of the (p−1)/2 by (q−1)/2 block below and above the diagonal of the p by q rectangle. */
export function eisenstein(p: number, q: number): { below: number; above: number } {
  let below = 0;
  for (let x = 1; x <= (p - 1) / 2; x++) below += Math.floor((q * x) / p);
  return { below, above: ((p - 1) / 2) * ((q - 1) / 2) - below };
}

/** Whether a rearrangement of 0..n−1 is an even (1) or odd (−1) one, from its cycles. */
export function signOf(perm: ArrayLike<number>): number {
  const seen = new Uint8Array(perm.length);
  let sign = 1;
  for (let i = 0; i < perm.length; i++) {
    if (seen[i]) continue;
    let length = 0;
    for (let j = i; !seen[j]; j = perm[j]) {
      seen[j] = 1;
      length++;
    }
    if (length % 2 === 0) sign = -sign;
  }
  return sign;
}

/** The cycles of a rearrangement, longest first. */
export function cyclesOf(perm: ArrayLike<number>): number[][] {
  const seen = new Uint8Array(perm.length);
  const out: number[][] = [];
  for (let i = 0; i < perm.length; i++) {
    const cycle: number[] = [];
    for (let j = i; !seen[j]; j = perm[j]) {
      seen[j] = 1;
      cycle.push(j);
    }
    if (cycle.length) out.push(cycle);
  }
  return out.sort((a, b) => b.length - a.length);
}

/** Multiplying by a on the clock of p, as a rearrangement of 0..p−1. */
export const multiplyShuffle = (a: number, p: number): number[] => Array.from({ length: p }, (_, x) => (a * x) % p);

/** Three deals of p·q cards into p rows and q columns: along the rows, down the columns, and along the diagonal. deal[card] is its cell, counted along the rows. */
export function deals(p: number, q: number): { rows: number[]; columns: number[]; diagonal: number[] } {
  const n = p * q;
  const cards = Array.from({ length: n }, (_, k) => k);
  return {
    rows: cards,
    columns: cards.map((k) => (k % p) * q + Math.floor(k / p)),
    diagonal: cards.map((k) => (k % p) * q + (k % q)),
  };
}

/** The rearrangement of cells that takes one deal to another. */
export function between(from: readonly number[], to: readonly number[]): number[] {
  const out = new Array<number>(from.length);
  from.forEach((cell, card) => (out[cell] = to[card]));
  return out;
}

export interface EvenColumns {
  /** Points under the diagonal in the even columns of the whole p by q rectangle. */
  under: number;
  /** Those points in the first half, which stay where they are. */
  staying: [number, number][];
  /** Points over the diagonal in the even columns of the second half: as many as under it there, give or take an even number. */
  turning: [number, number][];
}

/** Eisenstein's half turn: `turning`, sent from (x, y) to (p − x, q − y), fills the odd columns of the first half. */
export function evenColumns(p: number, q: number): EvenColumns {
  const out: EvenColumns = { under: 0, staying: [], turning: [] };
  for (let x = 2; x < p; x += 2) {
    const tall = Math.floor((q * x) / p);
    out.under += tall;
    if (x < p / 2) for (let y = 1; y <= tall; y++) out.staying.push([x, y]);
    else for (let y = tall + 1; y < q; y++) out.turning.push([x, y]);
  }
  return out;
}
