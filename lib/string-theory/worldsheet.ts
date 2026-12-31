/**
 * Closed strings, and the surface they sweep out as time runs.
 *
 * The vibration is that of a free closed string: a small displacement u(σ, t) on a circle that obeys the wave equation
 * u_tt = u_σσ, so it is a sum of waves running round to the right and to the left. It is drawn as a push outwards from
 * a loop whose mean size is held fixed. That is the simplest picture of it, and not a solution of the full relativistic
 * string with its constraints, whose loop would swell and shrink.
 *
 * Where loops join and split, the shape is modelled and not solved. It is borrowed from w = ln(z² − 1), the conformal
 * map that lays a sphere with three holes out flat: lines of equal Re w are two loops, then a figure of eight, then one.
 */

/** As many waves round the loop as we keep */
export const TOP_NOTE = 24;

/** u = Σ rc cos n(σ − t) + rs sin n(σ − t) + lc cos n(σ + t) + ls sin n(σ + t), with n = 1 at place 0 */
export interface Notes { rc: Float64Array; rs: Float64Array; lc: Float64Array; ls: Float64Array }

const TURN = 2 * Math.PI;

export function silence(): Notes {
  const none = () => new Float64Array(TOP_NOTE);
  return { rc: none(), rs: none(), lc: none(), ls: none() };
}

/** One pure note, with n waves round the loop, running right and left with these heights */
export function pureNote(n: number, right: number, left: number, phase = 0): Notes {
  const notes = silence();
  notes.rc[n - 1] = right * Math.cos(phase);
  notes.rs[n - 1] = right * Math.sin(phase);
  notes.lc[n - 1] = left * Math.cos(phase);
  notes.ls[n - 1] = left * Math.sin(phase);
  return notes;
}

export function addNotes(to: Notes, more: Notes, gain = 1): Notes {
  for (const part of ['rc', 'rs', 'lc', 'ls'] as const) for (let k = 0; k < TOP_NOTE; k++) to[part][k] += gain * more[part][k];
  return to;
}

/**
 * The string is pulled out into a round bump, `width` wide in radians, and let go from rest. A bump on a circle is a
 * bell curve wrapped round it, whose Fourier coefficients are known. Its mean is left out: it is no wave.
 */
export function pluckNotes(at: number, height: number, width: number): Notes {
  const notes = silence();
  for (let n = 1; n <= TOP_NOTE; n++) {
    const size = height * width * Math.sqrt(2 / Math.PI) * Math.exp(-((n * width) ** 2) / 2);
    // At rest, half of it runs each way
    notes.rc[n - 1] = notes.lc[n - 1] = 0.5 * size * Math.cos(n * at);
    notes.rs[n - 1] = notes.ls[n - 1] = 0.5 * size * Math.sin(n * at);
  }
  return notes;
}

/** Where the samples lie: half a step on from the place where loops touch */
const place = (k: number, cells: number) => (TURN * (k + 0.5)) / cells;

/** The notes in a shape and a velocity given at evenly spaced places. Time is an angle: a wave goes once round in 2π. */
export function notesOf(shape: ArrayLike<number>, velocity: ArrayLike<number>): Notes {
  const cells = shape.length;
  const notes = silence();
  for (let n = 1; n <= Math.min(TOP_NOTE, Math.floor((cells - 1) / 2)); n++) {
    let [a, b, c, d] = [0, 0, 0, 0];
    for (let k = 0; k < cells; k++) {
      const [co, si] = [Math.cos(n * place(k, cells)), Math.sin(n * place(k, cells))];
      a += shape[k] * co; b += shape[k] * si; c += velocity[k] * co; d += velocity[k] * si;
    }
    const scale = 1 / cells;
    notes.rc[n - 1] = scale * (a + d / n);
    notes.lc[n - 1] = scale * (a - d / n);
    notes.ls[n - 1] = scale * (b + c / n);
    notes.rs[n - 1] = scale * (b - c / n);
  }
  return notes;
}

