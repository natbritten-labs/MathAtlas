import { ABREAST } from './shapes';

const TAU = Math.PI * 2;
const turnTo = (from: number, to: number) => { const d = (((to - from) % TAU) + TAU) % TAU; return d > Math.PI ? d - TAU : d; };

/** A way over the water: a curve from one place to another, and how it is rowed */
interface Way {
  x: number; z: number; ax: number; az: number;       // where it starts, and the tangent there
  tx: number; tz: number; bx: number; bz: number;     // where it ends, and the tangent there
  bulge: number;                                      // how far it swings out to one side
  start: number; long: number;                        // when it is rowed
  brisk: number;                                      // how fast the boat is going when it starts
}
type Pose = [number, number, number];

const still = (x: number, z: number, h: number, at: number): Way =>
  ({ x, z, ax: Math.cos(h), az: Math.sin(h), tx: x, tz: z, bx: Math.cos(h), bz: Math.sin(h), bulge: 0, start: at - 2, long: 1, brisk: 0 });

/** Where a boat on this way is at a time: place and heading. The bow always points along the way. */
function on(w: Way, time: number, out: Pose): Pose {
  const t = Math.min(1, Math.max(0, (time - w.start) / w.long));
  if (t >= 1) { out[0] = w.tx; out[1] = w.tz; out[2] = Math.atan2(w.bz, w.bx); return out; }
  const s = w.brisk * t * (1 - t) * (1 - t) + t * t * (3 - 2 * t);
  const [s2, s3] = [s * s, s * s * s];
  const [h0, h1, h2, h3] = [2 * s3 - 3 * s2 + 1, s3 - 2 * s2 + s, 3 * s2 - 2 * s3, s3 - s2];
  const [d0, d1, d3] = [6 * s2 - 6 * s, 3 * s2 - 4 * s + 1, 3 * s2 - 2 * s];
  const [dx, dz] = [w.tx - w.x, w.tz - w.z];
  const far = Math.hypot(dx, dz) || 1;
  const swing = (16 * s2 * (1 - s) * (1 - s) * w.bulge) / far;
  const swung = (32 * s * (1 - s) * (1 - 2 * s) * w.bulge) / far;
  out[0] = h0 * w.x + h1 * w.ax + h2 * w.tx + h3 * w.bx - dz * swing;
  out[1] = h0 * w.z + h1 * w.az + h2 * w.tz + h3 * w.bz + dx * swing;
  out[2] = Math.atan2(d0 * (w.z - w.tz) + d1 * w.az + d3 * w.bz + dx * swung, d0 * (w.x - w.tx) + d1 * w.ax + d3 * w.bx - dz * swung);
  return out;
}

/** A hull seen from above, as five discs: how far along, and how wide */
const DISCS = [[0, 0.182], [0.17, 0.160], [-0.17, 0.165], [0.33, 0.098], [-0.33, 0.108]];
/** How deep two hulls are in each other, in units of a boat's size */
export function overlap(ax: number, az: number, ah: number, bx: number, bz: number, bh: number, size: number, clear = 0): number {
  const [dx, dz] = [(ax - bx) / size, (az - bz) / size];
  if (dx * dx + dz * dz > 1.02) return 0;
  const [ca, sa, cb, sb] = [Math.cos(ah), Math.sin(ah), Math.cos(bh), Math.sin(bh)];
  let worst = 0;
  for (const [u, r] of DISCS) for (const [v, q] of DISCS) {
    const deep = r + q + clear - Math.hypot(dx + ca * u - cb * v, dz + sa * u - sb * v);
    if (deep > worst) worst = deep;
  }
  return worst;
}

interface Boat {
  x: number; z: number;
  /** the way the bow points, 0 to the right and a quarter turn towards the viewer */
  heading: number;
  speed: number;
  /** a last small step aside, where two would still touch */
  px: number; pz: number;
  way: Way;
  /** it stays where it is going until it is sent elsewhere */
  bound: boolean;
  /** when an idle boat looks for somewhere else to go */
  next: number;
  /** the boat it lies beside */
  beside: number;
  phase: number;
}

export interface Water { left: number; right: number; back: number; front: number }

/** Seconds between the moments at which ways are compared */
const TICK = 0.14;
const CLEAR = 0.022;

