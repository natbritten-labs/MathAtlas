import * as THREE from 'three';
import {
  addNotes, addShape, buildVessel, loudest, notesOf, pluckNotes, pureNote, silence, swelling, type Notes, type Strand,
} from '@/lib/string-theory/worldsheet';

const TURN = 2 * Math.PI;
/** Rows worked out before they are shown. Near a junction the mesh is drawn together, and a row can lie a few rows from its own time. */
const AHEAD = 9;
/** How wide a pluck is, in radians of its loop */
const PLUCK = 0.42;
/** How much of a trip round its loop a wave makes while as many rows pass as the loop has cells. Time is drawn stretched, so that the ribs climb. */
const CLIMB = 0.46;

/** What a loop is playing. Every part keeps the row at which its time began. */
interface Playing {
  strand: Strand;
  start: number;
  /** The waves that came through the junction, which die down as the loop finds its own notes */
  carried: Notes;
  own: Notes;
  /** What you added */
  yours: { notes: Notes; from: number; drawn: number }[];
}

/**
 * The notes a loop takes up. In the theory what comes out of a junction is a matter of chance; here it is chosen for its
 * looks. They are low notes, so that the ribs are broad.
 */
function ownNotes(k: number, cells: number, whole: number, note: number): Notes {
  const size = 0.04 * (cells / whole) ** 0.7;
  if (note) return pureNote(note, size * (note < 4 ? 1.25 : 0.9), k % 2 ? 0 : size * 0.3, k);
  const sets: [number, number, number][] = [[1, 1, 0], [1, 0, 1], [1.3, 0.8, 0.12], [1, 0, 0.9], [1.3, 0.8, 0], [1, 0.5, 0.45]];
  const [n, r, l] = sets[k % sets.length];
  // A longer string has room for more waves
  return pureNote(Math.round(n * (3 + 3 * Math.sqrt(cells / whole))), size * r, size * l, k * 1.7);
}

/** Old glass is drawn out to this much of its first width, as a glassblower pulls a stem */
export const THIN = 0.36;
/** How wide glass is drawn at a depth under its rim, against the loop that made it */
export const tight = (deep: number, lip: number) => THIN + (1 - THIN) * Math.exp(-Math.max(0, deep) / lip);

