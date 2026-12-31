import * as THREE from 'three';

/** What a surface is made of. The shaders know these by number. */
export const STUFF = {
  ground: 0, wall: 1, roof: 2, stone: 3, wood: 4, snow: 5, brick: 6, lamp: 7, gothic: 8, iron: 9, slate: 10, timbered: 11, deck: 12, cloak: 13, flame: 14, streetlamp: 15, clock: 16, bark: 17,
} as const;
export type Stuff = keyof typeof STUFF;

export type V = readonly [number, number, number];
type UV = readonly [number, number];
export interface Skin {
  uv?: readonly UV[];
  /** For a wall: half its width, height of the eaves, rise of the gable, and a number of its own */
  wall?: readonly [number, number, number, number];
  /** Which land or bridge it belongs to */
  tag?: number;
}

const take = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Collects flat faces in a movable frame: u to the right, v up and w to the front */
export class Model {
  private data = { position: [] as number[], normal: [] as number[], uv: [] as number[], aWall: [] as number[], aKind: [] as number[] };
  private origin: V = [0, 0, 0];
  private right: V = [1, 0, 0];
  private front: V = [0, 0, 1];
  private yaw = 0;

  /** Stand at a place, with the front turned by `yaw` from south towards east */
  at(x: number, y: number, z: number, yaw = 0): this {
    this.origin = [x, y, z];
    this.yaw = yaw;
    this.right = [Math.cos(yaw), 0, -Math.sin(yaw)];
    this.front = [Math.sin(yaw), 0, Math.cos(yaw)];
    return this;
  }

  /** Do something in a frame moved and turned within this one */
  within(u: number, v: number, w: number, turn: number, make: () => void): void {
    const [o, yaw] = [this.origin, this.yaw];
    const p = this.place([u, v, w]);
    this.at(...p, yaw + turn);
    make();
    this.at(...o, yaw);
  }

  place([u, v, w]: V): [number, number, number] {
    const { origin: o, right: r, front: f } = this;
    return [o[0] + r[0] * u + f[0] * w, o[1] + v, o[2] + r[2] * u + f[2] * w];
  }

  private corner(p: V, n: V, uv: UV, stuff: Stuff, skin: Skin): void {
    const d = this.data;
    d.position.push(...p);
    d.normal.push(...n);
    d.uv.push(...uv);
    d.aWall.push(...(skin.wall ?? [0, 0, 0, 0]));
    d.aKind.push(STUFF[stuff], skin.tag ?? 0);
  }

  /** A flat face with convex corners, or any triangles listed in `tris`. Its normal may point either way: the shader turns it to the eye. */
  face(points: readonly V[], stuff: Stuff, skin: Skin = {}, tris?: readonly (readonly number[])[]): void {
    const world = points.map((p) => this.place(p));
    let n: V = [0, 0, 0];
    for (let i = 2; i < world.length && Math.hypot(...n) < 1e-9; i++) n = cross(take(world[1], world[0]), take(world[i], world[0]));
    n = unit(n);
    const list = tris ?? points.slice(2).map((_, i) => [0, i + 1, i + 2]);
    for (const t of list) for (const k of t) this.corner(world[k], n, skin.uv?.[k] ?? [points[k][0] + points[k][2], points[k][1]], stuff, skin);
  }

  /** A triangle or quad with a normal at each corner, for round things */
  round(points: readonly V[], normals: readonly V[], stuff: Stuff, skin: Skin = {}): void {
    const world = points.map((p) => this.place(p));
    const { right: r, front: f } = this;
    const turned = normals.map(([a, b, c]): V => unit([r[0] * a + f[0] * c, b, r[2] * a + f[2] * c]));
    for (let i = 2; i < points.length; i++) for (const k of [0, i - 1, i]) this.corner(world[k], turned[k], skin.uv?.[k] ?? [points[k][0] + points[k][2], points[k][1]], stuff, skin);
  }

  box(u0: number, v0: number, w0: number, u1: number, v1: number, w1: number, stuff: Stuff, skin: Skin = {}, top: Stuff = stuff): void {
    this.face([[u0, v0, w1], [u1, v0, w1], [u1, v1, w1], [u0, v1, w1]], stuff, skin);
    this.face([[u0, v0, w0], [u1, v0, w0], [u1, v1, w0], [u0, v1, w0]], stuff, skin);
    this.face([[u0, v0, w0], [u0, v0, w1], [u0, v1, w1], [u0, v1, w0]], stuff, skin);
    this.face([[u1, v0, w0], [u1, v0, w1], [u1, v1, w1], [u1, v1, w0]], stuff, skin);
    this.face([[u0, v1, w0], [u1, v1, w0], [u1, v1, w1], [u0, v1, w1]], top, skin);
  }

