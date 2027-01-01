import * as THREE from 'three';
import type { Neck } from '@/lib/logic/beast';
import { smooth } from '@/components/shared/room/stage';

/** Height of the soil in the basin */
export const SOIL = 0.66;
/** How high a neck on the ground reaches: a head, and then necks with one, two or three more on top of one another */
const REACH = [0.95, 2.35, 3.15, 3.7];

/** One neck as it is drawn, with what is at its top. It lasts as long as the neck does. */
export interface Limb {
  id: number;
  parent: Limb | null;
  kids: Limb[];
  heads: number;
  tall: number;
  /** Four numbers of its own, 0 to 1 */
  seed: [number, number, number, number];
  kind: number;
  /** Which neck on the ground it was copied from, long ago */
  family: number;
  /** Its place among its neighbours */
  x: number;
  y: number;
  /** Unrolled so far, 0 to 1 */
  grow: number;
  wait: number;
  /** The flower at its top, 0 when it is a joint */
  bud: number;
  thick: number;
  high: number;
  /** Sulking, 0 to 1 */
  sulk: number;
  /** Singled out by the pointer */
  keen: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  start: THREE.Vector3;
  end: THREE.Vector3;
  /** Where its top is now, which is not `to` while it unrolls */
  tip: THREE.Vector3;
  way: THREE.Vector3;
  face: THREE.Vector3;
}

const V = () => new THREE.Vector3();
const fract = (x: number) => x - Math.floor(x);
/** Numbers of its own, the same every time for the same name */
const own = (id: number, k: number) => fract(Math.sin(id * 12.9898 + k * 78.233) * 43758.5453);

/** Keeps every neck of the hydra in its place, and moves them without jumps when the hydra changes */
export class Body {
  limbs: Limb[] = [];
  /** Size of a flower */
  flower = 0.5;
  /** Half the width, and the height, of the whole beast */
  wide = 1.5;
  high = 3;
  /** What they look at */
  readonly look = new THREE.Vector3(0, 2, 12);
  /** The name of its root. Names are counted from here, so that the same hydra always grows into the same shape. */
  root = 0;
  /** The last head bows before it falls */
  bow = 0;
  private known = new Map<number, Limb>();
  private top: Limb[] = [];
  private readonly a = V();
  private readonly b = V();
  private readonly c = V();
  private readonly side = V();
  private readonly up = V();

  constructor(private readonly broad: number) {}

  /** Where a head is, by the name of its neck */
  limb(id: number): Limb | undefined { return this.known.get(id); }

  /** The necks have changed. Those that are new unroll, unless `grown` is set. */
  follow(necks: readonly Neck[], grown: boolean, sulk: boolean) {
    const before = this.known;
    const now = new Map<number, Limb>();
    const lastKid = new Map<number, Limb>();
    this.top = [];
    this.limbs = necks.map((n) => {
      const parent = n.parent < 0 ? null : now.get(n.parent)!;
      let l = before.get(n.id);
      const older = lastKid.get(n.parent);
      if (!l) {
        const seed: Limb['seed'] = [1, 2, 3, 4].map((k) => own(n.id - this.root, k)) as Limb['seed'];
        // A copy starts beside the neck that it copies. The first ones stand in a ring.
        const copied = older && !before.has(older.id) ? undefined : older;
        const count = this.top.length + 1;
        const a = copied ? seed[0] * 6.28 : parent ? seed[0] * 6.28 : count * 2.4 + 0.6;
        const r = copied ? 0.1 : parent ? 0.25 : 0.55 * Math.sqrt(count);
        l = {
          id: n.id, parent, kids: [], heads: n.heads, tall: n.tall, seed, kind: Math.floor(seed[1] * 2.999),
          family: copied && !parent ? copied.family : parent ? parent.family : count - 1,
          x: (copied?.x ?? 0) + Math.cos(a) * r, y: (copied?.y ?? 0) + Math.sin(a) * r,
          grow: grown ? 1 : 0, wait: grown ? 0 : seed[2] * 0.12, bud: grown ? 1 : 0, thick: 0, high: REACH[Math.min(3, n.tall)], sulk: 0, keen: 0,
          from: V(), to: V(), start: V(), end: V(), tip: V(), way: V().set(0, 1, 0), face: V().set(0, 0, 1),
        };
      } else if (sulk && l.heads > n.heads) l.sulk = 1;
      if (l.tall !== 0 && n.tall === 0) l.bud = grown ? 1 : 0;
      Object.assign(l, { parent, heads: n.heads, tall: n.tall, kids: [] });
      lastKid.set(n.parent, l);
      now.set(n.id, l);
      (parent ? parent.kids : this.top).push(l);
      return l;
    });
    this.known = now;
    // A whole new hydra has its places worked out before it grows, and so they are the same at any speed
    if (!necks.some((n) => before.has(n.id))) {
      this.flower = 0.5;
      for (let i = 0; i < 260; i++) this.arrange(0.04);
    }
  }

