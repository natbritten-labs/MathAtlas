import * as THREE from 'three';

/** The two wires near the camera, as the picture needs them */
export interface Hanging {
  /** Half the distance between two poles */
  half: number;
  /** Heights of the two wires in the middle of a span, and how far they sag */
  height: [number, number];
  sag: number;
}

/** Width of a bird’s body, as a share of its size */
const GIRTH = 0.2;
/** Room for birds, standing and flying */
const MOST = 96;

/** How far above its lowest point a hanging wire is: a true catenary, for a given half-span and sag */
export function catenary(half: number, sag: number): (x: number) => number {
  let a = (half * half) / (2 * sag);
  for (let i = 0; i < 20; i++) {
    const [c, s] = [Math.cosh(half / a), Math.sinh(half / a)];
    a -= (a * (c - 1) - sag) / (c - 1 - (half / a) * s);
  }
  return (x) => a * (Math.cosh(x / a) - 1);
}

interface Flight { t: number; takes: number; from: THREE.Vector3; rise: THREE.Vector3; fall: THREE.Vector3; to: THREE.Vector3 | null }
export interface Percher {
  wire: 0 | 1;
  /** Its place along the wire */
  x: number;
  seed: number;
  face: number;
  flight: Flight | null;
  at: THREE.Vector3;
  /** How high it has hopped, and how far it leans */
  hop: number;
  lean: number;
  /** Seconds since it came down */
  down: number;
  leaving: boolean;
}

const hash = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** A habit that comes round now and then: 0 mostly, and up to 1 in a share of its turns */
const habit = (time: number, seed: number, every: number, lasts: number, share: number) => {
  const turn = Math.floor(time / every + seed * 7);
  const t = (time / every + seed * 7 - turn) * every;
  return hash(seed * 91, turn) < share ? ease(t / 0.35) * (1 - ease((t - lasts) / 0.35)) : 0;
};

