import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Outline } from '@/lib/four-color-theorem/windows';
import { topOf } from '@/lib/four-color-theorem/windows';
import { AISLE, ARCADE, BAY, RISE, ROW, SPRING } from './shaders';

/** The church, in metres. The window stands at z = 0, and the nave runs towards +z. */

export const BAYS = 6;
const LONG = BAYS * BAY;
/** How deep the window sits in the wall, and how wide its splayed frame is */
const DEEP = 0.62;
const SPLAY = 0.95;

type Row = [number, number, number][];

/** Height of a pointed vault, from 1 in the middle to 0 at the wall */
const pointed = (u: number) => Math.sqrt(Math.max(0, 1.25 * 1.25 - (Math.min(1, Math.abs(u)) + 0.25) ** 2)) / Math.sqrt(1.5);
const vault = (x: number, z: number) => {
  const mid = (((z % BAY) + BAY) % BAY) / (BAY / 2) - 1;
  return SPRING + RISE * Math.max(pointed(x / ROW), pointed(mid));
};

function plain(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  for (const name of Object.keys(out.attributes)) if (name !== 'position' && name !== 'normal') out.deleteAttribute(name);
  return out;
}
function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = parts.map(plain);
  const all = mergeGeometries(flat);
  flat.forEach((g) => g.dispose());
  return all;
}

/** A surface through rows of points, all of one length */
function loft(rows: Row[]): THREE.BufferGeometry {
  const n = rows[0].length;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
  const index: number[] = [];
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < n; i++) {
    const a = r * n + i;
    index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
  }
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const tube = (points: Row, r: number, sides = 8) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), points.length * 2, r, sides);
const shaft = (x: number, z: number, r: number, low: number, high: number, sides = 14) =>
  new THREE.CylinderGeometry(r, r, high - low, sides, 1, true).translate(x, (low + high) / 2, z);
const turned = (profile: [number, number][], x: number, z: number) =>
  new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28).translate(x, 0, z);

/** Points up one side of an arch between two pillars, over the top and down the other, with z from the middle of the bay */
function archLine(grow: number): [number, number][] {
  const { w, s, r } = ARCADE;
  const [W, R] = [w + grow, r + grow];
  const end = Math.acos((R - W) / R);
  const half = Array.from({ length: 13 }, (_, i): [number, number] => { const a = (end * i) / 12; return [R * Math.cos(a) - (R - W), s + R * Math.sin(a)]; });
  return [...half, ...half.slice(0, -1).reverse().map(([u, y]): [number, number] => [-u, y])];
}

export function buildNave(small: boolean) {
  const carved: THREE.BufferGeometry[] = [];
  const walls: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const x0 = side * ROW;
    for (let k = 0; k <= BAYS; k++) {
      const z = k * BAY;
      // A cluster of slender shafts round a core
      carved.push(shaft(x0, z, 0.37, 0.5, ARCADE.s, 20));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * Math.PI;
        const r = i % 2 ? 0.085 : 0.14;
        // The three shafts on the inside go on up, to carry the vault
        const up = -side * Math.cos(a) > 0.6;
        carved.push(shaft(x0 + 0.43 * Math.cos(a), z + 0.43 * Math.sin(a), r, 0.45, up ? SPRING : ARCADE.s, small ? 8 : 14));
      }
      carved.push(turned([[0.86, 0], [0.86, 0.22], [0.8, 0.26], [0.74, 0.28], [0.74, 0.36], [0.7, 0.42], [0.62, 0.45], [0.6, 0.5], [0.55, 0.56], [0.3, 0.6]], x0, z));
      const s = ARCADE.s;
      carved.push(turned([[0.5, s - 0.55], [0.62, s - 0.53], [0.62, s - 0.47], [0.52, s - 0.44], [0.54, s - 0.3], [0.62, s - 0.16], [0.74, s - 0.06], [0.76, s], [0.76, s + 0.07], [0.3, s + 0.08]], x0, z));
      carved.push(turned([[0.1, SPRING - 0.4], [0.24, SPRING - 0.36], [0.2, SPRING - 0.3], [0.22, SPRING - 0.15], [0.32, SPRING - 0.03], [0.32, SPRING + 0.05], [0.05, SPRING + 0.06]], x0 - side * 0.42, z));
    }
    // The wall over the arches, up to the vault
    const edge: [number, number][] = [[0, ARCADE.s]];
    for (let k = 0; k < BAYS; k++) edge.push(...archLine(0).reverse().map(([u, y]): [number, number] => [k * BAY + BAY / 2 + u, y]));
    edge.push([LONG, ARCADE.s]);
    for (let i = BAYS * 24; i >= 0; i--) edge.push([(i * BAY) / 24, vault(ROW, (i * BAY) / 24) + 0.02]);
    const wall = new THREE.ExtrudeGeometry(new THREE.Shape(edge.map(([z, y]) => new THREE.Vector2(z, y))), { depth: 0.6, bevelEnabled: false, curveSegments: 1 });
    // Its z runs along the nave, and its depth across
    wall.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x0 - 0.3, 0, 1, 0, 0, -1, 0, 0, LONG, 0, 0, 0, 1));
    walls.push(wall);
    for (let k = 0; k < BAYS; k++) for (const [across, grow, r] of [[0.3, 0.1, 0.09], [0.16, 0.01, 0.08], [-0.16, 0.01, 0.08], [0.33, 0.3, 0.05]]) {
      carved.push(tube(archLine(grow).map(([u, y]) => [x0 - side * across, y, k * BAY + BAY / 2 + u]), r, small ? 6 : 8));
    }
    for (const [y, r] of [[9.0, 0.07], [9.12, 0.045]]) carved.push(tube([[x0 - side * 0.32, y, 0], [x0 - side * 0.32, y, LONG / 2], [x0 - side * 0.32, y, LONG]], r));
    walls.push(new THREE.PlaneGeometry(LONG, 18).rotateY(-side * Math.PI / 2).translate(side * AISLE, 9, LONG / 2));
  }
  // The vault: two pointed tunnels that cross in every bay, with ribs along the creases
  for (let k = 0; k < BAYS; k++) {
    const N = 20;
    walls.push(loft(Array.from({ length: N + 1 }, (_, i): Row => Array.from({ length: N + 1 }, (_, j) => {
      const [x, z] = [ROW * ((2 * j) / N - 1), k * BAY + (BAY * i) / N];
      return [x, vault(x, Math.min(z, k * BAY + BAY - 1e-6)), z];
    }))));
    for (const lean of [-1, 1]) {
      carved.push(tube(Array.from({ length: 25 }, (_, i) => { const s = i / 12 - 1; return [ROW * s, SPRING + RISE * pointed(s) - 0.03, k * BAY + (BAY / 2) * (1 + lean * s)]; }), 0.1));
    }
    carved.push(new THREE.SphereGeometry(0.24, 14, 8).translate(0, SPRING + RISE - 0.08, (k + 0.5) * BAY));
  }
  for (let k = 0; k <= BAYS; k++) for (const [dz, r] of [[0, 0.13], [0.14, 0.07], [-0.14, 0.07]]) {
    carved.push(tube(Array.from({ length: 25 }, (_, i) => { const s = i / 12 - 1; return [ROW * s, SPRING + RISE * pointed(s) - 0.05, k * BAY + dz + (k ? 0 : 0.2)]; }), r));
  }
  carved.push(tube([[0, SPRING + RISE - 0.02, 0], [0, SPRING + RISE - 0.02, LONG / 2], [0, SPRING + RISE - 0.02, LONG]], 0.06));
  const floor = new THREE.PlaneGeometry(2 * AISLE, LONG).rotateX(-Math.PI / 2).translate(0, 0, LONG / 2);
  return { carved: merge(carved), walls: merge(walls), floor: merge([floor]) };
}