/** Add the displacement at time t, and if asked its rate of change, to samples `from` onwards of `out` */
export function addShape(notes: Notes, t: number, cells: number, out: Float32Array | Float64Array, from = 0, gain = 1, rate?: Float64Array) {
  for (let n = 1; n <= TOP_NOTE; n++) {
    const [rc, rs, lc, ls] = [notes.rc[n - 1], notes.rs[n - 1], notes.lc[n - 1], notes.ls[n - 1]];
    if (!rc && !rs && !lc && !ls) continue;
    const [co, si] = [Math.cos(n * t), Math.sin(n * t)];
    const a = gain * ((rc + lc) * co + (ls - rs) * si);
    const b = gain * ((rs + ls) * co + (rc - lc) * si);
    const c = gain * n * ((ls - rs) * co - (rc + lc) * si);
    const d = gain * n * ((rc - lc) * co - (rs + ls) * si);
    // cos and sin of nσ, one step at a time
    let [x, y] = [Math.cos(n * place(0, cells)), Math.sin(n * place(0, cells))];
    const [cx, cy] = [Math.cos((TURN * n) / cells), Math.sin((TURN * n) / cells)];
    for (let k = 0; k < cells; k++) {
      out[from + k] += a * x + b * y;
      if (rate) rate[from + k] += c * x + d * y;
      [x, y] = [x * cx - y * cy, x * cy + y * cx];
    }
  }
}

/** Kinetic and elastic energy of the vibration, ∫ (u_t² + u_σ²) / 2 dσ. It does not change with time. */
export function energy({ rc, rs, lc, ls }: Notes): number {
  let sum = 0;
  for (let k = 0; k < TOP_NOTE; k++) sum += (k + 1) ** 2 * (rc[k] ** 2 + rs[k] ** 2 + lc[k] ** 2 + ls[k] ** 2);
  return Math.PI * sum;
}

/** The notes with most energy in them, strongest first */
export function loudest({ rc, rs, lc, ls }: Notes, many: number): number[] {
  return Array.from({ length: TOP_NOTE }, (_, k) => ({ n: k + 1, e: (k + 1) ** 2 * (rc[k] ** 2 + rs[k] ** 2 + lc[k] ** 2 + ls[k] ** 2) }))
    .filter((x) => x.e > 0).sort((p, q) => q.e - p.e).slice(0, many).map((x) => x.n);
}

// ---- the vessel: a history of loops that join and split, and after a while repeats

/** What a loop does on its way to the next junction: how far it swells or shrinks, and how far aside it bows */
type Way = [swell: number, x: number, z: number];
/**
 * One joining or splitting. All blocks count in units, the size of the smallest loop, and `units` is the size of each
 * of the two smaller loops. `turn` is the direction of the first of them, and `ways` are those of the loops that leave.
 */
interface Event { time: number; join: boolean; first: number; units: number; x: number; z: number; turn: number; reach: number; ways: Way[] }

/** How close together the branches are drawn, across a phone held upright */
export const NARROW = 0.56;

const PERIOD = 600;
/** Eight units of string in all. Where it goes and how wide its loops swing is composed, to make a plant of glass worth looking at. */
const HISTORY: Event[] = [
  { time: 176, join: false, first: 0, units: 4, x: 0, z: 0, turn: 2.95, reach: 1, ways: [[1, 0, 0], [1, 0, 0]] },
  { time: 211, join: false, first: 0, units: 2, x: -0.6, z: 0.1, turn: 1.95, reach: 0.75, ways: [[1.45, -0.5, 0.35], [1.1, 0, 0]] },
  { time: 227, join: false, first: 4, units: 2, x: 1.1, z: -0.05, turn: -0.35, reach: 0.72, ways: [[1, 0, 0], [1, 0, 0]] },
  { time: 252, join: false, first: 2, units: 1, x: -0.9, z: -0.42, turn: 2.6, reach: 0.6, ways: [[1.3, -1, 0], [1.6, 0.2, -1]] },
  { time: 278, join: true, first: 4, units: 2, x: 1.3, z: -0.1, turn: -0.35, reach: 0.72, ways: [[1.15, 0.35, 0.2]] },
  { time: 338, join: false, first: 4, units: 2, x: 1.4, z: 0, turn: 0.8, reach: 0.7, ways: [[1.3, 0.4, 0.3], [1.1, -0.1, -0.5]] },
  { time: 372, join: false, first: 0, units: 1, x: -1.4, z: 1.3, turn: 2.9, reach: 0.55, ways: [[1.2, -0.3, 0.1], [1.2, 0.2, 0.1]] },
  { time: 412, join: false, first: 6, units: 1, x: 1.3, z: -1.2, turn: 1.9, reach: 0.6, ways: [[1.2, 0.1, 0.1], [1.4, 0, -0.2]] },
  { time: 436, join: true, first: 0, units: 1, x: -1.4, z: 1.4, turn: 2.9, reach: 0.55, ways: [[1.4, 0, 0]] },
  { time: 456, join: true, first: 2, units: 1, x: -1.6, z: -1.2, turn: 2.6, reach: 0.6, ways: [[1.2, 0, 0]] },
  { time: 474, join: true, first: 6, units: 1, x: 1.35, z: -1.3, turn: 1.9, reach: 0.6, ways: [[1, 0, 0]] },
  { time: 512, join: true, first: 4, units: 2, x: 1.4, z: -0.2, turn: 1.0, reach: 0.75, ways: [[1, 0, 0]] },
  { time: 526, join: true, first: 0, units: 2, x: -1.25, z: 0.1, turn: 1.95, reach: 0.75, ways: [[1, 0, 0]] },
  { time: 570, join: true, first: 0, units: 4, x: 0, z: 0, turn: 2.95, reach: 1, ways: [[1, 0, 0]] },
];
const UNITS = 8;

