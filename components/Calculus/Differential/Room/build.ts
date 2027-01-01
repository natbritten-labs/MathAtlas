import * as THREE from 'three';
import type { Track } from '@/lib/calculus/coaster';

/** The middle of the track lies this far behind the plane of the graph, in which the blue edge, the headlamp and the lamps for the slope are */
export const MIDDLE = -1.15;
const TURN = 9;                                  // radius of the two bends that lead to the way back
/** Where a long pier stands, far past the end of the track */
export const PIER = 372;
const LOW = 3;                                   // how high the way back runs, over the edge of the sea
const FALL = 42;                                 // metres of track that lead down to it, and up again

const S = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export interface Spot { at: THREE.Vector3; way: THREE.Vector3 }

/** The whole ring of track: first the graph, where u is x, then the way back behind it, in metres */
export class Route {
  readonly back: number;
  readonly round: number;
  constructor(private track: Track) {
    this.back = 2 * Math.PI * TURN + (track.to - track.from);
    this.round = track.to + this.back;
  }
  set(track: Track) { this.track = track; }
  onGraph(u: number) { return u <= this.track.to; }
  private behind(s: number, into: THREE.Vector3) {
    const { track } = this;
    const bend = Math.PI * TURN;
    const y = LOW + (track.f(track.to) - LOW) * (1 - S(s / FALL)) + (track.f(track.from) - LOW) * S((s - this.back + FALL) / FALL);
    if (s < bend) { const a = s / TURN; return into.set(track.to + TURN * Math.sin(a), y, MIDDLE - TURN * (1 - Math.cos(a))); }
    if (s < this.back - bend) return into.set(track.to - (s - bend), y, MIDDLE - 2 * TURN);
    const a = (s - this.back + bend) / TURN;
    return into.set(track.from - TURN * Math.sin(a), y, MIDDLE - TURN * (1 + Math.cos(a)));
  }
  /** Place and direction. On the graph the direction comes from f′ itself. */
  spot(u: number): Spot {
    const w = ((u % this.round) + this.round) % this.round;
    if (w <= this.track.to) return { at: new THREE.Vector3(w, this.track.f(w), MIDDLE), way: new THREE.Vector3(1, this.track.df(w), 0).normalize() };
    const s = w - this.track.to;
    const at = this.behind(s, new THREE.Vector3());
    const e = 0.02;
    const way = this.behind(Math.min(this.back, s + e), new THREE.Vector3()).sub(this.behind(Math.max(0, s - e), new THREE.Vector3())).normalize();
    return { at, way };
  }
}

export type Colour = [number, number, number];
/** What a surface is made of, for the shader */
const STUFF = { plain: 0, edge: 1, timber: 2, enamel: 3, brass: 4 } as const;
type Stuff = (typeof STUFF)[keyof typeof STUFF];
const WHITE: Colour = [0.30, 0.28, 0.32];
const STEEL: Colour = [0.30, 0.31, 0.35];

/** Collects triangles with a paint and a light of their own */
class Heap {
  private at: number[] = [];
  private normal: number[] = [];
  private paint: number[] = [];
  private glow: number[] = [];
  private kind: number[] = [];
  face(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3 | null, paint: Colour, glow = 0) {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    for (const p of d ? [a, b, c, a, c, d] : [a, b, c]) { this.at.push(p.x, p.y, p.z); this.normal.push(n.x, n.y, n.z); this.paint.push(...paint); this.glow.push(glow); this.kind.push(STUFF.plain); }
  }
  box(x: number, y: number, z: number, w: number, h: number, l: number, paint: Colour, glow = 0) { this.add(new THREE.BoxGeometry(w, h, l).translate(x, y, z), paint, glow); }
  /** `paint` may depend on the place */
  add(shape: THREE.BufferGeometry, paint: Colour | ((x: number, y: number, z: number) => { paint: Colour; kind: Stuff }), glow = 0, kind: Stuff = STUFF.plain) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const here = typeof paint === 'function' ? paint(p.getX(i), p.getY(i), p.getZ(i)) : { paint, kind };
      this.at.push(p.getX(i), p.getY(i), p.getZ(i));
      this.normal.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i));
      this.paint.push(...here.paint);
      this.glow.push(glow);
      this.kind.push(here.kind);
    }
    shape.dispose();
    if (g !== shape) g.dispose();
  }
  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    for (const [name, list, width] of [['position', this.at, 3], ['normal', this.normal, 3], ['aPaint', this.paint, 3], ['aGlow', this.glow, 1], ['aKind', this.kind, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, width));
    return g;
  }
}

