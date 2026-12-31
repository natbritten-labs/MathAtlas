/** What lies about: twigs and leaves, half an orange, a knife, a sheet of paper, and pins with thread */
import * as THREE from 'three';
import { rollSheet } from '@/lib/differential-geometry/orange-peel';

/** A leaf: pointed at both ends, folded a little along its rib and bent back at the tip. uv is along, and −1 to 1 across. */
export function leafGeometry(long: number, wide: number, bend: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, 40, 12);
  const p = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) {
    const s = uv.getX(i), t = uv.getY(i) * 2 - 1;
    const half = wide * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.8) + 0.004;
    const turn = bend * s * s;
    const up = 0.35 * half * Math.abs(t) ** 1.3 + 0.03 * Math.sin(s * 17) * t * t * half * 4;
    p.setXYZ(i, long * s * Math.cos(turn / 2) - up * Math.sin(turn), long * s * Math.sin(turn / 2) + up * Math.cos(turn), half * t);
    uv.setXY(i, s, t);
  }
  g.computeVertexNormals();
  return g;
}

/** The green star where the stalk was, and the stump of the stalk. It sits on top of a ball of radius 1. */
export function starGeometry(): THREE.BufferGeometry {
  const rings = 7, spokes = 60;
  const position: number[] = [], index: number[] = [], uv: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= spokes; j++) {
    const a = (j / spokes) * 2 * Math.PI, s = i / rings;
    const point = 0.075 + 0.055 * Math.pow(Math.abs(Math.cos(2.5 * a)), 1.6);
    const r = i < 3 ? 0.026 * (0.5 + 0.25 * i) : 0.03 + (point - 0.03) * ((i - 3) / (rings - 3));
    const y = i < 3 ? 0.062 - 0.004 * i * i : 0.014 + 0.018 * (1 - (i - 3) / (rings - 3)) ** 2;
    position.push(r * Math.cos(a), Math.sqrt(1 - r * r) - 0.028 + y, r * Math.sin(a));
    uv.push(s, a);
    if (i < rings && j < spokes) { const k = i * (spokes + 1) + j; index.push(k, k + 1, k + spokes + 1, k + 1, k + spokes + 2, k + spokes + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export const twigGeometry = () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.97, 0], [0.02, 1.12, 0.01], [0.09, 1.27, 0.03], [0.20, 1.40, 0.02]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 20, 0.028, 10);

/** The dome of half an orange, open side up at y = 0 */
export const domeGeometry = () => new THREE.SphereGeometry(1, 120, 60, 0, 2 * Math.PI, Math.PI / 2, Math.PI / 2);
export const faceGeometry = () => new THREE.CircleGeometry(1, 120).rotateX(-Math.PI / 2);

/** Blade: flat on the table, edge towards −z, thin at the edge and thick at the back. Its tip points along +x. */
export function bladeGeometry(): THREE.BufferGeometry {
  const n = 60;
  const position: number[] = [], index: number[] = [], uv: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, x = 3.1 * s;
    const back = 0.21 - 0.16 * Math.pow(s, 3.2), edge = -0.23 + 0.28 * Math.pow(s, 2.6);
    for (const [z, y] of [[edge, 0.018], [edge + 0.035, 0.040], [back, 0.055], [back + 0.012, 0.0], [edge, 0.018]]) { position.push(x, y, z); uv.push(s, z); }
    if (i < n) for (let j = 0; j < 4; j++) { const k = i * 5 + j; index.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  // Hard edges between the faces
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  g.dispose();
  return flat;
}
export function handleGeometry(): THREE.BufferGeometry {
  const outline = Array.from({ length: 40 }, (_, i) => { const s = i / 39; return new THREE.Vector2(s === 0 || s === 1 ? 0 : 0.115 + 0.055 * Math.pow(s, 1.4) + 0.012 * Math.sin(s * 9) - 0.12 * Math.max(0, s - 0.9) * 6 * (s - 0.9) / 0.1, 1.75 * s); });
  return new THREE.LatheGeometry(outline, 40).scale(1, 1, 0.72).rotateX(Math.PI / 2).rotateY(-Math.PI / 2);
}
export const bolsterGeometry = () => new THREE.CylinderGeometry(0.125, 0.115, 0.16, 40).scale(1, 1, 0.8).rotateZ(Math.PI / 2);

// ---- the paper
export const SHEET: [number, number] = [3.0, 2.1];
/** Corners of the triangle on the paper, from its middle */
const CORNERS: [number, number][] = [[-0.95, 0.62], [1.02, 0.42], [0.12, -0.52]];
export function inkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  const scale = 400;
  c.width = SHEET[0] * scale; c.height = SHEET[1] * scale;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width / 2, c.height / 2); g.scale(scale, scale);
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  g.textAlign = 'center';
  g.font = 'italic 0.15px Georgia, serif';
  g.fillText('Circa superficies curvas', 0, -0.76);
  g.lineWidth = 0.013;
  g.beginPath(); CORNERS.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke();
  g.lineWidth = 0.008;
  CORNERS.forEach(([x, y], i) => {
    const [a, b] = [1, 2].map((k) => { const [u, v] = CORNERS[(i + k) % 3]; return Math.atan2(v - y, u - x); });
    const turn = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    g.beginPath(); g.arc(x, y, 0.2, a, a + turn, turn < 0); g.stroke();
    g.font = 'italic 0.13px Georgia, serif';
    g.fillText(['α', 'β', 'γ'][i], x + 0.31 * Math.cos(a + turn / 2), y + 0.31 * Math.sin(a + turn / 2) + 0.035);
  });
  g.font = 'italic 0.14px Georgia, serif';
  g.fillText('α + β + γ = 180°', 0.02, 0.88);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}
