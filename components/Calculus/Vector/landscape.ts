'use client';

import * as THREE from 'three';
import type { Fn2 } from '@/lib/calculus/numeric';
import { contourSegments, surfaceMaterial, textSprite } from '../shared/three';
import { type PlotView, clamp, ramp } from '../shared/plot';

/**
 * Landscapes z = f(x, y) for the vector calculus demos that pair a 3D surface
 * with a 2D contour map: the robust height range, contour levels (equally
 * spaced, or geometric for functions such as Rosenbrock’s whose values span
 * orders of magnitude), a banded map image, the mapping from world to scene
 * coordinates, and a surface mesh whose vertices can be rewritten in place.
 */

export interface Box2 {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export const squareBox = (L: number, cx = 0, cy = 0): Box2 => ({ x0: cx - L, x1: cx + L, y0: cy - L, y1: cy + L });

export interface Landscape {
  f: Fn2;
  box: Box2;
  lo: number;
  hi: number;
  levels: number[];
  contours: { level: number; segments: [number, number, number, number][] }[];
  /** geometric levels, and a log height in 3D */
  log: boolean;
}

/** Build a landscape: height range from the 1st to 99th percentile (so poles do not swamp it), and levels. */
export function buildLandscape(
  f: Fn2,
  box: Box2,
  { levels: count = 14, log = false, contourN = 120 }: { levels?: number; log?: boolean; contourN?: number } = {}
): Landscape {
  const vals: number[] = [];
  for (let j = 0; j <= 70; j++)
    for (let i = 0; i <= 70; i++) {
      const z = f(box.x0 + ((box.x1 - box.x0) * i) / 70, box.y0 + ((box.y1 - box.y0) * j) / 70);
      if (Number.isFinite(z)) vals.push(z);
    }
  vals.sort((a, b) => a - b);
  let lo = vals.length ? vals[Math.floor(0.01 * (vals.length - 1))] : -1;
  let hi = vals.length ? vals[Math.ceil(0.99 * (vals.length - 1))] : 1;
  if (log) lo = vals.length ? vals[0] : 0;
  if (!(hi - lo > 1e-9)) {
    lo -= 0.5;
    hi += 0.5;
  }
  let levels: number[];
  if (log) {
    // levels lo + δ·qᵏ, geometric above the minimum
    const span = hi - lo;
    const first = span * 2e-4;
    levels = Array.from({ length: count }, (_, i) => lo + first * Math.pow(span / first, (i + 0.5) / count));
  } else {
    levels = Array.from({ length: count }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / count);
  }
  const contours = contourSegments(f, [box.x0, box.x1], [box.y0, box.y1], levels, contourN);
  return { f, box, lo, hi, levels, contours, log };
}

/** Which band (0 … levels.length) a value falls in. */
function bandOf(levels: readonly number[], z: number): number {
  let lo = 0;
  let hi = levels.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (levels[mid] <= z) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** A shading value in [0, 1] for height z (banded by the landscape’s levels). */
function bandShade(land: Landscape, z: number): number {
  if (!Number.isFinite(z)) return 0.5;
  return (bandOf(land.levels, z) + 0.5) / (land.levels.length + 1);
}

/** The banded contour-map image, `res` pixels on its longer side. */
export function landscapeImage(land: Landscape, res = 180, dim = 0.8): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const { box } = land;
  const aspect = (box.y1 - box.y0) / (box.x1 - box.x0);
  const w = aspect <= 1 ? res : Math.max(8, Math.round(res / aspect));
  const h = aspect <= 1 ? Math.max(8, Math.round(res * aspect)) : res;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(w, h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const z = land.f(box.x0 + ((box.x1 - box.x0) * (i + 0.5)) / w, box.y1 - ((box.y1 - box.y0) * (j + 0.5)) / h);
      const [r, g, b] = ramp(bandShade(land, z));
      const p = 4 * (j * w + i);
      img.data[p] = r * dim;
      img.data[p + 1] = g * dim;
      img.data[p + 2] = b * dim;
      img.data[p + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Draw the map image and its contour lines into a plot view. */
export function drawLandscape(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  land: Landscape,
  image: HTMLCanvasElement | null,
  { lines = 'rgba(10, 10, 26, 0.7)' }: { lines?: string } = {}
) {
  const { box } = land;
  if (image) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, view.sx(box.x0), view.sy(box.y1), (box.x1 - box.x0) * view.scaleX, (box.y1 - box.y0) * view.scaleY);
  }
  ctx.strokeStyle = lines;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const { segments } of land.contours)
    for (const [x0, y0, x1, y1] of segments) {
      ctx.moveTo(view.sx(x0), view.sy(y0));
      ctx.lineTo(view.sx(x1), view.sy(y1));
    }
  ctx.stroke();
}

/** Stroke a list of segments (a level curve) in world coordinates. */
export function strokeSegments(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  segments: readonly (readonly [number, number, number, number])[],
  color: string,
  width = 2
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x0, y0, x1, y1] of segments) {
    ctx.moveTo(view.sx(x0), view.sy(y0));
    ctx.lineTo(view.sx(x1), view.sy(y1));
  }
  ctx.stroke();
}

