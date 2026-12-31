import * as THREE from 'three';
import { hangMobile, type Hung, type MessageCode } from '@/lib/information-theory/mobile';
import { smooth } from '@/components/shared/room/stage';
import { DIGIT, LETTERS, SOLID, type Plate } from './plates';

/** Where the mobile may hang, in metres */
export interface Space {
  width: number; top: number; bottom: number; reach: number; floor: number;
  /** Pixels to a metre, seen from where the whole mobile is in sight */
  metre: number;
  /** Where there are buttons over the floor, plates wait for a new mobile in the air */
  aloft: boolean;
}

/** Rows of numbers for the graphics card, filled again for every picture */
export class Rows {
  count = 0;
  readonly geometry: THREE.InstancedBufferGeometry;
  private readonly parts: [THREE.InstancedBufferAttribute, number][];
  constructor(geometry: THREE.InstancedBufferGeometry, readonly most: number, names: [string, number][]) {
    this.geometry = geometry;
    this.parts = names.map(([name, size]) => {
      const attribute = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size);
      attribute.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, attribute);
      return [attribute, size];
    });
  }
  add(...values: number[]) {
    if (this.count === this.most) return;
    let at = 0;
    for (const [attribute, size] of this.parts) {
      for (let i = 0; i < size; i++) (attribute.array as Float32Array)[this.count * size + i] = values[at + i];
      at += size;
    }
    this.count++;
  }
  /** The numbers of one row, for the picture that stays behind when a mobile comes apart */
  row(i: number) { return this.parts.flatMap(([a, size]) => Array.from((a.array as Float32Array).subarray(i * size, (i + 1) * size))); }
  done() {
    this.geometry.instanceCount = this.count;
    for (const [attribute] of this.parts) attribute.needsUpdate = true;
  }
}

interface Pose { at: THREE.Vector3; turn: THREE.Quaternion; scale: number }

interface Piece {
  hung: Hung;
  parent: Piece | null;
  kids: [Piece, Piece] | null;
  home: THREE.Vector3;               // where it hangs in the finished mobile
  low: number;                       // how far its lowest part hangs below it
  rest: number;                      // how it is turned when all is still
  sway: [number, number, number];    // how far, how fast and from where it turns to and fro
  turn: number; turning: number;     // what is left of a push, passed down from rod to rod
  tilt: number; tilting: number;
  lean: [number, number]; leaning: [number, number];
  at: THREE.Vector3;                 // where it is now
  end: THREE.Vector3;                // and where its wire is tied
  yaw: number;
  open: number;                      // 1 turning freely, less while its code is being read
  back: number;                      // stepped back, while another letter's code is being read
  joined: number;                    // when it is tied to its rod, and how long that takes
  takes: number;
  lit: number;
}

const STEEL = [0.017, 0.018, 0.022];
const BRIGHT = [1.35, 0.17, 0.03];
const [ROD, WIRE] = [0.0135, 0.0042];
const UP = new THREE.Vector3(0, 1, 0);
/** The top wire twists only so far, so that the 0 side stays on the left and nothing swings up into the words */
const twist = (angle: number) => Math.max(-0.8, Math.min(0.8, angle));
const LYING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
/** A number between 0 and 1 that is always the same for the same letter or rod */
const chance = (a: number, b: number) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

