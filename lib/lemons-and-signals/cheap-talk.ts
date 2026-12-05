/**
 * Crawford and Sobel’s cheap talk in its uniform–quadratic form. The state θ
 * is uniform on [0, 1] and only the sender (an adviser) sees it. The receiver
 * takes an action y and loses (y − θ)²; the sender loses (y − θ − b)², so he
 * always wants an action b higher. Messages are free and unverifiable.
 *
 * Every equilibrium is a partition: the sender only reveals which of N
 * intervals θ lies in, and the receiver takes the interval’s midpoint. At each
 * boundary the sender must be indifferent between the two neighbouring
 * actions, which gives a_{i+1} = 2a_i − a_{i−1} + 4b, solved by
 * a_i = i/N + 2b·i(i − N). The intervals must have positive length, so
 * N is possible only while 2b·N(N − 1) < 1.
 */

/** Boundaries 0 = a_0 < a_1 < … < a_N = 1 of the N-interval equilibrium. */
export function partition(n: number, bias: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => i / n + 2 * bias * i * (i - n));
}

/** The largest number of intervals an equilibrium can have, capped at `cap` (b = 0 allows any number). */
export function maxIntervals(bias: number, cap = 40): number {
  let n = 1;
  while (n < cap && 2 * bias * (n + 1) * n < 1) n++;
  return n;
}

/** The receiver’s action for each interval: its midpoint. */
export function actions(bounds: readonly number[]): number[] {
  return bounds.slice(1).map((a, i) => (bounds[i] + a) / 2);
}

/** Which interval (message) the state θ falls in. */
export function messageFor(theta: number, bounds: readonly number[]): number {
  for (let i = 1; i < bounds.length; i++) if (theta < bounds[i]) return i - 1;
  return bounds.length - 2;
}

/** The receiver’s expected loss: Σ length³ / 12, which equals 1/(12N²) + b²(N² − 1)/3 in equilibrium. */
export function receiverLoss(bounds: readonly number[]): number {
  let s = 0;
  for (let i = 1; i < bounds.length; i++) s += Math.pow(bounds[i] - bounds[i - 1], 3);
  return s / 12;
}

/** Closed form of the receiver’s expected loss in the N-interval equilibrium. */
export function equilibriumLoss(n: number, bias: number): number {
  return 1 / (12 * n * n) + (bias * bias * (n * n - 1)) / 3;
}

/** Letting the adviser decide outright: he picks θ + b, so the receiver loses b². */
export function delegationLoss(bias: number): number {
  return bias * bias;
}

/**
 * Start from a first boundary a_1 and apply the indifference condition
 * forward until the boundaries pass 1. An equilibrium is a starting point
 * whose sequence lands exactly on 1.
 */
export function shoot(a1: number, bias: number, limit = 60): number[] {
  const seq = [0, a1];
  while (seq[seq.length - 1] < 1 && seq.length < limit) {
    const n = seq.length;
    const next = 2 * seq[n - 1] - seq[n - 2] + 4 * bias;
    if (next <= seq[n - 1]) break;
    seq.push(next);
  }
  return seq;
}
