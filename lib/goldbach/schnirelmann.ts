/**
 * Schnirelmann density: σ(A) = inf over n ≥ 1 of A(n)/n, where A(n) counts the members of A from 1
 * to n. Schnirelmann (1930): if 0 is in both sets, σ(A + B) ≥ σ(A) + σ(B) − σ(A)σ(B), and once a
 * density reaches ½, one more copy covers everything. Mann (1942): σ(A + B) ≥ min(1, σ(A) + σ(B)).
 */
export interface Density {
  /** min over 1 ≤ n ≤ N of A(n)/n. */
  value: number;
  /** Where the minimum is reached first. */
  at: number;
}

export function density(set: Uint8Array): Density {
  let count = 0;
  let value = 1;
  let at = 1;
  for (let n = 1; n < set.length; n++) {
    count += set[n] ? 1 : 0;
    if (count / n < value) {
      value = count / n;
      at = n;
    }
  }
  return { value, at };
}

/** A + B up to the length of the tables. */
export function sumset(a: Uint8Array, b: Uint8Array): Uint8Array {
  const N = Math.min(a.length, b.length) - 1;
  const members: number[] = [];
  for (let i = 0; i <= N; i++) if (b[i]) members.push(i);
  const out = new Uint8Array(N + 1);
  for (let i = 0; i <= N; i++) {
    if (!a[i]) continue;
    for (const m of members) {
      if (i + m > N) break;
      out[i + m] = 1;
    }
  }
  return out;
}

/** The first number from 1 on that the set misses, or 0. */
export function firstMissing(set: Uint8Array): number {
  for (let n = 1; n < set.length; n++) if (!set[n]) return n;
  return 0;
}