/** Once round an opening, from its lower left corner, with every point moved outwards by `grow` */
function around(o: Outline, grow: number): [number, number][] {
  const out: [number, number][] = [];
  if (o.round) {
    for (let i = 0; i <= 160; i++) { const a = -Math.PI / 2 + (i / 160) * 2 * Math.PI; out.push([(o.r + grow) * Math.cos(a), o.s + (o.r + grow) * Math.sin(a)]); }
    return out;
  }
  const [w, r, b] = [o.w + grow, o.r + grow, o.b - grow];
  for (let i = 0; i <= 20; i++) out.push([w * (i / 10 - 1), b]);
  for (let i = 1; i <= 14; i++) out.push([w, b + ((o.s - b) * i) / 14]);
  const end = Math.acos((r - w) / r);
  const arc = Array.from({ length: 41 }, (_, i): [number, number] => { const a = (end * i) / 40; return [r * Math.cos(a) - (r - w), o.s + r * Math.sin(a)]; });
  out.push(...arc.slice(1), ...arc.slice(0, -1).reverse().map(([x, y]): [number, number] => [-x, y]));
  for (let i = 13; i >= 0; i--) out.push([-w, b + ((o.s - b) * i) / 14]);
  return out;
}

/** The end wall with its opening, and the moulded frame that slopes in to the glass */
export function buildFrame(o: Outline) {
  const wall = new THREE.Shape([[-AISLE, 0], [AISLE, 0], [AISLE, 19], [-AISLE, 19]].map(([x, y]) => new THREE.Vector2(x, y)));
  wall.holes.push(new THREE.Path(around(o, SPLAY).slice(0, -1).map(([x, y]) => new THREE.Vector2(x, y))));
  const face = new THREE.ShapeGeometry(wall).translate(0, 0, DEEP);
  const rows: Row[] = [];
  for (let i = 0; i <= 44; i++) {
    const t = i / 44;
    // Four rolls with sharp hollows between them
    const roll = 0.085 * Math.sqrt(Math.abs(Math.sin(4 * Math.PI * t)));
    const [grow, z] = [SPLAY * t - 0.05 * (1 - t) - 0.55 * roll, DEEP * t + 0.84 * roll];
    rows.push(around(o, grow).map(([x, y]) => [x, y, z]));
  }
  const hood = tube(around(o, SPLAY + 0.16).filter(([, y]) => o.round || y > o.s - 1).map(([x, y]) => [x, y, DEEP + 0.03]), 0.085);
  const top = topOf(o);
  const glass = new THREE.PlaneGeometry(2 * (o.w + 0.05), top - (o.round ? o.s - o.r : o.b) + 0.1).translate(0, (top + (o.round ? o.s - o.r : o.b)) / 2, 0);
  return { wall: merge([face]), frame: merge([loft(rows), hood]), glass: merge([glass]) };
}
