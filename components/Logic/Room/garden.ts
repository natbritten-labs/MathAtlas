import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '@/lib/logic/random';
import { SOIL } from './body';

/** From one arch to the next, the radius of an arch, the height where it springs, and where the front of the back wall stands */
export const ARCH = [3.9, 1.32, 2.75, -6.4] as const;
const [APART, RADIUS, SPRING, BACK] = ARCH;
const DEEP = 0.75;
const SIDE = 10.6;

const fract = (x: number) => x - Math.floor(x);
/** The broken top of the walls: higher on the right of the back wall, and low on the sunny side */
const topOf = (wall: 'back' | 'left' | 'right', x: number) => {
  const ragged = 0.42 * Math.sin(x * 0.9 + 1) + 0.24 * Math.sin(x * 2.3) + 0.12 * Math.sin(x * 5.1);
  if (wall === 'back') return 5.55 + ragged + 0.55 * Math.sin(x * 0.33 + 2.2) - 1.3 * Math.exp(-(((x + 7.2) / 1.6) ** 2));
  return (wall === 'left' ? 4.1 : 5.3) + ragged - Math.max(0, x - 1) * 0.28;
};

function marked(g: THREE.BufferGeometry, what: number) {
  const plain = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(plain.attributes)) if (name !== 'position' && name !== 'normal') plain.deleteAttribute(name);
  plain.setAttribute('aWhat', new THREE.Float32BufferAttribute(new Float32Array(plain.getAttribute('position').count).fill(what), 1));
  return plain;
}

/** A wall along x with arches cut through it, whose broken top goes up and down in steps */
function wall(which: 'back' | 'left' | 'right', from: number, to: number) {
  const shape = new THREE.Shape().moveTo(from, 0);
  const wide = 0.62;
  for (let x = from; x < to; x += wide) {
    const y = Math.round(topOf(which, x) / 0.42) * 0.42 + 0.08 * fract(Math.sin(x * 91) * 437);
    shape.lineTo(x, y).lineTo(Math.min(to, x + wide), y - 0.05);
  }
  shape.lineTo(to, 0);
  for (let k = Math.ceil((from + RADIUS + 0.4) / APART); k * APART < to - RADIUS - 0.4; k++) {
    const x = k * APART;
    shape.holes.push(new THREE.Path().moveTo(x - RADIUS, 0.001).lineTo(x - RADIUS, SPRING).absarc(x, SPRING, RADIUS, Math.PI, 0, true).lineTo(x + RADIUS, 0.001) as THREE.Path);
  }
  return new THREE.ExtrudeGeometry(shape, { depth: DEEP, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 24 });
}

