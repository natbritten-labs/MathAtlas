import * as THREE from 'three';
import { onEcliptic, project } from '@/lib/geometry/astrolabe';
import { PATH, brush, crest, design, drawMetal, drawVeins } from './lace';

/** Half the width that each picture covers, in units of the equator's radius on the brass */
export const LACE_HALF = 1.56;
export const THRONE = { half: 0.95, foot: 1.5, high: 1.42 };

/** Distance to the nearest zero, squared, along one line (Felzenszwalb and Huttenlocher) */
function sweep(f: Float32Array, start: number, step: number, n: number, line: Float64Array, v: Int32Array, z: Float64Array) {
  for (let i = 0; i < n; i++) line[i] = f[start + i * step];
  let k = 0;
  v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = 0;
    do { const r = v[k]; s = (line[q] - line[r] + q * q - r * r) / (2 * (q - r)); } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    f[start + q * step] = line[v[k]] + (q - v[k]) ** 2;
  }
}

/** How far each pixel lies inside the shape (or outside, below zero), in pixels */
function depth(ink: Uint8ClampedArray, w: number, h: number): Float32Array {
  const [outside, inside] = [new Float32Array(w * h), new Float32Array(w * h)];
  for (let i = 0; i < w * h; i++) {
    const a = ink[4 * i + 3] / 255;
    outside[i] = a >= 1 ? 0 : a <= 0 ? 1e12 : Math.max(0, 0.5 - a) ** 2;
    inside[i] = a >= 1 ? 1e12 : a <= 0 ? 0 : Math.max(0, a - 0.5) ** 2;
  }
  const n = Math.max(w, h);
  const [line, v, z] = [new Float64Array(n), new Int32Array(n), new Float64Array(n + 1)];
  for (const grid of [outside, inside]) {
    for (let x = 0; x < w; x++) sweep(grid, x, w, h, line, v, z);
    for (let y = 0; y < h; y++) sweep(grid, y * w, 1, w, line, v, z);
  }
  return outside.map((o, i) => Math.sqrt(inside[i]) - Math.sqrt(o));
}

function sheet(w: number, h: number) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

