/**
 * The gravity model of trade (Tinbergen 1962): trade between two countries
 * rises with the product of their economic sizes and falls with the distance
 * between them,
 *
 *   T_ij = G · Y_i · Y_j / D_ij^θ,
 *
 * and taking logs makes it a linear regression,
 *   log T_ij = log G + log(Y_i Y_j) − θ log D_ij.
 * Estimates of the distance elasticity θ cluster around 1.
 */

import { normal, seededRandom } from './zipf';

export interface Economy {
  name: string;
  short: string;
  /** latitude and longitude of the capital, degrees */
  lat: number;
  lon: number;
  /** GDP in trillions of US dollars, 2023, at market exchange rates, rounded */
  gdp: number;
}

/**
 * Twenty-two large economies, placed at their capitals. GDP figures are
 * approximate 2023 values (World Bank and IMF estimates agree to the
 * rounding shown) and serve only to size the countries.
 */
export const ECONOMIES: Economy[] = [
  { name: 'United States', short: 'US', lat: 38.9, lon: -77.0, gdp: 27 },
  { name: 'China', short: 'CN', lat: 39.9, lon: 116.4, gdp: 18 },
  { name: 'Germany', short: 'DE', lat: 52.5, lon: 13.4, gdp: 4.5 },
  { name: 'Japan', short: 'JP', lat: 35.7, lon: 139.7, gdp: 4.2 },
  { name: 'India', short: 'IN', lat: 28.6, lon: 77.2, gdp: 3.6 },
  { name: 'United Kingdom', short: 'UK', lat: 51.5, lon: -0.1, gdp: 3.3 },
  { name: 'France', short: 'FR', lat: 48.9, lon: 2.3, gdp: 3.0 },
  { name: 'Italy', short: 'IT', lat: 41.9, lon: 12.5, gdp: 2.3 },
  { name: 'Brazil', short: 'BR', lat: -15.8, lon: -47.9, gdp: 2.2 },
  { name: 'Canada', short: 'CA', lat: 45.4, lon: -75.7, gdp: 2.1 },
  { name: 'Russia', short: 'RU', lat: 55.8, lon: 37.6, gdp: 2.0 },
  { name: 'Mexico', short: 'MX', lat: 19.4, lon: -99.1, gdp: 1.8 },
  { name: 'Australia', short: 'AU', lat: -35.3, lon: 149.1, gdp: 1.7 },
  { name: 'South Korea', short: 'KR', lat: 37.6, lon: 127.0, gdp: 1.7 },
  { name: 'Spain', short: 'ES', lat: 40.4, lon: -3.7, gdp: 1.6 },
  { name: 'Indonesia', short: 'ID', lat: -6.2, lon: 106.8, gdp: 1.4 },
  { name: 'Netherlands', short: 'NL', lat: 52.4, lon: 4.9, gdp: 1.1 },
  { name: 'Turkey', short: 'TR', lat: 39.9, lon: 32.9, gdp: 1.1 },
  { name: 'Saudi Arabia', short: 'SA', lat: 24.7, lon: 46.7, gdp: 1.1 },
  { name: 'Switzerland', short: 'CH', lat: 46.9, lon: 7.4, gdp: 0.88 },
  { name: 'Argentina', short: 'AR', lat: -34.6, lon: -58.4, gdp: 0.64 },
  { name: 'South Africa', short: 'ZA', lat: -25.7, lon: 28.2, gdp: 0.38 },
];

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance in km between two points given in degrees (haversine formula). */
export function greatCircleKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLon = (lon2 - lon1) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Gravity-predicted trade between economies of sizes yi and yj, distance d apart. */
export function gravityFlow(yi: number, yj: number, d: number, theta: number, G = 1): number {
  return (G * yi * yj) / Math.pow(d, theta);
}

/**
 * Points along the great circle from one place to another (spherical linear
 * interpolation), as [lat, lon] in degrees, for drawing trade routes as arcs.
 */
export function greatCirclePath(lat1: number, lon1: number, lat2: number, lon2: number, n = 48): [number, number][] {
  const r = Math.PI / 180;
  const toVec = (lat: number, lon: number) => [Math.cos(lat * r) * Math.cos(lon * r), Math.cos(lat * r) * Math.sin(lon * r), Math.sin(lat * r)];
  const a = toVec(lat1, lon1);
  const b = toVec(lat2, lon2);
  const omega = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  if (omega < 1e-9) return [[lat1, lon1], [lat2, lon2]];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const s0 = Math.sin((1 - t) * omega) / Math.sin(omega);
    const s1 = Math.sin(t * omega) / Math.sin(omega);
    const v = [0, 1, 2].map((k) => s0 * a[k] + s1 * b[k]);
    return [Math.asin(v[2]) / r, Math.atan2(v[1], v[0]) / r] as [number, number];
  });
}

/** Ordinary least squares: coefficients β minimising |y − Xβ|², by the normal equations. */
export function leastSquares(X: number[][], y: number[]): number[] {
  const k = X[0].length;
  const A = Array.from({ length: k }, () => new Array<number>(k + 1).fill(0));
  X.forEach((row, n) => {
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) A[i][j] += row[i] * row[j];
      A[i][k] += row[i] * y[n];
    }
  });
  // Gaussian elimination with partial pivoting
  for (let c = 0; c < k; c++) {
    let p = c;
    for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < k; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j];
    }
  }
  return A.map((row, i) => row[k] / row[i]);
}

export interface TradePair {
  i: number;
  j: number;
  distance: number;
  /** trade flow, arbitrary units */
  trade: number;
}

/**
 * An illustrative trade table for every pair of `ECONOMIES`: the gravity
 * equation with distance elasticity `theta`, times a random lognormal factor
 * with log-spread `noise` standing in for everything gravity leaves out
 * (borders, languages, trade deals). These are not observed trade flows.
 */
export function illustrativeTrade(theta: number, noise: number, seed: number): TradePair[] {
  const rand = seededRandom(seed);
  const out: TradePair[] = [];
  for (let i = 0; i < ECONOMIES.length; i++) {
    for (let j = i + 1; j < ECONOMIES.length; j++) {
      const a = ECONOMIES[i];
      const b = ECONOMIES[j];
      const distance = greatCircleKm(a.lat, a.lon, b.lat, b.lon);
      const trade = gravityFlow(a.gdp, b.gdp, distance / 1000, theta) * Math.exp(noise * normal(rand));
      out.push({ i, j, distance, trade });
    }
  }
  return out;
}

/**
 * Fit log T = c + β log(Y_i Y_j) − θ log D by least squares. Returns the
 * size elasticity β, the distance elasticity θ and the share of the variance
 * in log trade the fit explains (R²).
 */
export function fitGravity(pairs: TradePair[]): { constant: number; size: number; theta: number; r2: number } {
  const X = pairs.map((p) => [1, Math.log(ECONOMIES[p.i].gdp * ECONOMIES[p.j].gdp), Math.log(p.distance / 1000)]);
  const y = pairs.map((p) => Math.log(p.trade));
  const [c, b, d] = leastSquares(X, y);
  const mean = y.reduce((s, v) => s + v, 0) / y.length;
  let ssRes = 0;
  let ssTot = 0;
  y.forEach((v, n) => {
    const fit = c + b * X[n][1] + d * X[n][2];
    ssRes += (v - fit) ** 2;
    ssTot += (v - mean) ** 2;
  });
  return { constant: c, size: b, theta: -d, r2: 1 - ssRes / ssTot };
}
