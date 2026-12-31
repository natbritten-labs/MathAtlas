/**
 * The seventeen wallpaper groups, as lists of motions.
 *
 * Each group is written the way crystallographers do: what happens to a point (x, y), measured along the two shortest
 * steps by which the pattern repeats. Together with those steps, the list gives every symmetry of the pattern.
 * cm and cmm use the diamond-shaped cell that belongs to one step, instead of the usual rectangle that holds two.
 */

type Pair = [number, number];

/** The motion that takes (x, y) to (a·x + b·y + e, c·x + d·y + f) */
export interface Motion { a: number; b: number; c: number; d: number; e: number; f: number }

export interface WallpaperGroup {
  name: string;
  /** One motion for each kind, measured along the steps. Every other symmetry adds whole steps to one of these. */
  motions: Motion[];
  /** The two steps, for a cell of area 1 */
  steps: [Pair, Pair];
}

const ROOT = Math.sqrt(Math.sqrt(3) / 2);
/** p1 and p2 allow a cell of any shape, five groups any rectangle and two any diamond. These were chosen to suit the sprig. */
const oblique = (lean: number, ratio: number): [Pair, Pair] => [[ratio, 0], [lean / ratio, 1 / ratio]];
const rectangle = (ratio: number): [Pair, Pair] => [[ratio, 0], [0, 1 / ratio]];
const diamond = (ratio: number): [Pair, Pair] => [[ratio * Math.SQRT1_2, Math.SQRT1_2 / ratio], [-ratio * Math.SQRT1_2, Math.SQRT1_2 / ratio]];
const SQUARE = rectangle(1);
const HEXAGONAL: [Pair, Pair] = [[1 / ROOT, 0], [-0.5 / ROOT, ROOT]];

/** Read '-x+1/2,y' and the like */
function parse(text: string): Motion {
  const [first, second] = text.split(',').map((part) => {
    const terms = part.match(/[+-]?(x|y|1\/2)/g) ?? [];
    const of = (letter: string) => { const t = terms.find((s) => s.endsWith(letter)); return t ? (t.startsWith('-') ? -1 : 1) : 0; };
    return [of('x'), of('y'), of('1/2') / 2];
  });
  return { a: first[0], b: first[1], e: first[2], c: second[0], d: second[1], f: second[2] };
}

const P3 = 'x,y -y,x-y -x+y,-x';
const P4 = 'x,y -x,-y -y,x y,-x';
const P6 = `${P3} -x,-y y,-x+y x-y,x`;
const TABLE: [string, [Pair, Pair], string][] = [
  ['p1', oblique(0.3, 0.92), 'x,y'],
  ['p2', oblique(0.3, 1.1), 'x,y -x,-y'],
  ['pm', rectangle(1.2), 'x,y -x,y'],
  ['pg', rectangle(1.2), 'x,y -x,y+1/2'],
  ['cm', diamond(1.1), 'x,y y,x'],
  ['pmm', rectangle(0.95), 'x,y -x,-y -x,y x,-y'],
  ['pmg', rectangle(1.1), 'x,y -x,-y -x+1/2,y x+1/2,-y'],
  ['pgg', rectangle(1.1), 'x,y -x,-y -x+1/2,y+1/2 x+1/2,-y+1/2'],
  ['cmm', diamond(0.9), 'x,y -x,-y y,x -y,-x'],
  ['p4', SQUARE, P4],
  ['p4m', SQUARE, `${P4} -x,y x,-y y,x -y,-x`],
  ['p4g', SQUARE, `${P4} -x+1/2,y+1/2 x+1/2,-y+1/2 y+1/2,x+1/2 -y+1/2,-x+1/2`],
  ['p3', HEXAGONAL, P3],
  ['p3m1', HEXAGONAL, `${P3} -y,-x -x+y,y x,x-y`],
  ['p31m', HEXAGONAL, `${P3} y,x x-y,-y -x,-x+y`],
  ['p6', HEXAGONAL, P6],
  ['p6m', HEXAGONAL, `${P6} -y,-x -x+y,y x,x-y y,x x-y,-y -x,-x+y`],
];

