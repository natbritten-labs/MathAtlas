import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { boxOf, CORNER, TILE, type Layout, type Piece } from '@/lib/proofs/dominoes';
import { ROWS } from './shaders';

/** What is known of one row: two angles, how high it is lifted, and how brightly it is lit up */
export interface RowState { arm: number; corner: number; lift: number; glow: number }

/** The state of every row, as a texture that all the shaders read */
export function createRows() {
  const data = new Float32Array(ROWS * 4);
  const texture = new THREE.DataTexture(data, ROWS, 1, THREE.RGBAFormat, THREE.FloatType);
  return {
    texture,
    set(row: number, { arm, corner, lift, glow }: RowState) { data.set([arm, corner, lift, glow], row * 4); },
    get(row: number): RowState { const i = row * 4; return { arm: data[i], corner: data[i + 1], lift: data[i + 2], glow: data[i + 3] }; },
    sent() { texture.needsUpdate = true; },
  };
}

/** An arm domino with soft edges: x across, y up from the edge it turns on, z out, its front at 0 */
const slab = (segments: number) => new RoundedBoxGeometry(TILE.wide, TILE.tall, TILE.thick, segments, 0.014).translate(0, TILE.tall / 2, -TILE.thick / 2);
/** The corner piece: a square on its point, the point cut flat */
function diamond(segments: number): THREE.BufferGeometry {
  const bevel = 0.014;
  const top = CORNER.side * Math.SQRT1_2;
  // Drawn smaller all round by the bevel, which then brings it back to size
  const r = top - bevel * Math.SQRT2;
  const cut = CORNER.cut + bevel;
  const shape = new THREE.Shape();
  const low = top - r;
  shape.moveTo(-(cut - low), cut);
  shape.lineTo(cut - low, cut);
  shape.lineTo(r, top);
  shape.lineTo(0, top + r);
  shape.lineTo(-r, top);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: CORNER.thick - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segments });
  return g.translate(0, -CORNER.cut, -CORNER.thick + bevel);
}

export interface Sight {
  eye: THREE.Vector3;
  /** Direction of view along the floor */
  fx: number; fz: number;
  /** Tangent of half the width of the view, and where its lower edge meets the floor */
  wide: number; near: number;
  /** Dominoes farther than this are drawn as part of the floor */
  reach: number;
}

