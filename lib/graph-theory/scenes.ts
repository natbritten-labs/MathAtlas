/**
 * Pictures to cut out of their backgrounds, painted by formula with grain and uneven light, so that they are as
 * awkward as photographs and belong to nobody. Points run from 0 to 1.5 across and 0 to 1 down.
 */
type Rgb = [number, number, number];
export type Scene = 'fish' | 'toadstool' | 'moon';

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Smooth noise from 0 to 1. */
const noise = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
  const row = (k: number) => hash(i, j + k) * (1 - u) + hash(i + 1, j + k) * u;
  return row(0) * (1 - v) + row(1) * v;
};
const cloud = (x: number, y: number) => 0.55 * noise(x, y) + 0.3 * noise(2.1 * x + 7, 2.1 * y) + 0.15 * noise(4.3 * x, 4.3 * y + 3);
const mix = (a: Rgb, b: Rgb, t: number): Rgb => {
  const s = Math.min(1, Math.max(0, t));
  return [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1]), a[2] + s * (b[2] - a[2])];
};
const inside = (d: number, soft = 0.008) => Math.min(1, Math.max(0, 0.5 - d / soft));
/** Rough distance to an ellipse, negative within. */
const oval = (x: number, y: number, cx: number, cy: number, a: number, b: number) => (Math.hypot((x - cx) / a, (y - cy) / b) - 1) * Math.min(a, b);

function fish(x: number, y: number): [Rgb, number] {
  let back = mix([0.02, 0.2, 0.28], [0.1, 0.45, 0.45], 1 - y + 0.4 * cloud(3 * x, 3 * y));
  for (let k = 0; k < 9; k++) {
    const stem = 0.08 + 0.17 * k + 0.03 * Math.sin(7 * y + 2 * k) * (1 - y + 0.3);
    const wide = 0.016 + 0.018 * noise(k, 9 * y);
    back = mix(back, k % 2 ? [0.12, 0.38, 0.16] : [0.25, 0.5, 0.14], (y > 0.22 + 0.4 * hash(k, 3) ? 1 : 0) * inside(Math.abs(x - stem) - wide));
  }
  // Coral in the colours of the fish.
  for (const [u, v, r] of [[0.2, 0.9, 0.13], [1.28, 0.87, 0.16], [0.62, 0.95, 0.09]]) back = mix(back, mix([0.75, 0.3, 0.12], [0.95, 0.65, 0.35], cloud(14 * x, 14 * y) * 1.6 - 0.3), inside(Math.hypot(x - u, y - v) - r * (0.75 + 0.5 * noise(16 * x, 16 * y))));
  const body = oval(x, y, 0.72, 0.5, 0.36, 0.19);
  const tail = Math.max(Math.abs(y - 0.5) - 0.72 * (x - 0.99), x - 1.22 + 0.5 * Math.abs(Math.abs(y - 0.5) - 0.1), 0.98 - x);
  const fin = Math.max(oval(x, y, 0.76, 0.33, 0.2, 0.12), y - 0.36);
  const shape = Math.min(body, tail, fin);
  const stripe = Math.sin(26 * x + 5 * Math.cos(6 * (y - 0.5))) > 0.55 ? 1 : 0;
  let skin = mix([0.95, 0.42, 0.08], [1, 0.75, 0.25], (y - 0.3) * 2.2 + 0.3 * cloud(9 * x, 9 * y));
  skin = mix(skin, [0.98, 0.95, 0.88], x < 1 ? 0.85 * stripe : 0);
  skin = mix(skin, [0.05, 0.05, 0.08], inside(Math.hypot(x - 0.5, y - 0.44) - 0.027));
  return [mix(back, skin, inside(shape)), shape];
}

