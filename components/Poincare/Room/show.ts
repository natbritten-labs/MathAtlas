import * as THREE from 'three';
import { smooth } from '@/components/shared/room/stage';
import { POINTS, type Firing, type Track } from '@/lib/poincare/workshop';

/** Most pieces that can be drawn at once, and marks inside each */
export const MOST = 8;

/** One piece as it is drawn: a surface of revolution about `axis`, in units where a round piece of this volume has radius 1 */
export interface Drawn {
  track: Track;
  /** q, q′, curvature, for each point along the axis */
  data: Float32Array;
  length: number;
  size: number;
  /** The size it really has by now */
  truly: number;
  at: THREE.Vector3;
  roundness: number;
  /** 1 hot, 0 cold */
  glow: number;
  tint: THREE.Color;
  /** Where it stands by size among the finished pieces, −1 before that */
  rank: number;
}

const hex = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
/** What a ball of each glass lets through: the largest first */
const GLASS = [hex(0.95, 0.42, 0.1), hex(0.06, 0.25, 0.98), hex(0.05, 0.62, 0.4), hex(0.44, 0.09, 0.72), hex(0.96, 0.5, 0.06), hex(0.9, 0.08, 0.16), hex(0.12, 0.55, 0.8), hex(0.7, 0.75, 0.2)];
const PART = 4.6;
const COOL = 2.2;
/** How far the largest cools: it is still glowing at the heart at the end */
const KEEP = 0.52;
/** How far each end springs back from a cut */
const SPRING = 0.1;

export interface Frame { centre: THREE.Vector3; wide: number; high: number }

