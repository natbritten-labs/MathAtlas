import * as THREE from 'three';
import { mulberry32 } from '@/lib/supply-and-demand/markets';

/** Ripples that repeat without a seam: many small waves whose crests fit the tile. Slopes in x and z, then the height. */
export function waveTexture(renderer: THREE.WebGLRenderer): THREE.DataTexture {
  const N = 512;
  const next = mulberry32(5);
  const data = new Float32Array(N * N * 4);
  for (let n = 0; n < 70; n++) {
    const k = 4 * 15 ** next();
    // Most of them run with the breeze, so that the crests are long
    const a = 0.85 + (next() + next() + next() - 1.5) * 0.72;
    const [kx, ky] = [Math.round(k * Math.cos(a)), Math.round(k * Math.sin(a))];
    const high = 1 / Math.max(1, Math.hypot(kx, ky)) ** 1.12;
    const phase = next() * 2 * Math.PI;
    const wave = (m: number, from: number) => Array.from({ length: N }, (_, i) => { const t = (2 * Math.PI * m * i) / N + from; return [Math.cos(t), Math.sin(t)]; });
    const [along, down] = [wave(kx, phase), wave(ky, 0)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const c = (along[x][0] * down[y][0] - along[x][1] * down[y][1]) * high;
      const o = (y * N + x) * 4;
      data[o] += c * kx;
      data[o + 1] += c * ky;
      data[o + 2] += (along[x][1] * down[y][0] + along[x][0] * down[y][1]) * high;
    }
  }
  const sums = [0, 0];
  for (let i = 0; i < data.length; i += 4) {
    sums[0] += data[i] ** 2 + data[i + 1] ** 2;
    sums[1] += data[i + 2] ** 2;
    data[i + 3] = 1;
  }
  const [slope, high] = sums.map((s) => 1 / Math.sqrt(s / (N * N)));
  const half = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) half[i] = THREE.DataUtils.toHalfFloat(data[i] * [slope, slope, high, 1][i % 4]);
  return repeating(half, N, renderer);
}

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

/** The net of light that ripples throw on a river bed: rays of the sun, each bent by the slope where it goes in, and counted where they land */
export function netTexture(renderer: THREE.WebGLRenderer): THREE.DataTexture {
  const N = 512, M = 900;
  const next = mulberry32(31);
  const land = new Float32Array(M * M * 2);
  for (let n = 0; n < 22; n++) {
    const k = 2 + 7 * next();
    const a = next() * 2 * Math.PI;
    const [kx, ky] = [Math.round(k * Math.cos(a)), Math.round(k * Math.sin(a))];
    const slope = 0.0044 / Math.max(1, Math.hypot(kx, ky)) ** 0.75;
    const phase = next() * 2 * Math.PI;
    for (let y = 0; y < M; y++) {
      // cos(t + step) from cos(t), so that no cosine is needed for each ray
      const t = (2 * Math.PI * ky * y) / M + phase, step = (2 * Math.PI * kx) / M;
      let [c, s] = [Math.cos(t), Math.sin(t)];
      const [cs, ss] = [Math.cos(step), Math.sin(step)];
      for (let x = 0, o = y * M * 2; x < M; x++, o += 2) {
        land[o] += slope * kx * c;
        land[o + 1] += slope * ky * c;
        [c, s] = [c * cs - s * ss, s * cs + c * ss];
      }
    }
  }
  const light = new Float32Array(N * N);
  const share = (N * N) / (M * M);
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const o = (y * M + x) * 2;
    const [px, py] = [(x / M + land[o] + 4) * N, (y / M + land[o + 1] + 4) * N];
    const [ix, iy] = [Math.floor(px), Math.floor(py)];
    const [fx, fy] = [px - ix, py - iy];
    for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) light[((iy + dy) % N) * N + ((ix + dx) % N)] += w * share;
  }
  const half = new Uint16Array(N * N * 4);
  for (let i = 0; i < N * N; i++) half[i * 4] = half[i * 4 + 1] = half[i * 4 + 2] = THREE.DataUtils.toHalfFloat(Math.min(4, light[i]));
  return repeating(half, N, renderer);
}

/** The long shadows of palms that stand outside the picture, up and to the left where the sun is */
export function frondTexture(tall: boolean): THREE.CanvasTexture {
  const [w, h] = tall ? [420, 840] : [960, 600];
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#fff';
  g.lineCap = 'round';
  const next = mulberry32(8);
  const s = Math.min(w, h) / 600;
  const palm = (x: number, y: number, size: number) => {
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 2 * Math.PI + next() * 0.3;
      const long = size * (0.75 + 0.35 * next());
      const droop = (next() - 0.5) * 0.9;
      for (let i = 2; i < 19; i++) {
        const t = i / 19;
        const b = a + droop * t;
        const [px, py] = [x + Math.cos(b) * long * t, y + Math.sin(b) * long * t];
        const leaf = size * 0.34 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88));
        for (const side of [-1, 1]) {
          const c = b + side * (0.95 - 0.35 * t);
          g.lineWidth = 5.4 * s * (1.2 - t);
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + Math.cos(c) * leaf, py + Math.sin(c) * leaf);
          g.stroke();
        }
      }
    }
  };
  if (tall) { palm(-30, 250, 200); palm(450, 700, 210); }
  else { palm(-30, 640, 230); palm(995, 545, 250); palm(150, -40, 200); }
  // A soft edge, as far shadows have
  const soft = document.createElement('canvas');
  [soft.width, soft.height] = [w / 2, h / 2];
  const q = soft.getContext('2d')!;
  q.globalAlpha = 1 / 9;
  q.globalCompositeOperation = 'lighter';
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) q.drawImage(canvas, x * 1.6, y * 1.6, w / 2, h / 2);
  const texture = new THREE.CanvasTexture(soft);
  texture.flipY = false;
  texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping;
  return texture;
}
