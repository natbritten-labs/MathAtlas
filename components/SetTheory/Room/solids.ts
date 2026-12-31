import * as THREE from 'three';

/** What a piece of a gate is made of. The shader reads these numbers. */
const PART = { lacquer: 0, black: 1, paper: 2, plaque: 3, gold: 4, stone: 5, post: 6, cap: 7 };

/** Half the distance between the posts of a gate, and the height its lantern hangs at */
export const POST = 1.32;
export const LAMP = 2.2;
/** A great gate is this much larger, and its two lanterns hang this far out and this high */
export const GREAT = 1.85;
export const GREAT_LAMP = { out: 0.86, high: 2.05 };

function mesh() {
  const [at, normal, part, uv, index]: number[][] = [[], [], [], [], []];
  const v = new THREE.Vector3();
  const put = (x: number, y: number, z: number, n: THREE.Vector3, kind: number, s = 0, t = 0) => {
    at.push(x, y, z);
    normal.push(n.x, n.y, n.z);
    part.push(kind);
    uv.push(s, t);
    return at.length / 3 - 1;
  };
  return {
    /** A round post or lantern: rings of [height, radius], leaning so that its top is `lean` further in */
    turned(x: number, z: number, rings: [number, number][], sides: number, kind: number, lean = 0) {
      const [low, high] = [rings[0][0], rings[rings.length - 1][0]];
      const rows = rings.map(([y, r], i) => {
        const [a, b] = [rings[Math.max(0, i - 1)], rings[Math.min(rings.length - 1, i + 1)]];
        const slant = Math.atan2(a[1] - b[1], b[0] - a[0] || 1e-6);
        const shift = -lean * ((y - low) / (high - low || 1));
        return Array.from({ length: sides + 1 }, (_, k) => {
          const a = (2 * Math.PI * k) / sides;
          v.set(Math.cos(a) * Math.cos(slant), Math.sin(slant), Math.sin(a) * Math.cos(slant));
          return put(x + shift + Math.cos(a) * r, y, z + Math.sin(a) * r, v, kind, k / sides, (y - low) / (high - low || 1));
        });
      });
      for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < sides; k++) index.push(rows[i][k], rows[i + 1][k], rows[i][k + 1], rows[i][k + 1], rows[i + 1][k], rows[i + 1][k + 1]);
    },
    /** A beam across the path. Its ends can rise, and flare outward towards the top. */
    beam(half: number, low: number, high: number, deep: number, kind: number, pieces: number, rise = 0, flare = 0, z = 0, from = -half) {
      const line = (s: number, top: number, side: number) => {
        const x = from + (half - from) * s;
        const bend = rise * Math.abs(x / half) ** 3;
        return [x + flare * top * (2 * s - 1), (top ? high : low) + bend, z + (side * deep) / 2] as const;
      };
      const faces: [number, number, number, number, number, number, number][] = [
        // top or bottom and side of the two edges of each face, and the way it looks
        [0, 1, 1, 1, 0, 0, 1], [1, -1, 0, -1, 0, 0, -1], [1, 1, 1, -1, 0, 1, 0], [0, -1, 0, 1, 0, -1, 0],
      ];
      for (const [t0, s0, t1, s1, nx, ny, nz] of faces) {
        let before: number[] = [];
        for (let i = 0; i <= pieces; i++) {
          const s = i / pieces;
          const pair = [[t0, s0], [t1, s1]].map(([t, side], j) => put(...line(s, t, side), v.set(nx, ny, nz), kind, s, j));
          if (i) index.push(before[0], pair[0], before[1], before[1], pair[0], pair[1]);
          before = pair;
        }
      }
      for (const s of [0, 1]) {
        const n = v.set(s ? 1 : -1, 0, 0);
        const q = [[0, 1], [0, -1], [1, 1], [1, -1]].map(([t, side]) => put(...line(s, t, side), n, kind === PART.lacquer ? PART.black : kind, 0.5, t));
        index.push(...(s ? [q[0], q[1], q[2], q[2], q[1], q[3]] : [q[1], q[0], q[3], q[3], q[0], q[2]]));
      }
    },
    /** A board to carry a number, seen from both sides */
    board(half: number, low: number, high: number, z: number) {
      for (const side of [-1, 1]) {
        const n = v.set(0, 0, side);
        const q = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([x, y]) => put(x * half * side, y ? high : low, side * z, n, PART.plaque, (x + 1) / 2, y));
        index.push(q[0], q[1], q[2], q[2], q[1], q[3]);
      }
    },
    done() {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(index);
      return g;
    },
  };
}

