/**
 * Polar codes on the erasure channel, where everything can be computed exactly. Combining two uses of a
 * channel with erasure rate e gives one worse channel, 2e − e², and one better, e². Repeating sorts the
 * uses into nearly perfect and nearly useless ones.
 */
export function polarise(e: number, stages: number): number[] {
  let z = [e];
  for (let s = 0; s < stages; s++) z = z.flatMap((v) => [2 * v - v * v, v * v]);
  return z;
}

/** Multiply by Arıkan's matrix: butterflies of (a, b) → (a + b, b). Self-inverse. */
export function polarTransform(u: readonly number[]): number[] {
  const x = [...u];
  for (let half = 1; half < x.length; half *= 2) for (let i = 0; i < x.length; i++) if (!(i & half)) x[i] ^= x[i + half];
  return x;
}

/**
 * Successive cancellation on erasures: null marks an unknown bit. `frozen[i]` says input i was fixed at 0.
 * Returns the decoded inputs, null where decoding got stuck; everything after the first unknown is
 * computed as if later bits could still be used, so a null is honest.
 */
export function polarDecode(received: readonly (number | null)[], frozen: readonly boolean[]): (number | null)[] {
  const u: (number | null)[] = [];
  const go = (y: readonly (number | null)[], from: number): (number | null)[] => {
    if (y.length === 1) {
      const v = frozen[from] ? 0 : y[0];
      u[from] = v;
      return [v];
    }
    const h = y.length / 2;
    const top = Array.from({ length: h }, (_, i) => xor(y[i], y[i + h]));
    const a = go(top, from);
    const bottom = Array.from({ length: h }, (_, i) => y[i + h] ?? xor(y[i], a[i]));
    const b = go(bottom, from + h);
    return [...a.map((v, i) => xor(v, b[i])), ...b];
  };
  go(received, 0);
  return u;
}

const xor = (a: number | null, b: number | null): number | null => (a === null || b === null ? null : a ^ b);

/** The k most reliable inputs carry the message; the rest are frozen. */
export function frozenSet(e: number, stages: number, k: number): boolean[] {
  const z = polarise(e, stages);
  const order = z.map((_, i) => i).sort((a, b) => z[a] - z[b] || b - a);
  const frozen = z.map(() => true);
  for (const i of order.slice(0, k)) frozen[i] = false;
  return frozen;
}