/** Where the ant is after walking this far round the triangle: place from the middle of the sheet, y up the sheet, and heading */
export function antAt(walked: number): [number, number, number] {
  const sides = CORNERS.map(([x, y], i) => { const [u, v] = CORNERS[(i + 1) % 3]; return { x, y, dx: u - x, dy: v - y, l: Math.hypot(u - x, v - y) }; });
  let left = walked % sides.reduce((a, s) => a + s.l, 0);
  let i = 0;
  while (left > sides[i].l) left -= sides[i++].l;
  const s = sides[i];
  // It turns round over a short way at each corner
  const before = sides[(i + 2) % 3];
  const [from, to] = [Math.atan2(-before.dy, before.dx), Math.atan2(-s.dy, s.dx)];
  const part = Math.min(1, left / 0.09);
  return [s.x + (s.dx * left) / s.l, -(s.y + (s.dy * left) / s.l), from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * part];
}
export function makeSheet() {
  const g = new THREE.PlaneGeometry(SHEET[0], SHEET[1], 90, 12).rotateX(-Math.PI / 2);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const flat = Float32Array.from(p.array);
  p.setUsage(THREE.DynamicDrawUsage);
  return {
    geometry: g,
    curl(k: number) {
      for (let i = 0; i < p.count; i++) { const [x, y] = rollSheet(flat[3 * i], k); p.setXYZ(i, x, y + 0.012, flat[3 * i + 2]); }
      p.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}

/** A thread pulled tight from a to b over a ball: part of a great circle */
export function threadGeometry(a: THREE.Vector3, b: THREE.Vector3, radius: number, thick: number): THREE.BufferGeometry {
  const angle = a.angleTo(b), n = Math.max(8, Math.ceil(angle * 40));
  const side = new THREE.Vector3().crossVectors(a, b).normalize();
  const ahead = new THREE.Vector3().crossVectors(side, a).normalize();
  const position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [];
  const out = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = (angle * i) / n;
    out.copy(a).multiplyScalar(Math.cos(s)).addScaledVector(ahead, Math.sin(s));
    for (let j = 0; j <= 8; j++) {
      const r = (j / 8) * 2 * Math.PI;
      v.copy(out).multiplyScalar(Math.cos(r)).addScaledVector(side, Math.sin(r));
      normal.push(v.x, v.y, v.z);
      position.push(out.x * (radius + thick) + v.x * thick, out.y * (radius + thick) + v.y * thick, out.z * (radius + thick) + v.z * thick);
      uv.push(s, j / 8);
      if (i < n && j < 8) { const k = i * 9 + j; index.push(k, k + 1, k + 9, k + 1, k + 10, k + 9); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}