const paper = (y: number, r: number, h: number, rings: number): [number, number][] => Array.from({ length: rings + 1 }, (_, i) => {
  const s = -1 + (2 * i) / rings;
  return [y + (s * h) / 2, r * Math.sqrt(1 - 0.62 * s * s)];
});

/** A gate across the path: two posts, two beams between them, and a black cap that rises at its ends */
export function gateShape(fine: boolean): THREE.InstancedBufferGeometry {
  const m = mesh();
  const sides = fine ? 18 : 5;
  for (const side of [-1, 1]) {
    const lean = side * 0.07;
    m.turned(side * POST, 0, fine ? [[0.42, 0.152], [1.2, 0.148], [2.95, 0.128]] : [[0.4, 0.15], [2.95, 0.13]], sides, PART.post, lean);
    m.turned(side * POST, 0, fine ? [[-0.6, 0.185], [0.4, 0.178], [0.45, 0.165], [0.46, 0.15]] : [[-0.6, 0.18], [0.44, 0.17]], sides, PART.black);
    if (fine) m.turned(side * POST, 0, [[-0.3, 0.30], [0.06, 0.29], [0.10, 0.25], [0.10, 0.1]], sides, PART.stone);
  }
  m.beam(1.72, 2.42, 2.60, 0.13, PART.lacquer, fine ? 2 : 1);
  m.beam(1.86, 2.93, 3.09, 0.24, PART.lacquer, fine ? 12 : 2, 0.10, 0.03);
  m.beam(2.02, 3.09, 3.23, 0.36, PART.black, fine ? 14 : 4, 0.13, 0.07);
  if (fine) {
    m.beam(0.10, 2.60, 2.93, 0.10, PART.lacquer, 1);
    for (const side of [-1, 1]) m.beam(side * 1.32 + 0.2, 2.60, 2.65, 0.09, PART.black, 1, 0, 0, 0, side * 1.32 - 0.2);
    m.board(0.29, 2.60, 2.96, 0.135);
    m.turned(0, 0, paper(LAMP, 0.125, 0.30, 10), 16, PART.paper);
    for (const [y, r] of [[LAMP + 0.15, 0.078], [LAMP - 0.17, 0.075]]) m.turned(0, 0, [[y - 0.012, 0], [y - 0.012, r], [y + 0.03, r], [y + 0.03, 0]], 12, PART.cap);
    m.turned(0, 0, [[LAMP + 0.16, 0.008], [2.44, 0.008]], 5, PART.cap);
  }
  return m.done();
}