/**
 * Moves the boats: drifting about, coming alongside each other, and lining up. Buyers come first, then sellers.
 * Every way is chosen beforehand so that it keeps clear of the ways of all the others, and a boat that finds none waits.
 */
export class Flotilla {
  readonly boats: Boat[];
  now = 0;
  /** water that the others leave to the first two */
  private apart: { x: number; z: number; r: number } | null = null;
  private table: Pose[][] = [];
  private from = 0;
  private ticks = 0;
  private turn = 0;
  /** when everybody should be in line */
  private due = 0;

  /** `homes` is where each boat will lie in the end. Idle boats keep to that part of the river, more or less. */
  constructor(readonly each: number, private size: number, private water: Water, private rand: () => number, private homes: [number, number][]) {
    this.boats = Array.from({ length: each * 2 }, () =>
      ({ x: 99, z: 99, heading: 0, speed: 0, px: 0, pz: 0, way: still(99, 99, 0, 0), bound: false, next: 0, beside: -1, phase: rand() * 40 }));
    this.strew();
  }

  /** Somewhere on the water for boat i, near its home when `near` is 1 */
  private somewhere(i: number, near: number): [number, number] {
    const { left, right, back, front } = this.water;
    const [x, z] = [left + (right - left) * this.rand(), back + (front - back) * this.rand()];
    return [x + (this.homes[i][0] - x) * near, z + (this.homes[i][1] - z) * near];
  }

  /** Give every boat a place of its own to begin from */
  strew() {
    const { boats, size } = this;
    boats.forEach((b) => this.lay(b, 99, 99, 0));
    boats.forEach((b, i) => {
      let best: Pose = [0, 0, 0], least = Infinity;
      for (let k = 0; k < 60 && least > 0; k++) {
        const [x, z] = this.somewhere(i, 0.45);
        const h = this.rand() * TAU;
        let bad = this.apart && Math.hypot(x - this.apart.x, z - this.apart.z) < this.apart.r ? 1 : 0;
        for (const o of boats) bad += overlap(x, z, h, o.x, o.z, o.heading, size, 0.12);
        if (bad < least) { least = bad; best = [x, z, h]; }
      }
      this.lay(b, ...best);
      b.next = this.now + 2.5 * this.rand();
    });
  }

  private lay(b: Boat, x: number, z: number, h: number) { Object.assign(b, { x, z, heading: h, speed: 0, px: 0, pz: 0, way: still(x, z, h, this.now), beside: -1 }); }

  /** Keep clear of a place, or no longer */
  leave(place: { x: number; z: number; r: number } | null) { this.apart = place; }

  put(i: number, x: number, z: number, heading: number) { this.lay(this.boats[i], x, z, heading); this.boats[i].bound = true; }

  /** Work out where everybody is going to be */
  private foresee() {
    this.from = this.now;
    const last = Math.max(this.now + 1, ...this.boats.map((b) => b.way.start + b.way.long));
    this.ticks = Math.ceil((Math.min(last, this.now + 9) - this.now) / TICK) + 1;
    this.boats.forEach((b, i) => { this.table[i] = []; this.write(i, b.way); });
  }
  private write(i: number, w: Way) { for (let k = 0; k < this.ticks; k++) this.table[i][k] = on(w, this.from + k * TICK, this.table[i][k] ?? [0, 0, 0]); }

  /** What is wrong with a way for boat i: how much it runs into the others, and how sharply it turns. Gives up past `most`. */
  private fault(i: number, w: Way, most: number, but = -1): number {
    const { boats, size, table, apart } = this;
    let sum = 0;
    const end = Math.max(this.ticks, Math.ceil((w.start + w.long - this.from) / TICK) + 1);
    let was = boats[i].heading;
    for (let k = 0; k < end; k++) {
      const [x, z, h] = on(w, this.from + k * TICK, here);
      const turn = Math.abs(turnTo(was, h));
      was = h;
      if (turn > 0.36) sum += (turn - 0.36) * 0.4;
      if (apart && !boats[i].bound && Math.hypot(x - apart.x, z - apart.z) < apart.r) sum += 0.1;
      for (let j = 0; j < boats.length; j++) {
        if (j === i || j === but) continue;
        const [ox, oz, oh] = table[j][Math.min(k, this.ticks - 1)];
        const [dx, dz] = [x - ox, z - oz];
        if (dx * dx + dz * dz > 1.03 * size * size) continue;
        sum += overlap(x, z, h, ox, oz, oh, size, CLEAR);
      }
      if (sum > most) return sum;
    }
    return sum;
  }