/** The glass and the loops at its rims, worked out row by row as time runs */
export function createVessel(fine: number, spread: number, rise: number) {
  const plan = buildVessel(fine, spread);
  const { cells, rows, strands, points, hearts, outward } = plan;
  // A wide loop is drawn swinging further, in proportion
  for (const s of strands) for (let r = Math.ceil(s.start); r < s.end; r++) for (const row of r % rows ? [r % rows] : [0, rows]) {
    const wide = swelling(s, r) ** 0.85;
    for (let k = 0; k < 2 * s.cells; k++) outward[2 * (row * cells + s.first) + k] *= wide;
  }
  const many = points.length / 3;
  const pos = new Float32Array(3 * many);
  const skin = new Float32Array(4 * many); // the normal, and how far the string is pushed out
  const grid = new Float32Array(2 * many);
  for (let v = 0; v < many; v++) {
    pos.set([points[3 * v], -points[3 * v + 2] * rise, points[3 * v + 1]], 3 * v);
    grid[2 * v] = v % cells;
    grid[2 * v + 1] = Math.floor(v / cells);
  }
  plan.junctions.forEach((j, i) => {
    const v = cells * (rows + 1) + i;
    // Between the two loops is outside the glass: before a joining, after a parting. This y runs back in time.
    skin.set([0, j.join ? 1 : -1, 0, 0], 4 * v);
    grid.set([j.first, j.row], 2 * v);
  });

  const attributes = {
    position: new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage),
    aSkin: new THREE.BufferAttribute(skin, 4).setUsage(THREE.DynamicDrawUsage),
    aGrid: new THREE.BufferAttribute(grid, 2),
    aHeart: new THREE.BufferAttribute(hearts, 4),
  };
  const index = new THREE.BufferAttribute(plan.index, 1);
  const shape = () => {
    const g = new THREE.BufferGeometry();
    Object.entries(attributes).forEach(([name, a]) => g.setAttribute(name, a));
    g.setIndex(index);
    return g;
  };
  const glass = shape();

  const alive = Array.from({ length: rows }, (_, row) => strands.flatMap((s, k) => (
    [0, rows].filter((d) => s.start < row + d && s.end > row + d).map((d) => ({ s, k, d })))));
  const playing = new Map<number, Playing>();
  const shapeNow = new Float64Array(cells);
  const rateNow = new Float64Array(cells);
  let last = -1; // the newest row
  let first = 0; // the oldest that has been worked out
  let note = 0;
  let changed = -1e9; // when the note was chosen
  let before = 0;     // and what it was before
  let pull: { cell: number; height: number; drawn: number } | null = null; // `drawn` follows the hand over a few rows, so that the glass does not break off

  const angle = (p: Playing, row: number, from: number) => ((row - from) * CLIMB * TURN) / p.strand.cells;
  const add = (p: Playing, notes: Notes, row: number, from: number, gain: number) => {
    if (gain) addShape(notes, angle(p, row, from), p.strand.cells, shapeNow, p.strand.first, gain, rateNow);
  };
  const soft = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

  const sound = (p: Playing, k: number, row: number) => {
    // A loop finds its own notes soon after it is made
    const g = soft((row - p.start) / (rows / 22));
    add(p, p.carried, row, p.start, 1 - g);
    const w = soft((row - changed) / (0.09 * cells));
    if (w < 1) add(p, ownNotes(k, p.strand.cells, cells, before), row, p.start, g * (1 - w));
    if (w > 0) add(p, p.own, row, p.start, g * w);
    for (const y of p.yours) add(p, y.notes, row, y.from, y.drawn + (1 - y.drawn) * soft((row - y.from) / (0.07 * cells)));
    if (pull && pull.cell >= p.strand.first && pull.cell < p.strand.first + p.strand.cells) {
      const at = (TURN * (pull.cell - p.strand.first + 0.5)) / p.strand.cells;
      addShape(pluckNotes(at, pull.drawn, PLUCK), 0, p.strand.cells, shapeNow, p.strand.first);
    }
  };

  const dirty: number[] = [];
  const normal = (row: number) => {
    const here = ((row % rows) + rows) % rows;
    const [above, below] = [(here + rows - 1) % rows, here + 1];
    for (const { s } of alive[here]) for (let k = 0; k < s.cells; k++) {
      const cell = s.first + k;
      const v = here * cells + cell;
      const [a, b] = [here * cells + s.first + ((k + s.cells - 1) % s.cells), here * cells + s.first + ((k + 1) % s.cells)];
      const [c, d] = [above * cells + cell, below * cells + cell];
      const [ux, uy, uz] = [pos[3 * b] - pos[3 * a], pos[3 * b + 1] - pos[3 * a + 1], pos[3 * b + 2] - pos[3 * a + 2]];
      let wy = pos[3 * d + 1] - pos[3 * c + 1];
      if (wy > 0) wy -= rows * rise;
      const [wx, wz] = [pos[3 * d] - pos[3 * c], pos[3 * d + 2] - pos[3 * c + 2]];
      const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
      const size = Math.hypot(n[0], n[1], n[2]) || 1;
      for (let q = 0; q < 3; q++) skin[4 * v + q] = n[q] / size;
      if (here === 0) for (let q = 0; q < 3; q++) skin[4 * (rows * cells + cell) + q] = n[q] / size;
    }
    dirty.push(here);
  };

  const advance = () => {
    const row = ++last;
    const here = row % rows;
    for (const k of playing.keys()) if (!alive[here].some((x) => x.k === k)) playing.delete(k);
    const fresh = alive[here].filter((x) => !playing.has(x.k));
    for (const { s, k } of fresh) {
      // The loops before the junction, laid end to end, are the loops after it
      const slice = (a: Float64Array, gain: number) => Float64Array.from(a.subarray(s.first, s.first + s.cells), (x) => x * gain);
      playing.set(k, {
        strand: s, start: row - 1, own: ownNotes(k, s.cells, cells, note), yours: [],
        carried: notesOf(slice(shapeNow, 1), slice(rateNow, 1)),
      });
    }
    if (pull) pull.drawn += (pull.height - pull.drawn) * 0.3;
    shapeNow.fill(0);
    rateNow.fill(0);
    for (const { k } of alive[here]) sound(playing.get(k)!, k, row);
    for (const v0 of here ? [here * cells] : [0, rows * cells]) for (let cell = 0; cell < cells; cell++) {
      const v = v0 + cell;
      const u = shapeNow[cell];
      pos[3 * v] = points[3 * v] + u * outward[2 * v];
      pos[3 * v + 2] = points[3 * v + 1] + u * outward[2 * v + 1];
      skin[4 * v + 3] = u * Math.hypot(outward[2 * v], outward[2 * v + 1]);
    }
    if (row > first) normal(row - 1);
  };

  const strip = () => new THREE.DataTexture(new Float32Array(cells * 2 * 4), cells, 2, THREE.RGBAFormat, THREE.FloatType);
  const ring = strip();
  /** Where the glass enters the water, in the same form */
  const wake = strip();
  const loops: { k: number; first: number; cells: number; wide: number }[] = [];

  /** The loops of one moment, between two rows, as far drawn in as they are by now */
  const trace = (into: THREE.DataTexture, moment: number, thin: number) => {
    const a = Math.floor(moment) % rows;
    const lap = Math.floor(moment) - a;
    /** The time at which a cell is drawn in a row */
    const timeAt = (row: number, cell: number) => points[3 * ((row % rows) * cells + cell) + 2] + row - (row % rows);
    const data = into.image.data as Float32Array;
    if (into === ring) loops.length = 0;
    for (const { s, k } of alive[a]) {
      let wide = 0;
      for (let i = 0; i < s.cells; i++) {
        const cell = s.first + i;
        // The two rows on either side of the moment, for this cell
        let row = lap + a;
        while (row > first && timeAt(row, cell) > moment) row--;
        while (row < last - 1 && timeAt(row + 1, cell) <= moment) row++;
        const [from, to] = [timeAt(row, cell), timeAt(row + 1, cell)];
        const t = Math.min(1, Math.max(0, (moment - from) / (to - from)));
        const [v, w] = [(row % rows) * cells + cell, ((row + 1) % rows) * cells + cell];
        for (const q of [0, 1]) {
          const here = pos[3 * v + 2 * q] + (pos[3 * w + 2 * q] - pos[3 * v + 2 * q]) * t;
          const middle = hearts[4 * v + q] + (hearts[4 * w + q] - hearts[4 * v + q]) * t;
          data[4 * cell + q] = middle + thin * (here - middle);
        }
        data[4 * cell + 2] = skin[4 * v + 3] * thin;
        data[4 * (cells + cell)] = s.first + ((i + 1) % s.cells);
        data[4 * (cells + cell) + 1] = s.first + ((i + s.cells - 1) % s.cells);
      }
      // The mean radius, from the way round
      for (let i = 0; i < s.cells; i++) {
        const [p, q] = [4 * (s.first + i), 4 * (s.first + ((i + 1) % s.cells))];
        wide += Math.hypot(data[q] - data[p], data[q + 1] - data[p + 1]) / TURN;
      }
      for (let i = 0; i < s.cells; i++) data[4 * (s.first + i) + 3] = wide;
      if (into === ring) loops.push({ k, first: s.first, cells: s.cells, wide });
    }
    into.needsUpdate = true;
  };

  return {
    cells, rows, glass, ring, wake,
    get last() { return last; },
    get first() { return first; },
    /** Begin at this row. The loop there may already be playing something, since the row `from`. */
    begin(row: number, lead?: { notes: Notes; from: number }) {
      last = row - 1;
      first = row;
      playing.clear();
      if (lead) for (const { s, k } of alive[row % rows]) playing.set(k, { strand: s, start: lead.from, carried: silence(), own: lead.notes, yours: [] });
    },
    /** Before time is drawn: the one loop of this row plays these notes, each at its own loudness */
    solo(row: number, time: number, parts: [Notes, number][]) {
      shapeNow.fill(0);
      for (const [notes, gain] of parts) addShape(notes, (time * CLIMB * TURN) / cells, cells, shapeNow, 0, gain);
      const data = ring.image.data as Float32Array;
      const here = row % rows;
      loops.length = 0;
      loops.push({ k: alive[here][0].k, first: 0, cells, wide: 1 });
      for (let cell = 0; cell < cells; cell++) {
        const v = here * cells + cell;
        const u = shapeNow[cell];
        data.set([points[3 * v] + u * outward[2 * v], points[3 * v + 1] + u * outward[2 * v + 1], u, 1], 4 * cell);
        data.set([(cell + 1) % cells, (cell + cells - 1) % cells], 4 * (cells + cell));
      }
      ring.needsUpdate = true;
    },
    /** Work out everything up to `now`, and choose which triangles to draw: those of the last `deep` rows, down to the water */
    run(now: number, deep: number, lip: number) {
      dirty.length = 0;
      while (last < now + AHEAD) advance();
      const whole = dirty.length > rows / 3;
      for (const a of [attributes.position, attributes.aSkin]) {
        a.clearUpdateRanges();
        if (!whole) for (const row of dirty) for (const r of [row, row + 1, ...(row === 0 ? [rows] : row === rows - 1 ? [0] : [])]) a.addUpdateRange(r * cells * a.itemSize, cells * a.itemSize);
        if (dirty.length) a.needsUpdate = true;
      }
      const { starts } = plan;
      const newest = (last - 1) % rows;
      glass.clearGroups();
      const depth = Math.min(Math.ceil(deep) + 2 * AHEAD, last - 1 - first, rows - 4);
      const from = Math.max(0, newest - depth);
      glass.addGroup(starts[from], starts[newest] - starts[from], 0);
      const old = depth - newest;
      if (old > 0) glass.addGroup(starts[rows - old], starts[rows] - starts[rows - old], 0);
      trace(ring, now, 1);
      if (now - deep > first + 2) trace(wake, now - deep, tight(deep * rise, lip));
    },
    /** The middle of the glass that this cell left at a row, as thin as it is now, for the histories of points */
    middleOf(cell: number, row: number, thin: number) {
      const here = row % rows;
      const { s } = alive[here].find((x) => cell >= x.s.first && cell < x.s.first + x.s.cells)!;
      let [x, z] = [0, 0];
      for (let i = 0; i < s.cells; i++) { x += points[3 * (here * cells + s.first + i)] / s.cells; z += points[3 * (here * cells + s.first + i) + 1] / s.cells; }
      const v = 4 * (here * cells + s.first);
      return [hearts[v] + thin * (x - hearts[v]), hearts[v + 1] + thin * (z - hearts[v + 1])];
    },
    /** How far this cell can be pulled: a good part of the size of its loop */
    limit(cell: number) {
      const loop = loops.find((l) => cell >= l.first && cell < l.first + l.cells);
      const v = 2 * ((last % rows) * cells + cell);
      return loop ? (0.42 * loop.wide) / Math.max(0.5, Math.hypot(outward[v], outward[v + 1])) : 0;
    },
    /** Hold the string pulled out here, or let it be */
    hold(cell: number, height: number) { pull = { cell, height, drawn: pull?.cell === cell ? pull.drawn : 0 }; },
    drop() { pull = null; },
    /** Let go: the bump runs off both ways. Gives its strongest notes. */
    release(): number[] {
      const loop = pull && loops.find((l) => pull!.cell >= l.first && pull!.cell < l.first + l.cells);
      const p = loop && playing.get(loop.k);
      if (!pull || !p) { pull = null; return []; }
      const notes = pluckNotes((TURN * (pull.cell - p.strand.first + 0.5)) / p.strand.cells, pull.height, PLUCK);
      // So that many plucks do not tear the glass, older ones make room
      for (const y of p.yours) addNotes(y.notes, y.notes, -0.4);
      p.yours = [...p.yours.slice(-4), { notes, from: last, drawn: Math.min(1, Math.max(0, pull.drawn / pull.height)) }];
      pull = null;
      return loudest(notes, 2);
    },
    play(n: number) {
      before = note;
      note = n;
      changed = last;
      for (const [k, p] of playing) p.own = ownNotes(k, p.strand.cells, cells, n);
    },
    dispose() { glass.dispose(); ring.dispose(); wake.dispose(); },
  };
}
