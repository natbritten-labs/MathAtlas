import type { Fn, Point } from './formula';

/**
 * Vessels filled at a steady rate. A vessel is its radius at evenly spaced heights, joined by straight
 * sides, so each slice is a frustum whose volume is known exactly and the filling curve has no
 * simulation error.
 */
export interface Vessel {
  id: string;
  name: string;
  /** Radius in cm at heights 0, H/n, 2H/n, …, H. */
  radii: readonly number[];
}

/** Height of every vessel, cm. */
export const VESSEL_HEIGHT = 20;

export const VESSELS: readonly Vessel[] = [
  { id: 'cylinder', name: 'Straight glass', radii: [4, 4, 4, 4, 4, 4, 4, 4, 4] },
  { id: 'cone', name: 'Cone', radii: [0.2, 1, 1.8, 2.6, 3.4, 4.2, 5, 5.8, 6.6] },
  { id: 'flask', name: 'Flask', radii: [6.5, 5.8, 5.1, 4.3, 3.4, 2.4, 1.4, 1.4, 1.4] },
  { id: 'bowl', name: 'Round bowl', radii: [1, 4.2, 5.4, 6, 6.2, 6, 5.4, 4.6, 3.6] },
  { id: 'hourglass', name: 'Hourglass', radii: [6, 5, 3.6, 2, 1, 2, 3.6, 5, 6] },
];

const frustum = (r: number, s: number, h: number) => (Math.PI * h * (r * r + r * s + s * s)) / 3;

/** Volume below a height, cm³. */
export function volumeBelow(radii: readonly number[], height: number, H = VESSEL_HEIGHT): number {
  const n = radii.length - 1;
  const slice = H / n;
  let v = 0;
  for (let i = 0; i < n; i++) {
    const h = Math.min(slice, Math.max(0, height - i * slice));
    if (h <= 0) break;
    const top = radii[i] + ((radii[i + 1] - radii[i]) * h) / slice;
    v += frustum(radii[i], top, h);
  }
  return v;
}

/** The depth of water once `volume` has been poured in. */
export function depthFor(radii: readonly number[], volume: number, H = VESSEL_HEIGHT): number {
  if (volume <= 0) return 0;
  if (volume >= volumeBelow(radii, H, H)) return H;
  let [lo, hi] = [0, H];
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (volumeBelow(radii, mid, H) < volume) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Depth as a function of time for a tap running at `flow` cm³ per second, and when it is full. */
export function filling(radii: readonly number[], flow: number): { depth: Fn; full: number; curve: Point[] } {
  const total = volumeBelow(radii, VESSEL_HEIGHT);
  const full = total / flow;
  const curve = Array.from({ length: 101 }, (_, i): Point => {
    const h = (VESSEL_HEIGHT * i) / 100;
    return [volumeBelow(radii, h) / flow, h];
  });
  return { depth: (t) => depthFor(radii, flow * t), full, curve };
}
