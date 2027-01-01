import * as THREE from 'three';
import { HEIGHT } from './row';

/** What can be written on a lantern */
const LETTERS = '0123456789c/+−² ';
export const spell = (name: string) => [...name.replace(/[ ,]/g, '')].map((l) => LETTERS.indexOf(l)).filter((i) => i >= 0).slice(0, 12);

/** Every letter once, in ink, side by side */
export function letterSheet(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [1536, 128];
  const pen = canvas.getContext('2d')!;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = 'white';
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  [...LETTERS].forEach((letter, i) => {
    pen.font = letter === 'c' ? 'italic bold 112px Georgia, serif' : letter === '+' || letter === '−' ? 'bold 92px Georgia, serif' : 'bold 102px Georgia, "Times New Roman", serif';
    pen.fillText(letter, 96 * i + 48, letter === '+' || letter === '−' ? 92 : 98, 80);
  });
  const sheet = new THREE.CanvasTexture(canvas);
  sheet.anisotropy = 8;
  return sheet;
}

const half = (y: number) => 0.2725 + 0.094 * y;

/** A lantern of paper in a wooden frame, 0.8 high, with a flame a little below its middle */
export function lanternShape(): THREE.BufferGeometry {
  const at: number[] = [], normals: number[] = [], parts: number[] = [];
  const side = (corners: THREE.Vector3[], part: number) => {
    const [a, b, c, d] = corners;
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    for (const v of [a, b, c, a, c, d]) { at.push(v.x, v.y, v.z); normals.push(n.x, n.y, n.z); parts.push(part, 0); }
  };
  /** A block with a square foot and top, each with its own middle and half widths */
  const block = (y0: number, y1: number, [x0, z0, w0, d0]: number[], [x1, z1, w1, d1]: number[], part = 0, ends = true) => {
    const ring = (y: number, x: number, z: number, w: number, d: number) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => new THREE.Vector3(x + i * w, y, z + j * d));
    const [low, high] = [ring(y0, x0, z0, w0, d0), ring(y1, x1, z1, w1, d1)];
    for (let i = 0; i < 4; i++) side([low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i]], part);
    if (ends) { side([high[0], high[1], high[2], high[3]], part); side([low[3], low[2], low[1], low[0]], part); }
  };
  const [top, foot] = [0.4, -0.4];
  const inset = 0.016;
  block(foot, top, [0, 0, half(foot) - inset, half(foot) - inset], [0, 0, half(top) - inset, half(top) - inset], 1, false);
  for (const i of [-1, 1]) for (const j of [-1, 1]) block(foot - 0.03, top + 0.06, [i * half(foot), j * half(foot), 0.019, 0.019], [i * half(top), j * half(top), 0.019, 0.019]);
  const rail = (y: number, thick: number, deep: number) => {
    const w = half(y);
    for (const s of [-1, 1]) {
      block(y - thick, y + thick, [0, s * w, w, deep], [0, s * w, w, deep]);
      block(y - thick, y + thick, [s * w, 0, deep, w], [s * w, 0, deep, w]);
    }
  };
  rail(foot + 0.012, 0.020, 0.017);
  rail(top - 0.012, 0.020, 0.017);
  rail(0.255, 0.0075, 0.009);
  rail(-0.265, 0.0075, 0.009);
  // Light gets out under the roof
  block(top, top + 0.055, [0, 0, 0.25, 0.25], [0, 0, 0.25, 0.25], 2, false);
  block(foot - 0.055, foot - 0.025, [0, 0, 0.20, 0.20], [0, 0, 0.255, 0.255]);
  block(top + 0.055, top + 0.080, [0, 0, 0.405, 0.405], [0, 0, 0.415, 0.415]);
  block(top + 0.080, top + 0.215, [0, 0, 0.405, 0.405], [0, 0, 0.075, 0.075]);
  block(top + 0.215, top + 0.265, [0, 0, 0.045, 0.045], [0, 0, 0.055, 0.055]);
  block(top + 0.265, 0.85, [0, 0, 0.006, 0.006], [0, 0, 0.006, 0.006]);
  // A tassel, for those on a chain
  block(foot - 0.14, foot - 0.055, [0, 0, 0.006, 0.006], [0, 0, 0.006, 0.006], 3);
  block(foot - 0.18, foot - 0.14, [0, 0, 0.030, 0.030], [0, 0, 0.018, 0.018], 3);
  block(foot - 0.38, foot - 0.18, [0, 0, 0.042, 0.042], [0, 0, 0.024, 0.024], 3);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  shape.setAttribute('aPart', new THREE.Float32BufferAttribute(parts, 2));
  return shape;
}

/** A slender pole with a crook, and a lantern's hook at its end */
export function poleShape(): THREE.BufferGeometry {
  const hook = HEIGHT + 0.85;
  const line = new THREE.CatmullRomCurve3([[0.50, -0.2], [0.50, 1.0], [0.485, hook - 0.35], [0.40, hook + 0.07], [0.20, hook + 0.19], [0.03, hook + 0.11], [0, hook - 0.01]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  return new THREE.TubeGeometry(line, 40, 0.021, 6);
}
