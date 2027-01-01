import * as THREE from 'three';
import { mulberry32 } from '@/lib/rl/random';

function repeating(data: Uint16Array, side: number, renderer: THREE.WebGLRenderer): THREE.DataTexture {
  const texture = new THREE.DataTexture(data, side, side, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

/** A sum of waves that repeats without a seam, given to `each` point by point: slopes and height */
function swell(N: number, waves: { kx: number; ky: number; high: number; phase: number }[]): Float32Array {
  const out = new Float32Array(N * N * 3);
  for (const { kx, ky, high, phase } of waves) {
    const turns = (m: number, from: number) => Array.from({ length: N }, (_, i) => { const t = (2 * Math.PI * m * i) / N + from; return [Math.cos(t), Math.sin(t)] as const; });
    const [across, down] = [turns(kx, phase), turns(ky, 0)];
    for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o += 3) {
      const c = (across[x][0] * down[y][0] - across[x][1] * down[y][1]) * high;
      out[o] += c * kx;
      out[o + 1] += c * ky;
      out[o + 2] += (across[x][1] * down[y][0] + across[x][0] * down[y][1]) * high;
    }
  }
  return out;
}

const wavesOf = (seed: number, count: number, low: number, spread: number, fall: number, wind: number) => {
  const next = mulberry32(seed);
  return Array.from({ length: count }, () => {
    const k = low * spread ** next();
    const a = wind ? 0.9 + (next() + next() + next() - 1.5) * wind : next() * 2 * Math.PI;
    const [kx, ky] = [Math.round(k * Math.cos(a)), Math.round(k * Math.sin(a))];
    return { kx, ky, high: 1 / Math.max(1, Math.hypot(kx, ky)) ** fall, phase: next() * 2 * Math.PI };
  });
};

/** Slopes in x and z, then the height, each with a spread of 1 */
export function waveTexture(renderer: THREE.WebGLRenderer): THREE.DataTexture {
  const N = 256;
  const s = swell(N, wavesOf(11, 60, 3, 14, 1.15, 0.9));
  let [slopes, heights] = [0, 0];
  for (let i = 0; i < s.length; i += 3) { slopes += (s[i] ** 2 + s[i + 1] ** 2) / 2; heights += s[i + 2] ** 2; }
  const scale = [1 / Math.sqrt(slopes / (N * N)), 1 / Math.sqrt(slopes / (N * N)), 1 / Math.sqrt(heights / (N * N))];
  const half = new Uint16Array(N * N * 4).fill(THREE.DataUtils.toHalfFloat(1));
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) half[i * 4 + c] = THREE.DataUtils.toHalfFloat(s[i * 3 + c] * scale[c]);
  return repeating(half, N, renderer);
}

/** The net of light under ripples: rays of the sun, each bent by the slope where it goes in, and counted where they land */
export function netTexture(renderer: THREE.WebGLRenderer): THREE.DataTexture {
  const [N, M] = [512, 1024];
  const slopes = swell(M, wavesOf(29, 20, 2.2, 3.6, 1.75, 0));
  const light = new Float32Array(N * N);
  const share = (N * N) / (M * M);
  let sum = 0;
  for (let i = 0; i < slopes.length; i += 3) sum += slopes[i] ** 2 + slopes[i + 1] ** 2;
  const bend = 0.026 / Math.sqrt(sum / (M * M));
  for (let y = 0, o = 0; y < M; y++) for (let x = 0; x < M; x++, o += 3) {
    const [px, py] = [(x / M + slopes[o] * bend + 4) * N, (y / M + slopes[o + 1] * bend + 4) * N];
    const [ix, iy] = [Math.floor(px), Math.floor(py)];
    const [fx, fy] = [px - ix, py - iy];
    const [a, b] = [(iy % N) * N, ((iy + 1) % N) * N];
    const [c, d] = [ix % N, (ix + 1) % N];
    light[a + c] += (1 - fx) * (1 - fy) * share;
    light[a + d] += fx * (1 - fy) * share;
    light[b + c] += (1 - fx) * fy * share;
    light[b + d] += fx * fy * share;
  }
  const half = new Uint16Array(N * N * 4);
  for (let i = 0; i < N * N; i++) half[i * 4] = THREE.DataUtils.toHalfFloat(Math.min(5, light[i]));
  return repeating(half, N, renderer);
}

/** A round sheet of water, fine near the middle and coarse far away */
export function seaSheet(): THREE.BufferGeometry {
  const [rings, sides] = [90, 120];
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= sides; j++) {
    const r = i === 0 ? 0 : 0.4 * (22000 / 0.4) ** ((i - 1) / (rings - 1));
    const a = (j / sides) * 2 * Math.PI;
    position.push(r * Math.cos(a), 0, r * Math.sin(a));
    if (i < rings && j < sides) { const o = i * (sides + 1) + j; index.push(o, o + 1, o + sides + 1, o + 1, o + sides + 2, o + sides + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  return g;
}
