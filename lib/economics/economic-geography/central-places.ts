/**
 * Central place theory: Walter Christaller (1933) and August Lösch (1940).
 * Villages sit on a triangular lattice, each with a hexagonal market area;
 * higher-order towns form a coarser triangular lattice whose market areas
 * each hold K of the areas one level down. K = 3 (the marketing principle),
 * K = 4 (transport) and K = 7 (administration) are Christaller's three.
 *
 * Lattice points are Eisenstein integers a + bρ with ρ = e^{iπ/3}; a point is
 * a centre of level L when it is a multiple of ω^L, where ω is the Eisenstein
 * integer of norm K: 1 + ρ for K = 3, 2 for K = 4, 2 + ρ for K = 7.
 */

export type K = 3 | 4 | 7;

/** Generators (a, b) = a + bρ, with norm a² + ab + b² = K. */
const GENERATOR: Record<K, [number, number]> = { 3: [1, 1], 4: [2, 0], 7: [2, 1] };

/** Eisenstein multiplication, using ρ² = ρ − 1. */
function mul([a, b]: [number, number], [c, d]: [number, number]): [number, number] {
  return [a * c - b * d, a * d + b * c + b * d];
}

/** Whether w divides z in the Eisenstein integers: z · conj(w) / N(w) has integer parts. */
function divides(w: [number, number], z: [number, number]): boolean {
  const n = w[0] * w[0] + w[0] * w[1] + w[1] * w[1];
  // conj(a + bρ) = (a + b) − bρ
  const [p, q] = mul(z, [w[0] + w[1], -w[1]]);
  return p % n === 0 && q % n === 0;
}

/** Screen-plane position of a + bρ for lattice spacing 1. */
export function latticePoint(a: number, b: number): [number, number] {
  return [a + b / 2, (b * Math.sqrt(3)) / 2];
}

/** The highest level (up to `maxLevel`) at which a + bρ is a central place. */
export function placeLevel(a: number, b: number, k: K, maxLevel: number): number {
  let w: [number, number] = [1, 0];
  let level = 0;
  for (let l = 1; l <= maxLevel; l++) {
    w = mul(w, GENERATOR[k]);
    if (!divides(w, [a, b])) break;
    level = l;
  }
  return level;
}

/**
 * Spacing between neighbouring centres of a level, and how far their
 * hexagonal market areas are turned relative to the villages'. Each level is
 * √K times as far apart and holds K times the area; K = 4 hexagons keep
 * their orientation, K = 3 turn by 30° and K = 7 by about 19.1° per level.
 */
export function levelGeometry(k: K, level: number) {
  const [a, b] = GENERATOR[k];
  const [x, y] = latticePoint(a, b);
  return { spacing: Math.pow(k, level / 2), rotation: level * Math.atan2(y, x) };
}

/**
 * Corners of the hexagonal market area of a centre at (cx, cy): the Voronoi
 * cell of a triangular lattice with this spacing, whose corners point between
 * the six nearest neighbours.
 */
export function marketHexagon(cx: number, cy: number, spacing: number, rotation: number): [number, number][] {
  const R = spacing / Math.sqrt(3);
  return Array.from({ length: 6 }, (_, i) => {
    const a = rotation + Math.PI / 6 + (i * Math.PI) / 3;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as [number, number];
  });
}

/**
 * How many places of each level one top-level market area serves, the top
 * town included: 1 town of the top level, then K − 1, K(K − 1), …, the
 * classic 1, 2, 6, 18, 54 for K = 3. Every place also offers all lower-order goods.
 */
export function hierarchyCounts(k: K, levels: number): number[] {
  return Array.from({ length: levels + 1 }, (_, i) => (i === 0 ? 1 : (k - 1) * Math.pow(k, i - 1)));
}

/**
 * Mean distance from the centre to a point spread evenly over a regular
 * n-gon of the given area. Splitting the polygon into 2n right triangles
 * with apothem ρ and half-angle α = π/n,
 *
 *   mean = (ρ / 3) (sec α tan α + ln(sec α + tan α)) / tan α,
 *
 * for unit area 0.4036 (triangle), 0.3826 (square), 0.3772 (hexagon); a
 * circle, which cannot tile, would give 2/(3√π) = 0.3761.
 */
export function meanDistanceToCentre(sides: number, area = 1): number {
  const alpha = Math.PI / sides;
  const tan = Math.tan(alpha);
  const sec = 1 / Math.cos(alpha);
  const rho = Math.sqrt(area / (sides * tan));
  return ((rho / 3) * (sec * tan + Math.log(sec + tan))) / tan;
}

/**
 * Area each town can serve when towns are spaced as widely as possible on a
 * lattice whose tiles are regular n-gons, yet every customer is within range
 * r: the tile's corners must sit on the range circle, so the tile is the
 * n-gon with circumradius r. Hexagons serve (3√3/2) r² ≈ 2.60 r², squares
 * 2 r², triangles (3√3/4) r² ≈ 1.30 r²: Lösch's case for the hexagon.
 */
export function areaPerTown(sides: 3 | 4 | 6, range: number): number {
  return (sides / 2) * range * range * Math.sin((2 * Math.PI) / sides);
}

/** Index of the nearest site to (x, y), or −1 with no sites. */
export function nearestSite(sites: [number, number][], x: number, y: number): number {
  let best = -1;
  let bestD = Infinity;
  sites.forEach(([sx, sy], i) => {
    const d = (sx - x) * (sx - x) + (sy - y) * (sy - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/**
 * Customers per town and one step of Lloyd's relaxation over a w × h region
 * sampled on a `grid` × `grid` raster: each town serves the customers nearer
 * to it than to any other (and within `range`, if given) and moves to their
 * centre of mass. Repeating this from random towns pulls the market areas
 * toward a honeycomb.
 */
export function marketAreas(sites: [number, number][], w: number, h: number, grid: number, range = Infinity) {
  const count = new Array<number>(sites.length).fill(0);
  const sx = new Array<number>(sites.length).fill(0);
  const sy = new Array<number>(sites.length).fill(0);
  let unserved = 0;
  for (let j = 0; j < grid; j++) {
    for (let i = 0; i < grid; i++) {
      const x = ((i + 0.5) * w) / grid;
      const y = ((j + 0.5) * h) / grid;
      const k = nearestSite(sites, x, y);
      if (k < 0 || Math.hypot(sites[k][0] - x, sites[k][1] - y) > range) {
        unserved++;
        continue;
      }
      count[k]++;
      sx[k] += x;
      sy[k] += y;
    }
  }
  const total = grid * grid;
  return {
    /** share of all customers served by each town */
    share: count.map((c) => c / total),
    unservedShare: unserved / total,
    /** where each town would move: the centre of its customers (or where it is, with none) */
    centroids: sites.map(([x, y], k) => (count[k] ? ([sx[k] / count[k], sy[k] / count[k]] as [number, number]) : ([x, y] as [number, number]))),
  };
}