  /** The size of the flowers, and the place of each neck among its neighbours */
  private arrange(dt: number) {
    const total = this.top.reduce((n, l) => n + l.heads, 0);
    const size = Math.min(0.50, Math.max(0.215, 0.5 * (9 / Math.max(1, total)) ** 0.19));
    this.flower += (size - this.flower) * (1 - Math.exp(-dt * 1.6));
    this.settle(this.top, 1.62, dt);
    for (const l of this.limbs) if (l.kids.length > 1) this.settle(l.kids, 1.5, dt);
  }

  /** Neighbours press each other apart, and all are drawn back to the middle */
  private settle(list: Limb[], round: number, dt: number) {
    const ground = list === this.top;
    const room = (l: Limb) => this.flower * round * Math.sqrt(l.heads);
    const push = Math.min(0.5, dt * 14);
    const pull = Math.min(0.2, dt * 0.9);
    for (const l of list) {
      const d = Math.hypot(l.x, l.y) + 1e-4;
      // On the ground low heads go to the edge, and tall necks to the middle
      const out = ground ? (l.tall === 0 ? 0.25 : 0.9 + 0.25 * l.tall) : 1;
      l.x -= l.x * pull * out;
      l.y -= l.y * pull * out;
      if (list.length === 1) continue;
      l.x += (l.seed[0] - 0.5) * 0.002 / d;
    }
    for (let i = 0; i < list.length; i++) {
      const p = list[i], rp = room(p);
      for (let j = i + 1; j < list.length; j++) {
        const q = list[j];
        const gap = (rp + room(q)) * 0.5;
        const dx = q.x - p.x, dy = q.y - p.y;
        if (Math.abs(dx) > gap || Math.abs(dy) > gap) continue;
        const d = Math.hypot(dx, dy) + 1e-5;
        if (d > gap) continue;
        const f = ((gap - d) / d) * push;
        const share = q.heads / (p.heads + q.heads);
        p.x -= dx * f * share; p.y -= dy * f * share;
        q.x += dx * f * (1 - share); q.y += dy * f * (1 - share);
      }
    }
  }

  /** One step in time. With `dt` infinite, everything is at rest in its place. */
  step(dt: number, clock: number, rush: number) {
    const still = !Number.isFinite(dt);
    if (still) { for (let i = 0; i < 260; i++) this.move(0.04, clock, 0); return; }
    this.move(dt, clock, rush);
  }

