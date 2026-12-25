import { gaussians } from './nbody';

/**
 * The first rungs of the distance ladder.
 *
 * LEAVITT: the 25 pulsating stars of the Small Magellanic Cloud in H. S. Leavitt and E. C. Pickering,
 * Harvard Circular 173 (1912): her periods in days, and today's dust-free mean magnitudes W = I −
 * 1.55(V − I) from OGLE, as tabulated in arXiv:2502.17438, Table 1 (retrieved 2026-12-25). The two
 * brightest are too bright for OGLE and come from other sources given there.
 */
export const LEAVITT: readonly (readonly [period: number, w: number])[] = [
  [1.253, 15.96], [1.664, 15.784], [1.762, 15.679], [1.875, 15.634], [2.174, 15.473], [2.913, 14.689], [3.501, 14.93], [4.289, 14.506], [4.547, 14.377],
  [4.987, 14.081], [5.311, 14.038], [5.323, 14.124], [6.293, 13.798], [6.65, 13.76], [7.483, 13.613], [8.397, 13.502], [10.336, 13.291], [11.645, 13.052],
  [12.417, 13.246], [13.08, 12.995], [13.47, 12.788], [16.75, 12.544], [31.94, 11.365], [65.8, 10.111], [127, 9.315],
];
/**
 * Ten stars of the same kind near the Sun, with parallaxes from the Hubble telescope: G. F. Benedict
 * et al., AJ 133, 1810 (2007), arXiv:astro-ph/0612465, Tables 2 and 14. Period, V and I magnitudes,
 * parallax and its error in thousandths of an arcsecond.
 */
export const NEARBY: readonly { name: string; period: number; v: number; i: number; parallax: number; error: number }[] = [
  { name: 'ℓ Carinae', period: 35.551341, v: 3.732, i: 2.557, parallax: 2.01, error: 0.2 },
  { name: 'ζ Geminorum', period: 10.15073, v: 3.911, i: 3.085, parallax: 2.78, error: 0.18 },
  { name: 'β Doradus', period: 9.842425, v: 3.751, i: 2.943, parallax: 3.14, error: 0.16 },
  { name: 'W Sagittarii', period: 7.594904, v: 4.667, i: 3.862, parallax: 2.28, error: 0.2 },
  { name: 'X Sagittarii', period: 7.012877, v: 4.556, i: 3.661, parallax: 3, error: 0.18 },
  { name: 'Y Sagittarii', period: 5.77338, v: 5.743, i: 4.814, parallax: 2.13, error: 0.29 },
  { name: 'δ Cephei', period: 5.36627, v: 3.96, i: 3.204, parallax: 3.66, error: 0.15 },
  { name: 'FF Aquilae', period: 4.470916, v: 5.372, i: 4.51, parallax: 2.81, error: 0.18 },
  { name: 'T Vulpeculae', period: 4.435462, v: 5.752, i: 5.052, parallax: 1.9, error: 0.23 },
  { name: 'RT Aurigae', period: 3.72819, v: 5.464, i: 4.778, parallax: 2.4, error: 0.19 },
];
/** Magnitude the star would have at 10 parsecs, with the effect of dust removed by the colour. */
export const absolute = (s: (typeof NEARBY)[number]) => s.i - 1.55 * (s.v - s.i) - 5 * Math.log10(100 / s.parallax);
export const absoluteError = (s: (typeof NEARBY)[number]) => ((5 / Math.LN10) * s.error) / s.parallax;
/** Distance in light years for a difference between apparent and absolute magnitude. */
export const lightYears = (modulus: number) => 32.61564 * 10 ** (modulus / 5);
/** Mean of y − slope·x with weights: the height of a line of known slope. */
export function height(points: readonly (readonly [x: number, y: number, error: number])[], slope: number): number {
  let s = 0;
  let w = 0;
  for (const [x, y, e] of points) {
    s += (y - slope * x) / (e * e);
    w += 1 / (e * e);
  }
  return w ? s / w : NaN;
}
/** Least-squares straight line. */
export function fitLine(points: readonly (readonly number[])[]): { slope: number; at0: number } {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p[0], 0) / n;
  const my = points.reduce((s, p) => s + p[1], 0) / n;
  const sxx = points.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  const slope = points.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / sxx;
  return { slope, at0: my - slope * mx };
}
/**
 * Hubble's own table: name, distance in millions of parsecs as he believed it, speed in km/s.
 * E. Hubble, PNAS 15, 168 (1929), Table 1. The speeds are mostly V. M. Slipher's. Hubble's distances
 * are too small, by seven times or so for the farther ones.
 */
export const HUBBLE_1929: readonly (readonly [name: string, distance: number, speed: number])[] = [
  ['Small Magellanic Cloud', 0.032, 170], ['Large Magellanic Cloud', 0.034, 290], ['NGC 6822', 0.214, -130], ['Messier 33', 0.263, -70], ['Messier 32', 0.275, -185], ['Andromeda', 0.275, -220],
  ['Messier 101', 0.45, 200], ['Messier 94', 0.5, 290], ['Messier 51', 0.5, 270], ['NGC 4449', 0.63, 200], ['NGC 4214', 0.8, 300], ['Messier 81', 0.9, -30], ['Messier 66', 0.9, 650],
  ['Messier 64', 0.9, 150], ['Messier 83', 0.9, 500], ['Messier 77', 1, 920], ['Messier 63', 1.1, 450], ['NGC 7331', 1.1, 500], ['Messier 106', 1.4, 500], ['NGC 4151', 1.7, 960],
  ['Messier 85', 2, 500], ['Messier 49', 2, 850], ['Messier 87', 2, 800], ['Messier 60', 2, 1090],
];

/**
 * A pretend distance ladder with three rungs. Everything is in magnitudes, where 0.1 is about 5% in distance:
 * the zero point rests on `anchor` (a share of the distance), each of `hosts` galaxies ties pulsating stars
 * to one supernova, and a mistake shared by all the pulsating stars of the second rung never averages out.
 */
export interface Ladder {
  anchor: number;
  hosts: number;
  mistake: number;
}
export const SCATTER = { cepheids: 0.07, supernova: 0.13, far: 300 } as const;
/** Error of the Hubble constant in magnitudes: from the anchor, the hosts, and the far supernovae. */
export const ladderErrors = (l: Ladder) => [(5 / Math.LN10) * l.anchor, Math.hypot(SCATTER.cepheids, SCATTER.supernova) / Math.sqrt(l.hosts), SCATTER.supernova / Math.sqrt(SCATTER.far)] as const;
/** Climb the ladder `trials` times in a universe whose Hubble constant is `truth`, and return the answers. */
export function climb(l: Ladder, truth: number, trials: number, seed: number): number[] {
  const g = gaussians(seed);
  return Array.from({ length: trials }, () => {
    let m = l.mistake + (5 / Math.LN10) * l.anchor * g();
    let s = 0;
    for (let i = 0; i < l.hosts; i++) s += SCATTER.cepheids * g() + SCATTER.supernova * g();
    m += s / l.hosts;
    // The mean of the far supernovae, drawn at once.
    m += (SCATTER.supernova / Math.sqrt(SCATTER.far)) * g();
    // Stars believed fainter than they are put everything too near, and the expansion too fast.
    return truth * 10 ** (m / 5);
  });
}
