/**
 * Von Thünen's isolated state (1826): a market town on a featureless plain,
 * farmers who pay to haul their crops to it, and land that goes to whoever
 * bids the most rent. A crop's bid rent at distance d (per hectare per year)
 * is what is left of its market value after production and freight:
 *
 *   rent(d) = yield × (price − cost) − yield × freight × d.
 *
 * Every crop's bid rent is a falling straight line; the upper envelope of the
 * lines decides the land use, and on a plain that sorts the crops into rings.
 * A river (or a road) where freight is cheaper stretches the rings along it.
 */

export interface Crop {
  name: string;
  /** tonnes per hectare per year */
  yield: number;
  /** market price, $ per tonne */
  price: number;
  /** production cost, $ per tonne */
  cost: number;
  /** freight overland, $ per tonne per km */
  freight: number;
}

/**
 * An illustrative landscape (made-up but plausible numbers) with von Thünen's
 * ordering: perishable, bulky produce near town, firewood next (heavy, so
 * costly to haul), then grain, then livestock that walk to market cheaply.
 * Rings: gardens to 9.1 km, forest to 22.2 km, grain to 57.1 km, ranching to 100 km.
 */
export const THUNEN_CROPS: Crop[] = [
  { name: 'Market gardens and dairy', yield: 20, price: 100, cost: 60, freight: 2 },
  { name: 'Firewood forest', yield: 15, price: 50, cost: 10, freight: 1.2 },
  { name: 'Grain', yield: 3, price: 200, cost: 100, freight: 1.5 },
  { name: 'Livestock ranching', yield: 1, price: 300, cost: 200, freight: 1 },
];

/** Bid rent at distance d, $ per hectare per year; `freightScale` multiplies every freight rate. */
export function bidRent(crop: Crop, d: number, freightScale = 1): number {
  return crop.yield * (crop.price - crop.cost) - crop.yield * crop.freight * freightScale * d;
}

/** The distance at which a crop's bid rent falls to zero: the edge of where it could be grown at all. */
export function rentZero(crop: Crop, freightScale = 1): number {
  const slope = crop.yield * crop.freight * freightScale;
  const margin = crop.price - crop.cost;
  if (margin <= 0) return 0;
  return slope > 0 ? margin / (crop.freight * freightScale) : Infinity;
}

/** The crop that bids most at distance d (its index), or −1 where no crop pays a positive rent. */
export function landUse(crops: Crop[], d: number, freightScale = 1): number {
  let best = -1;
  let bestRent = 0;
  crops.forEach((c, i) => {
    const r = bidRent(c, d, freightScale);
    if (r > bestRent + 1e-12) {
      best = i;
      bestRent = r;
    }
  });
  return best;
}

/** The land rent actually paid at distance d: the upper envelope of the bid-rent lines, or 0. */
export function landRent(crops: Crop[], d: number, freightScale = 1): number {
  return crops.reduce((m, c) => Math.max(m, bidRent(c, d, freightScale)), 0);
}

export interface Ring {
  crop: number;
  from: number;
  to: number;
}

/**
 * The rings out to `maxD`, computed exactly: the land use can only change
 * where two bid-rent lines cross or a line reaches zero, so test the midpoint
 * of every interval between those breakpoints and merge neighbours. Crops
 * that never win get no ring; land beyond the last ring is wilderness.
 */
export function thunenRings(crops: Crop[], maxD: number, freightScale = 1): Ring[] {
  const breaks = new Set<number>([0, maxD]);
  crops.forEach((a, i) => {
    const z = rentZero(a, freightScale);
    if (z > 0 && z < maxD) breaks.add(z);
    crops.forEach((b, j) => {
      if (j <= i) return;
      const sa = a.yield * a.freight * freightScale;
      const sb = b.yield * b.freight * freightScale;
      if (Math.abs(sa - sb) < 1e-12) return;
      const d = (a.yield * (a.price - a.cost) - b.yield * (b.price - b.cost)) / (sa - sb);
      if (d > 0 && d < maxD) breaks.add(d);
    });
  });
  const pts = [...breaks].sort((x, y) => x - y);
  const rings: Ring[] = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const crop = landUse(crops, (pts[k] + pts[k + 1]) / 2, freightScale);
    if (crop < 0) continue;
    const last = rings[rings.length - 1];
    if (last && last.crop === crop && Math.abs(last.to - pts[k]) < 1e-9) last.to = pts[k + 1];
    else rings.push({ crop, from: pts[k], to: pts[k + 1] });
  }
  return rings;
}

/**
 * Freight distance from a farm at (x, y) to a market town at (tx, ty), all in
 * km, when a straight river runs along y = 0 and hauling on it costs a
 * fraction `ratio` (0 < ratio < 1) of hauling overland. The cheapest route
 * is either straight overland, or overland to the river, downstream, and
 * overland again. The best land legs meet the river at the angle whose cosine
 * is `ratio` (light refracting into a faster medium, in reverse), which gives
 * the closed form |y|√(1 − r²) + |ty|√(1 − r²) + r|x − tx| whenever the
 * towns are far enough apart along the river for that route to exist.
 * With no river (`ratio` null or ≥ 1) it is the straight-line distance.
 */
export function freightDistance(x: number, y: number, tx: number, ty: number, ratio: number | null): number {
  const direct = Math.hypot(x - tx, y - ty);
  if (ratio === null || ratio >= 1 || ratio < 0) return direct;
  const s = Math.sqrt(1 - ratio * ratio);
  const legs = Math.abs(y) + Math.abs(ty);
  const along = Math.abs(x - tx);
  // the river leg must be long enough to accommodate both land legs at the refraction angle
  if (ratio > 0 && along < (legs * ratio) / s) return direct;
  return Math.min(direct, legs * s + ratio * along);
}