/**
 * World → scene: the box is centred and scaled so its longer side spans
 * [−half, half]; heights (log heights for a log landscape) are stretched so
 * the robust range spans [−zHalf, zHalf].
 */
export interface SceneMap {
  k: number;
  cx: number;
  cy: number;
  mid: number;
  kz: number;
  log: boolean;
  zHalf: number;
  X: (x: number) => number;
  Y: (y: number) => number;
  /** scene height of the value z, clipped a little beyond the range */
  Z: (z: number) => number;
  /** half extents of the box in the scene */
  hx: number;
  hy: number;
}

export function sceneMap(land: Landscape, { half = 3, zHalf = 1.4 } = {}): SceneMap {
  const { box, lo, hi, log } = land;
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  const k = half / Math.max((box.x1 - box.x0) / 2, (box.y1 - box.y0) / 2);
  const t = (z: number) => (log ? Math.log1p(Math.max(0, z - lo)) : z);
  const tlo = t(lo);
  const thi = t(hi);
  const mid = (tlo + thi) / 2;
  const kz = (2 * zHalf) / (thi - tlo);
  return {
    k, cx, cy, mid, kz, log, zHalf,
    X: (x) => (x - cx) * k,
    Y: (y) => (y - cy) * k,
    Z: (z) => (Number.isFinite(z) ? clamp((t(z) - mid) * kz, -zHalf - 0.8, zHalf + 0.8) : 0),
    hx: ((box.x1 - box.x0) / 2) * k,
    hy: ((box.y1 - box.y0) / 2) * k,
  };
}

/** An (n + 1)² vertex grid mesh with positions and colours to be filled in by `writeSurface`. */
export function gridGeometry(n: number): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * (n + 1) * 3), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array((n + 1) * (n + 1) * 3), 3));
  const index: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      const b = a + 1;
      const c = a + n + 1;
      const d = c + 1;
      index.push(a, b, d, a, d, c);
    }
  geometry.setIndex(index);
  return geometry;
}

/**
 * Rewrite a grid mesh in place: `point(u, v, out)` fills the scene position
 * for u, v ∈ [0, 1], and `shade` gives a ramp value in [0, 1] for each vertex.
 */
export function writeSurface(
  geometry: THREE.BufferGeometry,
  n: number,
  point: (u: number, v: number, out: [number, number, number]) => void,
  shade: (x: number, y: number, z: number) => number
) {
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
  const col = geometry.getAttribute('color') as THREE.BufferAttribute;
  const out: [number, number, number] = [0, 0, 0];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      point(i / n, j / n, out);
      const v = j * (n + 1) + i;
      pos.setXYZ(v, out[0], out[1], out[2]);
      const [r, g, b] = ramp(shade(out[0], out[1], out[2]));
      col.setXYZ(v, r / 255, g / 255, b / 255);
    }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

/** Fill a grid mesh with the landscape’s surface, coloured by the same bands as the map. */
function writeLandscape(geometry: THREE.BufferGeometry, n: number, land: Landscape, map: SceneMap) {
  const { box, f } = land;
  writeSurface(
    geometry,
    n,
    (u, v, out) => {
      const x = box.x0 + (box.x1 - box.x0) * u;
      const y = box.y0 + (box.y1 - box.y0) * v;
      out[0] = map.X(x);
      out[1] = map.Y(y);
      out[2] = map.Z(f(x, y));
    },
    (sx, sy) => bandShade(land, f(sx / map.k + map.cx, sy / map.k + map.cy))
  );
}