/** Mean radius of a loop of this many units. Longer strings make wider loops, though less than in proportion. */
const radius = (units: number) => (units / UNITS) ** 0.5;

/** A joining or splitting, in cells and rows. `cells` is the size of each smaller loop, the radii are those of a smaller loop and the larger, and ln c runs at `rate` for each row. */
interface Junction { row: number; join: boolean; first: number; cells: number; x: number; z: number; turn: number; small: number; large: number; depth: number; rate: number; ways: Way[] }
/** One loop between two junctions. Its rows run from `start` to `end`, which may lie past the end of the period. */
export interface Strand { first: number; cells: number; start: number; end: number; from: Junction; to: Junction; way: Way }

export interface Vessel {
  /** Cells round all the loops of any one moment together */
  cells: number;
  /** Rows of time in one period */
  rows: number;
  strands: Strand[];
  junctions: Junction[];
  /** x, z and time in rows, for rows 0 to `rows` and then for the middle of each junction */
  points: Float32Array;
  /** The heart of the loop that each point is in, x and z, and how fast it moves, for each row. Glass is drawn thin towards it. Both sides of a junction agree on it. */
  hearts: Float32Array;
  /** The way outwards in the plane of the loop. It shrinks to nothing where loops touch, and so does the vibration drawn there. */
  outward: Float32Array;
  /** Triangles, row by row. Those between row j and row j + 1 begin at `starts[j]`. */
  index: Uint32Array;
  starts: Uint32Array;
}

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** How wide the figure is for a level c of |z² − 1|: c / 2 round each of two small loops, √c round one large loop */
const widen = (c: number) => { const h = c ** 3 / (1 + c ** 3); return (c / 2) * (1 - h) + Math.sqrt(c) * h; };

/** How far ln c would run, at its first speed, over the shortest of the loops that meet */
const SWEEP = 2.3;
/** Within this angle of the point where loops touch, the mesh is drawn together so that it stays even */
const GATHER = 0.9;


/** A loop as one of its two junctions shapes it: its middle, its size, the way its first cell points, and how it differs from a circle */
function shaped(j: Junction, strand: Strand, cell: number, row: number) {
  const s = (row - j.row) * (j.join ? 1 : -1) * j.rate;
  const level = Math.exp(s > 0 ? s : -j.depth * Math.tanh(-s / j.depth));
  const scale = (j.small + (j.large - j.small) * (0.5 + 0.5 * Math.tanh(1.1 * s))) / widen(level);
  const k = cell - j.first;
  const side = k > j.cells - 0.5 ? -1 : 1; // which of the two smaller loops this cell belongs to
  const theta = Math.PI + place(k - (side < 0 ? j.cells : 0), j.cells);
  // z = ±√(1 + c e^{iθ})
  const [re, im] = [1 + level * Math.cos(theta), level * Math.sin(theta)];
  const size = Math.hypot(re, im);
  const [zx, zz] = [side * Math.sqrt(Math.max(0, (size + re) / 2)), side * (im < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (size - re) / 2))];
  const whole = strand.cells > j.cells;
  const middle = whole ? 0 : side * scale;
  const round = whole ? scale * Math.sqrt(level) : (scale * level) / 2;
  const phase = whole ? -Math.PI / 2 : side > 0 ? Math.PI : 0;
  const angle = phase + place(cell - strand.first, strand.cells);
  const [restX, restZ] = [scale * zx - middle - round * Math.cos(angle), scale * zz - round * Math.sin(angle)];
  const [co, si] = [Math.cos(j.turn), Math.sin(j.turn)];
  return { x: j.x + co * middle, z: j.z + si * middle, round, phase: phase + j.turn, restX: co * restX - si * restZ, restZ: si * restX + co * restZ };
}

/** How much wider or narrower a loop has swung than its length alone would make it: 1 at both junctions, and most about half way */
export function swelling({ start, end, way }: Strand, row: number): number {
  const w = Math.min(1, Math.max(0, (row - start) / (end - start)));
  return 1 + (way[0] - 1) * Math.min(1, w / 0.6) ** 2.2 * (1 - smooth((w - 0.64) / 0.36));
}