  /** The curves that boat i might take to a place, the plainest first */
  private *ways(i: number, x: number, z: number, berth: number | null, long: number, waits: number[], bulges: number[]): Generator<Way> {
    const b = this.boats[i];
    const far = Math.hypot(x - b.x, z - b.z);
    const toward = Math.atan2(z - b.z, x - b.x);
    const moving = b.speed > 0.06;
    for (const wait of moving ? [0] : waits) for (const bulge of bulges) for (const loose of [1, 1.7, 0.6]) {
      const bend = Math.max(0.55 * this.size, Math.min(far, 4)) * loose;
      const end = berth ?? b.heading + 1.4 * turnTo(b.heading, toward);
      const rowed = long - wait;
      yield {
        x: b.x, z: b.z, ax: Math.cos(b.heading) * bend, az: Math.sin(b.heading) * bend,
        tx: x, tz: z, bx: Math.cos(end) * bend, bz: Math.sin(end) * bend,
        bulge: bulge * Math.min(1, far * 0.4), start: this.now + wait, long: rowed, brisk: moving ? Math.min(3, (b.speed * rowed) / bend) : 0,
      };
    }
  }

  private best(i: number, ways: Iterable<Way>, but = -1, good = 0): [Way | null, number] {
    let [way, least]: [Way | null, number] = [null, Infinity];
    for (const w of ways) {
      const f = this.fault(i, w, least, but);
      if (f < least) [way, least] = [w, f];
      if (least <= good) break;
    }
    return [way, least];
  }

  private take(i: number, way: Way, bound: boolean) { Object.assign(this.boats[i], { way, bound }); this.write(i, way); }

  /** Somewhere else to drift to. If nothing is free it stays where it is for now. */
  private wander(i: number, near: number) {
    const b = this.boats[i];
    this.foresee();
    for (let tries = 0; tries < 5; tries++) {
      let [x, z] = this.somewhere(i, near);
      const far = Math.hypot(x - b.x, z - b.z) || 1;
      // No farther than a short row at a time
      const some = Math.min(1, 3 / far);
      [x, z] = [b.x + (x - b.x) * some, b.z + (z - b.z) * some];
      if (far * some < 0.7 * this.size) continue;
      const [way, bad] = this.best(i, this.ways(i, x, z, null, (far * some) / (0.34 + 0.16 * this.rand()), [0], [0, 0.7, -0.7]));
      if (way && bad <= 0) { this.take(i, way, false); b.next = way.start + way.long + 0.8 * this.rand(); return; }
    }
    b.next = this.now + 0.5 + 0.8 * this.rand();
  }

  /** An idle boat makes room, as well as it can */
  private yield(i: number) {
    const b = this.boats[i];
    let [way, least]: [Way | null, number] = [null, this.fault(i, b.way, Infinity)];
    for (let k = 0; k < 14 && least > 0; k++) {
      const [w, r] = [this.rand() * TAU, 0.6 + 1.6 * this.rand()];
      const { left, right, back, front } = this.water;
      const x = Math.max(left, Math.min(right, b.x + r * Math.cos(w))), z = Math.max(back, Math.min(front, b.z + r * Math.sin(w)));
      const [one, bad] = this.best(i, this.ways(i, x, z, null, 2 + r, [0, 0.8], [0, 0.6, -0.6]));
      if (one && bad < least) [way, least] = [one, bad];
    }
    if (way) { this.take(i, way, false); b.next = way.start + way.long; }
  }

  /** On the way, a few boats at a time look ahead again, and change course if they would touch another */
  private mend() {
    this.foresee();
    let tried = 0;
    for (let k = 0; k < this.boats.length && tried < 2; k++) {
      const i = this.turn = (this.turn + 1) % this.boats.length;
      const b = this.boats[i];
      const { way } = b;
      const bad = this.fault(i, way, Infinity);
      if (bad <= 0) continue;
      tried++;
      if (!b.bound) { this.yield(i); continue; }
      const [better, now] = this.again(i);
      if (better && now < bad * 0.95) { this.take(i, better, true); if (now <= 0) continue; }
      // If that is not enough, the boat it would touch changes course as well
      const j = this.touches(i);
      if (j < 0 || !this.boats[j].bound || b.beside === j) continue;
      const [mine, yours] = [b.way, this.boats[j].way];
      const before = this.fault(i, mine, Infinity) + this.fault(j, yours, Infinity, i);
      const [other, f] = this.again(j, i);
      if (!other || f >= before) continue;
      this.write(j, other);
      const [own, g] = this.again(i);
      if (own && f + g < before * 0.95) { this.take(j, other, true); this.take(i, own, true); }
      else this.write(j, yours);
    }
  }

