/**
 * Rotary position embedding (Jianlin Su and others, "RoFormer", 2021). Split a query or key of even length d into d/2
 * pairs; turn pair i of the vector at position m through the angle m·θᵢ, with θᵢ = base^(−2i/d). Because a rotation
 * by α followed by the transpose of a rotation by β is a rotation by α − β, the dot product of a rotated query at
 * position m with a rotated key at position n depends on the positions only through m − n.
 */

export function frequencies(d: number, base = 10000): number[] {
  return Array.from({ length: d / 2 }, (_, i) => base ** (-(2 * i) / d));
}

/** The vector rotated for position `m`. */
export function rotate(v: ArrayLike<number>, m: number, base = 10000): Float64Array {
  const d = v.length;
  if (d % 2) throw new Error('rotary positions need an even number of dimensions');
  const out = new Float64Array(d);
  frequencies(d, base).forEach((theta, i) => {
    const a = m * theta;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x = v[2 * i];
    const y = v[2 * i + 1];
    out[2 * i] = c * x - s * y;
    out[2 * i + 1] = s * x + c * y;
  });
  return out;
}

export function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** The attention score of query q at position m with key k at position n. */
export function rotaryScore(q: ArrayLike<number>, k: ArrayLike<number>, m: number, n: number, base = 10000): number {
  return dot(rotate(q, m, base), rotate(k, n, base));
}