/** Beams that follow the track: [aside, above, width, height] of each, its paint, and a faint light of its own */
const ALONG: { shape: [number, number, number, number]; paint: Colour; glow: number; kind: Stuff; graph?: true }[] = [
  { shape: [0.52, -0.05, 0.10, 0.13], paint: STEEL, glow: 0, kind: STUFF.plain },
  { shape: [-0.52, -0.05, 0.10, 0.13], paint: STEEL, glow: 0, kind: STUFF.plain },
  { shape: [0.62, -0.42, 0.16, 0.34], paint: WHITE, glow: 0, kind: STUFF.timber },
  { shape: [-0.62, -0.42, 0.16, 0.34], paint: WHITE, glow: 0, kind: STUFF.timber },
  { shape: [1.06, -0.15, 0.08, 0.34], paint: [0.016, 0.190, 0.480], glow: 0.16, kind: STUFF.edge, graph: true },
];
const PART = 0.25;

/** Rails, the timbers under them, and the blue edge, which can be written again when the track is pulled */
export function rails(route: Route, to: number) {
  const places: number[] = [];
  for (let x = 0; x < to; x += PART) places.push(x);
  const graph = places.length + 1;
  for (let s = 0; s <= route.back; s += 0.6) places.push(to + s);
  places.push(route.round - 1e-6);
  const count = ALONG.reduce((n, a) => n + ((a.graph ? graph : places.length) - 1) * 24, 0);
  const g = new THREE.BufferGeometry();
  const at = new Float32Array(count * 3), normal = new Float32Array(count * 3), paint = new Float32Array(count * 3), glow = new Float32Array(count), kind = new Float32Array(count);
  for (const [name, list, width] of [['position', at, 3], ['normal', normal, 3], ['aPaint', paint, 3], ['aGlow', glow, 1], ['aKind', kind, 1]] as const) g.setAttribute(name, new THREE.BufferAttribute(list, width));
  let k = 0;
  for (const a of ALONG) for (let i = 0; i < ((a.graph ? graph : places.length) - 1) * 24; i++, k++) { paint.set(a.paint, k * 3); glow[k] = a.glow; kind[k] = a.kind; }
  const TURNS = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  /** Only the graph changes: the way back is written once */
  const write = (all: boolean) => {
    const frames = places.map((u, i) => {
      if (!all && i >= graph) return null;
      const { at: p, way } = route.spot(u);
      const side = new THREE.Vector3(-way.z, 0, way.x).normalize();
      return { p, side, up: side.clone().cross(way) };
    });
    let v = 0;
    const corner = (f: NonNullable<(typeof frames)[0]>, s: number, h: number) => [f.p.x + f.side.x * s + f.up.x * h, f.p.y + f.side.y * s + f.up.y * h, f.p.z + f.side.z * s + f.up.z * h];
    for (const { shape: [s, h, w, t], graph: only } of ALONG) {
      const n = (only ? graph : places.length) - 1;
      for (let i = 0; i < n; i++) {
        const [a, b] = [frames[i], frames[i + 1]];
        if (!a || !b) { v += 24; continue; }
        for (let c = 0; c < 4; c++) {
          const [q, r] = [TURNS[c], TURNS[(c + 1) % 4]];
          const four = [corner(a, s + (q[0] * w) / 2, h + (q[1] * t) / 2), corner(a, s + (r[0] * w) / 2, h + (r[1] * t) / 2), corner(b, s + (r[0] * w) / 2, h + (r[1] * t) / 2), corner(b, s + (q[0] * w) / 2, h + (q[1] * t) / 2)];
          const [x, y] = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
          const facing = [a.side.x * x + a.up.x * y, a.side.y * x + a.up.y * y, a.side.z * x + a.up.z * y];
          for (const j of [0, 1, 2, 0, 2, 3]) { at.set(four[j], v * 3); normal.set(facing, v * 3); v++; }
        }
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  write(true);
  return { geometry: g, rewrite: () => write(false) };
}

type Stick = [a: [number, number, number], b: [number, number, number], thick: number, kind: number, shade: number];

/** All the straight timbers: sleepers first, which can be laid again, then the trestle, the posts of the lamps, and the pier */
export function sticks(route: Route, to: number) {
  const lay = (): Stick[] => {
    const out: Stick[] = [];
    const put = (u: number) => {
      const { at, way } = route.spot(u);
      const side = new THREE.Vector3(-way.z, 0, way.x).normalize();
      const up = side.clone().cross(way).multiplyScalar(-0.19);
      const [l, r] = [-1.15, 1.00].map((s) => at.clone().addScaledVector(side, s).add(up));
      out.push([[l.x, l.y, l.z], [r.x, r.y, r.z], 0.17, 0, 0.62]);
    };
    for (let x = 0.4; x < to; x += 0.8) put(x);
    for (let s = 0.6; s < route.back; s += 1.2) put(to + s);
    return out;
  };
  const laid = lay();
  const list: Stick[] = [...laid];
  const TALL = 38, STOREY = 4, BAYS = 40, bay = to / BAYS;
  const [front, rear] = [-0.34, -2.5];
  for (let i = 0; i <= BAYS; i++) {
    const x = i * bay;
    list.push([[x, 0, front], [x, TALL, front], 0.27, 1, 1], [[x, 0, rear], [x, TALL, rear], 0.25, 1, 0.80]);
    // Every second frame has a long leg that leans against it from behind
    if (i % 2 === 0) list.push([[x, 0, -7.5], [x, 22, rear], 0.24, 1, 0.62]);
    for (let k = 1; k * STOREY < TALL; k++) {
      list.push([[x, k * STOREY, front], [x, k * STOREY, rear], 0.16, 1, 0.75]);
      if (k > 1) list.push([[x, (k - 1) * STOREY, k % 2 ? front : rear], [x, k * STOREY, k % 2 ? rear : front], 0.11, 1, 0.62]);
    }
    if (i === BAYS) continue;
    for (let k = 1; k * STOREY < TALL; k++) {
      const y = k * STOREY;
      list.push([[x, y, rear], [x + bay, y, rear], 0.15, 1, 0.66]);
      // The lower part is braced from behind only, to leave the lamps clear
      if (y >= 12) list.push([[x, y, front], [x + bay, y, front], 0.15, 1, 0.95]);
      const up = (i + k) % 2 === 0;
      list.push([[x, up ? y : y + STOREY, rear], [x + bay, up ? y + STOREY : y, rear], 0.12, 1, 0.55]);
      if (y >= 12) list.push([[x, up ? y + STOREY : y, front], [x + bay, up ? y : y + STOREY, front], 0.12, 1, 0.85]);
    }
  }
  // The way back stands on single frames
  for (let s = 4; s < route.back - 2; s += 4.5) {
    const { at, way } = route.spot(to + s);
    const side = new THREE.Vector3(-way.z, 0, way.x).normalize();
    const [l, r] = [-0.7, 0.7].map((d) => at.clone().addScaledVector(side, d));
    for (const p of [l, r]) list.push([[p.x, 0, p.z], [p.x, p.y - 0.5, p.z], 0.22, 0, 0.60]);
    for (let y = 3.2; y < l.y - 1; y += 3.2) list.push([[l.x, y, l.z], [r.x, y, r.z], 0.14, 0, 0.55]);
  }
  for (let x = 0; x <= to; x += 4) list.push([[x, 0, 0], [x, 20, 0], 0.085, 2, 0.34]);
  for (let x = 0; x <= to; x += 1) list.push([[x, 0, 0], [x, 20, 0], 0.07, 3, 1]);
  // A long pier, far ahead, which is seen from the car
  list.push([[PIER, 6.2, -190], [PIER, 6.2, 60], 0.9, 0, 0.6]);
  for (let z = -190; z <= 60; z += 6.7) list.push([[PIER, 0, z], [PIER, 6, z], 0.55, 0, 0.5]);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = box.index;
  g.attributes = { position: box.attributes.position, normal: box.attributes.normal };
  const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4);
  const fill = (from: Stick[]) => from.forEach(([p, q, thick, kind], i) => { a.set([...p, thick], i * 4); b.set([...q, kind], i * 4); });
  fill(list);
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 4));
  g.setAttribute('iShade', new THREE.InstancedBufferAttribute(Float32Array.from(list, (s) => s[4]), 1));
  g.instanceCount = list.length;
  return { geometry: g, rewrite() { fill(lay()); g.attributes.iA.needsUpdate = g.attributes.iB.needsUpdate = true; } };
}

