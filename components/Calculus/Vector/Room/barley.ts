import * as THREE from 'three';
import { seededRandom } from '@/lib/calculus/numeric';

/** How finely a stalk is made: pieces along the stem, along the ear, how many awns, pieces along each, and leaves */
interface Cut { stem: number; ear: number; awns: number; awn: number; leaves: number }

/** One stalk, or only its awns, as flat strips that the shader bends and turns towards the eye */
function stalk({ stem, ear, awns, awn, leaves }: Cut): THREE.InstancedBufferGeometry {
  const position: number[] = [];
  const fan: number[] = [];
  const index: number[] = [];
  const strip = (pieces: number, part: number, a = 0, b = 0) => {
    const first = position.length / 3;
    for (let i = 0; i <= pieces; i++) {
      for (const side of [-1, 1]) { position.push(i / pieces, side, part); fan.push(a, b); }
      if (i) { const k = first + 2 * i; index.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
  };
  if (stem) { strip(stem, 0); strip(ear, 1); }
  for (let i = 0; i < awns; i++) strip(awn, 2, 0.12 + (0.84 * (i + 0.5)) / awns, i * 2.399963);
  for (let i = 0; i < leaves; i++) strip(5, 3, 0.34 + 0.26 * i, 2.6 * i);
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('aFan', new THREE.Float32BufferAttribute(fan, 2));
  shape.setIndex(index);
  return shape;
}

interface Sowing {
  cut: Cut;
  /** From how near to how far, in metres from the lower of the eye's two seats */
  from: number;
  to: number;
  /** Stalks to a square metre at a place this far from the nearer seat */
  crowd: (far: number) => number;
  /** How much thicker than life they are drawn, so that fewer can stand for many */
  thick: (far: number) => number;
}

export interface Seats {
  /** How far a place on the ground is from the nearest of the eye's seats */
  away: (x: number, y: number) => number;
  /** Half the width of the ground that can be seen this far ahead */
  half: (y: number) => number;
  /** Ground where the stalks are short, so that the first one stands clear of them */
  short: (x: number, y: number) => boolean;
}

/** Sow stalks, and their awns apart, in rows of uneven cells, near ones first so that they hide the far ones from the painter */
export function sow({ cut, from, to, crowd, thick }: Sowing, seats: Seats, seed: number, first?: [number, number]): THREE.InstancedBufferGeometry[] {
  const r = seededRandom(seed);
  const roots: number[] = [];
  const wild: number[] = [];
  const plant = (x: number, y: number, wide: number, tall: number) => {
    roots.push(x, y, wide, tall);
    wild.push(r(), r(), r(), r());
  };
  if (first) { roots.push(first[0], first[1], 1.25, 1.06); wild.push(0.5, 0.5, 0.25, 0.7); }
  for (let y = -3; y < to + 4;) {
    const step = 1 / Math.sqrt(crowd(Math.max(from, seats.away(0, y))));
    const wide = seats.half(y);
    for (let x = -wide; x < wide;) {
      const far = seats.away(x, y);
      const cell = 1 / Math.sqrt(crowd(Math.max(from, far)));
      const [px, py] = [x + cell * r(), y + step * r()];
      // Between one sowing and the next, both are thinned so that no line shows
      const edge = 0.16 * (r() - 0.5);
      if (far * (1 + edge) >= from && far * (1 + edge) < to ) {
        plant(px, py, thick(far) * (0.85 + 0.3 * r()), (0.84 + 0.2 * r()) * (seats.short(px, py) ? 0.3 : 1));
      }
      x += cell;
    }
    y += step;
  }
  const [root, chance] = [roots, wild].map((list) => new THREE.InstancedBufferAttribute(new Float32Array(list), 4));
  // Awns are finer than a pixel, so they are painted afterwards, half clear, over the solid stalks
  return [{ ...cut, awns: 0 }, { ...cut, stem: 0, leaves: 0 }].map((part) => {
    const shape = stalk(part);
    shape.setAttribute('aRoot', root);
    shape.setAttribute('aWild', chance);
    shape.instanceCount = roots.length / 4;
    return shape;
  });
}

/** The ground out to the horizon, in rings that widen with distance */
export function ground(): THREE.BufferGeometry {
  const shape = new THREE.RingGeometry(0.01, 1, 96, 90);
  const p = shape.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    const d = Math.hypot(x, y);
    const far = 900 * d ** 3.2;
    p.setXY(i, (x / d) * far, (y / d) * far);
  }
  return shape;
}