  /** Another way for a boat to where it is already going */
  private again(i: number, but = -1): [Way | null, number] {
    const b = this.boats[i];
    const { way } = b;
    const left = way.start + way.long - this.now;
    if (left < 0.4) return [null, Infinity];
    // In a line-up, one that finds the way blocked may come a little late
    const late = b.beside < 0 ? Math.min(this.due + 2 - this.now, left + 1) : left;
    const long = this.rand() < 0.5 ? left : Math.max(left, late);
    const swings = [0, 0, 0].map(() => (this.rand() - 0.5) * 3.6);
    return this.best(i, this.ways(i, way.tx, way.tz, Math.atan2(way.bz, way.bx), long, [0, 0.35 * long * this.rand(), 0.65 * long * this.rand()], [0, ...swings]), but);
  }

  /** The boat that boat i would run into the most */
  private touches(i: number): number {
    const deep = this.boats.map(() => 0);
    this.table[i].forEach((p, k) => this.table.forEach((row, j) => { if (j !== i) deep[j] += overlap(...p, ...row[k], this.size, CLEAR); }));
    const most = Math.max(...deep);
    return most > 0 ? deep.indexOf(most) : -1;
  }

  /** Bring two boats side by side, about half way between them */
  meet(buyer: number, seller: number, seconds: number, at?: { x: number; z: number; heading: number }) {
    const [a, b] = [this.boats[buyer], this.boats[seller]];
    this.foresee();
    const { left, right, back, front } = this.water;
    const between = Math.atan2(b.z - a.z, b.x - a.x);
    let least = Infinity, found: [Way, Way] | null = null;
    for (let k = 0; k < (at ? 1 : 18) && least > 0; k++) {
      const [out, round] = [0.42 * Math.sqrt(k), k * 2.4];
      const x = at?.x ?? Math.max(left + 0.8, Math.min(right - 0.8, (a.x + b.x) / 2 + out * Math.cos(round)));
      const z = at?.z ?? Math.max(back + 0.5, Math.min(front - 0.5, (a.z + b.z) / 2 + out * Math.sin(round)));
      for (const heading of at ? [at.heading] : [between + Math.PI / 2, between - Math.PI / 2, between + 0.6, between - 2.5]) {
        // The buyer's paddle is on the right hand side and the seller's on the left, so both stay clear
        const [nx, nz] = [-Math.sin(heading) * ABREAST * this.size, Math.cos(heading) * ABREAST * this.size];
        const crowd = this.boats.some((_, j) => { if (j === buyer || j === seller) return false; const [ox, oz, oh] = this.table[j][this.ticks - 1]; return overlap(x + nx, z + nz, heading, ox, oz, oh, this.size, CLEAR) + overlap(x - nx, z - nz, heading, ox, oz, oh, this.size, CLEAR) > 0; });
        if (crowd && (found || k < 14)) continue;
        this.write(buyer, a.way);
        const [one, f] = this.best(buyer, this.ways(buyer, x + nx, z + nz, heading, seconds, [0], [0, 0.8, -0.8]), seller);
        if (!one || f >= least) continue;
        this.write(buyer, one);
        const [two, g] = this.best(seller, this.ways(seller, x - nx, z - nz, heading, seconds, [0, 0.5], [0, 0.8, -0.8]));
        if (two && f + g < least) { least = f + g; found = [one, two]; }
        if (least <= 0) break;
      }
    }
    if (!found) return;
    this.take(buyer, found[0], true);
    this.take(seller, found[1], true);
    // Idle boats that are in the way of these two go somewhere else
    if (least > 0) this.boats.forEach((o, i) => { if (!o.bound && this.fault(i, o.way, 0) > 0) this.yield(i); });
    a.beside = seller;
    b.beside = buyer;
  }