/** The gate at a limit: black, with gold at every joint, small outer posts to steady it, and two lanterns */
export function greatShape(): THREE.InstancedBufferGeometry {
  const m = mesh();
  const band = (x: number, z: number, y: number, r: number, h: number, sides: number, lean = 0) => m.turned(x - lean, z, [[y, r * 0.98], [y, r], [y + h, r], [y + h, r * 0.98]], sides, PART.gold);
  for (const side of [-1, 1]) {
    const lean = side * 0.07;
    m.turned(side * POST, 0, [[0.1, 0.165], [1.2, 0.16], [2.95, 0.138]], 24, PART.post, lean);
    band(side * POST, 0, 0.06, 0.195, 0.24, 24);
    for (const y of [0.42, 1.12, 2.30, 2.70]) band(side * POST, 0, y, 0.176 - 0.008 * y, 0.055, 24, lean * (y / 2.95));
    m.turned(side * POST, 0, [[-0.7, 0.34], [0.03, 0.31], [0.07, 0.27], [0.07, 0.1]], 24, PART.stone);
    for (const z of [-0.62, 0.62]) {
      m.turned(side * POST, z, [[-0.7, 0.095], [1.42, 0.085]], 14, PART.post);
      band(side * POST, z, 0.05, 0.112, 0.16, 14);
      band(side * POST, z, 1.30, 0.102, 0.05, 14);
      m.beam(side * POST + 0.17, 1.42, 1.50, 0.34, PART.lacquer, 1, 0, 0.03, z, side * POST - 0.17);
      m.beam(side * POST + 0.10, 1.50, 1.53, 0.22, PART.gold, 1, 0, 0, z, side * POST - 0.10);
    }
    // The ties through the small posts and the great one
    for (const y of [0.55, 1.02]) m.beam(side * POST + 0.035, y, y + 0.09, 1.6, PART.lacquer, 1, 0, 0, 0, side * POST - 0.035);
    // Gold caps on the ends of the beams
    m.beam(side > 0 ? 1.80 : -1.62, 2.41, 2.61, 0.15, PART.gold, 1, 0, 0, 0, side > 0 ? 1.62 : -1.80);
    const [x, y] = [side * GREAT_LAMP.out, GREAT_LAMP.high];
    m.turned(x, 0, paper(y, 0.17, 0.44, 12), 20, PART.paper);
    for (const [at, r] of [[y + 0.215, 0.105], [y - 0.245, 0.10]]) m.turned(x, 0, [[at - 0.016, 0], [at - 0.016, r], [at + 0.035, r], [at + 0.035, 0]], 14, PART.gold);
    m.turned(x, 0, [[y + 0.23, 0.008], [2.44, 0.008]], 5, PART.gold);
  }
  m.beam(1.76, 2.42, 2.60, 0.13, PART.lacquer, 2);
  m.beam(1.90, 2.93, 3.10, 0.26, PART.lacquer, 14, 0.13, 0.03);
  m.beam(1.93, 3.10, 3.135, 0.30, PART.gold, 14, 0.135, 0.02);
  m.beam(2.10, 3.135, 3.30, 0.42, PART.black, 16, 0.18, 0.08);
  m.beam(2.17, 3.30, 3.325, 0.46, PART.gold, 16, 0.19, 0.01);
  m.board(0.33, 2.50, 3.06, 0.17);
  return m.done();
}

