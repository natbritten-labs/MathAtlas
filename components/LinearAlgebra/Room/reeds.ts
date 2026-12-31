import * as THREE from 'three';
import { seededRng } from '@/lib/crypto/random';

type P = [number, number];

/** Where a small group of reeds stands: across the picture (0 to 1), how far from the eye, and how tall */
export interface Stand { across: P; away: P; tall: P; stems: number; stout: number }

/**
 * A few reeds near the eye. Every stem, leaf and hair of a plume is a strand of its own, drawn as a
 * thin strip that the shader turns towards the eye.
 */
export function growReeds(stand: Stand, spread: number): THREE.BufferGeometry {
  const chance = seededRng(12);
  const pick = ([a, b]: P) => a + (b - a) * chance();
  const place: number[] = [], along: number[] = [], root: number[] = [], look: number[] = [], index: number[] = [];
  const strand = (points: P[], foot: P, tall: number, wide: (t: number) => number, kind: (t: number) => number, light: number) => {
    const start = place.length / 3;
    points.forEach(([x, y], i) => {
      const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
      const t = i / (points.length - 1);
      for (const side of [-1, 1]) {
        place.push(x, y, side);
        along.push(b[0] - a[0], b[1] - a[1]);
        root.push(foot[0], foot[1], tall);
        look.push(wide(t), kind(t), light);
      }
      if (i) index.push(start + 2 * i - 2, start + 2 * i - 1, start + 2 * i, start + 2 * i, start + 2 * i - 1, start + 2 * i + 1);
    });
  };
  const curve = (n: number, f: (t: number) => P) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const stems = Array.from({ length: stand.stems }, () => pick(stand.away)).sort((a, b) => b - a);
  for (const away of stems) {
    const tall = pick(stand.tall);
    const foot: P = [(2 * pick(stand.across) - 1) * spread * away, -away];
    const lean = -0.03 - 0.15 * chance();
    const nod = 0.6 + 0.9 * chance();
    // The top of the stem bows under its plume, away from the light wind
    const stem = (t: number): P => {
      const bow = Math.max(0, t - 0.66);
      return [tall * (lean * t * t - nod * bow * bow), tall * (t - 0.45 * nod * bow * bow)];
    };
    const stout = stand.stout * tall;
    strand(curve(18, stem), foot, tall, (t) => stout * (1 - 0.65 * t), () => 0, chance());
    const leaves = chance() < 0.4 ? 1 : 2;
    for (let i = 0; i < leaves; i++) {
      const from = 0.16 + 0.22 * i + 0.20 * chance();
      const [x, y] = stem(from);
      const [way, long] = [(i + (lean < -0.1 ? 1 : 0)) % 2 ? 1 : -1, tall * (0.17 + 0.24 * chance())];
      const [open, fall] = [0.10 + 0.45 * chance(), 0.10 + 0.62 * chance() ** 1.5];
      strand(curve(10, (t) => [x + way * long * (0.16 * t + open * t * t), y + long * (t - fall * t * t * t)]), foot, tall,
        (t) => stout * 1.5 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.7, () => 0, chance());
    }
    // The plume: fine hairs that set off upwards and hang over to one side
    for (let i = 0; i < 130; i++) {
      const s = i / 130;
      const [x, y] = stem(0.74 + 0.26 * s);
      const long = tall * (0.045 + 0.115 * Math.sin(Math.PI * (0.16 + 0.74 * s))) * (0.55 + 0.6 * chance());
      const out = (chance() < 0.72 ? -1 : 1) * (0.18 + 0.50 * chance());
      const hang = 0.25 + 0.75 * chance();
      strand(curve(6, (t) => [x + long * (out * t - 0.42 * hang * t * t), y + long * (0.92 * t - 0.95 * hang * t * t)]), foot, tall,
        (t) => stout * 0.42 * (1 - 0.75 * t), (t) => 0.25 + 0.75 * t, chance());
    }
  }
  const reeds = new THREE.BufferGeometry();
  reeds.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  reeds.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 2));
  reeds.setAttribute('aRoot', new THREE.Float32BufferAttribute(root, 3));
  reeds.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 3));
  reeds.setIndex(index);
  return reeds;
}