export const WALLPAPER_GROUPS: WallpaperGroup[] = TABLE.map(([name, steps, list]) => ({ name, steps, motions: list.split(' ').map(parse) }));

/** Do n, and then m */
export const compose = (m: Motion, n: Motion): Motion => ({
  a: m.a * n.a + m.b * n.c, b: m.a * n.b + m.b * n.d, c: m.c * n.a + m.d * n.c, d: m.c * n.b + m.d * n.d,
  e: m.a * n.e + m.b * n.f + m.e, f: m.c * n.e + m.d * n.f + m.f,
});

export const move = (m: Motion, [x, y]: Pair): Pair => [m.a * x + m.b * y + m.e, m.c * x + m.d * y + m.f];

/** One motion in ordinary coordinates, with i and j whole steps added. Every copy has the same share, `area`, of the plane. */
function placed(group: WallpaperGroup, area: number, m: Motion, i: number, j: number): Motion {
  const size = Math.sqrt(area * group.motions.length);
  const [[p, q], [r, s]] = group.steps.map(([x, y]) => [x * size, y * size]);
  const cell: Motion = { a: p, b: r, c: q, d: s, e: 0, f: 0 };
  const flat = p * s - q * r;
  const back: Motion = { a: s / flat, b: -r / flat, c: -q / flat, d: p / flat, e: 0, f: 0 };
  return compose(cell, compose({ ...m, e: m.e + i, f: m.f + j }, back));
}

/** Every symmetry that takes `point` to a place no more than (across, up) from `centre` */
export function symmetries(group: WallpaperGroup, area: number, point: Pair, centre: Pair, across: number, up: number): Motion[] {
  const [p, q] = [placed(group, area, group.motions[0], 1, 0), placed(group, area, group.motions[0], 0, 1)];
  const flat = p.e * q.f - p.f * q.e;
  const found: Motion[] = [];
  for (const m of group.motions) {
    const [x, y] = move(placed(group, area, m, 0, 0), point);
    // The corners of the window, counted in steps, say how far to look
    const count = [[-across, -up], [across, -up], [-across, up], [across, up]].map(([u, v]) => {
      const [dx, dy] = [centre[0] + u - x, centre[1] + v - y];
      return [(dx * q.f - dy * q.e) / flat, (dy * p.e - dx * p.f) / flat];
    });
    const range = (k: number) => [Math.ceil(Math.min(...count.map((c) => c[k])) - 1e-9), Math.floor(Math.max(...count.map((c) => c[k])) + 1e-9)];
    const [[i0, i1], [j0, j1]] = [range(0), range(1)];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const s = placed(group, area, m, i, j);
      const at = move(s, point);
      if (Math.abs(at[0] - centre[0]) <= across && Math.abs(at[1] - centre[1]) <= up) found.push(s);
    }
  }
  return found;
}

/** What a motion of the plane is. `at` is a point that a turn, mirror or glide keeps on its centre or its line. */
export type Rule =
  | { kind: 'step'; motion: Motion; slide: Pair }
  | { kind: 'turn'; motion: Motion; at: Pair; order: number }
  | { kind: 'mirror'; motion: Motion; at: Pair; along: Pair }
  | { kind: 'glide'; motion: Motion; at: Pair; along: Pair; slide: Pair };

const TINY = 1e-6;

export function classify(m: Motion): Rule {
  if (m.a * m.d - m.b * m.c > 0) {
    if (Math.hypot(m.a - 1, m.b) < TINY) return { kind: 'step', motion: m, slide: [m.e, m.f] };
    // The point that stays put solves (1 − M)·p = (e, f)
    const det = (1 - m.a) * (1 - m.d) - m.b * m.c;
    const at: Pair = [((1 - m.d) * m.e + m.b * m.f) / det, (m.c * m.e + (1 - m.a) * m.f) / det];
    return { kind: 'turn', motion: m, at, order: Math.round((2 * Math.PI) / Math.abs(Math.atan2(m.c, m.a))) };
  }
  const half = Math.atan2(m.c, m.a) / 2;
  const along: Pair = [Math.cos(half), Math.sin(half)];
  const far = m.e * along[0] + m.f * along[1];
  const slide: Pair = [far * along[0], far * along[1]];
  const at: Pair = [(m.e - slide[0]) / 2, (m.f - slide[1]) / 2];
  return Math.abs(far) < TINY ? { kind: 'mirror', motion: m, at, along } : { kind: 'glide', motion: m, at, along, slide };
}