  private move(dt: number, clock: number, rush: number) {
    const ease = (rate: number) => 1 - Math.exp(-dt * rate);
    const total = this.top.reduce((n, l) => n + l.heads, 0);
    this.arrange(dt);
    const tallest = this.top.reduce((n, l) => Math.max(n, l.high), 0);
    const reach = this.top.reduce((n, l) => Math.max(n, Math.hypot(l.x, l.y)), 0.6);
    const swell = 1 + 0.36 * smooth((total - 12) / 90);
    const family = new Map<number, [number, number, number]>();
    for (const l of this.top) {
      const f = family.get(l.family) ?? [0, 0, 0];
      family.set(l.family, [f[0] + l.x, f[1] + l.y, f[2] + 1]);
    }
    const { a, b, c, side, up, flower } = this;
    let wide = 1, high = 1;
    for (const l of this.limbs) {
      const p = l.parent;
      // ---- size and growth
      if (l.wait > 0) l.wait -= dt;
      else if (!p || p.grow > 0.72) l.grow = Math.min(1, l.grow + dt * (1.0 + 4 * rush) * (l.tall ? 0.85 : 1.1));
      if (!l.tall && l.grow > 0.8) l.bud = Math.min(1, l.bud + dt * (1.5 + 3 * rush));
      l.sulk = Math.max(0, l.sulk - dt * 0.55);
      const thick = flower * (l.tall ? 0.165 * l.heads ** 0.47 * (1 + 0.1 * l.tall) : 0.125);
      l.thick = l.thick ? l.thick + (thick - l.thick) * ease(2) : thick;
      l.high += (REACH[Math.min(3, l.tall)] - l.high) * ease(1.5 + 2 * rush);
      const [s0, s1, s2, s3] = l.seed;
      const sway = Math.sin(clock * (0.5 + 0.5 * s0) + s1 * 6.3), nod = Math.sin(clock * (0.7 + 0.5 * s2) + s3 * 6.3);

      // ---- where it starts and ends
      if (!p) {
        const r = Math.hypot(l.x, l.y);
        const f = family.get(l.family)!;
        const [fx, fy] = [f[0] / f[2], f[1] / f[2]], fr = Math.hypot(fx, fy) + 1e-3;
        const ring = Math.min(0.95, fr * 0.5);
        // Necks that were copied from one another stay together at their foot, like the strands of a rope
        l.from.set((fx / fr) * ring + (l.x - fx) * 0.15, SOIL - 0.1, (fy / fr) * ring * 0.8 + (l.y - fy) * 0.12);
        const rim = Math.hypot(l.from.x, l.from.z);
        if (rim > 1.15) { l.from.x *= 1.15 / rim; l.from.z *= 1.15 / rim; }
        const dome = 1 - 0.42 * (r / reach) ** 2 * smooth((total - 6) / 30);
        // In a crowd they stand at many heights, so that the crown is deep and not a flat table
        const uneven = 0.5 * smooth((total - 20) / 80) * (l.tall ? 1 : 0.4);
        const y = SOIL + l.high * swell * dome * (0.93 + 0.14 * s1 + uneven * (s1 - 0.72)) - l.y * 0.24 * Math.min(1, l.high / 2);
        l.to.set(l.x * this.broad, Math.max(0.42 + 0.5 * s2, y), l.y * 0.62 + 0.25);
        l.to.x += sway * 0.035 * l.high; l.to.z += nod * 0.03 * l.high;
        const lean = l.tall ? 0.35 : 0.9;
        const own_ = l.tall ? 0.2 : 1; // the tall ones of a family set out together, as one great limb
        const [gx, gz] = [fx * this.broad + (l.to.x - fx * this.broad) * own_, fy * 0.62 + (l.to.z - fy * 0.62) * own_];
        l.start.set((gx - l.from.x) * 0.34 + l.from.x * lean * 0.7, 1, (gz - l.from.z) * 0.3 + l.from.z * lean * 0.5).normalize();
      } else {
        // Branches spread over a disc that faces up, out and a little towards us
        a.copy(p.way).multiplyScalar(0.9).add(b.set(p.tip.x * 0.10, 0.55, 0.42)).normalize();
        side.set(1, 0, 0).addScaledVector(a, -a.x).normalize();
        up.crossVectors(a, side);
        const long = flower * (l.tall ? 1.7 + 0.5 * l.tall : 1.25 + 0.55 * s0) * (0.35 + 0.65 * p.grow);
        l.from.copy(p.tip);
        const spread = 1.16 * (0.3 + 0.7 * p.grow);
        l.to.copy(p.tip).addScaledVector(a, long - 0.35 * Math.hypot(l.x, l.y)).addScaledVector(side, l.x * spread).addScaledVector(up, -l.y * spread);
        l.to.x += sway * 0.07 * flower; l.to.y += nod * 0.05 * flower;
        l.start.copy(p.way).multiplyScalar(0.8).add(b.subVectors(l.to, p.tip).normalize().multiplyScalar(0.7)).normalize();
      }
      const droop = l.tall ? 0 : Math.max(l.sulk * 0.5, this.bow);
      const long = l.from.distanceTo(l.to);
      if (droop) l.to.y -= droop * Math.min(long, 1.4) * 0.45;

      // ---- which way its top points, and its face
      c.subVectors(this.look, l.to).normalize();
      const wander = 0.34 * (s2 < 0.2 ? 2.4 : 1);
      a.set(Math.sin(clock * 0.21 + s0 * 40), 0.6 * Math.sin(clock * 0.27 + s1 * 40), 0).multiplyScalar(wander);
      c.add(a).normalize();
      if (droop) c.lerp(b.set(c.x * 0.5 + (s0 - 0.5), -1.1, 0.45), droop).normalize();
      a.subVectors(l.to, l.from).normalize();
      if (l.tall) l.end.copy(a).add(b.set(l.to.x * 0.10, 0.55, 0.25)).normalize();
      else l.end.copy(a).multiplyScalar(0.62).addScaledVector(c, 0.95).normalize();
      b.copy(c).multiplyScalar(0.85).addScaledVector(l.end, 0.35).addScaledVector(a, 0.08).normalize();
      l.face.lerp(b, ease(l.sulk > 0.1 ? 6 : 3)).normalize();
      this.unroll(l);
      if (!l.tall) { wide = Math.max(wide, Math.abs(l.tip.x) + flower); high = Math.max(high, l.tip.y + flower); }
    }
    this.wide += (wide - this.wide) * ease(1.2);
    this.high += (Math.max(high, tallest * swell * 0.96 + 1.1) - this.high) * ease(1.6);
  }

