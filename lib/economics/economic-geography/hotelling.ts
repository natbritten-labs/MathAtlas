/**
 * Hotelling's linear city (1929): customers spread evenly along a beach of
 * length 1 and walk to the nearest vendor. With prices fixed, vendors compete
 * only by where they stand; with prices free, where they stand changes how
 * hard they must compete on price.
 */

/**
 * Market shares on [0, 1] when each customer buys from the nearest vendor
 * and vendors at the same spot split their customers equally.
 */
export function marketShares(positions: number[]): number[] {
  const n = positions.length;
  const order = positions.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0]);
  // group vendors standing at the same point
  const groups: { p: number; members: number[] }[] = [];
  for (const [p, i] of order) {
    const last = groups[groups.length - 1];
    if (last && Math.abs(last.p - p) < 1e-12) last.members.push(i);
    else groups.push({ p, members: [i] });
  }
  const shares = new Array<number>(n).fill(0);
  groups.forEach((g, k) => {
    const left = k === 0 ? 0 : (groups[k - 1].p + g.p) / 2;
    const right = k === groups.length - 1 ? 1 : (g.p + groups[k + 1].p) / 2;
    for (const i of g.members) shares[i] = (right - left) / g.members.length;
  });
  return shares;
}

/** Average distance a customer walks to the nearest vendor. */
export function averageWalk(positions: number[]): number {
  const ps = [...positions].sort((a, b) => a - b);
  if (!ps.length) return NaN;
  // ∫ over each gap of the distance to the nearer end: first and last stretches run to the ends of the beach
  let total = (ps[0] * ps[0]) / 2 + ((1 - ps[ps.length - 1]) * (1 - ps[ps.length - 1])) / 2;
  for (let i = 0; i < ps.length - 1; i++) {
    const g = ps[i + 1] - ps[i];
    total += (g * g) / 4;
  }
  return total;
}

/** The spacing that minimises the average walk for n vendors: (2i − 1)/(2n). */
export function optimalPositions(n: number): number[] {
  return Array.from({ length: n }, (_, i) => (2 * i + 1) / (2 * n));
}

/**
 * Vendor i's best place to stand given everyone else, searched over a grid of
 * `steps + 1` evenly spaced spots. Ties go to the spot nearest where the vendor
 * already is, so a vendor with nothing to gain stays put.
 */
export function bestResponse(positions: number[], i: number, steps = 100): number {
  let best = positions[i];
  let bestShare = marketShares(positions)[i];
  const trial = [...positions];
  for (let k = 0; k <= steps; k++) {
    const p = k / steps;
    trial[i] = p;
    const share = marketShares(trial)[i];
    if (share > bestShare + 1e-9 || (Math.abs(share - bestShare) <= 1e-9 && Math.abs(p - positions[i]) < Math.abs(best - positions[i]))) {
      best = p;
      bestShare = share;
    }
  }
  return best;
}

/**
 * Price competition with quadratic walking costs, after d'Aspremont,
 * Gabszewicz and Thisse (1979). Shops at x1 ≤ x2 sell at marginal cost c; a
 * customer at x pays pᵢ + t(x − xᵢ)². Each shop sets its price as a best
 * response to the other's; the Nash equilibrium is
 *
 *   p1 = c + ⅔ t Δ (1 + m),  p2 = c + ⅔ t Δ (2 − m),
 *
 * with Δ = x2 − x1 and m = (x1 + x2)/2. Shop 1 sells to everyone left of
 * (1 + m)/3. With both shops at one spot, prices fall to cost (Bertrand).
 */
export function priceEquilibrium(x1: number, x2: number, t: number, c = 0) {
  const lo = Math.min(x1, x2);
  const hi = Math.max(x1, x2);
  const delta = hi - lo;
  const m = (lo + hi) / 2;
  let pLo = c + (2 / 3) * t * delta * (1 + m);
  let pHi = c + (2 / 3) * t * delta * (2 - m);
  let shareLo = delta > 1e-12 ? (1 + m) / 3 : 0.5;
  if (delta <= 1e-12) {
    pLo = c;
    pHi = c;
  }
  shareLo = Math.min(1, Math.max(0, shareLo));
  const swap = x1 > x2;
  const [p1, p2] = swap ? [pHi, pLo] : [pLo, pHi];
  const [s1, s2] = swap ? [1 - shareLo, shareLo] : [shareLo, 1 - shareLo];
  return { p1, p2, share1: s1, share2: s2, profit1: (p1 - c) * s1, profit2: (p2 - c) * s2 };
}

/** The price a customer at x pays, walking included, at a shop at `at` charging `price`. */
export function deliveredPrice(price: number, at: number, x: number, t: number): number {
  return price + t * (x - at) * (x - at);
}