/** A rectangle outline on the floor with x and y labels, for scenes whose box is not centred on the origin. */
export function floorFrame(map: SceneMap, floor: number, labels = true): THREE.Group {
  const group = new THREE.Group();
  const { hx, hy } = map;
  const pts = [
    new THREE.Vector3(-hx, -hy, floor), new THREE.Vector3(hx, -hy, floor),
    new THREE.Vector3(hx, -hy, floor), new THREE.Vector3(hx, hy, floor),
    new THREE.Vector3(hx, hy, floor), new THREE.Vector3(-hx, hy, floor),
    new THREE.Vector3(-hx, hy, floor), new THREE.Vector3(-hx, -hy, floor),
    new THREE.Vector3(-hx, -hy, floor), new THREE.Vector3(-hx, -hy, floor + 2 * map.zHalf + 0.6),
  ];
  group.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 })
    )
  );
  if (labels) {
    const x = textSprite('x', { size: 0.3 });
    x.position.set(hx + 0.35, -hy, floor);
    const y = textSprite('y', { size: 0.3 });
    y.position.set(-hx, hy + 0.35, floor);
    const z = textSprite('z', { size: 0.3 });
    z.position.set(-hx, -hy, floor + 2 * map.zHalf + 0.85);
    group.add(x, y, z);
  }
  return group;
}

/** A landscape surface mesh with a fixed vertex count, refilled by `update`. */
export function landscapeSurface(n = 90, opacity = 0.95) {
  const geometry = gridGeometry(n);
  const mesh = new THREE.Mesh(geometry, surfaceMaterial({ opacity }));
  return { mesh, geometry, update: (land: Landscape, map: SceneMap) => writeLandscape(geometry, n, land, map) };
}

/**
 * A tube along a polyline of up to `max` points that can be reshaped in
 * place with `setTube` (a fresh TubeGeometry per change would allocate).
 */
export function dynamicTube(max: number, color: THREE.ColorRepresentation, radius = 0.03, radial = 6): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * radial * 3), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(max * radial * 3), 3));
  const index: number[] = [];
  for (let i = 0; i < max - 1; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j;
      const b = i * radial + ((j + 1) % radial);
      index.push(a, a + radial, b, b, a + radial, b + radial);
    }
  geometry.setIndex(index);
  geometry.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshPhongMaterial({ color, shininess: 50 }));
  mesh.userData = { max, radius, radial };
  mesh.frustumCulled = false;
  return mesh;
}

const tT = new THREE.Vector3();
const tN = new THREE.Vector3();
const tB = new THREE.Vector3();
const UPZ = new THREE.Vector3(0, 0, 1);
const UPX = new THREE.Vector3(1, 0, 0);

export function setTube(mesh: THREE.Mesh, pts: readonly (readonly [number, number, number])[]) {
  const { max, radius, radial } = mesh.userData as { max: number; radius: number; radial: number };
  const n = Math.min(max, pts.length);
  const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  const nor = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    tT.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (tT.lengthSq() < 1e-20) tT.set(1, 0, 0);
    tT.normalize();
    tN.crossVectors(tT, Math.abs(tT.z) > 0.9 ? UPX : UPZ).normalize();
    tB.crossVectors(tT, tN);
    const p = pts[i];
    for (let j = 0; j < radial; j++) {
      const t = (2 * Math.PI * j) / radial;
      const c = Math.cos(t);
      const s = Math.sin(t);
      const nx = c * tN.x + s * tB.x;
      const ny = c * tN.y + s * tB.y;
      const nz = c * tN.z + s * tB.z;
      const v = i * radial + j;
      pos.setXYZ(v, p[0] + radius * nx, p[1] + radius * ny, p[2] + radius * nz);
      nor.setXYZ(v, nx, ny, nz);
    }
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  mesh.geometry.setDrawRange(0, Math.max(0, n - 1) * radial * 6);
}