/** Turns a recorded flow into a performance: what is seen at each beat, counted in seconds from its start */
export function createShow(firing: Firing, tall: boolean, untilCut: number) {
  const { tracks, end } = firing;
  const root = tracks[0];
  const last = firing.cuts[firing.cuts.length - 1];
  const roundAt = root.times[Math.max(0, root.roundness.findIndex((r) => r > 0.95))] || end / 2;
  const turn = last ?? roundAt;
  const length = untilCut + 11;
  const timeAt = (beat: number) => (beat < untilCut ? (turn * Math.max(0, beat)) / untilCut : turn + (end - turn) * Math.min(1, (beat - untilCut) / 7));
  const beatAt = (t: number) => (t <= turn ? (untilCut * t) / turn : untilCut + (7 * (t - turn)) / (end - turn));

  // ---- sizes: every piece keeps the volume it is born with
  const born = (k: Track) => k.outlines[0];
  const sizes: number[] = [];
  const parent = (k: Track) => (k.piece.parent === null ? null : tracks[k.piece.parent]);
  for (const k of tracks) {
    const up = parent(k);
    sizes.push(up ? (sizes[up.piece.id] * born(k).size) / up.outlines[up.outlines.length - 1].size : born(k).size);
  }

  // ---- where the finished spheres rest, in the order they had along the glass
  const leaves: Track[] = [];
  const walk = (k: Track) => { if (k.piece.children) k.piece.children.forEach((id) => walk(tracks[id])); else leaves.push(k); };
  walk(root);
  const bySize = [...leaves].sort((a, b) => sizes[b.piece.id] - sizes[a.piece.id]);
  const rest = new Map<number, THREE.Vector3>();
  if (tall) {
    let y = 0;
    leaves.forEach((k, i) => {
      const r = sizes[k.piece.id];
      if (i) y += 0.64 * r + 0.08;
      // The large ones and the lowest keep to the left, clear of the ring
      const side = leaves.length === 1 ? -0.2 : (r > 0.6 || i === leaves.length - 1 ? -1 : 1) * Math.max(0.06, 1.02 - r);
      rest.set(k.piece.id, new THREE.Vector3(side, y, (0.5 - r) * 0.8));
      y += 0.64 * r + 0.08;
    });
    // The first along the glass is at the top
    const top = Math.max(...leaves.map((k) => rest.get(k.piece.id)!.y));
    const drop = Math.min(...leaves.map((k) => top - rest.get(k.piece.id)!.y - sizes[k.piece.id]));
    for (const v of rest.values()) v.y = top - v.y - drop + 0.12;
  } else {
    let x = 0;
    leaves.forEach((k, i) => {
      const r = sizes[k.piece.id];
      if (i) x += r;
      // Small ones come forward and may stand before the large
      const front = r < 0.45;
      rest.set(k.piece.id, new THREE.Vector3(x, r + (front ? 0.1 + 0.16 * (i % 2) : 0.07), front ? 0.85 - 0.5 * r : -0.25 - 0.25 * (i % 2)));
      x += r + (front ? 0.12 : 0.2);
    });
    const [a, b] = [leaves[0], leaves[leaves.length - 1]].map((k, i) => rest.get(k.piece.id)!.x + (i ? 1 : -1) * sizes[k.piece.id]);
    for (const v of rest.values()) v.x -= (a + b) / 2;
  }
  /** Where a piece that will be cut again is heading: the middle of its parts, by volume */
  const goal = (k: Track): THREE.Vector3 => {
    const own = rest.get(k.piece.id);
    if (own) return own;
    const parts = k.piece.children!.map((id) => tracks[id]);
    const weight = parts.map((p) => sizes[p.piece.id] ** 3);
    return goal(parts[0]).clone().multiplyScalar(weight[0]).add(goal(parts[1]).clone().multiplyScalar(weight[1])).divideScalar(weight[0] + weight[1]);
  };
  const goals = tracks.map(goal);

  const finished = untilCut + 1.8 + 0.8 * (leaves.length - 1) + COOL;
  const partings = tracks.filter((k) => k.piece.children).map((k) => {
    const [a, b] = k.piece.children!.map((id) => tracks[id]);
    return { a, b, beat: beatAt(a.piece.born) };
  });
  const halfOf = (k: Track) => (0.5 * born(k).length * sizes[k.piece.id]) / born(k).size;

  const place = (k: Track, beat: number, start: THREE.Vector3, axis: THREE.Vector3): THREE.Vector3 => {
    const up = parent(k);
    if (!up) return k.piece.children ? start.clone() : start.clone().lerp(goals[0], smooth((beat - untilCut) / PART));
    const from = beatAt(k.piece.born);
    const first = up.piece.children![0] === k.piece.id;
    const over = up.outlines[up.outlines.length - 1];
    const away = SPRING * (1 - Math.exp(-(beat - from) / 0.13));
    const apart = (first ? -1 : 1) * ((0.5 * over.length * sizes[up.piece.id]) / over.size - halfOf(k) + away);
    const origin = place(up, from, start, axis).addScaledVector(axis, apart);
    // All of them set off together, after the last cut, so that none has to pass through another
    return origin.lerp(goals[k.piece.id], smooth((beat - untilCut) / PART));
  };

  /** Curvature is told against a piece's own size, which drops at a cut. The glow follows over a second or so: this is the log of what is left. */
  const linger = (k: Track, beat: number): number => {
    const up = parent(k);
    if (!up) return 0;
    const from = beatAt(k.piece.born);
    return (2 * Math.log(up.outlines[up.outlines.length - 1].size / born(k).size) + linger(up, from)) * Math.exp(-(beat - from) / 0.8);
  };

  const boxOf = (of: Track[], where: (k: Track) => THREE.Vector3): Frame => {
    const box = new THREE.Box3();
    for (const k of of) {
      const r = sizes[k.piece.id];
      box.expandByPoint(where(k).clone().addScalar(r)).expandByPoint(where(k).clone().subScalar(r));
    }
    const size = box.getSize(new THREE.Vector3());
    return { centre: box.getCenter(new THREE.Vector3()), wide: size.x, high: size.y };
  };

  return {
    firing, length, sizes, leaves, timeAt, untilCut,
    rest: boxOf(leaves, (k) => rest.get(k.piece.id)!),
    /** 0 until every sphere has its colour, then 1 */
    done: (beat: number) => smooth((beat - finished + 0.8) / 1.6),
    /** The cuts: seconds since each (or before it), and the two tips it leaves */
    partings: (beat: number, start: THREE.Vector3, axis: THREE.Vector3, lift: number) => partings.map((c) => {
      const when = Math.max(beat, c.beat);
      const up = new THREE.Vector3(0, lift, 0);
      return {
        age: beat - c.beat,
        from: place(c.a, when, start, axis).addScaledVector(axis, halfOf(c.a)).add(up),
        to: place(c.b, when, start, axis).addScaledVector(axis, -halfOf(c.b)).add(up),
      };
    }),
    /** The picture at this beat. `start` and `axis` place the whole piece before any cut. */
    at(beat: number, start: THREE.Vector3, axis: THREE.Vector3): Drawn[] {
      const t = timeAt(beat);
      const out: Drawn[] = [];
      for (const track of tracks) {
        const { piece, times, outlines } = track;
        if (t < piece.born || (piece.children && t >= (piece.ended ?? Infinity)) || out.length === MOST) continue;
        let k = 0;
        while (k < times.length - 2 && times[k + 1] < t) k++;
        const next = Math.min(times.length - 1, k + 1);
        const f = next > k ? Math.min(1, Math.max(0, (t - times[k]) / (times[next] - times[k]))) : 0;
        const [a, b] = [outlines[k], outlines[next]];
        const size = a.size + f * (b.size - a.size);
        // A piece that has just been cut rings: longer, shorter, at the same volume. This is for the eye, and not part of the flow.
        const since = piece.parent === null ? Infinity : beat - beatAt(piece.born);
        const ring = 1 - 0.085 * Math.exp(-since / 0.42) * Math.sin(Math.min(since, 9) * 12);
        const hotter = Math.exp(linger(track, beat));
        const data = new Float32Array(3 * (POINTS + 1));
        for (let i = 0; i < data.length; i += 3) {
          data[i] = (a.data[i] + f * (b.data[i] - a.data[i])) / size ** 2 / ring;
          data[i + 1] = (a.data[i + 1] + f * (b.data[i + 1] - a.data[i + 1])) / size / ring ** 2;
          data[i + 2] = hotter * (a.data[i + 2] + f * (b.data[i + 2] - a.data[i + 2]));
        }
        const rank = piece.children ? -1 : bySize.indexOf(track);
        const cooling = rank < 0 ? 0 : smooth((beat - Math.max(beatAt(piece.born) + 1.8, untilCut + 1.8 + 0.8 * (leaves.length - 1 - rank))) / COOL);
        out.push({
          track, data, length: ((a.length + f * (b.length - a.length)) / size) * ring, size: sizes[piece.id], truly: size, at: place(track, beat, start, axis),
          roundness: track.roundness[k] + f * (track.roundness[next] - track.roundness[k]),
          glow: 1 - (rank === 0 ? KEEP : 1) * cooling,
          tint: GLASS[Math.max(0, rank) % GLASS.length], rank,
        });
      }
      return out;
    },
  };
}
export type Show = ReturnType<typeof createShow>;