export function createHanging(plates: Plate[], space: Space, calm: boolean, lines: Rows, sheets: Rows, rings: Rows, signs: Rows) {
  let message: MessageCode;
  let pieces: Piece[] = [];
  let size = 1;                      // metres to a unit of the plan
  let complete = 0;
  const now: Pose[] = plates.map(() => ({ at: new THREE.Vector3(0, -5, 0), turn: LYING.clone(), scale: 0 }));
  const before: Pose[] = plates.map(() => ({ at: new THREE.Vector3(), turn: new THREE.Quaternion(), scale: 0 }));
  const lying: Pose[] = plates.map(() => ({ at: new THREE.Vector3(), turn: LYING.clone(), scale: 0 }));
  let gathering = [0, 1.3];
  let first: { which: number; at: THREE.Vector3; until: number } | null = null;
  let waiting = false;               // the plates wait in the air, not on the floor
  let left: { rows: number[][]; since: number } | null = null;
  let base = 0;                      // how far the visitor has turned the mobile
  let spin = 0;
  let trace: { path: Piece[]; since: number; step: number } | null = null;
  let reading = 0;

  const leafOf = (letter: string) => pieces.find((p) => p.hung.node.symbol === letter);

  /** Lay the plates out on the floor, the lightest in front */
  const layOut = (m: MessageCode) => {
    lying.forEach((l, i) => { l.scale = 0; l.at.copy(now[i].at); l.turn.copy(now[i].turn); });
    const order = [...m.counts].sort((a, b) => b.prob - a.prob);
    const rows: { which: number; half: number; tall: number }[][] = [[]];
    let wide = 0;
    const gap = Math.min(0.16, space.floor * 0.05);
    for (const { symbol, prob } of order) {
      const which = LETTERS.indexOf(symbol);
      const scale = Math.sqrt(prob / m.letters.length) * size;
      const { half, tall } = plates[which].size;
      if (wide + 2 * half * scale > space.floor && rows[rows.length - 1].length) { rows.push([]); wide = 0; }
      rows[rows.length - 1].push({ which, half: half * scale, tall: tall * scale });
      wide += 2 * half * scale + gap;
      lying[which].scale = scale;
    }
    let z = -2.4;
    for (const row of rows) {
      const deep = Math.max(...row.map((r) => r.tall));
      let x = -(row.reduce((s, r) => s + 2 * r.half + gap, -gap)) / 2;
      row.forEach((r, i) => {
        const w = lying[r.which];
        w.at.set(x + r.half, 0.02, z + deep / 2 + (chance(r.which, 3) - 0.5) * 0.1);
        w.turn.setFromAxisAngle(UP, (chance(r.which, i) - 0.5) * 0.5).multiply(LYING);
        x += 2 * r.half + gap;
      });
      z += deep + gap * 0.8;
    }
  };

  /** Or hang them in rows, the lightest lowest */
  const lineUp = () => {
    const rows = new Map<number, Pose[]>();
    for (const l of lying) if (l.scale > 0) { const z = Math.round((l.at.z + 2.4) * 2.2); rows.set(z, [...(rows.get(z) ?? []), l]); }
    const order = [...rows.keys()].sort((a, b) => a - b);
    order.forEach((key, i) => {
      for (const l of rows.get(key)!) {
        l.at.set(l.at.x * 1.45, space.bottom + (space.top - space.bottom) * (0.80 - (0.66 * (i + 0.5)) / order.length), 0);
        l.turn.identity();
      }
    });
  };

  const kinematics = (p: Piece, yaw: number, tilt: number, side: -1 | 1, out: THREE.Vector3) => {
    const arm = p.hung.arms![side < 0 ? 0 : 1] * size * side;
    const flat = Math.cos(tilt) * arm;
    return out.set(p.at.x + Math.cos(yaw) * flat, p.at.y + Math.sin(tilt) * arm - p.hung.bow * size, p.at.z - Math.sin(yaw) * flat);
  };

  /** Hang up a message. `when` gives the moments at which the pairs are joined. */
  const hang = (m: MessageCode, clock: number, when: { gather: [number, number]; join: number[]; takes: number[] }) => {
    if (pieces.length && !calm) left = { rows: Array.from({ length: lines.count }, (_, i) => lines.row(i)), since: clock };
    if (pieces.length) first = null;
    message = m;
    trace = null;
    const weigh = (s: string) => Math.sqrt(m.counts.find((c) => c.symbol === s)!.prob / m.letters.length);
    const high = space.top - space.bottom;
    // The plates keep their true size, but one too small to read is given room for the letter written under it
    const plot = (unit: number) => hangMobile(m.root, (s) => {
      const plate = plates[LETTERS.indexOf(s)];
      const [half, tall] = [plate.size.half * weigh(s), plate.size.tall * weigh(s)];
      return plate.letter * 0.6 * weigh(s) * unit > 9 ? { half, tall } : { half: Math.max(half, 6.5 / unit), tall: tall + 15 / unit };
    }, space.width / high, space.aloft ? 0.02 : 0.026);
    const plan = plot((high / plot(1e9).drop) * space.metre);
    const of = new Map<Hung, Piece>();
    pieces = plan.pieces.map((hung) => {
      const [a, b] = [chance(hung.node.prob, hung.depth), chance(hung.depth, hung.side + 2 * (hung.node.symbol?.charCodeAt(0) ?? 7))];
      const leaf = hung.node.symbol !== undefined;
      const piece: Piece = {
        hung, parent: hung.parent ? of.get(hung.parent)! : null, kids: null, home: new THREE.Vector3(), low: 0,
        rest: leaf ? (a - 0.5) * 0.7 : (hung.depth % 2 ? 1 : -1) * (0.12 + 0.34 * a) * (hung.depth ? 1 : 0.6),
        sway: leaf ? [0.55 + 0.6 * b, 0.16 + 0.2 * a, b * 40] : [0.10 + 0.17 * b, 0.10 + 0.11 * a, a * 40],
        turn: 0, turning: 0, tilt: 0, tilting: 0, lean: [0, 0], leaning: [0, 0], at: new THREE.Vector3(), end: new THREE.Vector3(),
        yaw: 0, open: 1, back: 0, joined: 0, takes: 1, lit: 0,
      };
      of.set(hung, piece);
      return piece;
    });
    for (const p of pieces) if (p.hung.children) p.kids = [of.get(p.hung.children[0])!, of.get(p.hung.children[1])!];
    // Hang it once at rest, a metre to a unit, to see how much room it takes
    size = 1;
    const rest = () => {
      let [x0, x1] = [0, 0];
      for (const p of pieces) {
        if (p.parent) {
          p.at.copy(p.parent.at);
          kinematics(p.parent, p.parent.rest, 0, p.hung.side as -1 | 1, p.at);
          p.at.y -= p.hung.wire * size;
        }
        p.home.copy(p.at);
        if (p.hung.node.symbol !== undefined) {
          const half = plates[LETTERS.indexOf(p.hung.node.symbol)].size.half * weigh(p.hung.node.symbol) * size;
          x0 = Math.min(x0, p.at.x - half);
          x1 = Math.max(x1, p.at.x + half);
        }
      }
      return [x0, x1];
    };
    pieces[0].at.set(0, 0, 0);
    const [x0, x1] = rest();
    const tallest = Math.max(...m.counts.map(({ symbol }) => plates[LETTERS.indexOf(symbol)].size.tall * weigh(symbol)));
    size = Math.min(space.width / (x1 - x0), high / plan.drop, space.reach / plan.reach, (0.52 * high) / tallest);
    pieces[0].at.set((-(x0 + x1) / 2) * size, space.top - (high - plan.drop * size) * 0.3, 0);
    rest();
    for (const p of [...pieces].reverse()) {
      const s = p.hung.node.symbol;
      if (s !== undefined) p.low = plates[LETTERS.indexOf(s)].size.tall * weigh(s) * size;
      if (p.parent) p.parent.low = Math.max(p.parent.low, p.parent.home.y - p.home.y + p.low);
    }
    m.joins.forEach((node, i) => {
      const rod = pieces.find((p) => p.hung.node === node)!;
      for (const p of rod.kids!) { p.joined = when.join[i]; p.takes = when.takes[i]; }
    });
    // The last wire lifts a mobile of one plate too
    if (!m.joins.length) { pieces[0].joined = when.gather[1]; pieces[0].takes = 2; }
    now.forEach((n, i) => { before[i].at.copy(n.at); before[i].turn.copy(n.turn); before[i].scale = n.scale; });
    gathering = when.gather;
    complete = m.joins.length ? when.join[when.join.length - 1] + when.takes[when.takes.length - 1] : when.gather[1] + 2;
    layOut(m);
    waiting = space.aloft && !!clock;
    if (waiting) lineUp();
  };

  const [v, w, top] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [q, facing] = [new THREE.Quaternion(), new THREE.Quaternion()];

  const swing = (dt: number) => {
    spin *= Math.exp(-dt * 0.9);
    base = twist(base + spin * dt);
    // The twisted wire turns the mobile back
    if (Math.abs(spin) < 0.12) base -= base * Math.min(1, dt * 0.35);
    const n = Math.max(1, Math.ceil(dt / 0.017));
    const h = dt / n;
    for (let k = 0; k < n; k++) for (const p of pieces) {
      const carried = p.parent ? p.parent.turn : base;
      p.turning += ((carried - p.turn) * 5.5 - p.turning * 2.3) * h;
      p.turn += p.turning * h;
      p.tilting += (-p.tilt * 7 - p.tilting * 1.1) * h;
      p.tilt = Math.max(-0.16, Math.min(0.16, p.tilt + p.tilting * h));
      const pull = 9.8 / Math.max(0.5, p.hung.wire * size + 0.6 * p.low);
      for (const i of [0, 1] as const) {
        p.leaning[i] += (-p.lean[i] * pull - p.leaning[i] * 0.9) * h;
        p.lean[i] = Math.max(-0.2, Math.min(0.2, p.lean[i] + p.leaning[i] * h));
      }
    }
  };

  return {
    hang,
    get size() { return size; },
    get complete() { return complete; },
    get pieces() { return pieces; },
    /** The small branch round a letter: its middle, and how far it reaches from there */
    branch(letter: string, middle: THREE.Vector3) {
      let p = leafOf(letter)!;
      const leaves = (x: Piece): Piece[] => (x.kids ? x.kids.flatMap(leaves) : [x]);
      while (p.parent && leaves(p.parent).length < 7) p = p.parent;
      const spots = leaves(p).map((x) => now[LETTERS.indexOf(x.hung.node.symbol!)]);
      const box = new THREE.Box3().setFromPoints([...spots.map((s) => s.at), p.at]);
      box.getCenter(middle);
      return box.getSize(w).length() / 2 + 0.7 * Math.max(...spots.map((s) => s.scale));
    },
    plate: (which: number) => now[which],
    /** Let one plate hang by itself in front of the eye, before anything else is seen */
    startWith(letter: string, at: THREE.Vector3, until: number) { first = { which: LETTERS.indexOf(letter), at, until }; },
    read(letter: string | null, clock: number, step = 0.42) {
      if (trace && !letter) trace = null;
      if (!letter) return;
      const path: Piece[] = [];
      for (let p: Piece | null | undefined = leafOf(letter); p; p = p.parent) path.unshift(p);
      trace = { path, since: clock, step };
    },
    get reading() { return trace?.path[trace.path.length - 1].hung.node.symbol ?? null; },
    turn(by: number) { base = twist(base + by); if (!calm) spin += by * 2.2; else pieces.forEach((p) => { p.turn = base; }); },
    /** Push one piece. The push is passed up from rod to rod, weaker each time. */
    push(piece: Piece, dx: number) {
      let share = 1;
      for (let p: Piece | null = piece; p; p = p.parent) {
        p.leaning[0] += dx * 0.55 * share;
        p.leaning[1] += dx * 0.12 * share * (chance(p.hung.depth, 5) - 0.5);
        if (p.parent) {
          p.parent.tilting += p.hung.side * Math.abs(dx) * 0.42 * share;
          p.parent.turning -= p.hung.side * dx * 1.5 * share;
        } else p.turning += dx * 0.5;
        if (p === piece) p.turning += dx * 5;
        share *= 0.62;
      }
    },
    /** Work out where everything is, and fill the rows. `pixel` is metres to a pixel at the mobile. */
    place(dt: number, clock: number, pixel: number, eye: THREE.Vector3) {
      const t = calm ? 1e9 : clock;
      if (!calm) swing(dt);
      lines.count = sheets.count = rings.count = signs.count = 0;
      const e = calm ? 1 : Math.min(1, dt * 2.6);
      reading += ((trace ? 1 : 0) - reading) * e;
      const drift = calm ? 0.10 : 0.24 * Math.sin(clock * 0.105) + 0.10 * Math.sin(clock * 0.043 + 1);
      const gathered = smooth((t - gathering[0]) / (gathering[1] - gathering[0]));

      const drawn: number[][] = [];
      for (const p of pieces) {
        const step = trace ? trace.path.indexOf(p) : -1;
        const on = step >= 0 && (calm || clock > trace!.since + step * trace!.step) ? 1 : 0;
        p.lit += (on - p.lit) * (calm ? 1 : Math.min(1, dt * 9));
        p.open += ((trace ? (step >= 0 ? 0.3 : 0.75) : 1) - p.open) * e;
        p.back += ((trace && step < 0 ? 1 : 0) - p.back) * e;
        const swayed = calm ? 0.55 * Math.sin(p.sway[2]) : Math.sin(clock * p.sway[1] + p.sway[2]);
        p.yaw = p.turn + (drift * (1 - 0.8 * reading) + p.rest + p.sway[0] * swayed) * p.open;
        const tied = p.parent || !message.joins.length ? smooth((t - p.joined) / p.takes) : 1;
        // Before it is tied to its rod, a piece hangs lower down by a wire of its own
        const low = p.parent ? Math.max(p.low + (space.aloft ? space.bottom : 0.12), p.home.y - 0.22 * p.hung.depth - 0.1) : p.home.y;
        v.set(p.home.x, low, p.home.z);
        if (p.parent) {
          kinematics(p.parent, p.parent.yaw, p.parent.tilt, p.hung.side as -1 | 1, p.end);
          const wire = p.hung.wire * size;
          p.at.set(p.end.x + p.lean[0] * wire, p.end.y - wire, p.end.z + p.lean[1] * wire).lerp(v, 1 - tied);
        } else { p.at.copy(v); p.end.copy(v); }
        top.copy(p.at).setY(p.at.y + 9).lerp(p.end, p.parent ? tied : 0);
        const colour = STEEL.map((c, i) => c + (BRIGHT[i] - c) * p.lit);
        const back = 0.45 * p.back;
        // A lit path is drawn stouter, but less so from close by
        const stout = p.lit * Math.min(1, (eye.distanceTo(p.at) / 13) ** 2);

        if (p.kids) {
          const { joined, takes } = p.kids[0];
          const grown = smooth((t - joined - 0.15 * takes) / (0.55 * takes));
          if (grown > 0.001) {
            // Short rods are made of finer wire
            const fine = Math.min(1, 0.32 + 0.8 * (p.hung.arms![0] + p.hung.arms![1]) * size);
            for (const side of [-1, 1] as const) {
              const { lit } = p.kids[side < 0 ? 0 : 1];
              kinematics(p, p.yaw, p.tilt, side, w);
              lines.add(p.at.x, p.at.y, p.at.z, ROD * fine * grown * (1 + 0.7 * lit * Math.min(1, eye.distanceTo(p.at) / 13)), p.at.x + (w.x - p.at.x) * grown, p.at.y + (w.y - p.at.y) * grown, p.at.z + (w.z - p.at.z) * grown, p.hung.bow * size,
                ...STEEL.map((c, i) => c + (BRIGHT[i] - c) * lit), lit > 0.5 ? 0 : back);
              rings.add(w.x, w.y - 0.024 * fine, w.z, 0.03 * fine * grown, p.yaw, ...STEEL, back);
              if (trace && lit > 0.02) {
                const r = 0.72;
                const disc = Math.max(6.5, Math.min(11, (0.5 * p.at.distanceTo(w)) / (pixel * eye.distanceTo(p.at))));
                signs.add(p.at.x + (w.x - p.at.x) * r, p.at.y + (w.y - p.at.y) * r * r, p.at.z + (w.z - p.at.z) * r, disc, DIGIT + (side < 0 ? 0 : 1), lit, 1);
              }
            }
            rings.add(p.at.x, p.at.y + 0.024 * fine, p.at.z, 0.03 * fine * grown, p.yaw + 1.3, ...STEEL, back);
            lines.add(p.at.x, p.at.y + 0.03, p.at.z, WIRE * grown * (1 + 1.5 * stout), top.x, top.y, top.z, 0, ...colour, back);
          }
          continue;
        }

        const which = LETTERS.indexOf(p.hung.node.symbol!);
        const plate = plates[which];
        const n = now[which];
        const [from, floor] = [before[which], lying[which]];
        n.scale = from.scale + (floor.scale - from.scale) * gathered;
        n.at.lerpVectors(from.at, floor.at, gathered);
        n.turn.slerpQuaternions(from.turn, floor.turn, gathered);
        let alone = 0;
        facing.setFromAxisAngle(UP, p.yaw);
        if (Math.abs(p.lean[0]) + Math.abs(p.lean[1]) > 1e-4) facing.premultiply(q.setFromAxisAngle(v.set(-p.lean[1], 0, p.lean[0]).normalize(), Math.hypot(...p.lean)));
        if (first && first.which === which) {
          alone = 1 - smooth((t - first.until) / 2.4);
          if (alone > 0) {
            n.at.lerp(v.copy(first.at).setY(first.at.y + 0.03 * Math.sin(clock * 0.5)), alone);
            n.turn.slerp(q.setFromAxisAngle(UP, 0.62 * Math.cos(clock * 0.62 + 2.9)), smooth(alone * 1.5));
          } else first = null;
        }
        const hung = v.copy(p.at).addScaledVector(w.set(0, 1, 0).applyQuaternion(facing), -plate.high * n.scale);
        n.at.lerp(hung, tied);
        n.turn.slerp(facing, smooth(tied * 1.5));
        const bend = (chance(which, 9) > 0.5 ? 1 : -1) * (0.24 + 0.16 * chance(which, 4));
        drawn.push([n.at.x, n.at.y, n.at.z, n.scale, n.turn.x, n.turn.y, n.turn.z, n.turn.w,
          which, plate.letter, plate.shift[0], plate.shift[1], ...plate.paint, plate.cut ? 1 : 0, bend, 0.42 * p.back]);
        const up = Math.max(tied, alone, waiting ? gathered : 0);
        w.set(0, plate.hole, 0.0).applyQuaternion(n.turn).multiplyScalar(n.scale).add(n.at);
        if (up > 0.001) {
          const tie = v.copy(w).setY(w.y + 9);
          if (alone <= 0) tie.lerp(top, tied);
          lines.add(w.x, w.y + 0.03 * up, w.z, WIRE * Math.min(1, up * 3) * (1 + 1.5 * stout), tie.x, tie.y, tie.z, 0, ...colour, back);
          rings.add(w.x, w.y + 0.012, w.z, (0.013 + 0.013 * Math.min(1, n.scale * 1.6)) * Math.min(1, up * 3), p.yaw + 1.57, ...STEEL, back);
        }
        // A plate too small to read has its letter written under it
        const high = (plate.letter * 0.6 * n.scale) / (pixel * eye.distanceTo(n.at));
        const small = 1 - smooth((high - 6.5) / 2.5);
        if (small > 0.02 && gathered > 0.5) {
          const under = 10 * pixel * eye.distanceTo(n.at);
          const flat = 1 - smooth(tied * 2);
          signs.add(n.at.x, n.at.y - (plate.size.tall - plate.high) * n.scale * (1 - flat) - under, n.at.z + plate.size.tall * 0.55 * n.scale * flat, 6.5, SOLID + which, small * (1 - 0.6 * p.back) * (n.scale > 0 ? 1 : 0), 0);
        }
      }
      // Letters that the new message does not have shrink away, and the old rods with them
      now.forEach((n, i) => {
        if (lying[i].scale > 0 || before[i].scale <= 0) return;
        n.scale = before[i].scale * (1 - gathered);
        const p = plates[i];
        if (n.scale > 0.004) drawn.push([n.at.x, n.at.y, n.at.z, n.scale, n.turn.x, n.turn.y, n.turn.z, n.turn.w, i, p.letter, p.shift[0], p.shift[1], ...p.paint, p.cut ? 1 : 0, 0.15, 0]);
      });
      // The farthest first, so that what is behind a cut letter shows through it
      const away = (r: number[]) => (r[0] - eye.x) ** 2 + (r[1] - eye.y) ** 2 + (r[2] - eye.z) ** 2;
      for (const r of drawn.sort((a, b) => away(b) - away(a))) sheets.add(...r);
      if (left) {
        const keep = 1 - smooth((clock - left.since) / 0.7);
        if (keep <= 0.001) left = null;
        else for (const r of left.rows) lines.add(r[0], r[1], r[2], r[3] * keep, ...[4, 5, 6].map((i) => r[i - 4] + (r[i] - r[i - 4]) * keep), r[7] * keep, ...r.slice(8));
      }
      for (const rows of [lines, sheets, rings, signs]) rows.done();
    },
  };
}
