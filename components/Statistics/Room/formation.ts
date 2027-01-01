import * as THREE from 'three';
import { smooth } from '@/components/shared/room/stage';
import { middleOf, type Estimate } from '@/lib/statistics/flamingos';

/** Where the living histogram hangs over the lake, in metres */
export interface Frame {
  /** The middle of its base line */
  base: THREE.Vector3;
  right: THREE.Vector3;
  /** Away from the viewer, which is up the screen */
  up: THREE.Vector3;
  wide: number;
  high: number;
}

export interface Scale { lo: number; hi: number; truth: number }

export interface Bird {
  estimate: Estimate;
  /** Columns of the histogram are counted from the one that stands on the true count */
  column: number;
  /** The width of a column, in birds on the lake */
  bin: number;
  row: number;
  from: THREE.Vector3;
  /** Seconds since it left the water, and how long it takes */
  age: number;
  takes: number;
  /** Seconds since it left the formation for good, or −1 */
  gone: number;
  own: number;
  at: THREE.Vector3;
  size: number;
}

const [P, Q, A, B, T] = Array.from({ length: 5 }, () => new THREE.Vector3());

/** How far apart two birds are that fly one behind the other, when the tallest column has `top` birds */
export const stepOf = (column: number, top: number, frame: Frame) => Math.min(Math.max(column * 1.6, frame.high * 0.055), (frame.high * 0.93) / (top + 0.9));

/** Birds in the air: each flies from one of its squares to the place of its estimate, and holds it there */
export class Formation {
  birds: Bird[] = [];
  /** 0 when the birds hold their places, 1 when they have all flown on */
  away = 0;

  constructor(private readonly scale: Scale, private readonly most: number) {}

  staying() { return this.birds.filter((b) => b.gone < 0); }

  add(estimate: Estimate, bin: number, own: number, landed: boolean) {
    const stay = this.staying();
    if (stay.length >= this.most) this.leave(stay[0]);
    const column = Math.round((estimate.total - this.scale.truth) / bin);
    const [x, z] = middleOf(estimate.squares[Math.floor(own * estimate.squares.length)]);
    const bird: Bird = {
      estimate, column, bin, own, row: stay.filter((b) => b.column === column && b.gone < 0).length,
      from: new THREE.Vector3(x, 0.6, z), age: landed ? 99 : 0, takes: 2.7 + 0.9 * own, gone: -1, at: new THREE.Vector3(x, 0.6, z), size: 1.4,
    };
    this.birds.push(bird);
    return bird;
  }

  private leave(b: Bird) { b.gone = 0; }

  /** Everyone flies on */
  clear(now: boolean) { if (now) this.birds = []; else for (const b of this.birds) if (b.gone < 0) this.leave(b); }

  /** Across the frame, −0.5 to 0.5, for a number of birds on the lake */
  across(total: number) { return (total - this.scale.lo) / (this.scale.hi - this.scale.lo) - 0.5; }