/** Where a cell of a loop is at a time. Both may fall between whole numbers. */
function onStrand(strand: Strand, cell: number, row: number): [number, number] {
  const p = shaped(strand.from, strand, cell, row);
  const q = shaped({ ...strand.to, row: strand.end }, strand, cell, row);
  const w = smooth((row - strand.start) / (strand.end - strand.start));
  const mix = (a: number, b: number) => a + (b - a) * w;
  const turn = p.phase + (q.phase - p.phase - TURN * Math.round((q.phase - p.phase) / TURN)) * w;
  const angle = turn + place(cell - strand.first, strand.cells);
  const round = mix(p.round, q.round) * swelling(strand, row);
  const bow = Math.sin(Math.PI * Math.min(1, Math.max(0, (row - strand.start) / (strand.end - strand.start)))) ** 2;
  return [
    mix(p.x, q.x) + bow * strand.way[1] + round * Math.cos(angle) + mix(p.restX, q.restX),
    mix(p.z, q.z) + bow * strand.way[2] + round * Math.sin(angle) + mix(p.restZ, q.restZ),
  ];
}

/**
 * The line that old glass is drawn thin towards: from junction to junction, and only part of the way out to the loop
 * itself. So stems part at a narrow angle, and bend outwards near their mouths. Both sides of a junction agree on it.
 */
function heart(strand: Strand, row: number, step: number): [number, number] {
  const p = shaped(strand.from, strand, strand.first, row);
  const q = shaped({ ...strand.to, row: strand.end }, strand, strand.first, row);
  const at = Math.min(1, Math.max(0, (row - strand.start) / (strand.end - strand.start)));
  const [w, bow] = [smooth(at), Math.sin(Math.PI * at) ** 2];
  // A loop that soon meets another junction goes there without a detour
  const out = bow * (0.08 + 0.36 * smooth((strand.end - strand.start) / (60 * step) - 1));
  const mix = (u: number, v: number, way: number, from: number, to: number) => {
    const line = from + (to - from) * w;
    return line + out * (u + (v - u) * w + bow * way - line);
  };
  return [mix(p.x, q.x, strand.way[1], strand.from.x, strand.to.x), mix(p.z, q.z, strand.way[2], strand.from.z, strand.to.z)];
}

/** Draw a point of the mesh towards the place where loops touch. Rays stay rays, and the surface does not change. */
function gathered(j: Junction, row0: number, cell: number, row: number): { cell: number; row: number; far: number } {
  const unit = TURN / j.cells;
  const k = cell - j.first;
  // The touching place is between the last cell and the first of each smaller loop
  const off = ((k + 0.5) % j.cells) * unit;
  const across = off > Math.PI ? off - TURN : off;
  const along = (row - row0) * j.rate;
  const far = Math.hypot(across, along);
  if (far >= GATHER) return { cell, row, far };
  const keep = 1 - (1 - far / GATHER) ** 2;
  return { cell: cell + (across * (keep - 1)) / unit, row: row0 + (along * keep) / j.rate, far: far * keep };
}

/**
 * The whole vessel over one period. `fine` is how many cells go round the smallest loop, and `spread` draws the loops
 * closer together for a narrow screen.
 */
