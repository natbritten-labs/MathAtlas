import * as THREE from 'three';
import { lot } from '@/lib/fast-multiplication/flowers';

/**
 * The far shore and the boats, painted once. Red holds warm lamps, green what the fireworks can light, blue other lamps, and alpha
 * how solid it is. x and y are in the units of the picture (see shaders.ts), times `zoom` on a narrow screen.
 */
function canvasOf(half: number, high: number, dots: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(2 * half * dots);
  canvas.height = Math.round(high * dots);
  const ink = canvas.getContext('2d')!;
  ink.setTransform(dots, 0, 0, -dots, half * dots, canvas.height);
  return { canvas, ink };
}
const textureOf = (canvas: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(canvas);
  Object.assign(t, { colorSpace: THREE.NoColorSpace, premultiplyAlpha: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  return t;
};
const shade = (g: number) => `rgb(0 ${Math.round(g * 255)} 0)`;
type Ink = CanvasRenderingContext2D;
const box = (ink: Ink, x: number, y: number, w: number, h: number, g: number) => { ink.fillStyle = shade(g); ink.fillRect(x - w / 2, y, w, h); };
const path = (ink: Ink, points: [number, number][], g: number, fill = true, wide = 0.001) => {
  ink.beginPath();
  points.forEach(([x, y], i) => (i ? ink.lineTo(x, y) : ink.moveTo(x, y)));
  if (fill) { ink.fillStyle = shade(g); ink.fill(); } else { ink.strokeStyle = shade(g); ink.lineWidth = wide; ink.stroke(); }
};
/** A lamp adds to what is there */
const lamp = (ink: Ink, x: number, y: number, size: number, bright: number, red = false) => {
  ink.globalCompositeOperation = 'lighter';
  ink.fillStyle = red ? `rgb(0 0 ${Math.round(bright * 255)})` : `rgb(${Math.round(bright * 255)} 0 0)`;
  ink.beginPath();
  ink.arc(x, y, size, 0, 7);
  ink.fill();
  ink.globalCompositeOperation = 'source-over';
};

export function paintShore(zoom: number, dots: number) {
  const size = new THREE.Vector2(1.45 * zoom, 0.15 * zoom);
  const { canvas, ink } = canvasOf(1.45, 0.15, dots * zoom);
  const r = (i: number, k: number) => lot(i, 900 + k);
  // Hills behind the town
  const hills: [number, number][] = [[-1.5, 0]];
  for (let x = -1.5; x <= 1.5; x += 0.01) hills.push([x, 0.021 + 0.011 * Math.sin(x * 4.1 + 1) + 0.006 * Math.sin(x * 11) + 0.0016 * Math.sin(x * 47) - 0.020 * Math.exp(-x * x * 18)]);
  path(ink, [...hills, [1.5, 0]], 0.10);
  // The town, lower towards the bridge
  for (let row = 0; row < 3; row++) {
    for (let x = -1.45, i = 0; x < 1.45; i++) {
      const n = row * 400 + i;
      const w = 0.009 + 0.017 * r(n, 1);
      const side = Math.min(1, Math.max(0, (Math.abs(x) - 0.22) / 0.26));
      const grand = Math.exp(-(((x + 0.86) / 0.20) ** 2)) + 0.9 * Math.exp(-(((x - 0.72) / 0.17) ** 2));
      const h = side * (0.006 + 0.014 * r(n, 2) + (2 - row) * 0.006 + grand * 0.034 * r(n, 3) ** 1.5);
      if (h > 0.004) {
        const g = 0.32 + 0.16 * row + 0.16 * r(n, 4);
        box(ink, x + w / 2, 0, w, h, g);
        if (r(n, 5) > 0.55 && h < 0.03) path(ink, [[x, h], [x + w, h], [x + w / 2, h + 0.0045]], g + 0.1);
        else if (r(n, 5) < 0.12) box(ink, x + w * 0.6, h, 0.0008, 0.007, g);
        for (let y = 0.0035; y < h - 0.002; y += 0.0036) for (let q = 0.0022; q < w - 0.0014; q += 0.0031) {
          const m = n * 97 + Math.round(y * 9000) + Math.round(q * 31000);
          if (r(m, 6) > 0.80) { ink.globalCompositeOperation = 'lighter'; ink.fillStyle = `rgb(${Math.round(60 + 130 * r(m, 7))} 0 0)`; ink.fillRect(x + q, y, 0.0013, 0.0017); ink.globalCompositeOperation = 'source-over'; }
        }
      }
      x += w * 0.97;
    }
  }
  // A church on the left and a dome on the right
  box(ink, -0.665, 0, 0.030, 0.026, 0.5);
  path(ink, [[-0.682, 0.026], [-0.648, 0.026], [-0.652, 0.036], [-0.678, 0.036]], 0.6);
  box(ink, -0.688, 0, 0.012, 0.050, 0.55);
  path(ink, [[-0.695, 0.050], [-0.681, 0.050], [-0.688, 0.092]], 0.62);
  box(ink, 0.90, 0, 0.060, 0.024, 0.5);
  box(ink, 0.90, 0.024, 0.030, 0.010, 0.55);
  ink.fillStyle = shade(0.62);
  ink.beginPath(); ink.ellipse(0.90, 0.034, 0.0155, 0.021, 0, 0, Math.PI); ink.fill();
  box(ink, 0.90, 0.054, 0.003, 0.010, 0.6);
  // Cranes of the harbour
  [[0.405, 1], [0.452, 1], [0.512, -1], [-0.395, -1], [-0.445, 1]].forEach(([x, way], i) => {
    const s = 0.86 + 0.22 * r(i, 20);
    for (const k of [-1, 1]) path(ink, [[x + k * 0.010 * s, 0], [x + k * 0.0065 * s, 0.036 * s]], 0.5, false, 0.0017);
    path(ink, [[x - 0.0095 * s, 0.012 * s], [x + 0.0095 * s, 0.012 * s]], 0.5, false, 0.0013);
    box(ink, x, 0.034 * s, 0.018 * s, 0.006 * s, 0.55);
    path(ink, [[x - way * 0.016 * s, 0.040 * s], [x + way * 0.050 * s, 0.064 * s]], 0.55, false, 0.0016);
    path(ink, [[x + way * 0.002 * s, 0.040 * s], [x - way * 0.001 * s, 0.062 * s], [x + way * 0.030 * s, 0.0565 * s]], 0.5, false, 0.0007);
    path(ink, [[x + way * 0.046 * s, 0.062 * s], [x + way * 0.046 * s, 0.026 * s]], 0.4, false, 0.0005);
    lamp(ink, x + way * 0.050 * s, 0.065 * s, 0.0012, 0.9, true);
  });
  // The bridge
  const [tower, deck, top] = [0.172, 0.0165, 0.073];
  path(ink, [[-0.40, 0.010], [-0.30, deck], [0.30, deck], [0.40, 0.010]], 0.55, false, 0.0028);
  const cable = (x: number) => { const q = Math.abs(x); return q < tower ? deck + 0.0035 + (top - deck - 0.004) * (q / tower) ** 2 : Math.max(deck, top - (top - deck) * (q - tower) / 0.145); };
  const wire: [number, number][] = [];
  for (let x = -0.317; x <= 0.318; x += 0.004) wire.push([x, cable(x)]);
  path(ink, wire, 0.6, false, 0.0011);
  for (let x = -0.308; x <= 0.309; x += 0.0077) path(ink, [[x, deck], [x, cable(x)]], 0.35, false, 0.00035);
  for (const t of [-tower, tower]) {
    for (const k of [-0.0045, 0.0045]) path(ink, [[t + k * 1.25, 0], [t + k, top + 0.002]], 0.72, false, 0.0026);
    for (const y of [0.034, 0.052, 0.070]) box(ink, t, y, 0.009, 0.0024, 0.7);
    lamp(ink, t, top + 0.004, 0.0013, 1, true);
  }
  for (let x = -0.308; x <= 0.309; x += 0.0154) lamp(ink, x, cable(x) + 0.0006, 0.00085, 0.62);
  for (let x = -0.39; x <= 0.391; x += 0.0195) lamp(ink, x, deck + 0.0022, 0.0008, 0.5);
  // Lamps along the quay
  box(ink, -0.95, 0, 1.05, 0.0024, 0.4);
  box(ink, 0.95, 0, 1.05, 0.0024, 0.4);
  for (let i = 0; i < 74; i++) {
    const x = -1.43 + i * 0.0392;
    if (Math.abs(x) > 0.43) { box(ink, x, 0, 0.0006, 0.0075, 0.3); lamp(ink, x, 0.0078, 0.0015, 0.8 + 0.2 * r(i, 30)); }
  }
  return { texture: textureOf(canvas), size };
}

/** Sailing boats at their moorings, drawn with their own mirror images. y = 0 is the waterline of the harbour, and they float below it. */
export function paintBoats(zoom: number, dots: number, narrow: boolean) {
  const size = new THREE.Vector2(1.2 * zoom, 0.30 * zoom);
  const { canvas, ink } = canvasOf(1.2, 0.30, dots * zoom);
  const lie = 0.18; // the shader puts the waterline at three fifths of the picture
  const boats: [number, number, number, number][] = narrow
    ? [[-0.31, -0.030, 0.62, 1], [0.335, -0.040, 0.72, -1], [0.02, -0.016, 0.36, 1]]
    : [[-0.635, -0.088, 1.55, 1], [-0.765, -0.040, 0.86, -1], [-0.045, -0.021, 0.52, 1], [0.055, -0.034, 0.70, -1], [0.285, -0.062, 1.15, -1], [0.745, -0.026, 0.60, 1]];
  for (const [x, y, s, way] of boats) {
    for (const flip of [-0.62, 1]) {
      ink.save();
      ink.translate(x, lie + y);
      ink.scale(s * way, s * flip);
      ink.globalAlpha = flip < 0 ? 0.55 : 1;
      const dim = flip < 0 ? 0.5 : 1;
      // Hull, cabin, mast, boom with its furled sail, and the stays
      ink.fillStyle = shade(0.55 * dim);
      ink.beginPath(); ink.moveTo(-0.033, 0.0085); ink.quadraticCurveTo(0.004, 0.0060, 0.040, 0.0105); ink.quadraticCurveTo(0.033, 0.0015, 0.024, 0); ink.lineTo(-0.028, 0); ink.closePath(); ink.fill();
      path(ink, [[-0.016, 0.008], [-0.013, 0.0125], [0.008, 0.0118], [0.014, 0.008]], 0.72 * dim);
      path(ink, [[0.004, 0.008], [0.004, 0.100]], 0.8 * dim, false, 0.0013);
      path(ink, [[0.004, 0.0185], [-0.027, 0.0175]], 0.75 * dim, false, 0.0030);
      path(ink, [[0.040, 0.0105], [0.004, 0.097], [-0.033, 0.0088]], 0.4 * dim, false, 0.00045);
      path(ink, [[-0.004, 0.064], [0.012, 0.064]], 0.6 * dim, false, 0.0007);
      ink.globalAlpha = 1;
      if (flip > 0) { lamp(ink, 0.004, 0.1015, 0.0011, 0.85); lamp(ink, -0.006, 0.0102, 0.0008, 0.55); }
      ink.restore();
    }
  }
  return { texture: textureOf(canvas), size };
}

/** A square of random numbers, smooth between its dots. Waves and smoke are made of it. */
export function noiseTexture() {
  const many = 256;
  const data = new Uint8Array(many * many * 4);
  for (let i = 0; i < data.length; i++) data[i] = lot(i, 77) * 256;
  const t = new THREE.DataTexture(data, many, many, THREE.RGBAFormat);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true });
  return t;
}