/** The depth inside the metal in red, in units of the brass, and what is cut into it in green */
function relief(w: number, h: number, unit: number, metal: (ctx: CanvasRenderingContext2D) => void, cuts: (ctx: CanvasRenderingContext2D) => void): THREE.DataTexture {
  const ctx = sheet(w, h);
  metal(ctx);
  const deep = depth(ctx.getImageData(0, 0, w, h).data, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  cuts(ctx);
  const ink = ctx.getImageData(0, 0, w, h).data;
  const data = new Uint16Array(w * h * 2);
  // Canvas rows run down, texture rows run up
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [from, to] = [y * w + x, (h - 1 - y) * w + x];
    data[2 * to] = THREE.DataUtils.toHalfFloat(Math.max(-1, Math.min(1, deep[from] / unit)));
    data[2 * to + 1] = THREE.DataUtils.toHalfFloat(ink[4 * from + 3] / 255);
  }
  const texture = new THREE.DataTexture(data, w, h, THREE.RGFormat, THREE.HalfFloatType);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** The Latin names of the twelve parts of the Sun's path, in capitals as they were cut */
const SIGNS = ['ARIES', 'TAVRVS', 'GEMINI', 'CANCER', 'LEO', 'VIRGO', 'LIBRA', 'SCORPIO', 'SAGITTARIVS', 'CAPRICORNVS', 'AQVARIVS', 'PISCES'];

export function laceTexture(size: number): THREE.DataTexture {
  const unit = size / (2 * LACE_HALF);
  const plan = design();
  const frame = (ctx: CanvasRenderingContext2D) => ctx.setTransform(unit, 0, 0, -unit, size / 2, size / 2);
  return relief(size, size, unit, (ctx) => { frame(ctx); drawMetal(ctx, plan); }, (ctx) => {
    frame(ctx);
    drawVeins(ctx, plan);
    // Degrees of the Sun's path along the true circle, and the twelve names
    const angle = (longitude: number) => { const [x, y] = project(onEcliptic(longitude)); return Math.atan2(y - PATH.y, x); };
    ctx.lineCap = 'butt';
    for (let l = 0; l < 360; l += 2) {
      const a = angle(l);
      const long = l % 30 === 0 ? PATH.wide : l % 10 === 0 ? 0.030 : 0.018;
      ctx.lineWidth = l % 30 === 0 ? 0.007 : 0.0035;
      ctx.beginPath();
      for (const r of [PATH.radius - 0.004, PATH.radius - long]) ctx.lineTo(r * Math.cos(a), PATH.y + r * Math.sin(a));
      ctx.stroke();
    }
    ctx.lineWidth = 0.004;
    ctx.beginPath();
    ctx.arc(0, PATH.y, PATH.radius - 0.034, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '600 100px Georgia, serif';
    ctx.textAlign = 'center';
    SIGNS.forEach((name, i) => {
      const [from, to] = [angle(30 * i + 2.5), angle(30 * i + 27.5)];
      const span = Math.atan2(Math.sin(to - from), Math.cos(to - from));
      const r = PATH.radius - 0.097;
      const wide = Array.from(name, (c) => ctx.measureText(c).width + 14);
      const total = wide.reduce((s, w) => s + w, 0);
      const scale = Math.min(0.056 / 72, (span * r * 0.96) / total);
      // Read clockwise with their feet to the middle, so letters run against the degrees
      let at = from + span / 2 + (total * scale) / 2 / r;
      Array.from(name).forEach((c, k) => {
        at -= (wide[k] * scale) / 2 / r;
        ctx.save();
        ctx.translate(r * Math.cos(at), PATH.y + r * Math.sin(at));
        ctx.rotate(at - Math.PI / 2);
        ctx.scale(scale, -Math.min(0.056 / 72, scale * 1.6));
        ctx.fillText(c, 0, 0);
        ctx.restore();
        at -= (wide[k] * scale) / 2 / r;
      });
    });
  });
}

/** The crest on top, with the shackle and the ring it hangs by */
export function throneTexture(width: number): THREE.DataTexture {
  const height = Math.round((width * THRONE.high) / (2 * THRONE.half));
  const unit = width / (2 * THRONE.half);
  const frame = (ctx: CanvasRenderingContext2D) => ctx.setTransform(unit, 0, 0, -unit, width / 2, height + THRONE.foot * unit);
  const stems = crest();
  return relief(width, height, unit, (ctx) => {
    frame(ctx);
    ctx.fillStyle = '#fff';
    for (const stem of stems) brush(ctx, stem);
    ctx.strokeStyle = '#fff';
    // The shackle and the ring
    ctx.lineWidth = 0.045;
    ctx.beginPath(); ctx.ellipse(0, 2.32, 0.075, 0.11, 0, 0, 7); ctx.stroke();
    ctx.lineWidth = 0.050;
    ctx.beginPath(); ctx.arc(0, 2.565, 0.160, 0, 7); ctx.stroke();
  }, (ctx) => {
    frame(ctx);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 0.007;
    for (const { points } of stems) {
      ctx.beginPath();
      points.slice(3, -4).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  });
}

/** Hours round the edge, noon at the top and midnight at the bottom, in a strip that runs clockwise from the top */
export function hoursTexture(width: number): THREE.CanvasTexture {
  const height = Math.round(width / 64);
  const ctx = sheet(width, height);
  ctx.fillStyle = '#fff';
  ctx.font = `600 ${Math.round(height * 0.86)}px Georgia, serif`;
  ctx.textAlign = 'center';
  const hours = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let h = 0; h <= 24; h++) ctx.fillText(hours[h % 12], (h / 24) * width, height * 0.80);
  const texture = new THREE.CanvasTexture(ctx.canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}
