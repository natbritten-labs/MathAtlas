import { CIRCUIT_PEAKS, CIRCUIT_SIGNALS, CIRCUIT_STEP_NS } from '@/lib/chaos/data/circuit';
import { recordSource, SOURCES } from '@/lib/chaos/learning';
import { lookalike } from '@/lib/chaos/series';
import { unpack } from '@/lib/chaos/unpack';
import { makeRng } from '@/lib/mechanics/numerics';

/** Microseconds between readings of the circuit. */
export const STEP_US = CIRCUIT_STEP_NS / 1000;
export const CREDIT = 'Circuit: Ludovico Minati, 2026 (arXiv 2610.13388; data: doi 10.5281/zenodo.22857591, CC BY 4.0), board 1, run 100, averaged over six samples.';

const kept = new Map<string, Float64Array>();
const once = (key: string, make: () => Float64Array) => {
  let v = kept.get(key);
  if (!v) kept.set(key, (v = make()));
  return v;
};
/** The two voltages (V) and the current (µA) of the circuit. */
export const wire = (i: number): Float64Array => once(`wire${i}`, () => {
  const v = unpack(CIRCUIT_SIGNALS[i], i === 2 ? 2 : 20000);
  return Float64Array.from(v);
});
export const circuitPeaks = (): Float64Array => once('peaks', () => Float64Array.from(unpack(CIRCUIT_PEAKS, 20000).slice(0, 1024)));
export const lorenzX = (): Float64Array => once('lorenz', () => {
  const p = recordSource(SOURCES.lorenz, SOURCES.lorenz.start, 6000);
  return Float64Array.from({ length: 6000 }, (_, i) => p[3 * i]);
});
/** A disguise of the first voltage: the same readings, very nearly the same spectrum, in an order made by chance. */
export const scrambled = (): Float64Array => once('scrambled', () => lookalike(wire(0).slice(0, 4096), makeRng(3)));
/** Noise in which every reading leans away from the last. */
export const echoNoise = (): Float64Array => once('noise', () => {
  const rng = makeRng(4);
  let a = 0;
  return Float64Array.from({ length: 1024 }, () => (a = -0.6 * a + rng.gaussian()));
});
export const spread = (v: Float64Array): { mean: number; dev: number } => {
  const mean = v.reduce((s, x) => s + x, 0) / v.length;
  return { mean, dev: Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / v.length) || 1 };
};