function toadstool(x: number, y: number): [Rgb, number] {
  const leaf = cloud(8 * x, 8 * y);
  let back = mix([0.13, 0.2, 0.07], [0.34, 0.42, 0.16], leaf * 1.3 - 0.1);
  back = mix(back, [0.45, 0.27, 0.1], y > 0.78 + 0.05 * Math.sin(9 * x) ? 0.55 + 0.5 * noise(20 * x, 20 * y) : noise(5 * x + 3, 5 * y) > 0.78 ? 0.7 : 0);
  // Fallen leaves, some as red as the cap.
  for (let k = 0; k < 16; k++) back = mix(back, k % 3 ? [0.62, 0.36, 0.1] : [0.72, 0.13, 0.08], inside(oval(x, y, 1.5 * hash(k, 1), 0.72 + 0.27 * hash(k, 2), 0.03 + 0.04 * hash(k, 4), 0.02 + 0.02 * hash(k, 5))));
  const cap = Math.max(oval(x, y, 0.76, 0.5, 0.36, 0.33), y - 0.5 - 0.05 * Math.cos(4 * (x - 0.76)));
  const stalk = Math.max(Math.abs(x - 0.77 - 0.03 * Math.sin(5 * y)) - 0.055 - 0.05 * Math.max(0, y - 0.72), 0.45 - y, y - 0.9);
  const shape = Math.min(cap, stalk);
  let skin: Rgb = mix([0.93, 0.89, 0.78], [0.7, 0.62, 0.5], (x - 0.72) * 7 + 0.3 * noise(30 * x, 6 * y));
  if (cap < stalk || cap < 0) {
    skin = mix([0.88, 0.12, 0.08], [0.5, 0.03, 0.06], (x - 0.6) * 1.5 + 0.3 * leaf);
    for (const [u, v, r] of [[0.62, 0.33, 0.035], [0.78, 0.25, 0.03], [0.92, 0.38, 0.032], [0.76, 0.42, 0.028], [0.52, 0.45, 0.022], [1.03, 0.48, 0.02]]) skin = mix(skin, [0.97, 0.94, 0.86], inside(Math.hypot(x - u, y - v) - r));
  }
  return [mix(back, skin, inside(shape)), shape];
}

function moon(x: number, y: number): [Rgb, number] {
  let back = mix([0.05, 0.07, 0.2], [0.35, 0.22, 0.42], y * 1.1 + 0.3 * cloud(3 * x, 5 * y) - 0.2);
  if (hash(Math.floor(90 * x), Math.floor(90 * y)) > 0.996) back = [0.8, 0.8, 0.9];
  const disc = Math.hypot(x - 0.8, y - 0.46) - 0.29;
  const light = 0.55 + 0.6 * ((0.8 - x) * 0.9 + (0.46 - y) * 0.6 + 0.35);
  const craters = cloud(9 * x + 2, 9 * y);
  let skin = mix([0.55, 0.52, 0.5], [0.96, 0.92, 0.8], light - 0.5 * craters + 0.15);
  if (craters > 0.6) skin = mix(skin, [0.4, 0.38, 0.4], 0.5);
  // A thin cloud drifts across, in front of everything.
  const veil = 0.75 * Math.max(0, cloud(4 * x, 11 * y + 2) - 0.45) * Math.exp(-(((y - 0.62) / 0.16) ** 2)) * 2;
  return [mix(mix(back, skin, inside(disc)), [0.5, 0.4, 0.55], veil), disc];
}

const SCENES = { fish, toadstool, moon };

/** A scene as pixels, three numbers from 0 to 1 each, and which of them belong to the subject. It can be made a few rows at a time. */
export function paintScene(name: Scene, width: number, height: number, first = 0, end = height): { rgb: Float32Array; subject: Uint8Array } {
  const rgb = new Float32Array(3 * width * (end - first));
  const subject = new Uint8Array(width * (end - first));
  for (let j = first; j < end; j++) {
    for (let i = 0; i < width; i++) {
      const [x, y] = [(1.5 * (i + 0.5)) / width, (j + 0.5) / height];
      const [c, d] = SCENES[name](x, y);
      const grain = 0.2 * (hash(i + 0.37, j + 0.11) - 0.5);
      const k = (j - first) * width + i;
      for (let q = 0; q < 3; q++) rgb[3 * k + q] = Math.min(1, Math.max(0, c[q] + grain));
      subject[k] = d < 0 ? 1 : 0;
    }
  }
  return { rgb, subject };
}
