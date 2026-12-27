import * as THREE from 'three';
import { apply, cross, multiply, straighten, sub, turnAbout, unit, type Vec } from '@/lib/polytopes/vec';
import { disposeObject3D } from '@/components/shared/disposeThree';

/**
 * What a scene is made of. Faces are flat loops, seen from both sides. `id` names a thing for taps and drags.
 * A face that is part of a curved surface can bring a normal, and a colour, for each of its corners.
 */
export interface Shape3 {
  faces?: { loop: readonly Vec[]; colour: string; alpha?: number; id?: number; normals?: readonly Vec[]; colours?: readonly string[] }[];
  rods?: { from: Vec; to: Vec; colour: string; r?: number; id?: number }[];
  balls?: { at: Vec; colour: string; r?: number; id?: number }[];
  labels?: { at: Vec; text: string; colour?: string }[];
}
export type Hit = { kind: 'ball' | 'rod' | 'face'; id: number; at: number[] };

const FOV = 32;
/** Where the reader looks from. The scene turns; the eye stays put. */
export class Eye {
  turn: number[][] = multiply(turnAbout([1, 0, 0], 0.42), turnAbout([0, 1, 0], -0.55));
  w = 1;
  h = 1;
  constructor(public reach: number) {}
  get far() {
    // Far enough for a ball of radius `reach` to fit whichever way the picture is narrower.
    return this.reach / Math.sin((FOV * Math.PI) / 360) / Math.min(1, this.w / this.h);
  }
  get focus() {
    return this.h / 2 / Math.tan((FOV * Math.PI) / 360);
  }
  by(dx: number, dy: number) {
    this.turn = straighten(multiply(multiply(turnAbout([0, 1, 0], dx), turnAbout([1, 0, 0], dy)), this.turn));
  }
  /** Pixels across and down, depth towards the eye, and pixels to a unit there. */
  project(p: Vec): [number, number, number, number] {
    const [x, y, z] = apply(this.turn, p);
    const k = this.focus / Math.max(this.far - z, this.far * 0.05);
    return [this.w / 2 + x * k, this.h / 2 - y * k, z, k];
  }
  /** The ray through a pixel, in the scene's own coordinates. */
  ray(px: number, py: number): { from: number[]; along: number[] } {
    const back = (v: Vec) => [0, 1, 2].map((j) => v[0] * this.turn[0][j] + v[1] * this.turn[1][j] + v[2] * this.turn[2][j]);
    return { from: back([0, 0, this.far]), along: unit(back([px - this.w / 2, this.h / 2 - py, -this.focus])) };
  }
  /** The point under a pixel in the plane through `p` that faces the eye. */
  beside(px: number, py: number, p: Vec): number[] {
    const { from, along } = this.ray(px, py);
    const n = this.turn[2];
    const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const t = dot(n, sub(p, from)) / dot(n, along);
    return from.map((v, i) => v + t * along[i]);
  }
  /** The direction towards the eye. */
  get front() {
    return this.turn[2];
  }
}

const inLoop = (pts: readonly (readonly number[])[], x: number, y: number) => {
  let odd = false;
  for (let i = 0; i < pts.length; i++) {
    const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
    if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) odd = !odd;
  }
  return odd;
};
/** The nearest thing with an id under a pixel: balls first, then rods, then faces. */
export function find(eye: Eye, s: Shape3, x: number, y: number, slack: number): Hit | null {
  let best: Hit | null = null;
  let score = Infinity;
  for (const b of s.balls ?? []) {
    if (b.id === undefined) continue;
    const [px, py, z, k] = eye.project(b.at);
    const d = Math.hypot(px - x, py - y);
    if (d > Math.max(slack, (b.r ?? 0.05) * k)) continue;
    if (d - z * 4 < score) [score, best] = [d - z * 4, { kind: 'ball', id: b.id, at: b.at.slice() }];
  }
  if (best) return best;
  for (const r of s.rods ?? []) {
    if (r.id === undefined) continue;
    const [a, b] = [eye.project(r.from), eye.project(r.to)];
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1)));
    const d = Math.hypot(a[0] + t * ex - x, a[1] + t * ey - y);
    if (d > slack * 0.6) continue;
    const z = a[2] + t * (b[2] - a[2]);
    if (d - z * 6 < score) [score, best] = [d - z * 6, { kind: 'rod', id: r.id, at: r.from.map((v, i) => v + t * (r.to[i] - v)) }];
  }
  if (best) return best;
  let front = -Infinity;
  for (const f of s.faces ?? []) {
    if (f.id === undefined || f.loop.length < 3) continue;
    if (!inLoop(f.loop.map((p) => eye.project(p)), x, y)) continue;
    const n = cross(sub(f.loop[1], f.loop[0]), sub(f.loop[2], f.loop[0]));
    const { from, along } = eye.ray(x, y);
    const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const t = dot(n, sub(f.loop[0], from)) / dot(n, along);
    if (Number.isFinite(t) && -t > front) [front, best] = [-t, { kind: 'face', id: f.id, at: from.map((v, i) => v + t * along[i]) }];
  }
  return best;
}

