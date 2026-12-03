/**
 * Corner growth, as last-passage percolation.
 *
 * Give every site of a quarter-plane grid an independent exponential waiting
 * time. Let T(i, j) be the earliest time site (i, j) can be occupied, given that
 * it must wait for its own clock after both of its neighbours below and to the
 * left are already occupied. That recursion,
 *
 *   T(i, j) = max(T(i-1, j), T(i, j-1)) + w(i, j),
 *
 * is the same thing as a growing cluster in a corner: the occupied set at time
 * t is {(i, j) : T(i, j) <= t}, and it spreads outward with a ragged interface.
 *
 * Two facts about it are checked numerically in
 * `__tests__/random-matrix/everywhere.test.ts`:
 *
 *   - the interface settles onto the deterministic shape (sqrt(x) + sqrt(y))^2 = t,
 *     so along the diagonal T(n, n) grows like 4n;
 *   - the fluctuation of T(n, n) about 4n is of order n^(1/3), far smaller than
 *     the n^(1/2) that a sum of independent waiting times would give.
 *
 * The claim that the limiting fluctuation law is Tracy–Widom itself is a
 * theorem of the exactly solvable corner of this subject, not something this
 * file establishes; the demo checks the exponent and the constants and says so.
 */

type Random = () => number;

/** An exponential waiting time with rate 1. */
export function exponential(random: Random): number {
  let u = random();
  while (u <= 0) u = random();
  return -Math.log(u);
}

/**
 * The full table of passage times on a size-by-size grid.
 *
 * Row-major, `times[i * size + j]`. O(size^2) work and memory, which is what
 * makes an animation of the interface affordable.
 */
export function passageTimes(size: number, random: Random): Float64Array {
  const t = new Float64Array(size * size);
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      const w = exponential(random);
      const below = i > 0 ? t[(i - 1) * size + j] : -Infinity;
      const left = j > 0 ? t[i * size + (j - 1)] : -Infinity;
      const wait = i === 0 && j === 0 ? 0 : Math.max(below, left);
      t[i * size + j] = wait + w;
    }
  }
  return t;
}

/** The diagonal passage time T(n, n), the quantity with the n^(1/3) fluctuation. */
export function diagonalPassageTime(size: number, random: Random): number {
  // Only the previous row is needed, so this costs O(size) memory and can be
  // run for much larger grids than the full table above.
  const row = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    let left = -Infinity;
    for (let j = 0; j < size; j++) {
      const w = exponential(random);
      const below = i > 0 ? row[j] : -Infinity;
      const wait = i === 0 && j === 0 ? 0 : Math.max(below, left);
      const value = wait + w;
      row[j] = value;
      left = value;
    }
  }
  return row[size - 1];
}

/**
 * The deterministic limit shape: the occupied region at time t fills
 * {(x, y) : (sqrt(x) + sqrt(y))^2 <= t}.
 *
 * Returns the y at which the boundary crosses a given x, or 0 past the tip.
 */
export function limitShapeY(x: number, t: number): number {
  if (x >= t) return 0;
  const root = Math.sqrt(t) - Math.sqrt(x);
  return root * root;
}

/**
 * The Tracy–Widom centring and scaling for the diagonal passage time:
 * (T(n,n) - 4n) / (2^(4/3) n^(1/3)).
 *
 * Both constants are checked against simulation rather than taken on trust.
 */
export function passageScale(time: number, n: number): number {
  return (time - 4 * n) / (Math.pow(2, 4 / 3) * Math.pow(n, 1 / 3));
}