  /** Move everyone, and write down how they are to be drawn. Returns the number drawn. */
  step(dt: number, clock: number, frame: Frame, calm: boolean, place: Float32Array, turn: Float32Array, mark: Float32Array, picked: Bird | null, narrowest: number): number {
    const stay = this.staying();
    const tall = new Map<number, number>();
    for (const b of stay) {
      const row = tall.get(b.column) ?? 0;
      tall.set(b.column, row + 1);
      b.row += (row - b.row) * (calm ? 1 : Math.min(1, dt * 2.5));
    }
    const top = Math.max(...tall.values());
    const north = Math.atan2(frame.up.z, frame.up.x);
    this.birds = this.birds.filter((b) => b.gone < 5);
    let n = 0;
    for (const b of this.birds) {
      if (!calm) { b.age += dt; if (b.gone >= 0) b.gone += dt; }
      const column = (b.bin / (this.scale.hi - this.scale.lo)) * frame.wide;
      const step = stepOf(column, top, frame);
      const [own2, own3, own4] = [(b.own * 7.3) % 1, (b.own * 13.7) % 1, (b.own * 29.3) % 1];
      // Neighbours overlap like roof tiles, and those that are nearer look larger
      const depth = ((b.row + 0.5) * step) / frame.high;
      const size = Math.max(narrowest, Math.max(column * 0.98, Math.min(step * 0.95, column * 2))) * (0.90 + 0.20 * own2) * (1.12 - 0.26 * depth);
      const wave = calm ? 0 : clock;
      const drift = 0.05 * size * Math.sin(wave * 0.9 + b.own * 40);
      // Within its column each keeps to one side of the bird in front
      const side = (0.20 * Math.cos(Math.PI * b.row) + 0.16 * (own3 - 0.5)) * column;
      const limit = frame.wide * 0.515;
      const x = Math.max(-limit, Math.min(limit, this.across(this.scale.truth + b.column * b.bin) * frame.wide)) + side + drift;
      const y = (b.row + 0.62 + 0.5 * (b.column & 1) + 0.34 * (own4 - 0.5)) * step + 0.05 * size * Math.sin(wave * 0.7 + b.row * 0.5 + b.column * 0.4);
      P.copy(frame.base).addScaledVector(frame.right, x).addScaledVector(frame.up, y);
      P.y += size * 0.5 * own2;
      let heading = north + 0.62 * (own4 - 0.5) + 0.04 * Math.sin(wave * 0.6 + b.own * 60);
      // Nose up a little, which turns their backs to the viewer
      const nose = 0.16 + 0.44 * own3;
      let climb = nose;
      let bank = 1.10 * (own2 - 0.5) + 0.07 * Math.sin(wave * 0.8 + b.own * 30);
      let grown = size;
      const t = Math.min(1, Math.max(0, b.age / b.takes));
      if (t < 1) {
        // Out of the shallows, round behind the formation, and up into place
        const e = t * t * (3 - 2 * t) * 0.35 + t * 0.65;
        const reach = P.distanceTo(b.from);
        A.copy(b.from).addScaledVector(frame.up, reach * 0.10).addScaledVector(frame.right, (b.own - 0.5) * reach * 0.5);
        A.y += frame.base.y * 0.5;
        B.copy(P).addScaledVector(frame.up, -0.42 * reach - 14);
        const u = 1 - e;
        Q.set(0, 0, 0).addScaledVector(b.from, u * u * u).addScaledVector(A, 3 * u * u * e).addScaledVector(B, 3 * u * e * e).addScaledVector(P, e * e * e);
        T.set(0, 0, 0).addScaledVector(b.from, -u * u).addScaledVector(A, u * u - 2 * u * e).addScaledVector(B, 2 * u * e - e * e).addScaledVector(P, e * e);
        grown = 1.4 + (size - 1.4) * smooth(e * 1.15);
        if (b.age < 0) grown = 0;
        const course = Math.atan2(T.z, T.x);
        const miss = Math.atan2(Math.sin(course - north), Math.cos(course - north));
        const settle = smooth((e - 0.82) / 0.18);
        heading = north + miss * (1 - settle);
        climb = Math.min(0.5, Math.max(-0.2, Math.atan2(T.y, Math.hypot(T.x, T.z)))) * (1 - settle) + nose * settle;
        bank = -0.35 * Math.sin(miss) * (1 - settle) + bank * settle;
        P.copy(Q);
      }
      // Leaving: on ahead, out of the picture
      const late = b.gone >= 0 ? b.gone : 0;
      const off = Math.max(0, this.away * 1.6 - b.own * 0.6);
      const far = 0.5 * late * late * frame.high * 0.22 + off * off * frame.high * 1.9;
      P.addScaledVector(frame.up, far);
      b.at.copy(P);
      b.size = grown;
      const beat = calm ? 6.283 * b.own : clock * (t < 1 || far > 0 ? 9.5 : 6.4 + 1.2 * b.own) + b.own * 50;
      place.set([P.x, P.y, P.z, grown], n * 4);
      turn.set([heading, climb, bank, beat], n * 4);
      // A few strong beats, then a glide
      const glide = smooth((Math.sin((calm ? 0 : clock * 0.45) + b.own * 90) - 0.25) * 2);
      mark.set([b.own, b === picked ? 1 : 0, t < 1 ? 1 : 1 - 0.85 * glide], n * 3);
      n++;
    }
    return n;
  }
}