/** A cedar: a straight trunk, and boughs that hang in feathered tiers. x, y and z are for a tree one metre high. */
export function cedarShape(): THREE.InstancedBufferGeometry {
  const m = mesh();
  const rings: [number, number][] = [[-0.22, 0.060], [0, 0.043], [0.03, 0.034], [0.09, 0.030], [0.3, 0.026], [0.6, 0.017], [0.97, 0.003]];
  m.turned(0, 0, rings, 12, 0);
  const n = new THREE.Vector3();
  let seed = 7;
  const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const g = m.done();
  const [at, normal, part, uv, index] = [[...g.getAttribute('position').array], [...g.getAttribute('normal').array], [...g.getAttribute('aPart').array], [...g.getAttribute('uv').array], [...g.index!.array]];
  const BOUGHS = 128;
  for (let i = 0; i < BOUGHS; i++) {
    const s = i / BOUGHS;
    const y = 0.36 + 0.64 * s ** 0.9;
    const turn = i * 2.39996 + chance() * 0.5;
    const long = (0.175 * (1 - s) ** 0.75 + 0.012) * (0.72 + 0.5 * chance()) * Math.min(1, 0.55 + s * 5);
    const wide = long * (0.42 + 0.12 * chance());
    const [c, d] = [Math.cos(turn), Math.sin(turn)];
    const tilt = (chance() - 0.5) * 0.9;
    const first = at.length / 3;
    for (let j = 0; j <= 4; j++) for (const side of [-1, 1]) {
      const t = j / 4;
      const r = long * t;
      const drop = 0.20 * t - 0.62 * t * t + 0.10 * t * t * t;
      const w = side * wide;
      at.push(c * r - d * w, y + drop * long * 1.25 + w * tilt - Math.abs(w) * 0.25, d * r + c * w);
      n.set(c * 0.55 - d * side * 0.25, 0.8, d * 0.55 + c * side * 0.25).normalize();
      normal.push(n.x, n.y, n.z);
      part.push(1);
      uv.push(side, t);
      if (j < 4 && side < 0) { const a = first + 2 * j; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    }
  }
  const out = new THREE.InstancedBufferGeometry();
  for (const [name, values, k] of [['position', at, 3], ['normal', normal, 3], ['aPart', part, 1], ['uv', uv, 2]] as const) out.setAttribute(name, new THREE.Float32BufferAttribute(values as number[], k));
  out.setIndex(index as number[]);
  g.dispose();
  return out;
}

/** The same tree from further off: drooping tiers, one over another. The shader cuts their edges into boughs. */
export function farCedarShape(tiers: number, sides: number): THREE.InstancedBufferGeometry {
  const [at, normal, part, uv, index]: number[][] = [[], [], [], [], []];
  for (let i = 0; i < tiers; i++) {
    const s = i / tiers;
    const low = 0.20 + 0.76 * s;
    const top = Math.min(1, low + 0.25 - 0.10 * s);
    const r = 0.185 * (1 - s) ** 0.8 + 0.022;
    const first = at.length / 3;
    for (let k = 0; k <= sides; k++) {
      const a = (2 * Math.PI * (k + 0.5 * i)) / sides;
      // Boughs reach further on some sides than on others
      const reach = r * (1 + 0.17 * Math.sin(3 * a + i * 2.1) + 0.12 * Math.sin(5 * a + i * 4.4));
      at.push(Math.cos(a) * reach, low, Math.sin(a) * reach, Math.cos(a) * r * 0.12, top, Math.sin(a) * r * 0.12);
      normal.push(Math.cos(a) * 0.8, 0.6, Math.sin(a) * 0.8, Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6);
      part.push(1, 1);
      uv.push(k / sides, 0, k / sides, 1);
      if (k < sides) { const b = first + 2 * k; index.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  for (const [name, values, k] of [['position', at, 3], ['normal', normal, 3], ['aPart', part, 1], ['uv', uv, 2]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(values, k));
  g.setIndex(index);
  return g;
}

/** A fern: arching fronds from one root. The shader cuts the leaflets. */
export function fernShape(): THREE.InstancedBufferGeometry {
  const [at, normal, uv, index]: number[][] = [[], [], [], []];
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.4;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [long, lift] = [0.62 + 0.25 * ((i * 5) % 4) / 4, 0.75 - 0.045 * i];
    const first = at.length / 3;
    for (let j = 0; j <= 5; j++) for (const side of [-1, 0, 1]) {
      const t = j / 5;
      const [r, y] = [long * (t * 0.95), long * (lift * 1.5 * t - 1.25 * t * t * lift - 0.12 * t * t)];
      const w = side * 0.16 * long * 1.2;
      at.push(c * r - s * w, y - Math.abs(w) * 0.35, s * r + c * w);
      normal.push(c * 0.3 * t - s * side * 0.3, 0.9, s * 0.3 * t + c * side * 0.3);
      uv.push(side, t);
      if (j < 5 && side < 1) { const a = first + 3 * j + side + 1; index.push(a, a + 1, a + 3, a + 3, a + 1, a + 4); }
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  for (const [name, values, k] of [['position', at, 3], ['normal', normal, 3], ['uv', uv, 2]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(values, k));
  g.setIndex(index);
  return g;
}
