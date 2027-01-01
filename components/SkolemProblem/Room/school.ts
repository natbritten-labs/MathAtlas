import * as THREE from 'three';
import { LAST_PLACE, REACH } from '@/lib/skolem/leaps';
import { dolphin, type Detail } from './dolphin';

/** From one dolphin to the next along the line, in metres */
export const GAP = 2.55;
/** Out of sight, deep down, before they join the line */
const DEEP = -8;

/** A number between 0 and 1 that belongs to place n for good */
const own = (n: number, k: number) => { const x = Math.sin(((n % 100003) + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export interface Pose { y: number; pitch: number; yaw: number; roll: number; arch: number }

interface Shoal { mesh: THREE.Mesh; geometry: THREE.InstancedBufferGeometry; most: number; arrays: THREE.InstancedBufferAttribute[] }

/** The dolphins at places first, first + 1, … Each one’s height comes from `goal`, and it swims there from wherever it is. */
export class School {
  first = 0;
  readonly goal: Float32Array;
  readonly now: Float32Array;
  private readonly speed: Float32Array;
  private readonly wait: Float32Array;
  readonly shoals: Shoal[];
  /** Rings of light: where, and how bright */
  readonly rings: THREE.InstancedBufferAttribute;
  ringCount = 0;
  /** How the whole line points */
  heading = 0;
  /** Extra light on one ring, just found */
  flash = { n: -1, at: -10 };

  constructor(readonly count: number, material: THREE.Material, details: [Detail, number][]) {
    this.goal = new Float32Array(count).fill(NaN);
    this.now = new Float32Array(count).fill(DEEP);
    this.speed = new Float32Array(count);
    this.wait = new Float32Array(count);
    this.rings = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.shoals = details.map(([detail, most]) => {
      const shape = dolphin(detail);
      const geometry = new THREE.InstancedBufferGeometry();
      geometry.index = shape.index;
      for (const [name, a] of Object.entries(shape.attributes)) geometry.setAttribute(name, a as THREE.BufferAttribute);
      const arrays = ['iPlace', 'iTurn', 'iSelf'].map((name) => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute(name, a);
        return a;
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      return { mesh, geometry, most, arrays };
    });
  }

  /** Move the window so that it begins at place `to`. Those who stay keep their heights. `fill` gives the goals. */
  shift(to: number, fill: (first: number, into: Float32Array) => void) {
    const by = to - this.first;
    const { count } = this;
    for (const a of [this.now, this.speed, this.wait]) {
      if (Math.abs(by) >= count) a.fill(0);
      else if (by > 0) { a.copyWithin(0, by); a.fill(0, count - by); }
      else if (by < 0) { a.copyWithin(-by, 0); a.fill(0, 0, -by); }
    }
    this.first = to;
    fill(to, this.goal);
    // Newcomers are far off or behind, and simply there
    const [a, b] = Math.abs(by) >= count ? [0, count] : by > 0 ? [count - by, count] : [0, -by];
    for (let i = a; i < b; i++) this.now[i] = Number.isNaN(this.goal[i]) ? DEEP : this.goal[i];
  }

  /** New heights for everybody, taken up one after another along the line */
  change(fill: (first: number, into: Float32Array) => void, from: number, pace: number) {
    fill(this.first, this.goal);
    for (let i = 0; i < this.count; i++) this.wait[i] = Math.max(0, (this.first + i - from) * pace) + 0.15 * own(this.first + i, 9);
  }

  /** Everybody dives, to come up again one after another */
  sink() { this.now.fill(DEEP); this.speed.fill(0); }

  settle() {
    for (let i = 0; i < this.count; i++) this.now[i] = Number.isNaN(this.goal[i]) ? DEEP : this.goal[i];
    this.speed.fill(0);
    this.wait.fill(0);
  }

  heightOf(n: number) { return this.now[n - this.first]; }

  pose(n: number, time: number): Pose {
    const i = n - this.first;
    const [h, goal] = [this.now[i], this.goal[i]];
    const [a, b, c] = [own(n, 1), own(n, 2), own(n, 3)];
    const beat = time * (0.85 + 0.3 * a) + a * 40;
    const yaw = this.heading + (b - 0.5) * 0.20;
    const moving = clamp(this.speed[i] * 0.16, -0.9, 0.9);
    if (goal === 0 && Math.abs(h) < 0.3) return { y: h - 0.035 + 0.025 * Math.sin(beat), pitch: 0.05 * Math.sin(beat + 1) + moving, yaw, roll: 0.06 * Math.sin(beat * 0.7), arch: 0.10 };
    if (h > 0) {
      // Low in the air it is on its way up or down, with its nose the same way. High up it lies along the top of its leap.
      const free = Math.max(0, h - REACH.air);
      const steep = Math.min(0.06 + free * 0.62, 0.56 - 0.13 * free);
      const way = Math.sin(n * 0.85 - 0.3) > 0 ? 1 : -1;   // neighbours mostly turn together
      const pitch = clamp(way * (0.16 + 0.55 * c) + 0.10 * Math.sin(beat), -steep, steep) + moving;
      return { y: h - Math.min(0.14, free * 0.16) * (0.5 - 0.5 * Math.cos(beat)), pitch, yaw, roll: (c - 0.5) * 0.35 + 0.05 * Math.sin(beat * 0.8), arch: clamp(0.10 + free * 0.24, 0.1, 0.28 + 0.22 * a) };
    }
    return { y: h - Math.min(0.12, Math.max(0, -h - REACH.water) * 0.2) * (0.5 - 0.5 * Math.cos(beat)), pitch: (c - 0.5) * 0.24 * clamp((-h - 0.5) * 1.4, 0.2, 1) + 0.05 * Math.sin(beat) + moving, yaw: yaw + (c - 0.5) * 0.12, roll: (a - 0.5) * 0.30, arch: (b - 0.5) * 0.14 };
  }

  /** Where the dolphin at place n is, in the line that runs away from the viewer along −z. `cam` is the place beside the viewer. */
  where(n: number, cam: number): [number, number] { return [(own(n, 5) - 0.5) * 0.35, -(n - cam) * GAP]; }

  /** `arrived`: places below this have joined the line */
  step(dt: number, time: number, cam: number, arrived: number, calm: boolean, over?: { n: number; pose: Pose }) {
    const { count, first, goal, now, speed, wait } = this;
    const used = this.shoals.map(() => 0);
    const near = this.shoals.map((s) => s.most);
    let ring = 0;
    const light = this.rings.array as Float32Array;
    // The nearest get the finest bodies. Those behind the viewer get none.
    const begin = Math.max(0, Math.floor(cam) - 3 - first);
    for (let i = 0; i < count; i++) {
      const n = first + i;
      const there = !Number.isNaN(goal[i]) && n < arrived;
      const to = there ? goal[i] : DEEP;
      if (calm) now[i] = to;
      else if (wait[i] > 0) wait[i] -= dt;
      else {
        // A spring, a little under its critical damping
        const pull = 15 * (to - now[i]) - 6.2 * speed[i];
        speed[i] += pull * dt;
        now[i] += speed[i] * dt;
        if (Math.abs(to - now[i]) < 1e-4 && Math.abs(speed[i]) < 1e-3) { now[i] = to; speed[i] = 0; }
      }
      if (i < begin || n > LAST_PLACE || (now[i] < DEEP + 0.5 && !(over && over.n === n))) continue;
      let k = 0;
      while (k < near.length && used[k] >= near[k]) k++;
      if (k === near.length) continue;
      const pose = over && over.n === n ? over.pose : this.pose(n, time);
      const [x, z] = this.where(n, cam);
      const o = used[k]++ * 4;
      const [place, turn, self] = this.shoals[k].arrays.map((a) => a.array as Float32Array);
      const a = own(n, 1);
      place[o] = x; place[o + 1] = pose.y; place[o + 2] = z; place[o + 3] = 0.96 + 0.10 * own(n, 4);
      turn[o] = pose.pitch; turn[o + 1] = pose.yaw; turn[o + 2] = pose.roll; turn[o + 3] = pose.arch;
      self[o] = time * (pose.y > 0.2 ? 3.2 : 5.2 + a) + a * 50; self[o + 1] = pose.y > 0.2 ? 0.045 : 0.115; self[o + 2] = own(n, 6); self[o + 3] = own(n, 7);
      if (there && goal[i] === 0 && Math.abs(now[i]) < 0.35) {
        const fresh = this.flash.n === n ? 1.8 * Math.exp(-(time - this.flash.at) * 1.1) : 0;
        light[ring * 4] = x; light[ring * 4 + 1] = 0; light[ring * 4 + 2] = z;
        light[ring * 4 + 3] = (1 - Math.abs(now[i]) / 0.35) * (1 + fresh);
        ring++;
      }
    }
    this.ringCount = ring;
    this.rings.needsUpdate = true;
    this.shoals.forEach((s, k) => { s.geometry.instanceCount = used[k]; s.mesh.visible = used[k] > 0; s.arrays.forEach((a) => { a.needsUpdate = true; }); });
  }
}