/** The dominoes near enough to be drawn one by one */
export function createTiles(most: number, material: THREE.Material) {
  const kinds = [slab(2), slab(1), diamond(3), diamond(1)].map((shape, i) => {
    const room = i < 2 ? (i ? most : 1600) : 400;
    const g = new THREE.InstancedBufferGeometry();
    g.index = shape.index;
    g.setAttribute('position', shape.attributes.position);
    g.setAttribute('normal', shape.attributes.normal);
    const pieces = new THREE.InstancedBufferAttribute(new Float32Array(room * 2), 2).setUsage(THREE.DynamicDrawUsage);
    const arms = new THREE.InstancedBufferAttribute(new Float32Array(room).fill(i < 2 ? 0 : 2), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aPiece', pieces);
    g.setAttribute('aArm', arms);
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false;
    return { mesh, g, pieces, arms, room, count: 0 };
  });
  /** Places sorted by distance, so that the nearest are drawn first and hide the rest */
  const rings = new Int32Array(1024);
  const found = new Float32Array(most * 4);
  const order = new Int32Array(most);
  return {
    meshes: kinds.map((k) => k.mesh),
    fill(layout: Layout, pitch: number, rowsUp: number, { eye, fx, fz, wide, near, reach }: Sight) {
      let many = 0;
      rings.fill(0);
      const slack = 2.2 * Math.hypot(1, wide);
      const see = (row: number, at: number, arm: number, x: number, z: number) => {
        const dx = x - eye.x, dz = z - eye.z;
        const along = dx * fx + dz * fz;
        if (along < near - 1.6 || along > reach + 1 || Math.abs(dz * fx - dx * fz) > Math.max(along, 0) * wide + slack) return;
        const far = Math.hypot(dx, dz);
        if (far > reach || many >= most) return;
        found[many * 4] = row; found[many * 4 + 1] = at; found[many * 4 + 2] = arm;
        const ring = Math.min(1023, Math.floor(far * 3));
        found[many * 4 + 3] = ring;
        rings[ring]++;
        many++;
      };
      const from = Math.max(0, Math.floor((eye.x - reach) / pitch)), to = Math.min(rowsUp - 1, Math.ceil((eye.x + reach) / pitch));
      if (layout === 'triangle') {
        for (let row = from; row <= to; row++) {
          const shift = (row + 1) / 2;
          const low = Math.max(0, Math.floor((eye.z - reach) / pitch + shift)), high = Math.min(row, Math.ceil((eye.z + reach) / pitch + shift));
          for (let at = low; at <= high; at++) see(row, at, 0, (row + 0.5) * pitch, (at + 0.5 - shift) * pitch);
        }
      } else {
        const low = Math.max(0, Math.floor((eye.z - reach) / pitch)), high = Math.min(rowsUp - 1, Math.ceil((eye.z + reach) / pitch));
        for (let i = from; i <= to; i++) for (let j = low; j <= high; j++) {
          if (i > j) see(i, j, 0, (i + 0.5) * pitch, (j + 0.5) * pitch);
          else if (j > i) see(j, i, 1, (i + 0.5) * pitch, (j + 0.5) * pitch);
          else see(i, i, 2, (i + 0.5) * pitch, (i + 0.5) * pitch);
        }
      }
      for (let i = 0, sum = 0; i < 1024; i++) { const n = rings[i]; rings[i] = sum; sum += n; }
      for (let k = 0; k < many; k++) order[rings[found[k * 4 + 3]]++] = k;
      for (const k of kinds) k.count = 0;
      for (let o = 0; o < many; o++) {
        const k = order[o] * 4;
        const fine = found[k + 3] < 54;
        const kind = kinds[(found[k + 2] > 1 ? 2 : 0) + (fine ? 0 : 1)];
        if (kind.count >= kind.room) continue;
        kind.pieces.array[kind.count * 2] = found[k];
        kind.pieces.array[kind.count * 2 + 1] = found[k + 1];
        kind.arms.array[kind.count] = found[k + 2];
        kind.count++;
      }
      for (const k of kinds) {
        k.g.instanceCount = k.count;
        k.mesh.visible = k.count > 0;
        for (const [a, size] of [[k.pieces, 2], [k.arms, 1]] as const) { a.clearUpdateRanges(); a.addUpdateRange(0, k.count * size); a.needsUpdate = true; }
      }
      return many;
    },
  };
}

/** The domino under a ray, or null */
export function pick(layout: Layout, pitch: number, eye: THREE.Vector3, d: THREE.Vector3, row: (n: number) => RowState): Piece | null {
  if (d.y > -1e-3) return null;
  const into = Math.max(0, (eye.y - 1.5) / -d.y), out = eye.y / -d.y;
  const step = Math.max(0.03, (out - into) / 1500);
  for (let t = into; t <= out + step; t += step) {
    const p = [eye.x + d.x * t, eye.y + d.y * t, eye.z + d.z * t];
    for (const arm of ['u', 'v', 'corner'] as const) {
      if (layout === 'triangle' && arm !== 'u') break;
      const [a, b] = arm === 'v' ? [p[2], p[0]] : [p[0], p[2]];
      const first = Math.floor((arm === 'corner' ? (a + b) / 2 : a) / pitch);
      for (const n of [first - 1, first, first + 1]) {
        if (n < 0 || n >= ROWS) continue;
        const at = arm === 'corner' ? n : Math.floor(b / pitch + (layout === 'triangle' ? (n + 1) / 2 : 0));
        if (at < 0 || at > n || (layout === 'odds' && arm !== 'corner' && at === n)) continue;
        const state = row(n);
        if (state.lift < -0.5) continue;
        const piece: Piece = { row: n, at, arm };
        const box = boxOf(layout, piece, arm === 'corner' ? state.corner : state.arm, pitch);
        const off = p.map((v, i) => v - box.middle[i]);
        if (box.axes.every((axis, i) => Math.abs(axis[0] * off[0] + axis[1] * off[1] + axis[2] * off[2]) < box.half[i] + 0.04)) return piece;
      }
    }
  }
  return null;
}
