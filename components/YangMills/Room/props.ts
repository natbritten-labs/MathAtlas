import * as THREE from 'three';
import { GLASS, radiusAt } from './lampShaders';
import { STUFF } from './roomShaders';

export interface Prop { geometry: THREE.BufferGeometry; stuff: number; tint: [number, number, number]; at?: [number, number, number]; turn?: number }
export const WALL_Z = -2.3;
export interface WindowPlace { x: number; y: number; w: number; h: number }

const lathe = (points: [number, number][], round = 96) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), round);

/** The glass, closed by flat ends that the metal hides */
export function glassShape(small: boolean) {
  const rows = small ? 56 : 96;
  return lathe(Array.from({ length: rows + 1 }, (_, i) => [radiusAt(i / rows), GLASS.base + (GLASS.height * i) / rows] as [number, number]), small ? 72 : 128);
}

/** Turned brass: a foot that spreads on the table, and a small cap */
function metal(): Prop[] {
  const r0 = radiusAt(0), r1 = radiusAt(1);
  const y = GLASS.base, t = GLASS.base + GLASS.height;
  const foot: [number, number][] = [
    [0, 0], [0.43, 0], [0.445, 0.012], [0.445, 0.032], [0.43, 0.046], [0.405, 0.054], [0.36, 0.085], [0.30, 0.15], [0.262, 0.22], [0.246, 0.29], [0.250, 0.35],
    [0.268, 0.385], [0.285, 0.392], [0.288, 0.404], [0.276, 0.412], [0.286, 0.43], [r0 + 0.004, y - 0.025], [r0 + 0.012, y], [r0 + 0.018, y + 0.016], [r0 + 0.012, y + 0.030], [r0 + 0.004, y + 0.032],
  ];
  const cap: [number, number][] = [
    [r1 + 0.006, t - 0.035], [r1 + 0.016, t - 0.032], [r1 + 0.018, t - 0.012], [r1 + 0.006, t], [r1 - 0.012, t + 0.05], [r1 - 0.05, t + 0.13], [r1 - 0.095, t + 0.19], [r1 - 0.13, t + 0.22],
    [0.085, t + 0.232], [0.05, t + 0.240], [0.036, t + 0.256], [0.044, t + 0.28], [0.040, t + 0.305], [0.022, t + 0.325], [0, t + 0.33],
  ];
  const smooth = (p: [number, number][]) => lathe(p, 128);
  return [foot, cap].map((p) => ({ geometry: smooth(p), stuff: STUFF.brass, tint: [0.86, 0.58, 0.27] }));
}

/** A book lying down: two boards, a rounded spine towards the viewer, and its pages */
function book(w: number, d: number, h: number, tint: [number, number, number], at: [number, number, number], turn: number): Prop[] {
  const board = 0.012;
  const cover = new THREE.Shape();
  const r = h * 0.5;
  // Cross-section, seen along the spine
  cover.moveTo(-d / 2, 0);
  cover.lineTo(d / 2 - 0.02, 0);
  cover.quadraticCurveTo(d / 2 + r * 0.42, h / 2, d / 2 - 0.02, h);
  cover.lineTo(-d / 2, h);
  cover.lineTo(-d / 2, h - board);
  cover.lineTo(d / 2 - 0.03, h - board);
  cover.quadraticCurveTo(d / 2 + r * 0.2, h / 2, d / 2 - 0.03, board);
  cover.lineTo(-d / 2, board);
  cover.closePath();
  const shell = new THREE.ExtrudeGeometry(cover, { depth: w, bevelEnabled: false, curveSegments: 10 });
  const uv = shell.getAttribute('uv') as THREE.BufferAttribute;
  const pos = shell.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getZ(i) / w, pos.getY(i) / h);
  shell.translate(0, 0, -w / 2);
  shell.rotateY(-Math.PI / 2);
  const pages = new THREE.BoxGeometry(w - 0.03, h - 2 * board, d - 0.06);
  pages.translate(0, h / 2, 0);
  return [{ geometry: shell, stuff: STUFF.cloth, tint, at, turn }, { geometry: pages, stuff: STUFF.paper, tint: [0.62, 0.55, 0.43], at, turn }];
}

