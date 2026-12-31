import type { Counts, Pond, Swim } from '@/lib/macroeconomics/ponds';
import { seeded } from '@/lib/macroeconomics/ponds';
import { depthIn, route, waters, type Capsule, type Plan } from './garden';

/** Numbers that every fish sends to the shader: place, heading and stroke, then bend, strength of the stroke, presence, sheen of a turn */
export const PER_BODY = 8;

const WALL = 0.030;       // residents turn away from the shore from here
const RIM = 0.014;        // and nothing comes nearer to it than this
const turnTo = (from: number, to: number) => { let d = (to - from) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

interface Crossing { gate: boolean; path: [number, number][]; at: number; middle: number; to: Pond; due: number; lane: number; out: boolean }

/** Every koi: where it is and how it swims. Lengths are in units of the garden, times in seconds. */
export class School {
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly body: Float32Array;
  /** The pond each fish is in at this moment, −1 when it is not in the picture */
  readonly pond: Int8Array;
  /** Where each fish has to go next by the record, and when it should be halfway there */
  private plans: { to: Pond | -1; due: number }[][];
  /** How far the gate between the great and the small pond stands open */
  gap = 0.7;
  private angle: Float32Array;
  private speed: Float32Array;
  private stroke: Float32Array;
  private bend: Float32Array;
  private there: Float32Array;
  private pace: Float32Array;
  private wander: Float32Array;
  private startled: Float32Array;
  private crossing: (Crossing | null)[];
  private random = seeded(29);
  private all: Capsule[];
  private cells = new Map<number, number[]>();
  private clock = 0;
  private quick = 0.5;

  constructor(readonly plan: Plan, home: Int8Array) {
    const n = home.length;
    [this.x, this.y, this.angle, this.speed, this.stroke, this.bend, this.there, this.pace, this.wander, this.startled] = Array.from({ length: 10 }, () => new Float32Array(n));
    this.body = new Float32Array(n * PER_BODY);
    this.pond = Int8Array.from(home);
    this.plans = Array.from({ length: n }, () => []);
    this.crossing = new Array(n).fill(null);
    this.all = waters(plan);
    for (let i = 0; i < n; i++) {
      this.pace[i] = 0.75 + 0.5 * this.random();
      this.wander[i] = 6.28 * this.random();
      this.stroke[i] = 6.28 * this.random();
      this.angle[i] = 6.28 * this.random();
      this.speed[i] = this.cruise(i);
      if (home[i] >= 0) { this.place(i, home[i] as Pond); this.there[i] = 1; }
    }
    // The first fish begins in the middle of the great pond, with open water before it
    const [first] = plan.ponds[0];
    [this.x[0], this.y[0], this.angle[0]] = [(first.a[0] + first.b[0]) / 2, (first.a[1] + first.b[1]) / 2, 0.5];
  }

  counts(): Counts {
    const n: Counts = [0, 0, 0];
    this.pond.forEach((p) => { if (p >= 0) n[p]++; });
    return n;
  }
  private cruise(i: number) { return this.plan.fish * 0.85 * this.pace[i]; }

  /** Put a fish at a free place in a pond */
  private place(i: number, pond: Pond) {
    const shapes = this.plan.ponds[pond];
    let best = -1;
    for (let tries = 0; tries < 60; tries++) {
      const s = shapes[Math.floor(this.random() * shapes.length)];
      const [t, a, r] = [this.random(), 6.283 * this.random(), Math.sqrt(this.random())];
      const x = s.a[0] + (s.b[0] - s.a[0]) * t + Math.cos(a) * r * s.ra;
      const y = s.a[1] + (s.b[1] - s.a[1]) * t + Math.sin(a) * r * s.ra;
      if (depthIn(shapes, x, y) > -WALL) continue;
      let near = 1;
      for (let j = 0; j < i; j++) if (this.pond[j] === pond) near = Math.min(near, Math.hypot(this.x[j] - x, this.y[j] - y));
      if (near > best) { best = near; this.x[i] = x; this.y[i] = y; }
      if (best > this.plan.fish * 0.45 && tries > 8) break;
    }
  }

  /** Send fish across, from `after` seconds from now on. `quick` is the most they may swim in a second. */
  send(swims: Swim[], after: number, seconds: number, quick = 0.5) {
    this.quick = quick;
    for (const s of swims) this.plans[s.fish].push({ to: s.to, due: this.clock + after + s.when * seconds });
  }
  /** Drop every plan, and send all fish straight to the pond they now belong in */
  gather(home: Int8Array, seconds: number, quick: number) {
    this.quick = quick;
    home.forEach((h, i) => {
      // A fish that has not yet reached the channel can still turn round
      if (this.crossing[i]?.at === 0 && this.crossing[i]!.to !== h) this.crossing[i] = null;
      const goal = this.crossing[i]?.to ?? this.pond[i];
      this.plans[i] = goal === h ? [] : [{ to: h as Pond | -1, due: this.clock + this.random() * seconds }];
    });
  }
  /** The same in no time, for a picture that does not move */
  settle(home: Int8Array) {
    home.forEach((h, i) => {
      this.plans[i] = [];
      this.crossing[i] = null;
      this.there[i] = h < 0 ? 0 : 1;
      if (this.pond[i] === h) return;
      this.pond[i] = h;
      if (h >= 0) this.place(i, h as Pond);
    });
  }

  /** The finger at (x, y) parts the fish */
  part(x: number, y: number, reach: number) {
    for (let i = 0; i < this.x.length; i++) {
      const [dx, dy] = [this.x[i] - x, this.y[i] - y];
      const d = Math.hypot(dx, dy);
      if (d > reach || this.pond[i] < 0) continue;
      this.startled[i] = Math.max(this.startled[i], 1 - d / reach);
      this.wander[i] = Math.atan2(dy, dx);
    }
  }
  nearest(x: number, y: number, reach: number) {
    let best = -1;
    for (let i = 0; i < this.x.length; i++) {
      const d = this.pond[i] < 0 ? 9 : Math.hypot(this.x[i] - x, this.y[i] - y);
      if (d < reach) { reach = d; best = i; }
    }
    return best;
  }

  private begin(i: number, to: Pond, due: number) {
    const from = this.pond[i] as Pond;
    const path = route(this.plan, from, to);
    let left = Math.hypot(this.x[i] - path[0][0], this.y[i] - path[0][1]);
    const middle = path.length / 2;
    for (let k = 1; k < middle; k++) left += Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]);
    // Leave early enough to be halfway through the channel in time, at an easy pace
    if (due - this.clock > left / (this.plan.fish * 3.1)) return;
    this.crossing[i] = { gate: from + to === 1, path, at: 0, middle, to, due, lane: this.random(), out: false };
  }

  step(dt: number) {
    if (dt <= 0) return;
    this.clock += dt;
    const { x, y, pond, angle, speed, plan } = this;
    const size = plan.fish;
    const cell = size * 0.9;
    this.cells.clear();
    for (let i = 0; i < x.length; i++) {
      if (pond[i] < 0) continue;
      const key = Math.floor(x[i] / cell) * 4096 + Math.floor(y[i] / cell);
      const c = this.cells.get(key);
      if (c) c.push(i); else this.cells.set(key, [i]);
    }
    // The middle of the shoal in the small pond, against the middle of its water: it spreads over the whole pond
    const [small] = plan.ponds[1];
    let [mx, my, many] = [0, 0, 0];
    for (let i = 0; i < x.length; i++) if (pond[i] === 1 && !this.crossing[i]) { mx += x[i]; my += y[i]; many++; }
    mx = many ? mx / many - (small.a[0] + small.b[0]) / 2 : 0;
    my = many ? my / many - (small.a[1] + small.b[1]) / 2 : 0;
    for (let i = 0; i < x.length; i++) {
      // Fish rise out of the deep of the third pond, or sink into it, when the population changes
      let next = this.plans[i][0];
      if (pond[i] < 0) {
        if (!next || this.clock < next.due) continue;
        this.plans[i].shift();
        if (next.to < 0) continue;
        pond[i] = 2;
        this.place(i, 2);
        this.there[i] = 0;
        next = this.plans[i][0];
      }
      while (next && next.to === pond[i] && !this.crossing[i]) { this.plans[i].shift(); next = this.plans[i][0]; }
      const leaving = next?.to === -1 && this.clock >= next.due && !this.crossing[i];
      this.there[i] = Math.min(1, Math.max(0, this.there[i] + (leaving ? -dt : dt) / 1.4));
      if (leaving && this.there[i] === 0) { pond[i] = -1; this.plans[i].shift(); continue; }
      if (!this.crossing[i] && next && next.to >= 0) this.begin(i, next.to as Pond, next.due);
      const go = this.crossing[i];

      // Neighbours: keep apart, and swim the same way
      let [px, py, ax, ay] = [0, 0, 0, 0];
      const [cx, cy] = [Math.floor(x[i] / cell), Math.floor(y[i] / cell)];
      const [fx, fy] = [Math.cos(angle[i]), Math.sin(angle[i])];
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
        for (const j of this.cells.get((cx + u) * 4096 + cy + v) ?? []) {
          if (j === i) continue;
          const [dx, dy] = [x[i] - x[j], y[i] - y[j]];
          // Koi are long: what counts is the distance across the body more than along it
          const [along, side] = [dx * fx + dy * fy, dx * fy - dy * fx];
          const d = Math.hypot(along * 0.55, side) / size + 0.02;
          if (d > 0.62) continue;
          const push = (0.62 - d) / d;
          px += (dx / (Math.hypot(dx, dy) + 1e-4)) * push;
          py += (dy / (Math.hypot(dx, dy) + 1e-4)) * push;
          if (!this.crossing[j]) { ax += Math.cos(angle[j]); ay += Math.sin(angle[j]); }
        }
      }
      const crowd = Math.hypot(ax, ay) + 1e-4;
      let gx: number;
      let gy: number;
      let fast = this.cruise(i);
      if (go) {
        const { path } = go;
        const k = Math.min(go.at, path.length - 1);
        const before = path[Math.max(0, k - 1)];
        const after = path[Math.min(path.length - 1, k + 1)];
        const long = Math.hypot(after[0] - before[0], after[1] - before[1]) + 1e-5;
        // Each keeps to the right-hand side of the channel
        const lane = (0.12 + 0.42 * go.lane) * (go.gate ? 0.03 + 0.03 * this.gap : 0.055);
        const [tx, ty] = [path[k][0] + ((after[1] - before[1]) / long) * lane, path[k][1] - ((after[0] - before[0]) / long) * lane];
        const [dx, dy] = [tx - x[i], ty - y[i]];
        const d = Math.hypot(dx, dy) + 1e-5;
        const passed = ((x[i] - path[k][0]) * (after[0] - before[0]) + (y[i] - path[k][1]) * (after[1] - before[1])) / long;
        if (d < size * 0.5 || (passed > 0 && d < size * 2.5)) go.at++;
        let left = d;
        for (let q = k + 1; q < go.middle; q++) left += Math.hypot(path[q][0] - path[q - 1][0], path[q][1] - path[q - 1][1]);
        if (go.at < go.middle) fast = Math.min(this.quick, Math.max(size * 1.5, left / Math.max(0.15, go.due - this.clock)));
        else {
          if (!go.out) { go.out = true; pond[i] = go.to; if (this.plans[i][0]?.to === go.to) this.plans[i].shift(); }
          fast = Math.min(this.quick, Math.max(size * 2.2, speed[i]));
        }
        gx = dx / d + px * 0.10;
        gy = dy / d + py * 0.10;
        if (go.at >= path.length) { this.crossing[i] = null; this.wander[i] = angle[i]; }
      } else {
        const shapes = plan.ponds[pond[i]];
        const e = 0.004;
        const d = depthIn(shapes, x[i], y[i]);
        const [nx, ny] = [(depthIn(shapes, x[i] + e, y[i]) - d) / e, (depthIn(shapes, x[i], y[i] + e) - d) / e];
        // A slow round of the pond, some one way and a few the other, with a will of its own
        const round = (pond[i] === 1 ? -0.6 : 1) * (i % 7 === 0 ? -1 : 1);
        this.wander[i] += (this.random() - 0.5) * 3.2 * Math.sqrt(dt);
        const wall = Math.max(0, d + WALL + size * 0.5) / (size * 0.5);
        const scared = this.startled[i];
        const [near, apart, even] = pond[i] === 1 ? [0.20, 0.80, 9] : [0.45, 0.34, 0];
        gx = -ny * round * 0.44 + Math.cos(this.wander[i]) * (0.5 + 2.5 * scared) + (ax / crowd) * near + px * apart - mx * even - nx * wall * 1.5;
        gy = nx * round * 0.44 + Math.sin(this.wander[i]) * (0.5 + 2.5 * scared) + (ay / crowd) * near + py * apart - my * even - ny * wall * 1.5;
        fast *= 1 + 0.35 * Math.sin(this.clock * 0.35 * this.pace[i] + i) + 4.5 * scared;
      }
      this.startled[i] *= Math.exp(-dt * 1.6);
      const off = turnTo(angle[i], Math.atan2(gy, gx));
      const nimble = 1.5 + (speed[i] / size) * 1.7;
      const turn = Math.max(-nimble, Math.min(nimble, off * (go ? 6 : 2.2)));
      angle[i] += turn * dt;
      // Slower into a sharp turn
      fast *= 1 - 0.45 * Math.min(1, Math.abs(off) / 2);
      speed[i] += (fast - speed[i]) * Math.min(1, dt * (fast > speed[i] ? 4 : 1.8));
      x[i] += Math.cos(angle[i]) * speed[i] * dt + px * size * 0.10 * dt;
      y[i] += Math.sin(angle[i]) * speed[i] * dt + py * size * 0.10 * dt;
      this.hold(i);
      this.bend[i] += (Math.max(-1, Math.min(1, turn / 1.5)) - this.bend[i]) * Math.min(1, dt * 5);
      this.stroke[i] = (this.stroke[i] + dt * (2.2 + (speed[i] / size) * 5.2)) % 628.3185;
    }
  }

  /** Never on land, and a fish that lives in a pond does not drift into the channels */
  private hold(i: number) {
    if (!this.crossing[i]) this.push(i, this.plan.ponds[this.pond[i]], 0.12);
    this.push(i, this.all, 1);
  }
  private push(i: number, shapes: Capsule[], share: number) {
    const { x, y } = this;
    const d = depthIn(shapes, x[i], y[i]);
    if (d < -RIM) return;
    const e = 0.003;
    const [nx, ny] = [(depthIn(shapes, x[i] + e, y[i]) - d) / e, (depthIn(shapes, x[i], y[i] + e) - d) / e];
    const back = ((d + RIM) * share) / (Math.hypot(nx, ny) + 1e-5);
    x[i] -= nx * back;
    y[i] -= ny * back;
  }

  /** Fill in what the shader needs, in the order in which the fish are drawn */
  write(order: number[]) {
    const { body } = this;
    for (const [n, i] of order.entries()) {
      const k = n * PER_BODY;
      body[k] = this.x[i];
      body[k + 1] = this.y[i];
      body[k + 2] = this.angle[i];
      body[k + 3] = this.stroke[i];
      body[k + 4] = this.bend[i];
      body[k + 5] = Math.min(1, 0.52 + (this.speed[i] / this.plan.fish) * 0.16);
      body[k + 6] = this.pond[i] < 0 ? 0 : this.there[i];
      body[k + 7] = this.crossing[i] ? 1 : 0;
    }
    return body;
  }
}