  part(buyer: number, seller: number) {
    for (const i of [buyer, seller]) { Object.assign(this.boats[i], { beside: -1, bound: false }); this.wander(i, 0.92); }
  }

  scatter() { for (const b of this.boats) Object.assign(b, { bound: false, beside: -1, next: this.now + 1.6 * this.rand() }); }

  /** Into line: each boat to its own place. They all choose a way, and those that would touch choose again. */
  line(places: [number, number][], seconds: number) {
    if (seconds === 0) { places.forEach(([x, z], i) => this.put(i, x, z, 0)); return; }
    const first = places.map(([x, z], i) => this.ways(i, x, z, 0, seconds, [0], [0]).next().value as Way);
    first.forEach((w, i) => Object.assign(this.boats[i], { way: w, bound: true, beside: -1 }));
    this.foresee();
    this.due = this.now + seconds;
    const waits = [0, 0.16, 0.32, 0.46].map((w) => w * seconds);
    for (let round = 0; round < 2; round++) {
      let wrong = 0;
      const swings = [0, 0, 0, 0].map(() => (this.rand() - 0.5) * (2 + round));
      places.forEach(([x, z], i) => {
        const b = this.boats[i];
        const now = this.fault(i, b.way, Infinity);
        if (now <= 0) return;
        const [way, bad] = this.best(i, this.ways(i, x, z, 0, seconds, waits, [0, ...swings]));
        if (way && bad < now) this.take(i, way, true);
        wrong += Math.min(bad, now);
      });
      if (wrong <= 0) break;
    }
  }

  /** While they are in line, a small move goes straight there */
  nudge(places: [number, number][]) {
    places.forEach(([x, z], i) => {
      const { way } = this.boats[i];
      if (way.start + way.long > this.now) Object.assign(way, { tx: x, tz: z });
      else this.put(i, x, z, 0);
    });
  }

  /** `near` is how closely idle boats keep to their own part of the river, from 0 to 1 */
  step(dt: number, near: number) {
    this.now += dt;
    this.mend();
    this.boats.forEach((b, i) => {
      if (!b.bound && this.now > b.next) this.wander(i, near);
      const [x, z, h] = on(b.way, this.now, here);
      const [gone, along] = [Math.exp(-dt * 2.2), Math.exp(-dt * 14)];
      b.px *= gone; b.pz *= gone;
      const [nx, nz] = [x + b.px, z + b.pz];
      // The push itself is taken up gently
      const [qx, qz] = [nx + (b.x - nx) * (Math.hypot(b.px, b.pz) > 1e-4 ? along : 0), nz + (b.z - nz) * (Math.hypot(b.px, b.pz) > 1e-4 ? along : 0)];
      const v = Math.hypot(qx - b.x, qz - b.z) / Math.max(dt, 1e-4);
      b.speed += (Math.min(v, 4) - b.speed) * Math.min(1, dt * 8);
      Object.assign(b, { x: qx, z: qz, heading: b.heading + Math.max(-4.5 * dt, Math.min(4.5 * dt, turnTo(b.heading, h))) });
    });
    for (let i = 0; i < this.boats.length; i++) for (let j = 0; j < i; j++) {
      const [a, b] = [this.boats[i], this.boats[j]];
      if (Math.abs(a.x - b.x) > 1.02 * this.size || Math.abs(a.z - b.z) > 1.02 * this.size) continue;
      const deep = overlap(a.x, a.z, a.heading, b.x, b.z, b.heading, this.size, 0.01);
      if (deep <= 0) continue;
      const far = Math.hypot(a.x - b.x, a.z - b.z) || 1;
      const push = (deep * this.size * Math.min(0.6, dt * 16)) / far;
      a.px += (a.x - b.x) * push; a.pz += (a.z - b.z) * push;
      b.px -= (a.x - b.x) * push; b.pz -= (a.z - b.z) * push;
    }
  }

  nearest(x: number, z: number, within: number): number {
    let [best, found] = [within, -1];
    this.boats.forEach((b, i) => {
      const [dx, dz] = [x - b.x, z - b.z];
      const c = Math.cos(b.heading), s = Math.sin(b.heading);
      const d = Math.hypot(Math.max(0, Math.abs(c * dx + s * dz) - 0.36), -s * dx + c * dz);
      if (d < best) [best, found] = [d, i];
    });
    return found;
  }
}
const here: Pose = [0, 0, 0];