const CREAM: Colour = [0.72, 0.62, 0.47];
const OXBLOOD: Colour = [0.360, 0.022, 0.030];
const BRASS: Colour = [0.62, 0.40, 0.14];
const LEATHER: Colour = [0.095, 0.036, 0.024];

/** The line of the car seen from the side, from the nose to the tail: bonnet, first seat, its back, second seat, its back */
const LINE = new THREE.CatmullRomCurve3(([
  [0.13, 0.50], [0.12, 0.66], [0.04, 0.86], [-0.14, 1.00], [-0.45, 1.07], [-0.85, 1.05], [-1.20, 0.98], [-1.42, 0.91], [-1.75, 0.89], [-2.02, 0.97],
  [-2.17, 1.26], [-2.30, 1.33], [-2.46, 1.24], [-2.62, 1.02], [-2.95, 0.91], [-3.40, 0.90], [-3.72, 1.02], [-3.90, 1.44], [-4.05, 1.54], [-4.22, 1.40], [-4.32, 0.95], [-4.34, 0.50],
] as [number, number][]).map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
const FLOOR = 0.30;
/** Half the width of the body: round at the nose, nearly square at the tail */
const halfWidth = (x: number) => 0.73 * Math.min(1, Math.max(0, (0.14 - x) / 1.25)) ** 0.42 * Math.min(1, Math.max(0, (x + 4.36) / 0.30)) ** 0.35;
const ROUND = 0.52;
const WAIST = 0.57;

/** How far round a section the waist lies */
const waistAt = (top: number) => Math.asin(Math.min(1, (WAIST - FLOOR) / Math.max(1e-3, top - FLOOR)) ** (1 / ROUND));

/** Part of the body: rounded sections along that line, like a small wooden boat, from one angle round them to another */
function shell(from: (waist: number) => number, to: (waist: number) => number): THREE.BufferGeometry {
  const [long, about] = [110, 30];
  const at: number[] = [], index: number[] = [];
  for (let i = 0; i <= long; i++) {
    const { x, y: top } = LINE.getPoint(i / long);
    const [a0, a1] = [from, to].map((f) => f(waistAt(top)));
    for (let j = 0; j <= about; j++) {
      const a = a0 + ((a1 - a0) * j) / about;
      const c = Math.cos(a), s = Math.max(0, Math.sin(a));
      at.push(x, FLOOR + (top - FLOOR) * s ** ROUND, MIDDLE + halfWidth(x) * Math.sign(c) * Math.abs(c) ** ROUND);
      if (i < long && j < about) { const k = i * (about + 1) + j; index.push(k, k + 1, k + about + 1, k + 1, k + about + 2, k + about + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** The car, with its headlamp at the origin and its nose towards +x */
export function car() {
  const body = new Heap();
  body.add(shell((w) => w, (w) => Math.PI - w), (x, y, z) => {
    const seat = (x < -1.34 && x > -2.16) || (x < -2.66 && x > -3.86);
    return seat && y > 0.84 && Math.abs(z - MIDDLE) < 0.52 ? { paint: LEATHER, kind: STUFF.plain } : { paint: OXBLOOD, kind: STUFF.enamel };
  });
  body.add(shell(() => 0, (w) => w), CREAM, 0, STUFF.enamel);
  body.add(shell((w) => Math.PI - w, () => Math.PI), CREAM, 0, STUFF.enamel);
  // A brass strip along the waist, and one down the middle of the bonnet
  const spots = Array.from({ length: 48 }, (_, i) => LINE.getPoint(0.045 + (0.91 * i) / 47));
  for (const side of [-1, 1]) {
    const strip_ = spots.map(({ x, y }) => {
      const s = ((WAIST - FLOOR) / (y - FLOOR)) ** (1 / ROUND);
      return new THREE.Vector3(x, WAIST, MIDDLE + side * (halfWidth(x) * Math.sqrt(Math.max(0, 1 - s * s)) ** ROUND + 0.006));
    });
    body.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strip_), 90, 0.022, 8), BRASS, 0, STUFF.brass);
  }
  const ridge = Array.from({ length: 16 }, (_, i) => { const { x, y } = LINE.getPoint(0.02 + (0.24 * i) / 15); return new THREE.Vector3(x, y + 0.006, MIDDLE); });
  body.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ridge), 40, 0.019, 8), BRASS, 0, STUFF.brass);
  body.add(new THREE.BoxGeometry(3.8, 0.16, 1.0).translate(-2.1, 0.22, MIDDLE), [0.05, 0.045, 0.055]);
  for (const x of [-0.95, -3.35]) for (const z of [-0.55, 0.55]) body.add(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 20).rotateX(Math.PI / 2).translate(x, 0.20, MIDDLE + z), [0.07, 0.07, 0.08]);
  for (const x of [-1.36, -2.70]) body.add(new THREE.CylinderGeometry(0.024, 0.024, 1.14, 10).rotateX(Math.PI / 2).translate(x, 1.20, MIDDLE), BRASS, 0, STUFF.brass);
  for (const x of [-1.36, -2.70]) for (const z of [-0.50, 0.50]) body.add(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8).translate(x, 1.03, MIDDLE + z), BRASS, 0, STUFF.brass);
  // The headlamp sits on a bracket at the near side, level with the blue edge
  body.add(new THREE.CylinderGeometry(0.17, 0.11, 0.34, 20).rotateZ(-Math.PI / 2).translate(-0.17, 0, 0), BRASS, 0, STUFF.brass);
  body.add(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 20).rotateZ(-Math.PI / 2).translate(0.01, 0, 0), [1, 0.93, 0.78], 2.4);
  body.add(new THREE.BoxGeometry(0.08, 0.46, 0.08).translate(-0.25, 0.20, -0.10), BRASS, 0, STUFF.brass);
  body.add(new THREE.BoxGeometry(0.08, 0.08, 0.40).translate(-0.25, 0.42, -0.30), BRASS, 0, STUFF.brass);
  const riders = new Heap();
  for (const [x, z, coat, hair] of [[-1.72, 0.30, [0.06, 0.13, 0.16], [0.03, 0.02, 0.02]], [-1.72, -0.30, [0.32, 0.20, 0.13], [0.12, 0.05, 0.02]], [-3.48, 0.05, [0.16, 0.07, 0.16], [0.02, 0.02, 0.03]]] as [number, number, Colour, Colour][]) {
    const y = x < -3 ? 0.18 : 0;
    riders.add(new THREE.CapsuleGeometry(0.155, 0.34, 5, 14).scale(0.85, 1, 1.25).translate(x, 1.16 + y, MIDDLE + z), coat);
    for (const arm of [-0.20, 0.20]) {
      const [from, to] = [new THREE.Vector3(x, 1.34 + y, MIDDLE + z + arm), new THREE.Vector3(x < -3 ? -2.70 : -1.36, 1.22, MIDDLE + z + arm * 0.7)];
      const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      riders.add(new THREE.CapsuleGeometry(0.05, from.distanceTo(to), 3, 8).applyQuaternion(turn).translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2), coat);
    }
    riders.add(new THREE.SphereGeometry(0.105, 16, 12).scale(1, 1.18, 0.92).translate(x + 0.02, 1.63 + y, MIDDLE + z), [0.46, 0.27, 0.19]);
    riders.add(new THREE.SphereGeometry(0.117, 16, 12, 0, Math.PI * 2, 0, 1.75).scale(1, 1.15, 0.95).rotateZ(0.55).translate(x + 0.005, 1.645 + y, MIDDLE + z), hair);
  }
  return { body: body.done(), riders: riders.done() };
}

