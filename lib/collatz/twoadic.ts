/**
 * The shortcut map T on the 2-adic integers, computed to finite precision.
 *
 * A 2-adic integer is an infinite binary expansion …b₂b₁b₀; the ordinary integers, negative ones
 * included (−1 = …111), and the rationals with odd denominators (1/3 = …10101011) are among them.
 * T(x) = x/2 or (3x + 1)/2 makes sense for all of them, and the parity of Tʲ(x) depends only on x mod
 * 2ʲ⁺¹. So the parity vector map Q(x) = Σ vⱼ(x)·2ʲ, with vⱼ the parity of Tʲ(x), is computed mod 2ᵏ
 * from x mod 2ᵏ, and is a bijection of Z/2ᵏ (Terras 1976). Lagarias (1985) showed that Q is a
 * measure-preserving homeomorphism of the 2-adic integers and that T is measure-preserving and
 * strongly mixing there. Q turns T into the shift: Q(T(x)) = (Q(x) − v₀)/2, the binary expansion with
 * its last digit dropped. Bernstein and Lagarias (1996) showed that the inverse map, mod 2ᵏ, is a
 * permutation of order 2ᵏ⁻⁴ for k ≥ 6.
 */

import { ONE, THREE, ZERO } from './core';

/** x mod 2ᵏ in 0..2ᵏ−1 for any integer x (the last k binary digits of its 2-adic expansion). */
export function mod2k(x: bigint, k: number): bigint {
  const m = ONE << BigInt(k);
  const r = x % m;
  return r < ZERO ? r + m : r;
}

/** Modular inverse of an odd q mod 2ᵏ (Newton iteration: y ← y(2 − qy)). */
export function inverseMod2k(q: bigint, k: number): bigint {
  if ((q & ONE) === ZERO) throw new RangeError('only odd numbers are invertible mod 2ᵏ');
  const m = ONE << BigInt(k);
  let y = ONE;
  for (let bits = 1; bits < k; bits *= 2) y = mod2k(y * (BigInt(2) - q * y), k);
  return mod2k(y, k) % m;
}

/** The last k binary digits of the 2-adic expansion of p/q (q odd). */
export function rationalMod2k(p: bigint, q: bigint, k: number): bigint {
  const qq = q < ZERO ? -q : q;
  const pp = q < ZERO ? -p : p;
  return mod2k(pp * inverseMod2k(qq, k), k);
}

/**
 * The first k parities of the T-orbit of the 2-adic integer whose last k digits are r, packed as the
 * number Q_k(r) = Σ vⱼ 2ʲ. Uses only r, as Terras's lemma says it may. Exact for k ≤ 30.
 */
export function parityCodeMod(r: number, k: number): number {
  // Track T^j of the class r mod 2^k: after j steps it is known mod 2^(k−j).
  let x = r;
  let code = 0;
  for (let j = 0; j < k; j++) {
    const v = x & 1;
    if (v) code += 2 ** j;
    x = v ? (3 * x + 1) / 2 : x / 2;
    // Keep x small: only its residue mod 2^(k−j−1) matters from here on.
    const m = 2 ** (k - j - 1);
    x = ((x % m) + m) % m;
  }
  return code;
}

/** Q mod 2ᵏ as a table: q[r] = Q_k(r). A bijection of 0..2ᵏ−1 (k ≤ 22). */
export function parityPermutation(k: number): Uint32Array {
  if (!Number.isInteger(k) || k < 1 || k > 22) throw new RangeError('k must be from 1 to 22');
  const size = 2 ** k;
  const q = new Uint32Array(size);
  for (let r = 0; r < size; r++) q[r] = parityCodeMod(r, k);
  return q;
}

/** The inverse permutation (Bernstein's Φ mod 2ᵏ). */
export function invertPermutation(q: Uint32Array): Uint32Array {
  const inv = new Uint32Array(q.length);
  for (let r = 0; r < q.length; r++) inv[q[r]] = r;
  return inv;
}

/** True if the table is a bijection of 0..n−1. */
export function isPermutation(q: Uint32Array): boolean {
  const seen = new Uint8Array(q.length);
  for (const v of q) {
    if (v >= q.length || seen[v]) return false;
    seen[v] = 1;
  }
  return true;
}

/** Cycle lengths of a permutation, and its order (the lcm of the lengths), as a BigInt. */
export function cycleStructure(q: Uint32Array): { lengths: Map<number, number>; order: bigint; fixed: number[] } {
  const seen = new Uint8Array(q.length);
  const lengths = new Map<number, number>();
  const fixed: number[] = [];
  let order = ONE;
  const g = (a: bigint, b: bigint): bigint => (b === ZERO ? a : g(b, a % b));
  for (let s = 0; s < q.length; s++) {
    if (seen[s]) continue;
    let len = 0;
    let x = s;
    while (!seen[x]) {
      seen[x] = 1;
      x = q[x];
      len++;
    }
    if (len === 1) fixed.push(s);
    lengths.set(len, (lengths.get(len) ?? 0) + 1);
    const L = BigInt(len);
    order = (order / g(order, L)) * L;
  }
  return { lengths, order, fixed };
}

/**
 * Check the conjugacy Q(T(x)) = shift(Q(x)) for every residue mod 2ᵏ: the first k − 1 parities of
 * T(x) are the parities of x with the first one dropped. Returns the number of residues that fail (0).
 */
export function conjugacyFailures(k: number): number {
  const size = 2 ** k;
  const half = 2 ** (k - 1);
  let failures = 0;
  for (let r = 0; r < size; r++) {
    const t = r & 1 ? (3 * r + 1) / 2 : r / 2;
    const left = parityCodeMod(((t % half) + half) % half, k - 1);
    const right = Math.floor(parityCodeMod(r, k) / 2);
    if (left !== right) failures++;
  }
  return failures;
}

/** One step of T on a 2-adic integer known mod 2ᵏ; the result is known mod 2ᵏ⁻¹. */
export function stepMod(x: bigint, k: number): bigint {
  const t = (x & ONE) === ZERO ? x >> ONE : (THREE * x + ONE) >> ONE;
  return mod2k(t, Math.max(0, k - 1));
}

/** Binary digits of r mod 2ᵏ, most significant first, padded to k digits. */
export function binaryDigits(r: bigint | number, k: number): string {
  const s = r.toString(2);
  return s.length >= k ? s.slice(-k) : '0'.repeat(k - s.length) + s;
}