/** A bentwood chair, seen from behind the table: two bows, and a little of the seat */
function chair(x: number, z: number, turn: number, size: number): Prop[] {
  const bow = (w: number, low: number, high: number) => new THREE.CatmullRomCurve3([
    [-w * 0.92, low, 0], [-w, low + (high - low) * 0.5, -0.02], [-w * 0.86, high - w * 0.42, -0.05], [-w * 0.45, high - 0.03, -0.07], [0, high, -0.075],
    [w * 0.45, high - 0.03, -0.07], [w * 0.86, high - w * 0.42, -0.05], [w, low + (high - low) * 0.5, -0.02], [w * 0.92, low, 0],
  ].map((p) => new THREE.Vector3(...(p as [number, number, number])).multiplyScalar(size)));
  const wood: [number, number, number] = [0.17, 0.085, 0.045];
  const parts: THREE.BufferGeometry[] = [new THREE.TubeGeometry(bow(0.56, -1.1, 1.02), 90, 0.040 * size, 14), new THREE.TubeGeometry(bow(0.33, -1.1, 0.74), 80, 0.030 * size, 12)];
  return parts.map((geometry) => ({ geometry, stuff: STUFF.chair, tint: wood, at: [x, 0, z], turn }));
}

function curtain(x0: number, x1: number, y0: number, y1: number): Prop {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 220, 24);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (x1 - x0) + 0.5, v = p.getY(i) / (y1 - y0) + 0.5;
    const fold = Math.sin(u * 34 + 0.9 * Math.sin(u * 9) + 0.25 * (1 - v));
    const gather = 1 - 0.10 * (1 - v) * Math.sin(u * 5 + 1);
    p.setXYZ(i, x0 + (x1 - x0) * u * gather, y0 + (y1 - y0) * v, WALL_Z + 0.20 + 0.075 * (0.7 + 0.3 * (1 - v)) * Math.sign(fold) * Math.abs(fold) ** 0.75);
  }
  g.computeVertexNormals();
  return { geometry: g, stuff: STUFF.curtain, tint: [0.44, 0.40, 0.40] };
}

/** A frame with a cross of thin bars */
function frame({ x, y, w, h }: WindowPlace): Prop[] {
  const bar = (bw: number, bh: number, bx: number, by: number, deep = 0.10, z = 0.05): Prop => ({ geometry: new THREE.BoxGeometry(bw, bh, deep), stuff: STUFF.frame, tint: [0.34, 0.33, 0.33], at: [x + bx, y + by, WALL_Z + z] });
  return [
    bar(0.11, h + 0.22, -w / 2 - 0.055, 0), bar(0.11, h + 0.22, w / 2 + 0.055, 0), bar(w + 0.22, 0.11, 0, h / 2 + 0.055), bar(w + 0.40, 0.09, 0, -h / 2 - 0.05, 0.34, 0.17),
    bar(0.045, h, 0, 0, 0.05, 0.03), bar(w, 0.045, 0, h * 0.17, 0.05, 0.03),
  ];
}

export function furnish(small: boolean, win: WindowPlace): Prop[] {
  const wall = new THREE.PlaneGeometry(22, 12);
  const side = new THREE.PlaneGeometry(14, 12);
  const table = new THREE.PlaneGeometry(22, 6.2);
  table.rotateX(-Math.PI / 2);
  const edge = new THREE.BoxGeometry(22, 0.09, 0.02);
  const ceiling = new THREE.PlaneGeometry(22, 14);
  ceiling.rotateX(Math.PI / 2);
  const s = small ? -0.95 : -1.5;
  const z = small ? -0.75 : -0.35;
  const plum: [number, number, number] = [0.20, 0.060, 0.085], sea: [number, number, number] = [0.045, 0.13, 0.17], sand: [number, number, number] = [0.34, 0.25, 0.15];
  return [
    { geometry: wall, stuff: STUFF.wall, tint: [0.46, 0.45, 0.50], at: [0, 2, WALL_Z] },
    ...[-7.3, 5.5].map((x) => ({ geometry: side, stuff: STUFF.wall, tint: [0.40, 0.39, 0.45] as [number, number, number], at: [x, 2, WALL_Z + 7] as [number, number, number], turn: Math.PI / 2 })),
    { geometry: ceiling, stuff: STUFF.wall, tint: [0.60, 0.58, 0.60], at: [0, 5.2, WALL_Z + 7] },
    { geometry: table, stuff: STUFF.wood, tint: [0.23, 0.115, 0.058], at: [0, 0, 1.75] },
    { geometry: edge, stuff: STUFF.wood, tint: [0.16, 0.08, 0.04], at: [0, -0.046, -1.35] },
    ...metal(),
    ...book(0.86, 0.60, 0.13, sea, [s, 0, z], 0.10),
    ...book(0.78, 0.54, 0.095, sand, [s + 0.02, 0.13, z - 0.01], -0.07),
    ...book(0.70, 0.50, 0.11, plum, [s - 0.03, 0.225, z], 0.21),
    ...(small ? [] : chair(-3.05, -1.75, 0.42, 1.12)),
    curtain(win.x + win.w / 2 + 0.02, win.x + win.w / 2 + (small ? 0.5 : 0.85), -1.6, win.y + win.h / 2 + 0.5),
    ...frame(win),
  ];
}