/** Walls, mouldings, the basin and the ground, in one piece */
export function stonework(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const stand = (g: THREE.BufferGeometry, which: 'back' | 'left' | 'right') => {
    if (which === 'back') return g.translate(0, 0, BACK - DEEP);
    // Along z, with its face towards the court
    return which === 'left' ? g.rotateY(Math.PI / 2).translate(-SIDE - DEEP, 0, 0) : g.rotateY(-Math.PI / 2).translate(SIDE + DEEP, 0, 0);
  };
  parts.push(marked(stand(wall('back', -17, 17), 'back'), 0));
  parts.push(marked(stand(wall('left', -2.2, 6.6), 'left'), 0), marked(stand(wall('right', -6.6, 2.2), 'right'), 0));
  for (let k = -4; k <= 4; k++) {
    // Each pier has a base, a half column and a capital where the arches spring
    const x = (k + 0.5) * APART;
    const pier = APART - 2 * RADIUS;
    for (const [y, h, out] of [[0.13, 0.26, 0.15], [SPRING + 0.04, 0.16, 0.12], [SPRING - 0.10, 0.10, 0.06]]) {
      parts.push(marked(new THREE.BoxGeometry(pier + 2 * out * 0.7, h, DEEP + 2 * out).translate(x, y, BACK - DEEP / 2), 1));
    }
    const column = new THREE.LatheGeometry([[0.27, 0.26], [0.27, 0.36], [0.215, 0.42], [0.20, 1.5], [0.18, 2.34], [0.215, 2.40], [0.19, 2.45], [0.30, 2.66]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
    parts.push(marked(column.translate(x, 0, BACK + 0.08), 1));
  }
  const bowl = [[1.86, 0], [1.86, 0.12], [1.72, 0.17], [1.50, 0.22], [1.47, 0.34], [1.55, 0.48], [1.72, 0.55], [1.80, 0.60], [1.82, 0.70], [1.76, 0.76], [1.58, 0.77], [1.48, 0.72], [1.42, 0.60]];
  parts.push(marked(new THREE.LatheGeometry(bowl.map(([r, y]) => new THREE.Vector2(r, y)), 96), 2));
  const soil = new THREE.CircleGeometry(1.46, 40, 0, 6.2831853).rotateX(-Math.PI / 2);
  parts.push(marked(soil.translate(0, SOIL - 0.03, 0), 3));
  parts.push(marked(new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2).translate(0, 0, 6), 4));
  const whole = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return whole;
}

/** Leaves, ivy and grass, as one list of instances */
export function greenery(small: boolean): THREE.InstancedBufferGeometry {
  const random = mulberry32(31);
  const any = (a: number, b: number) => a + (b - a) * random();
  const less = small ? 0.5 : 1;
  const bigger = small ? 1.35 : 1;
  const place: number[] = [], way: number[] = [], own: number[] = [];
  const leaf = (x: number, y: number, z: number, size: number, n: [number, number, number], deep: number, yellow: number, blade = 0) => {
    place.push(x, y, z, size); way.push(...n, random()); own.push(deep, yellow, blade);
  };
  /** A bush or the crown of a tree */
  const bush = (x: number, y: number, z: number, r: number, many: number, size: number, yellow: number) => {
    const lumps = Array.from({ length: 9 }, () => { const a = any(0, 6.28), u = any(-0.4, 1); const o = Math.sqrt(1 - u * u); return [Math.cos(a) * o * 0.6, u * 0.55, Math.sin(a) * o * 0.6, any(0.42, 0.62)]; });
    for (let i = 0; i < many * less; i++) {
      const l = lumps[i % lumps.length];
      const a = any(0, 6.28), u = any(-0.5, 1), o = Math.sqrt(1 - u * u);
      const n: [number, number, number] = [Math.cos(a) * o + any(-0.4, 0.4), u + any(-0.1, 0.6), Math.sin(a) * o + any(-0.4, 0.4)];
      const k = l[3] * any(0.72, 1.06);
      leaf(x + r * (l[0] + Math.cos(a) * o * k), y + r * (l[1] + u * k), z + r * (l[2] + Math.sin(a) * o * k), size * bigger * any(0.7, 1.2), n, 0.30 + 0.70 * Math.max(0, Math.min(1, 0.35 + 0.5 * u + 0.5 * l[1])), Math.min(1, Math.max(0, yellow + any(-0.3, 0.4) + 0.3 * u)));
    }
  };
  // Behind the arches, wild green. Sun falls on it.
  for (let k = -3; k <= 3; k++) {
    const x = k * APART;
    bush(x + any(-1, 1), any(0.5, 1.1), BACK - any(2.2, 3.2), any(1.2, 1.7), 620, 0.24, 0.45);
    bush(x + any(-0.9, 0.9), any(0.1, 0.4), BACK - any(1.3, 1.7), any(0.55, 0.8), 260, 0.17, 0.75);
  }
  // Trees that look over the walls
  for (const [x, y, z, r, yellow] of [[-11, 5.2, -12, 3.4, 0.5], [-5.6, 4.6, -13, 2.8, 0.35], [8.4, 5.0, -12.5, 3.3, 0.25], [13.6, 5.6, -11, 3.3, 0.35], [3.4, 4.3, -14, 2.5, 0.5]]) bush(x, y, z, r, 1500, 0.36, yellow);

  // Ivy hangs from the tops of the walls and climbs the piers
  const strand = (which: 'back' | 'left' | 'right', from: number, top: number, long: number) => {
    let s = from, y = top;
    const steps = Math.round((long / 0.085) * (small ? 0.6 : 1));
    for (let i = 0; i < steps; i++) {
      y -= long / steps;
      s += any(-0.05, 0.05);
      const near = Math.abs(s - Math.round(s / APART) * APART);
      const open = near < RADIUS && y < SPRING + Math.sqrt(Math.max(0, RADIUS ** 2 - near ** 2));
      if (open && y < SPRING + 0.35) return;
      const out = 0.07 + any(0, 0.12);
      for (let n = 0; n < 2; n++) {
        const [u, w] = [s + any(-0.14, 0.14), y + any(-0.1, 0.1)];
        const size = any(0.13, 0.24) * bigger * (1 - 0.35 * (i / steps));
        const deep = any(0.55, 1), yellow = any(0.05, 0.55);
        if (which === 'back') leaf(u, w, BACK + out, size, [any(-0.5, 0.4), any(0.1, 0.7), 1], deep, yellow);
        else leaf(which === 'left' ? -SIDE + out : SIDE - out, w, which === 'left' ? -u : u, size, [which === 'left' ? 1 : -1, any(0.1, 0.7), any(-0.4, 0.4)], deep, yellow);
      }
    }
  };
  for (let i = 0; i < 150; i++) {
    const x = any(-12.5, 12.5);
    const thick = 0.5 + 0.5 * Math.sin(x * 0.85 + 0.9) * Math.sin(x * 0.31 + 2);
    if (random() > 0.25 + thick) continue;
    strand('back', x, topOf('back', x) + any(-0.1, 0.25), any(0.4, 1.1) + 2.4 * thick * random());
  }
  for (let i = 0; i < 30; i++) { const z = any(-6, 2); strand('right', z, topOf('right', z) + 0.1, any(0.5, 2.6)); strand('left', -z, topOf('left', -z) + 0.1, any(0.5, 2.2)); }

  // Grass and small herbs in the joints: at the foot of the walls, round the basin, and here and there
  const tuft = (x: number, z: number, size: number, y = 0) => { for (let i = 0; i < 7; i++) leaf(x + any(-0.07, 0.07), y, z + any(-0.07, 0.07), size * any(0.6, 1.2), [0, 1, 0], any(0.6, 1), any(0.2, 0.9), 1); };
  for (let i = 0; i < 130 * less; i++) tuft(any(-10, 10), BACK + any(0.05, 0.5), any(0.2, 0.5));
  for (let i = 0; i < 46 * less; i++) { const a = any(0, 6.28); tuft(Math.cos(a) * any(1.88, 2.05), Math.sin(a) * any(1.88, 2.05), any(0.14, 0.32)); }
  for (let i = 0; i < 90 * less; i++) tuft(any(-9, 9), any(-5.5, 5), any(0.08, 0.22));
  // Green things at the feet of the beast
  for (let i = 0; i < 70 * less; i++) { const a = any(0, 6.28), r = Math.sqrt(random()) * 1.36; tuft(Math.cos(a) * r, Math.sin(a) * r, any(0.12, 0.3), SOIL - 0.03); }

  const g = new THREE.InstancedBufferGeometry();
  const shape: number[] = [], index: number[] = [];
  for (let i = 0; i <= 3; i++) for (let j = -1; j <= 1; j++) {
    shape.push(j, i / 3, 0);
    if (i && j > -1) { const q = i * 3 + j + 1; index.push(q, q - 1, q - 4, q, q - 4, q - 3); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(shape, 3));
  g.setIndex(index);
  g.setAttribute('iPlace', new THREE.InstancedBufferAttribute(new Float32Array(place), 4));
  g.setAttribute('iWay', new THREE.InstancedBufferAttribute(new Float32Array(way), 4));
  g.setAttribute('iOwn', new THREE.InstancedBufferAttribute(new Float32Array(own), 3));
  g.instanceCount = place.length / 4;
  return g;
}
