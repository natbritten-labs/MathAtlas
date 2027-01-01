import * as THREE from 'three';
import { COLUMNS, depthAt, ROWS } from '@/lib/statistics/flamingos';
import { mulberry32 } from '@/lib/statistics/random';

/** The part of the world whose depth is drawn: left, far side, width, length, in metres */
export const REACH = { x: -420, z: -420, w: 840, d: 700 };

export function depthTexture(): THREE.DataTexture {
  const [w, h] = [420, 350];
  const data = new Uint16Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) data[j * w + i] = THREE.DataUtils.toHalfFloat(depthAt(REACH.x + ((i + 0.5) / w) * REACH.w, REACH.z + ((j + 0.5) / h) * REACH.d));
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Four seamless patterns in one picture: broad clouds, others like them, cracks between cells, and fine grain */
export function noiseTexture(renderer: THREE.WebGLRenderer): THREE.DataTexture {
  const size = 256;
  const rng = mulberry32(9);
  const cloud = (first: number, octaves: number, fade: number) => {
    const out = new Float32Array(size * size);
    let scale = 1;
    let total = 0;
    for (let o = 0; o < octaves; o++) {
      const cells = first << o;
      const grid = Float32Array.from({ length: cells * cells }, () => rng());
      for (let j = 0; j < size; j++) {
        for (let i = 0; i < size; i++) {
          const [x, y] = [(i / size) * cells, (j / size) * cells];
          const [a, b] = [Math.floor(x), Math.floor(y)];
          let [u, v] = [x - a, y - b];
          [u, v] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)];
          const at = (p: number, q: number) => grid[((q % cells) * cells) + (p % cells)];
          const [top, low] = [at(a, b) * (1 - u) + at(a + 1, b) * u, at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u];
          out[j * size + i] += scale * (top * (1 - v) + low * v);
        }
      }
      total += scale;
      scale *= fade;
    }
    return out.map((x) => Math.min(1, Math.max(0, 0.5 + (x / total - 0.5) * 1.9)));
  };
  // How much nearer the nearest seed is than the next: 0 on the line between two cells
  const cells = 12;
  const seeds = Array.from({ length: cells * cells }, () => [rng(), rng()]);
  const cracks = new Float32Array(size * size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const [x, y] = [(i / size) * cells, (j / size) * cells];
      let [one, two] = [9, 9];
      for (let q = -1; q <= 1; q++) {
        for (let p = -1; p <= 1; p++) {
          const [a, b] = [Math.floor(x) + p, Math.floor(y) + q];
          const [sx, sy] = seeds[((b + cells) % cells) * cells + ((a + cells) % cells)];
          const d = Math.hypot(a + sx - x, b + sy - y);
          if (d < one) { two = one; one = d; } else if (d < two) two = d;
        }
      }
      cracks[j * size + i] = Math.min(1, (two - one) * 1.6);
    }
  }
  const layers = [cloud(4, 6, 0.55), cloud(5, 5, 0.5), cracks, cloud(24, 3, 0.7)];
  const data = new Uint8Array(size * size * 4);
  layers.forEach((layer, c) => layer.forEach((x, i) => { data[4 * i + c] = Math.round(x * 255); }));
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  return t;
}

/** How brightly each square of the lake is lit */
export function litTexture(): THREE.DataTexture {
  return new THREE.DataTexture(new Uint8Array(COLUMNS * ROWS), COLUMNS, ROWS, THREE.RedFormat);
}