  /** A beam between two points */
  beam(a: V, b: V, thick: number, stuff: Stuff, sides = 4, end = thick, skin: Skin = {}): void {
    const along = unit(take(b, a));
    const p = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const q = cross(along, p);
    const turn = (k: number): V => {
      const t = ((k + 0.5) / sides) * 2 * Math.PI;
      return [0, 1, 2].map((i) => p[i] * Math.cos(t) + q[i] * Math.sin(t)) as unknown as V;
    };
    const add = (c: V, n: V, r: number): V => [c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r];
    for (let k = 0; k < sides; k++) {
      const [m, n] = [turn(k), turn(k + 1)];
      this.round([add(a, m, thick), add(a, n, thick), add(b, n, end), add(b, m, end)], [m, n, n, m], stuff, skin);
    }
  }

  /** Turn a profile, given as [radius, height] from the bottom up, round the vertical through (u, w) */
  lathe(u: number, w: number, profile: readonly UV[], sides: number, stuff: Stuff, skin: Skin = {}, flat = false): void {
    for (let i = 1; i < profile.length; i++) {
      const [[r0, v0], [r1, v1]] = [profile[i - 1], profile[i]];
      const l = Math.hypot(v1 - v0, r0 - r1) || 1;
      for (let k = 0; k < sides; k++) {
        const [s, t] = [(k / sides) * 2 * Math.PI, ((k + 1) / sides) * 2 * Math.PI];
        const p = (r: number, v: number, a: number): V => [u + r * Math.cos(a), v, w + r * Math.sin(a)];
        const n = (a: number): V => [((v1 - v0) / l) * Math.cos(a), (r0 - r1) / l, ((v1 - v0) / l) * Math.sin(a)];
        const m = (s + t) / 2;
        const uv: UV[] = [[s * r0, v0], [t * r0, v0], [t * r0, v1], [s * r0, v1]];
        this.round([p(r0, v0, s), p(r0, v0, t), p(r1, v1, t), p(r1, v1, s)], flat ? [n(m), n(m), n(m), n(m)] : [n(s), n(t), n(t), n(s)], stuff, { uv, ...skin });
      }
    }
  }

  /** A flat shape of any outline, in the plane of u and v, with a thickness from w0 to w1 and snow on its upper edges */
  slab(outline: readonly UV[], w0: number, w1: number, stuff: Stuff, skin: Skin = {}, edge: Stuff = stuff): void {
    const tris = THREE.ShapeUtils.triangulateShape(outline.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const w of [w0, w1]) this.face(outline.map(([u, v]): V => [u, v, w]), stuff, { uv: outline, ...skin }, tris);
    const turned = Math.sign(THREE.ShapeUtils.area(outline.map(([x, y]) => new THREE.Vector2(x, y))));
    outline.forEach(([u, v], i) => {
      const [x, y] = outline[(i + 1) % outline.length];
      const up = (turned * (u - x)) / (Math.hypot(u - x, v - y) || 1);
      this.face([[u, v, w0], [x, y, w0], [x, y, w1], [u, v, w1]], up > 0.35 ? edge : stuff, skin);
    });
  }

  /** A level floor of any outline, given as (u, w) */
  floor(outline: readonly UV[], v: number, stuff: Stuff, skin: Skin = {}): void {
    const tris = THREE.ShapeUtils.triangulateShape(outline.map(([x, y]) => new THREE.Vector2(x, y)), []);
    this.face(outline.map(([u, w]): V => [u, v, w]), stuff, { uv: outline, ...skin }, tris);
  }

  geometry(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    const { position, normal, uv, aWall, aKind } = this.data;
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(normal, (n) => Math.round(n * 127)), 3, true));
    geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    geometry.setAttribute('aWall', new THREE.BufferAttribute(new Float32Array(aWall), 4));
    geometry.setAttribute('aKind', new THREE.BufferAttribute(new Uint8Array(aKind), 2));
    return geometry;
  }
}