export function buildVessel(fine: number, spread = 1): Vessel {
  const cells = UNITS * fine;
  const step = fine / 32;
  const rows = Math.round(PERIOD * step);
  const junctions = HISTORY.map((e): Junction => {
    const [small, large] = [radius(e.units), radius(2 * e.units)];
    // The level at which loops of this size stand 2 × reach apart. Drawn too close they would first swing out and then back.
    const reach = e.reach * Math.sqrt(spread);
    let c = (2 * small) / reach;
    for (let i = 0; i < 30; i++) c *= small / reach / widen(c);
    return {
      row: Math.floor(e.time * step) + 0.5, join: e.join, first: e.first * fine, cells: e.units * fine,
      x: e.x * spread, z: e.z, turn: e.turn, small, large, depth: Math.max(0.3, -Math.log(c)), rate: 0, ways: e.ways.map(([swell, x, z]) => [1 + (swell - 1) * (0.55 + 0.45 * spread), x * spread, z]),
    };
  }).sort((a, b) => a.row - b.row);

  // Follow the loops twice round the period, so that each is met with both of its ends
  const strands: Strand[] = [];
  const open: Omit<Strand, 'end' | 'to'>[] = [];
  for (const lap of [0, 1]) for (const j of junctions) {
    const row = j.row + lap * rows;
    const [halves, whole] = [[0, j.cells].map((d) => ({ first: j.first + d, cells: j.cells })), [{ first: j.first, cells: 2 * j.cells }]];
    for (const loop of j.join ? halves : whole) {
      const at = open.findIndex((o) => o.first === loop.first && o.cells === loop.cells);
      if (at < 0) continue;
      const [found] = open.splice(at, 1);
      if (found.start < rows) strands.push({ ...found, end: row, to: j });
    }
    (j.join ? whole : halves).forEach((loop, i) => open.push({ ...loop, start: row, from: j, way: j.ways[i] }));
  }

  for (const j of junctions) j.rate = SWEEP / Math.min(...strands.filter((s) => s.from === j || s.to === j).map((s) => s.end - s.start));

  const points = new Float32Array(3 * (cells * (rows + 1) + junctions.length));
  const hearts = new Float32Array(4 * (cells * (rows + 1) + junctions.length));
  const outward = new Float32Array(2 * (cells * (rows + 1) + junctions.length));
  const index: number[] = [];
  const starts = new Uint32Array(rows + 1);
  /** The size and first cell of the loop that each cell is in, row by row */
  const loops = Array.from({ length: rows + 1 }, () => [new Uint16Array(cells), new Uint16Array(cells)]);
  for (const s of strands) for (let lap = 0; lap < 2; lap++) {
    const shift = lap * rows;
    for (let row = Math.max(0, Math.ceil(s.start - shift)); row <= Math.min(rows, Math.floor(s.end - shift)); row++) {
      const at: [number, number][] = [];
      for (let k = 0; k < s.cells; k++) {
        const cell = s.first + k;
        const [p, q] = [gathered(s.from, s.start, cell, row + shift), gathered(s.to, s.end, cell, row + shift)];
        const g = p.far < q.far ? p : q;
        const [x, z] = onStrand(s, g.cell, g.row);
        const v = row * cells + cell;
        points.set([x, z, g.row - shift], 3 * v);
        const [h0, h1] = [heart(s, g.row - 0.5, step), heart(s, g.row + 0.5, step)];
        hearts.set([(h0[0] + h1[0]) / 2, (h0[1] + h1[1]) / 2, h1[0] - h0[0], h1[1] - h0[1]], 4 * v);
        at.push([x, z]);
        outward[2 * v] = smooth(Math.min(p.far, q.far) / 1.3);
        loops[row][0][cell] = s.first;
        loops[row][1][cell] = s.cells;
      }
      for (let k = 0; k < s.cells; k++) {
        const [a, b] = [at[(k + s.cells - 1) % s.cells], at[(k + 1) % s.cells]];
        const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
        const much = outward[2 * (row * cells + s.first + k)] / Math.max(1e-9, Math.hypot(dx, dz));
        outward.set([dz * much, -dx * much], 2 * (row * cells + s.first + k));
      }
    }
  }
  junctions.forEach((j, i) => {
    points.set([j.x, j.z, j.row], 3 * (cells * (rows + 1) + i));
    hearts.set([j.x, j.z, 0, 0], 4 * (cells * (rows + 1) + i));
  });

  const next = (row: number, cell: number) => {
    const [first, size] = [loops[row][0][cell], loops[row][1][cell]];
    return first + ((cell - first + 1) % size);
  };
  for (let row = 0; row < rows; row++) {
    starts[row] = index.length;
    const [here, there] = [row * cells, (row + 1) * cells];
    for (let cell = 0; cell < cells; cell++) {
      const [n, m] = [next(row, cell), next(row + 1, cell)];
      if (n === m) index.push(here + cell, there + cell, here + n, here + n, there + cell, there + n);
    }
    // Where the loops change partners, eight points are left round a hole. The middle of the junction closes it.
    junctions.forEach((j, i) => {
      if (Math.floor(j.row) !== row) return;
      const middle = cells * (rows + 1) + i;
      const rim: number[] = [];
      let cell = j.first + j.cells - 1;
      for (let half = 0; half < 2; half++) {
        const n = next(row, cell);
        rim.push(here + cell, here + n, there + n);
        // On the next row, somebody else comes before n
        cell = [j.first + j.cells - 1, j.first + 2 * j.cells - 1].find((c) => next(row + 1, c) === n)!;
        rim.push(there + cell);
      }
      rim.forEach((v, k) => index.push(middle, rim[(k + 1) % 8], v));
    });
  }
  starts[rows] = index.length;
  return { cells, rows, strands, junctions, points, hearts, outward, index: new Uint32Array(index), starts };
}