/** The birds near the camera. They stand exactly where they are told, along a wire that hangs. */
export class Near {
  birds: [Percher[], Percher[]] = [[], []];
  size = 0.33;
  /** How fast the places on each wire are moving, from 0 to 1 */
  stir: [number, number] = [0, 0];
  readonly place = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  readonly pose = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  readonly life = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  readonly airPlace = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  readonly airWay = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  readonly airBeat = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2).setUsage(THREE.DynamicDrawUsage);
  standing = 0;
  flying = 0;
  private hanging: Hanging = { half: 2.5, height: [0, 0], sag: 0.1 };
  private curve = catenary(2.5, 0.1);
  private going: Percher[] = [];
  private born = 0;

  constructor(private random: () => number) {}

  hang(h: Hanging) { this.hanging = h; this.curve = catenary(h.half, h.sag); }

  /** Height of a wire. The poles stand at odd multiples of half a span. */
  wireAt(x: number, wire: 0 | 1): number {
    const { half, height } = this.hanging;
    return height[wire] + this.curve(x - 2 * half * Math.round(x / (2 * half)));
  }

  private afar() {
    const side = this.random() < 0.5 ? -1 : 1;
    return new THREE.Vector3(side * (this.hanging.half * 1.25 + this.random()), this.hanging.height[0] + 0.5 + 1.6 * this.random(), -3.5 * this.random() + 0.8);
  }

  private fly(b: Percher, from: THREE.Vector3, to: THREE.Vector3 | null, wait: number) {
    const side = this.random() < 0.5 ? -1 : 1;
    const high = 0.55 + 0.55 * this.random();
    const rise = from.clone().add(new THREE.Vector3(side * (0.5 + 0.7 * this.random()), high, 0.1 - 0.9 * this.random()));
    const end = to ?? new THREE.Vector3(b.x, this.wireAt(b.x, b.wire), 0);
    const fall = end.clone().add(new THREE.Vector3(-side * (0.4 + 0.7 * this.random()), to ? 0.1 : high * 0.85, 0.15 - 0.7 * this.random()));
    b.flight = { t: -wait, takes: 2.0 + 0.9 * this.random(), from, rise, fall, to };
  }

  /** Sends the birds of one wire up, to come down at new places */
  settle(wire: 0 | 1, places: readonly number[], still: boolean, spread = 0.7) {
    const old = this.birds[wire];
    this.birds[wire] = places.map((x, i) => {
      const b: Percher = old[i] ?? { wire, x, seed: hash(++this.born, 3.3), face: 0, flight: null, at: this.afar(), hop: 0, lean: 0, down: 9, leaving: false };
      b.x = x;
      // More than half look towards us. None looks straight along the wire.
      b.face = (this.random() < 0.62 ? 1 : -1) * Math.PI / 2 + (this.random() - 0.5) * 1.35;
      if (still) b.flight = null; else this.fly(b, b.at.clone(), null, this.random() * spread);
      return b;
    });
    for (const b of old.slice(places.length)) {
      b.leaving = true;
      if (still) continue;
      this.fly(b, b.at.clone(), this.afar(), this.random() * spread * 0.5);
      this.going.push(b);
    }
  }

  /** Moves the birds of one wire along it, each to its own new place */
  slide(wire: 0 | 1, places: readonly number[]) { this.birds[wire].forEach((b, i) => { b.x = places[i]; }); }

  private stand(b: Percher, time: number, calm: boolean) {
    const k = this.standing * 4;
    const t = calm ? b.seed * 400 : time + b.seed * 50;
    const s = b.seed;
    // The head turns in jerks, as birds’ heads do
    const beat = t / (0.9 + s) + s * 9;
    const [turn, part] = [Math.floor(beat), beat - Math.floor(beat)];
    const look = (n: number) => (hash(s * 53, n) - 0.5) * 2.1;
    let yaw = look(turn) + (look(turn + 1) - look(turn)) * ease((part - 0.82) / 0.18);
    let nod = (hash(s * 29, turn) - 0.6) * 0.3;
    const preen = habit(t, s, 8.5, 2.8, 0.42);
    const back = hash(s, 5) < 0.5 ? -1 : 1;
    yaw += (back * 1.55 - yaw) * preen;
    nod += (-0.34 + 0.12 * Math.sin(t * 17) - nod) * preen;
    // Two that are pressed together turn their heads apart
    const crowd = Math.min(1, Math.abs(b.lean) * 7);
    yaw += (Math.sign(b.lean || 1) * (b.face > 0 ? -1 : 1) * 0.9 - yaw) * crowd * 0.6 * (1 - preen);
    const stretch = habit(t + 5, s * 1.7, 13, 1.3, 0.18) * (hash(s, 8) < 0.5 ? -1 : 1);
    // Wings fold after landing, and open again in a hop
    const folding = Math.max(calm ? 0 : 1 - ease(b.down / 0.45), ease(b.hop));
    const flick = habit(t, s * 2.3, 3.1, 0.12, 0.45) * 0.34 + 0.05 * Math.sin(t * 1.3);
    const shuffle = this.stir[b.wire] * Math.abs(Math.sin(t * 9)) * 0.018;
    (this.place.array as Float32Array).set([b.at.x, b.at.y + shuffle * this.size, b.at.z, this.size], k);
    (this.pose.array as Float32Array).set([b.face + 0.05 * Math.sin(t * 0.7), yaw, nod, b.lean], k);
    (this.life.array as Float32Array).set([folding > 0.02 ? 1 + folding : stretch, flick, 0.5 + 0.5 * Math.sin(t * 2.6) + preen, s], k);
    this.standing++;
  }

  private soar(b: Percher, time: number, way: THREE.Vector3, bank: number, hard: number) {
    const k = this.flying * 4;
    (this.airPlace.array as Float32Array).set([b.at.x, b.at.y, b.at.z, this.size], k);
    (this.airWay.array as Float32Array).set([way.x, way.y, way.z, bank], k);
    (this.airBeat.array as Float32Array).set([time * (38 + 6 * b.seed) + b.seed * 60, hard], this.flying * 2);
    this.flying++;
  }

  step(dt: number, time: number, calm: boolean) {
    this.standing = this.flying = 0;
    const width = GIRTH * this.size;
    for (const wire of [0, 1] as const) {
      const line = [...this.birds[wire]].sort((a, b) => a.x - b.x);
      line.forEach((b, i) => {
        if (b.flight) return;
        // Too near for a body’s width: they lean apart, but their feet stay where the numbers put them
        const [before, after] = [line[i - 1], line[i + 1]].map((o) => (o && !o.flight ? Math.max(0, 1 - Math.abs(o.x - b.x) / width) : 0));
        const lean = 0.26 * (before - after);
        const over = this.stir[wire] * Math.max(0, ...[line[i - 1], line[i + 1]].map((o) => (o && !o.flight && o.seed < b.seed ? 1.6 - Math.abs(o.x - b.x) / width : 0)));
        const f = calm ? 1 : Math.min(1, dt * 9);
        b.lean += (lean - b.lean) * f;
        b.hop += ((wire === 1 || this.loose ? Math.min(1, over) : 0) - b.hop) * f;
      });
    }
    for (const b of [...this.birds[0], ...this.birds[1], ...this.going]) {
      const f = b.flight;
      // A pair stands a hair’s breadth before and behind the wire’s middle, so that feathers do not cut through each other
      const foot = new THREE.Vector3(b.x, this.wireAt(b.x, b.wire) + b.hop * this.size * 0.34, (hash(b.seed, 2) - 0.5) * 0.05 * this.size);
      if (f) f.t += dt;
      if (!f || f.t >= f.takes) {
        b.down = f ? 0 : b.down + dt;
        b.flight = null;
        if (b.leaving) continue;
        b.at.copy(foot);
        this.stand(b, time, calm);
        continue;
      }
      if (f.t < 0) { if (Math.abs(b.at.x) < this.hanging.half * 1.1 && !b.leaving) this.stand(b, time, calm); continue; }
      const end = f.to ?? foot;
      const path = (v: number) => {
        const u = Math.min(1, Math.max(0, v));
        const [a, e] = [1 - u, u];
        return new THREE.Vector3().addScaledVector(f.from, a * a * a).addScaledVector(f.rise, 3 * a * a * e).addScaledVector(f.fall, 3 * a * e * e).addScaledVector(end, e * e * e);
      };
      const u = f.t / f.takes;
      b.at.copy(path(u));
      const [p0, p1] = [path(u - 0.03), path(u + 0.03)];
      const way = p1.clone().sub(p0);
      const turning = p0.add(p1).addScaledVector(b.at, -2);
      const speed = way.length() + 1e-5;
      way.divideScalar(speed);
      const bank = Math.max(-1, Math.min(1, ((-way.z * turning.x + way.x * turning.z) / speed) * 9));
      // It brakes upright, with its wings working hard
      way.y += 0.9 * ease((u - 0.78) / 0.2);
      const ends = 1 - ease(Math.min(u, 1 - u) / 0.22);
      this.soar(b, time, way.normalize(), bank, Math.max(ends, ease(Math.sin(time * 1.9 + b.seed * 40) * 1.5)));
    }
    this.going = this.going.filter((b) => b.flight);
    for (const a of [this.place, this.pose, this.life, this.airPlace, this.airWay, this.airBeat]) a.needsUpdate = true;
  }

  /** Whether the upper birds may pass each other too */
  loose = false;

  /** The closest pair in the middle of a wire, as a share of the gap that is usual there */
  closest(wire: 0 | 1): number {
    const x = this.birds[wire].map((b) => b.x).sort((a, b) => a - b);
    let least = Infinity;
    for (let i = 0; i + 1 < x.length; i++) {
      const mid = (x[i] + x[i + 1]) / 2;
      if (Math.abs(mid) < 1.6) least = Math.min(least, ((x[i + 1] - x[i]) * x.length * Math.sqrt(4 - mid * mid)) / (2 * Math.PI));
    }
    return least;
  }
}
