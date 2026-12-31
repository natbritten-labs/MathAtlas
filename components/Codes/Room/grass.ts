import * as THREE from 'three';
import { makeRng } from '@/lib/codes/random';
import type { Hill } from './hill';

/** Tufts of grass on the level ground in front, thinning out up the field */
export function growGrass(hill: Hill, few: boolean): THREE.InstancedBufferGeometry {
  const rng = makeRng(8);
  const [blades, forms] = [[] as number[], [] as number[]];
  const front = -hill.rows[71][1];
  const across = Math.max(16, front * 0.95);
  for (let t = 0; t < (few ? 420 : 900); t++) {
    // Rows 63 to 71 and a strip before them, thickest in the strip
    const row = rng() < 0.55 ? 71.2 + 4.5 * rng() : 71.2 - 9 * rng() ** 1.5;
    const spread = across * (row > 71 ? 1 : 1 + (71 - row) * 0.18);
    const x = (2 * rng() - 1) * spread;
    const n = 4 + Math.floor(rng() * 9);
    const size = 0.22 + 0.55 * rng() ** 2;
    for (let i = 0; i < n; i++) {
      const [y, z] = hill.ground(row);
      const a = 6.2832 * rng();
      const lean = size * (0.15 + 0.75 * rng());
      blades.push(x + 0.13 * Math.cos(a), y - 0.03, z + 0.13 * Math.sin(a), row);
      forms.push(size * (0.6 + 0.6 * rng()), lean * Math.cos(a), lean * Math.sin(a), 0.010 + 0.010 * rng());
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  // A blade is a strip that narrows to a point
  const strip = [0, 0.3, 0.55, 0.78].flatMap((v) => [-1, v, 0, 1, v, 0]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([...strip, 0, 1, 0], 3));
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6, 5, 7, 6, 6, 7, 8]);
  g.setAttribute('aBlade', new THREE.InstancedBufferAttribute(new Float32Array(blades), 4));
  g.setAttribute('aForm', new THREE.InstancedBufferAttribute(new Float32Array(forms), 4));
  g.instanceCount = blades.length / 4;
  return g;
}

/** The ground: smooth under the lamps, and rougher country around them */
export function layGround(hill: Hill): THREE.BufferGeometry {
  const lines = [...Array.from({ length: 22 }, (_, i) => -11 + i * 0.5), ...Array.from({ length: 143 }, (_, i) => i * 0.5), ...Array.from({ length: 20 }, (_, i) => 71.5 + i)];
  const across = 120;
  const [at, place, index] = [[] as number[], [] as number[], [] as number[]];
  let along = 0;
  let was = hill.ground(lines[0]);
  lines.forEach((row, j) => {
    const [y, z] = hill.ground(row);
    along += Math.hypot(y - was[0], z - was[1]);
    was = [y, z];
    const [a, b] = [hill.ground(row + 0.2), hill.ground(row - 0.2)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let i = 0; i <= across; i++) {
      const t = (2 * i) / across - 1;
      const x = 48 * t + 170 * t ** 5;
      const wild = Math.min(1, Math.max(0, (Math.abs(x) - 50) / 40)) + Math.min(1, Math.max(0, -row / 7)) * 0.35;
      const swell = 5 * Math.sin(x * 0.043 + 1) + 3 * Math.sin(x * 0.11 + z * 0.05) + 1.2 * Math.sin(x * 0.31 + 2);
      at.push(x, y + wild * (swell - 3) * Math.min(1, Math.max(0, (71 - row) / 30)), z);
      place.push(row, -along, (b[0] - a[0]) / l, (b[1] - a[1]) / l);
      const k = j * (across + 1) + i;
      if (i < across && j < lines.length - 1) index.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aPlace', new THREE.Float32BufferAttribute(place, 4));
  g.setIndex(index);
  return g;
}