const shades = new Map<string, [number, number, number]>();
function rgb(colour: string): [number, number, number] {
  let c = shades.get(colour);
  if (!c) {
    const v = parseInt(colour.slice(1), 16);
    c = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    shades.set(colour, c);
  }
  return c;
}
const LIGHT = unit([-0.45, 0.75, 0.85]);

/** Draws a scene without a graphics card: everything sorted from back to front. */
export function paint(ctx: CanvasRenderingContext2D, eye: Eye, s: Shape3) {
  type Item = { z: number; draw: () => void };
  const items: Item[] = [];
  const fade = (z: number) => Math.max(0.35, Math.min(1, 0.75 + (0.3 * z) / eye.reach));
  for (const f of s.faces ?? []) {
    if (f.loop.length < 3) continue;
    const p = f.loop.map((v) => eye.project(v));
    const turned = f.loop.slice(0, 3).map((v) => apply(eye.turn, v));
    const n = unit(cross(sub(turned[1], turned[0]), sub(turned[2], turned[0])));
    const facing = n[2] < 0 ? -1 : 1;
    const lit = 0.42 + 0.62 * Math.max(0, facing * (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]));
    const [r, g, b] = rgb(f.colours?.[0] ?? f.colour).map((c) => Math.round(Math.min(255, c * lit)));
    items.push({
      z: p.reduce((t, q) => t + q[2], 0) / p.length,
      draw: () => {
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${f.alpha ?? 1})`;
        ctx.beginPath();
        p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
        ctx.closePath();
        ctx.fill();
      },
    });
  }
  for (const r of s.rods ?? []) {
    const [a, b] = [eye.project(r.from), eye.project(r.to)];
    const z = (a[2] + b[2]) / 2;
    items.push({
      z: z + 0.004 * eye.reach,
      draw: () => {
        const [cr, cg, cb] = rgb(r.colour).map((c) => Math.round(c * fade(z)));
        ctx.strokeStyle = `rgb(${cr}, ${cg}, ${cb})`;
        ctx.lineWidth = Math.max(0.8, 2 * (r.r ?? 0.012) * ((a[3] + b[3]) / 2));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      },
    });
  }
  for (const b of s.balls ?? []) {
    const [x, y, z, k] = eye.project(b.at);
    items.push({
      z: z + 0.01 * eye.reach,
      draw: () => {
        const [cr, cg, cb] = rgb(b.colour).map((c) => Math.round(c * fade(z)));
        ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1, (b.r ?? 0.05) * k), 0, 2 * Math.PI);
        ctx.fill();
      },
    });
  }
  items.sort((a, b) => a.z - b.z);
  for (const i of items) i.draw();
}

/** Draws the same scene with the graphics card: true depth, light on rods and balls. */
export class Card {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  private readonly world = new THREE.Group();
  private readonly solid: THREE.Mesh;
  private readonly glass: THREE.Mesh;
  private rods: THREE.InstancedMesh | null = null;
  private balls: THREE.InstancedMesh | null = null;
  private order: { z: number; at: number; n: number }[] = [];
  private glassData: { pos: number[]; nor: number[]; col: number[] }[] = [];
  private shape: Shape3 | null = null;
  constructor(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
    this.renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
    this.scene.background = new THREE.Color(0x0a0a1a);
    this.scene.fog = new THREE.Fog(0x0a0a1a, 1, 10);
    this.scene.add(new THREE.HemisphereLight(0xe0e7ff, 0x475569, 1.5));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(LIGHT[0], LIGHT[1], LIGHT[2]);
    this.scene.add(key, this.world);
    this.world.matrixAutoUpdate = false;
    const material = (glass: boolean) => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.05, transparent: glass, depthWrite: !glass, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    this.solid = new THREE.Mesh(new THREE.BufferGeometry(), material(false));
    this.glass = new THREE.Mesh(new THREE.BufferGeometry(), material(true));
    for (const m of [this.solid, this.glass]) {
      m.frustumCulled = false;
      this.world.add(m);
    }
    this.glass.renderOrder = 2;
  }
  size(w: number, h: number) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  private static attribute(g: THREE.BufferGeometry, name: string, data: Float32Array, per: number) {
    const old = g.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (old && old.array.length === data.length) {
      (old.array as Float32Array).set(data);
      old.needsUpdate = true;
    } else {
      // A buffer that has changed size needs a new one; let go of the old on the card first.
      if (old) g.dispose();
      g.setAttribute(name, new THREE.BufferAttribute(data, per).setUsage(THREE.DynamicDrawUsage));
    }
  }
  private static fill(mesh: THREE.Mesh, parts: { pos: number[]; nor: number[]; col: number[] }[]) {
    mesh.visible = parts.length > 0;
    if (!parts.length) return;
    const n = parts.reduce((s, p) => s + p.pos.length / 3, 0);
    const [pos, nor, col] = [new Float32Array(3 * n), new Float32Array(3 * n), new Float32Array(4 * n)];
    let k = 0;
    for (const p of parts) {
      pos.set(p.pos, 3 * k);
      nor.set(p.nor, 3 * k);
      col.set(p.col, 4 * k);
      k += p.pos.length / 3;
    }
    Card.attribute(mesh.geometry, 'position', pos, 3);
    Card.attribute(mesh.geometry, 'normal', nor, 3);
    Card.attribute(mesh.geometry, 'color', col, 4);
  }
  private many(old: THREE.InstancedMesh | null, n: number, geometry: () => THREE.BufferGeometry): THREE.InstancedMesh | null {
    if (old && old.instanceMatrix.count >= n) {
      old.count = n;
      old.visible = n > 0;
      return old;
    }
    if (old) {
      this.world.remove(old);
      disposeObject3D(old);
      old.dispose();
    }
    if (!n) return null;
    const mesh = new THREE.InstancedMesh(geometry(), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1 }), Math.ceil(n * 1.3));
    mesh.frustumCulled = false;
    mesh.count = n;
    // Colours have to be there from the first drawing, or they are never looked at.
    mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.world.add(mesh);
    return mesh;
  }
  private load(s: Shape3) {
    const solid: { pos: number[]; nor: number[]; col: number[] }[] = [];
    this.glassData = [];
    this.order = [];
    const c = new THREE.Color();
    for (const f of s.faces ?? []) {
      if (f.loop.length < 3) continue;
      const n = unit(f.loop.reduce<number[]>((t, _, i) => (i < 2 ? t : t.map((v, k) => v + cross(sub(f.loop[i - 1], f.loop[0]), sub(f.loop[i], f.loop[0]))[k])), [0, 0, 0]));
      const alpha = f.alpha ?? 1;
      c.set(f.colour);
      const part = { pos: [] as number[], nor: [] as number[], col: [] as number[] };
      for (let i = 1; i + 1 < f.loop.length; i++) for (const j of [0, i, i + 1]) {
        const [p, m] = [f.loop[j], f.normals?.[j] ?? n];
        if (f.colours) c.set(f.colours[j]);
        part.pos.push(p[0], p[1], p[2]);
        part.nor.push(m[0], m[1], m[2]);
        part.col.push(c.r, c.g, c.b, alpha);
      }
      (alpha >= 0.99 ? solid : this.glassData).push(part);
    }
    Card.fill(this.solid, solid);
    const rods = (s.rods ?? []).filter((r) => Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1], r.to[2] - r.from[2]) > 1e-7);
    this.rods = this.many(this.rods, rods.length, () => new THREE.CylinderGeometry(1, 1, 1, 10, 1, true));
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const [up, along, mid, size] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    rods.forEach((r, i) => {
      along.set(r.to[0] - r.from[0], r.to[1] - r.from[1], r.to[2] - r.from[2]);
      const l = along.length();
      q.setFromUnitVectors(up, along.multiplyScalar(1 / l));
      mid.set((r.to[0] + r.from[0]) / 2, (r.to[1] + r.from[1]) / 2, (r.to[2] + r.from[2]) / 2);
      m.compose(mid, q, size.set(r.r ?? 0.012, l, r.r ?? 0.012));
      this.rods!.setMatrixAt(i, m);
      this.rods!.setColorAt(i, c.set(r.colour));
    });
    const balls = s.balls ?? [];
    this.balls = this.many(this.balls, balls.length, () => new THREE.IcosahedronGeometry(1, 2));
    balls.forEach((b, i) => {
      const r = b.r ?? 0.05;
      this.balls!.setMatrixAt(i, m.makeScale(r, r, r).setPosition(b.at[0], b.at[1], b.at[2]));
      this.balls!.setColorAt(i, c.set(b.colour));
    });
    for (const mesh of [this.rods, this.balls]) if (mesh) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
  draw(eye: Eye, s: Shape3) {
    if (s !== this.shape) {
      this.shape = s;
      this.load(s);
    }
    // See-through faces have to be drawn from back to front, so their order depends on the turn.
    const [, , front] = eye.turn;
    this.order = this.glassData.map((p, at) => {
      let z = 0;
      for (let i = 0; i < p.pos.length; i += 3) z += p.pos[i] * front[0] + p.pos[i + 1] * front[1] + p.pos[i + 2] * front[2];
      return { z: z / (p.pos.length / 3), at, n: p.pos.length };
    }).sort((a, b) => a.z - b.z);
    Card.fill(this.glass, this.order.map((o) => this.glassData[o.at]));
    const t = eye.turn;
    this.world.matrix.set(t[0][0], t[0][1], t[0][2], 0, t[1][0], t[1][1], t[1][2], 0, t[2][0], t[2][1], t[2][2], 0, 0, 0, 0, 1);
    this.world.matrixWorldNeedsUpdate = true;
    const far = eye.far;
    this.camera.position.set(0, 0, far);
    this.camera.near = far * 0.05;
    this.camera.far = far * 3;
    this.camera.updateProjectionMatrix();
    const fog = this.scene.fog as THREE.Fog;
    fog.near = far - eye.reach * 0.6;
    fog.far = far + eye.reach * 2.6;
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    disposeObject3D(this.scene);
    this.rods?.dispose();
    this.balls?.dispose();
    this.renderer.dispose();
  }
}
