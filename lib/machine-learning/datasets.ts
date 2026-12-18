/**
 * Labelled points in the plane for the classification demos, all generated from a seed so a demo
 * shows the same data on every visit until the reader asks for a new draw. Every dataset lives
 * roughly inside the square [−2, 2]², which is the view all the 2D demos use.
 */

import { mulberry32, randn, type Rng } from '@/lib/rl/random';

export interface LabeledPoint {
  x: number;
  y: number;
  label: number;
}

export type DatasetKind = 'blobs' | 'moons' | 'rings' | 'spirals' | 'xor';

export const DATASET_LABELS: Record<DatasetKind, string> = {
  blobs: 'Two clouds',
  moons: 'Moons',
  rings: 'Rings',
  spirals: 'Spirals',
  xor: 'Checkerboard',
};

/** The square every 2D demo draws: [−VIEW, VIEW]². */
export const VIEW = 2;

function clampToView(v: number): number {
  return Math.max(-VIEW * 0.98, Math.min(VIEW * 0.98, v));
}

function point(x: number, y: number, label: number): LabeledPoint {
  return { x: clampToView(x), y: clampToView(y), label };
}

/**
 * n points of a two-class dataset (three for 'blobs' when classes = 3), with Gaussian noise of
 * standard deviation `noise` (in view units) added to each coordinate.
 */
export function makeDataset(kind: DatasetKind, n: number, noise: number, seed: number, classes = 2): LabeledPoint[] {
  const rng = mulberry32(seed);
  const count = Math.max(0, Math.min(2000, Math.floor(n)));
  const pts: LabeledPoint[] = [];
  const jitter = () => randn(rng) * noise;
  for (let i = 0; i < count; i++) {
    switch (kind) {
      case 'blobs': {
        const k = i % Math.max(2, Math.min(3, classes));
        const centres = classes >= 3 ? [[-0.9, -0.6], [0.9, -0.6], [0, 0.9]] : [[-0.8, -0.5], [0.8, 0.5]];
        const [cx, cy] = centres[k];
        pts.push(point(cx + randn(rng) * (0.35 + noise), cy + randn(rng) * (0.35 + noise), k));
        break;
      }
      case 'moons': {
        const k = i % 2;
        const t = Math.PI * rng();
        const x = k === 0 ? Math.cos(t) - 0.5 : 0.5 - Math.cos(t);
        const y = k === 0 ? Math.sin(t) - 0.25 : 0.25 - Math.sin(t);
        pts.push(point(x * 1.2 + jitter(), y * 1.2 + jitter(), k));
        break;
      }
      case 'rings': {
        const k = i % 2;
        const t = 2 * Math.PI * rng();
        const r = k === 0 ? 0.6 * Math.sqrt(rng()) : 1.2 + 0.4 * rng();
        pts.push(point(r * Math.cos(t) + jitter(), r * Math.sin(t) + jitter(), k));
        break;
      }
      case 'spirals': {
        const k = i % 2;
        const s = rng();
        const r = 0.15 + 1.6 * s;
        const t = 3.2 * Math.PI * s + k * Math.PI;
        pts.push(point(r * Math.cos(t) + jitter(), r * Math.sin(t) + jitter(), k));
        break;
      }
      case 'xor': {
        const x = (rng() * 2 - 1) * 1.8;
        const y = (rng() * 2 - 1) * 1.8;
        pts.push(point(x + jitter(), y + jitter(), x * y > 0 ? 0 : 1));
        break;
      }
    }
  }
  return pts;
}

/** Shuffle then split: the first `testFraction` of the shuffled points are held out. */
export function trainTestSplit<T>(items: readonly T[], testFraction: number, seed: number): { train: T[]; test: T[] } {
  const rng = mulberry32(seed);
  const order = items.map((_, i) => i);
  shuffleInPlace(order, rng);
  const nTest = Math.round(Math.max(0, Math.min(1, testFraction)) * items.length);
  return { test: order.slice(0, nTest).map((i) => items[i]), train: order.slice(nTest).map((i) => items[i]) };
}

export function shuffleInPlace<T>(a: T[], rng: Rng): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Fraction of points whose predicted label matches. */
export function accuracy(points: readonly LabeledPoint[], predict: (x: number, y: number) => number): number {
  if (points.length === 0) return 0;
  let ok = 0;
  for (const p of points) if (predict(p.x, p.y) === p.label) ok++;
  return ok / points.length;
}
