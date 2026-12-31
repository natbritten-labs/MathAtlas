import * as THREE from 'three';
import { mulberry32 } from '@/lib/logic/random';

const SIDE = 512;
/** Plates of salt across the tile */
const PLATES = 7;

/**
 * Dried salt splits into plates with raised edges. A tile of it: the slope across and along, the height, and grain.
 * The plates are the cells of a jittered grid, and the height comes from the distance to the nearest edge.
 */
export function saltTexture(): THREE.DataTexture {
  const random = mulberry32(5);
  const seeds = Array.from({ length: PLATES * PLATES }, () => [0.12 + 0.76 * random(), 0.12 + 0.76 * random()]);
  const wrap = (i: number) => ((i % PLATES) + PLATES) % PLATES;
  const height = new Float32Array(SIDE * SIDE);
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    const wobble = 0.05 * Math.sin((x / SIDE) * 44 + 3 * Math.sin((y / SIDE) * 25.13)) * Math.sin((y / SIDE) * 37.7);
    const [u, v] = [(x / SIDE) * PLATES + wobble, (y / SIDE) * PLATES + wobble];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    let [best, second, bx, by] = [9, 9, 0, 0];
    const near: [number, number][] = [];
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
      const s = seeds[wrap(j + b) * PLATES + wrap(i + a)];
      const [dx, dy] = [i + a + s[0] - u, j + b + s[1] - v], d = dx * dx + dy * dy;
      near.push([dx, dy]);
      if (d < best) { best = d; bx = dx; by = dy; }
    }
    second = 9;
    for (const [dx, dy] of near) {
      const [ex, ey] = [dx - bx, dy - by], long = Math.hypot(ex, ey);
      if (long > 1e-6) second = Math.min(second, (((dx + bx) / 2) * ex + ((dy + by) / 2) * ey) / long);
    }
    height[y * SIDE + x] = Math.exp(-((second / 0.042) ** 2)) + 0.28 * Math.exp(-second / 0.09);
  }
  const data = new Uint8Array(SIDE * SIDE * 4);
  const at = (x: number, y: number) => height[((y + SIDE) % SIDE) * SIDE + ((x + SIDE) % SIDE)];
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    const grain = 0.5 + 0.3 * (random() - 0.5) + 0.2 * Math.sin((x / SIDE) * 18.85 + 2 * Math.sin((y / SIDE) * 12.566)) * Math.sin((y / SIDE) * 25.13);
    data.set([
      128 + 300 * (at(x - 1, y) - at(x + 1, y)), 128 + 300 * (at(x, y - 1) - at(x, y + 1)), 200 * at(x, y), 255 * grain,
    ].map((c) => Math.max(0, Math.min(255, c))), (y * SIDE + x) * 4);
  }
  const texture = new THREE.DataTexture(data, SIDE, SIDE);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
