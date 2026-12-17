/**
 * Bessel functions of the first kind J_m (integer order m ≥ 0) and their zeros j_{m,n}, the
 * numbers that set the pitches of a circular drum. A drum of radius 1 clamped at its rim has the
 * modes J_m(j_{m,n} r) cos(mθ), vibrating at frequencies proportional to j_{m,n}.
 *
 * J_m is computed by Miller's backward recurrence: run J_{k−1} = (2k/x)J_k − J_{k+1} downward
 * from a high order where J is negligible, starting from an arbitrary tiny value, then normalise
 * with the identity J_0 + 2(J_2 + J_4 + …) = 1. The downward direction is the stable one, so the
 * result is accurate to about 1e−14 for every order and argument used here.
 */

/** J_m(x) for integer m ≥ 0 and real x (J_m(−x) = (−1)^m J_m(x)). */
export function besselJ(m: number, x: number): number {
  const order = Math.max(0, Math.round(m));
  if (!Number.isFinite(x)) return 0;
  if (x < 0) return (order % 2 ? -1 : 1) * besselJ(order, -x);
  if (x === 0) return order === 0 ? 1 : 0;
  // Start well above both the order and the argument.
  const big = Math.max(order, x);
  let top = 2 * Math.floor((big + 20 + Math.sqrt(60 * big)) / 2);
  if (top < order + 2) top = order + 2;
  let next = 0; // J_{k+1}
  let current = 1e-30; // J_k
  let sum = 0;
  let result = 0;
  for (let k = top; k > 0; k--) {
    const prev = ((2 * k) / x) * current - next; // J_{k−1}
    next = current;
    current = prev;
    if (k - 1 === order) result = current;
    if ((k - 1) % 2 === 0 && k - 1 > 0) sum += 2 * current;
    // Rescale to stay inside the floating-point range.
    if (Math.abs(current) > 1e250) {
      current *= 1e-250;
      next *= 1e-250;
      sum *= 1e-250;
      result *= 1e-250;
    }
  }
  sum += current; // J_0 term
  return result / sum;
}

const zeroCache = new Map<string, number>();

/**
 * The n-th positive zero j_{m,n} of J_m (n ≥ 1). Sign changes are bracketed on a fine grid
 * starting just above m (J_m has no zero below m) and then refined by bisection to 1e−13.
 */
export function besselZero(m: number, n: number): number {
  const order = Math.max(0, Math.round(m));
  const which = Math.max(1, Math.round(n));
  const key = `${order},${which}`;
  const cached = zeroCache.get(key);
  if (cached !== undefined) return cached;
  let found = 0;
  let a = Math.max(1e-6, order);
  let fa = besselJ(order, a);
  const step = 0.05;
  for (;;) {
    const b = a + step;
    const fb = besselJ(order, b);
    if (fa === 0 || fa * fb < 0) {
      found++;
      if (found === which) {
        let lo = a;
        let hi = b;
        let flo = fa;
        for (let i = 0; i < 80 && hi - lo > 1e-14; i++) {
          const mid = (lo + hi) / 2;
          const fm = besselJ(order, mid);
          if (flo * fm <= 0) hi = mid;
          else {
            lo = mid;
            flo = fm;
          }
        }
        const root = (lo + hi) / 2;
        zeroCache.set(key, root);
        return root;
      }
    }
    a = b;
    fa = fb;
  }
}

/**
 * The drum mode (m, n) at polar point (r, θ) of the unit disc: J_m(j_{m,n} r) cos(mθ), and 0
 * outside the disc.
 */
export function drumMode(m: number, n: number, r: number, theta: number): number {
  if (r > 1) return 0;
  return besselJ(m, besselZero(m, n) * r) * Math.cos(m * theta);
}

/** ∫∫ (mode)² over the unit disc: (π/2) J_{m+1}(j_{m,n})², doubled for m = 0. */
export function drumModeNorm(m: number, n: number): number {
  const j = besselJ(m + 1, besselZero(m, n));
  return (Math.PI / 2) * j * j * (m === 0 ? 2 : 1);
}

/**
 * How strongly a sharp blow at radius r0 (on the line θ = 0) excites mode (m, n): the mode's value
 * there divided by its norm, the coefficient of the blow in the expansion of the initial velocity.
 */
export function strikeWeight(m: number, n: number, r0: number): number {
  return drumMode(m, n, r0, 0) / drumModeNorm(m, n);
}