  /** The end of a neck that is still rolled up like the frond of a fern. The same sums are in NECK_VERTEX. */
  private unroll(l: Limb) {
    if (l.grow >= 0.999) { l.tip.copy(l.to); l.way.copy(l.end); return; }
    const { a, b, c } = this;
    const g = l.grow, h = 1e-2;
    this.along(l, g, a);
    this.along(l, Math.min(1, g + h), b);
    this.along(l, Math.max(0, g - h), c);
    b.sub(c).normalize(); // the way it goes there
    bend(l.from, l.to, c);
    c.addScaledVector(b, -c.dot(b)).normalize();
    const long = l.from.distanceTo(l.to) * 1.1;
    const turns = CURL * (1 - g) + 0.01;
    const r = ((1 - g) * long * (0.3 + 0.7 * g)) / (turns * 0.62); // a small bud unrolls into a long neck
    const s = r * 0.25;
    l.tip.copy(a).addScaledVector(c, r - s * Math.cos(turns)).addScaledVector(b, s * Math.sin(turns));
    l.way.copy(c).multiplyScalar(Math.sin(turns)).addScaledVector(b, Math.cos(turns)).normalize();
  }

  private along(l: Limb, s: number, out: THREE.Vector3) {
    const long = l.from.distanceTo(l.to) * 1.1;
    const s2 = s * s, s3 = s2 * s;
    out.copy(l.from).multiplyScalar(2 * s3 - 3 * s2 + 1).addScaledVector(l.start, long * (s3 - 2 * s2 + s)).addScaledVector(l.to, 3 * s2 - 2 * s3).addScaledVector(l.end, long * (s3 - s2));
    // A slow coil, and none at either end
    const w = Math.sin(Math.PI * s) ** 2 * long * 0.05 * (l.parent ? 0.5 : 1);
    const at = s * 7 + l.seed[3] * 2.5 + l.family * 1.7;
    out.x += w * Math.sin(at);
    out.z += w * Math.cos(at);
  }
}

/** How far a frond is rolled up, in radians */
export const CURL = 9.5;

/** A direction across the neck that changes smoothly with it, towards which it rolls up */
function bend(from: THREE.Vector3, to: THREE.Vector3, out: THREE.Vector3) {
  const [x, y, z] = [to.x - from.x, to.y - from.y, to.z - from.z];
  // Across both the neck and the line of sight, so that the roll is seen from the side
  return out.set(y + 1e-3, -x, z * 0.15).normalize();
}