/** How far a point is from the centre or the line of a rule */
export function away(rule: Rule, [x, y]: Pair): number {
  if (rule.kind === 'step') return Infinity;
  const [dx, dy] = [x - rule.at[0], y - rule.at[1]];
  return rule.kind === 'turn' ? Math.hypot(dx, dy) : Math.abs(dx * rule.along[1] - dy * rule.along[0]);
}

/**
 * The rules worth showing near a point: one smallest turn for each centre, every mirror, and the shortest glide along each
 * line that is not a mirror. The nearest steps come last, for a pattern that has nothing else.
 */
export function rulesNear(group: WallpaperGroup, area: number, point: Pair, reach: number): Rule[] {
  const cell = Math.sqrt(area * group.motions.length);
  const wide = 2 * (reach + 2 * cell);
  const all = symmetries(group, area, point, point, wide, wide).map(classify);
  const best = new Map<string, Rule>();
  const size = (r: Rule) => (r.kind === 'turn' ? -r.order + (r.motion.c > 0 ? 0 : 0.5) : r.kind === 'mirror' ? -1 : Math.hypot(...r.slide));
  const steps: Rule[] = [];
  for (const rule of all) {
    if (rule.kind === 'step') { if (Math.hypot(...rule.slide) > TINY) steps.push(rule); continue; }
    if (away(rule, point) > reach) continue;
    // A line is named by its direction and how far it passes from the origin
    const name = (rule.kind === 'turn' ? rule.at : [Math.atan2(rule.along[1], rule.along[0]), rule.at[0] * rule.along[1] - rule.at[1] * rule.along[0]])
      .map((v) => Math.round(v * 1e4) + 0).join();
    const key = `${rule.kind === 'turn' ? 'turn' : 'line'} ${name}`;
    const was = best.get(key);
    if (!was || size(rule) < size(was) - TINY) best.set(key, rule);
  }
  steps.sort((a, b) => size(a) - size(b));
  return [...best.values(), ...steps.slice(0, 2)];
}

/** A copy's place: x, y, how far it is turned, and how far it is turned over first about its own upright line (0 or half a turn) */
export type Place = [number, number, number, number];

export function placeOf(m: Motion): Place {
  const over = m.a * m.d - m.b * m.c < 0;
  return [m.e, m.f, over ? Math.atan2(-m.c, -m.a) : Math.atan2(m.c, m.a), over ? Math.PI : 0];
}

/** A rule as something to perform: hold the wall at a point, turn it, turn it over along a line, and slide it along that line */
export interface Gesture { at: Pair; line: Pair; turn: number; over: number; slide: number }

export function gestureOf(rule: Rule, near: Pair): Gesture {
  const still = { at: near, line: [1, 0] as Pair, turn: 0, over: 0, slide: 0 };
  if (rule.kind === 'turn') return { ...still, at: rule.at, turn: Math.atan2(rule.motion.c, rule.motion.a) };
  if (rule.kind === 'step') {
    const slide = Math.hypot(...rule.slide);
    return { ...still, slide, line: [rule.slide[0] / slide, rule.slide[1] / slide] };
  }
  const [u, v] = rule.along;
  const far = (near[0] - rule.at[0]) * u + (near[1] - rule.at[1]) * v;
  return {
    at: [rule.at[0] + far * u, rule.at[1] + far * v], line: [u, v], turn: 0, over: Math.PI,
    slide: rule.kind === 'glide' ? rule.slide[0] * u + rule.slide[1] * v : 0,
  };
}