/** A few quiet stalls at the two ends, and the house at the end of the pier */
export function stalls() {
  const heap = new Heap();
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const roof = (x: number, y: number, z: number, w: number, l: number, h: number, a: Colour, b: Colour, parts: number) => {
    const top = v(x, y + h, z);
    const corners = [v(x - w / 2, y, z + l / 2), v(x + w / 2, y, z + l / 2), v(x + w / 2, y, z - l / 2), v(x - w / 2, y, z - l / 2)];
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % 4];
      for (let k = 0; k < parts; k++) {
        const [m, n] = [p.clone().lerp(q, k / parts), p.clone().lerp(q, (k + 1) / parts)];
        const paint = k % 2 ? a : b;
        heap.face(m, n, top, null, paint, 0.10);
        heap.face(m.clone().setY(y - 0.32), n.clone().setY(y - 0.32), n, m, paint, 0.14);
      }
    });
  };
  const PALE: Colour = [0.66, 0.60, 0.56];
  for (const [x, z, stripe] of [[-14.5, -25, [0.30, 0.05, 0.07]], [-8.2, -26.5, [0.05, 0.17, 0.19]], [139.5, -24, [0.30, 0.05, 0.07]], [146, -26, [0.07, 0.11, 0.24]]] as [number, number, Colour][]) {
    heap.box(x, 1.15, z - 0.6, 3.6, 2.3, 1.6, [0.60, 0.36, 0.20], 0.75);
    heap.box(x, 0.55, z + 0.8, 3.8, 1.1, 0.5, [0.20, 0.17, 0.18]);
    for (const s of [-1, 1]) heap.box(x + s * 1.9, 1.25, z + 0.9, 0.12, 2.5, 0.12, PALE);
    roof(x, 2.75, z, 4.5, 3.6, 1.35, PALE, stripe, 7);
  }
  // The house at the end of the pier
  heap.box(PIER, 7.6, -198, 18, 3.0, 26, [0.10, 0.12, 0.15]);
  heap.box(PIER, 10.6, -198, 13, 3.6, 20, [0.95, 0.50, 0.22], 0.8);
  roof(PIER, 12.7, -198, 17, 25, 8, [0.12, 0.14, 0.18], [0.15, 0.16, 0.20], 1);
  for (let z = -209; z <= -187; z += 5.5) heap.box(PIER, 3, z, 0.8, 6, 0.8, [0.09, 0.11, 0.13]);
  for (let z = -207; z <= -189; z += 2.9) heap.box(PIER - 6.6, 10.6, z, 0.3, 3.6, 0.8, [0.07, 0.09, 0.11]);
  return heap.done();
}

/** The kinds of lamp the shader knows */
export const LAMP = { track: 0, slope: 1, bend: 2, warm: 3, white: 4, blurred: 5 } as const;

export function lamps(list: [x: number, y: number, z: number, kind: number, size: number, own: number][]) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iLamp', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((l) => l.slice(0, 4))), 4));
  g.setAttribute('iSize', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((l) => l.slice(4))), 2));
  g.instanceCount = list.length;
  return g;
}

export function people(list: [x: number, z: number, tall: number, lean: number, kind: number][]) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iWho', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap(([x, z], i) => [x, 0, z, (i * 0.618) % 1])), 4));
  g.setAttribute('iHow', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap(([, , ...how]) => how)), 3));
  g.instanceCount = list.length;
  return g;
}

/** A strip from 0 to 1, for wires and for the beam */
export function strip(parts: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: parts + 1 }, (_, i) => [i / parts, -1, 0, i / parts, 1, 0]).flat(), 3));
  g.setIndex(Array.from({ length: parts }, (_, i) => [2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3]).flat());
  return g;
}
