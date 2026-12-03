/**
 * Billiard tables built from straight walls, circular arcs and elliptical
 * arcs, and a ball that moves in straight lines and reflects off them.
 *
 * A ball at p moving in unit direction d hits the first wall at p + t·d and
 * leaves with d − 2(d·n)n, where n is the wall's normal there. That is the
 * whole of the dynamics; everything else in the module is about what this
 * one rule does over many bounces.
 *
 * The outer walls of a table are listed anticlockwise, which lets us measure
 * the arclength s of every bounce along the boundary. With the cosine of the
 * outgoing angle to the tangent, (s, cos θ) are Birkhoff's coordinates: the
 * phase space in which the whole motion becomes a map of a cylinder.
 */

export interface Vec {
  x: number;
  y: number;
}

export type Piece =
  | { kind: 'segment'; a: Vec; b: Vec }
  /** Arc of the circle about c, anticlockwise from angle `from` to `to` (to > from). */
  | { kind: 'arc'; c: Vec; r: number; from: number; to: number }
  /** Arc of the ellipse (x−cx)²/a² + (y−cy)²/b² = 1, anticlockwise in the parameter φ. */
  | { kind: 'ellipse'; c: Vec; a: number; b: number; from: number; to: number };

export interface Table {
  /** Outer boundary, anticlockwise and closed. */
  walls: Piece[];
  /** Scatterers inside the table (Sinai's disc); no Birkhoff coordinate. */
  obstacles: Piece[];
  /** Cumulative arclength at the start of each outer wall, and the total. */
  offsets: number[];
  perimeter: number;
}

const add = (p: Vec, q: Vec): Vec => ({ x: p.x + q.x, y: p.y + q.y });
export const sub = (p: Vec, q: Vec): Vec => ({ x: p.x - q.x, y: p.y - q.y });
const scale = (p: Vec, k: number): Vec => ({ x: p.x * k, y: p.y * k });
export const dot = (p: Vec, q: Vec) => p.x * q.x + p.y * q.y;
export const cross = (p: Vec, q: Vec) => p.x * q.y - p.y * q.x;
const norm = (p: Vec) => Math.hypot(p.x, p.y);

export function reflect(d: Vec, n: Vec): Vec {
  const k = 2 * dot(d, n) / dot(n, n);
  return { x: d.x - k * n.x, y: d.y - k * n.y };
}

const TWO_PI = 2 * Math.PI;

/** Does angle θ lie on the anticlockwise arc from `from` to `to`? */
function onArc(theta: number, from: number, to: number): boolean {
  const span = to - from;
  if (span >= TWO_PI - 1e-12) return true;
  const rel = (((theta - from) % TWO_PI) + TWO_PI) % TWO_PI;
  return rel <= span + 1e-12;
}

function ellipseArcLength(a: number, b: number, from: number, to: number, steps = 256): number {
  const h = (to - from) / steps;
  let total = 0;
  for (let i = 0; i <= steps; i++) {
    const phi = from + i * h;
    const w = i === 0 || i === steps ? 1 : i % 2 ? 4 : 2;
    total += w * Math.hypot(a * Math.sin(phi), b * Math.cos(phi));
  }
  return (total * h) / 3;
}

function pieceLength(piece: Piece): number {
  switch (piece.kind) {
    case 'segment':
      return norm(sub(piece.b, piece.a));
    case 'arc':
      return piece.r * (piece.to - piece.from);
    case 'ellipse':
      return ellipseArcLength(piece.a, piece.b, piece.from, piece.to);
  }
}

export function makeTable(walls: Piece[], obstacles: Piece[] = []): Table {
  const offsets: number[] = [];
  let total = 0;
  for (const w of walls) {
    offsets.push(total);
    total += pieceLength(w);
  }
  return { walls, obstacles, offsets, perimeter: total };
}

export interface Hit {
  t: number;
  point: Vec;
  normal: Vec;
  /** Index into walls, or −1 − i for obstacle i. */
  piece: number;
  /** Arclength along that piece from its start. */
  along: number;
}

/** Points on a ray closer than this to its start are ignored, so a ball never re-hits the wall it left. */
const T_MIN = 1e-9;

function hitPiece(piece: Piece, p: Vec, d: Vec): { t: number; normal: Vec; along: number } | null {
  if (piece.kind === 'segment') {
    const e = sub(piece.b, piece.a);
    const den = cross(d, e);
    if (Math.abs(den) < 1e-15) return null;
    const w = sub(piece.a, p);
    const t = cross(w, e) / den;
    const u = cross(w, d) / den;
    if (t <= T_MIN || u < -1e-12 || u > 1 + 1e-12) return null;
    return { t, normal: { x: -e.y, y: e.x }, along: u * norm(e) };
  }
  // Circle and ellipse: solve a quadratic in t, in coordinates where the curve is the unit circle.
  const sx = piece.kind === 'arc' ? piece.r : piece.a;
  const sy = piece.kind === 'arc' ? piece.r : piece.b;
  const ox = (p.x - piece.c.x) / sx;
  const oy = (p.y - piece.c.y) / sy;
  const dx = d.x / sx;
  const dy = d.y / sy;
  const A = dx * dx + dy * dy;
  const B = 2 * (ox * dx + oy * dy);
  const C = ox * ox + oy * oy - 1;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return null;
  const root = Math.sqrt(disc);
  let best: { t: number; normal: Vec; along: number } | null = null;
  for (const t of [(-B - root) / (2 * A), (-B + root) / (2 * A)]) {
    if (t <= T_MIN || (best && t >= best.t)) continue;
    const ux = ox + t * dx;
    const uy = oy + t * dy;
    const phi = Math.atan2(uy, ux);
    if (!onArc(phi, piece.from, piece.to)) continue;
    const rel = (((phi - piece.from) % TWO_PI) + TWO_PI) % TWO_PI;
    const along =
      piece.kind === 'arc' ? piece.r * rel : ellipseArcLength(piece.a, piece.b, piece.from, piece.from + rel, 48);
    best = { t, normal: { x: ux / sx, y: uy / sy }, along };
  }
  return best;
}

/** The first wall or obstacle the ray p + t·d meets. */
export function firstHit(table: Table, p: Vec, d: Vec): Hit | null {
  let best: Hit | null = null;
  const consider = (piece: Piece, index: number) => {
    const h = hitPiece(piece, p, d);
    if (h && (!best || h.t < best.t))
      best = { t: h.t, point: add(p, scale(d, h.t)), normal: h.normal, piece: index, along: h.along };
  };
  table.walls.forEach((w, i) => consider(w, i));
  table.obstacles.forEach((o, i) => consider(o, -1 - i));
  return best;
}

export interface Bounce {
  point: Vec;
  /** Direction after the bounce (unit). */
  dir: Vec;
  piece: number;
  /** Arclength position along the outer boundary, in [0, 1); NaN on obstacles. */
  s: number;
  /** Cosine of the angle between the outgoing direction and the anticlockwise tangent. */
  p: number;
}

function tangentAt(piece: Piece, normal: Vec): Vec {
  if (piece.kind === 'segment') {
    const e = sub(piece.b, piece.a);
    const l = norm(e);
    return { x: e.x / l, y: e.y / l };
  }
  // For an anticlockwise arc the outward normal turned a quarter turn anticlockwise.
  const l = norm(normal);
  return { x: -normal.y / l, y: normal.x / l };
}

/** Follow a ball for `bounces` reflections. */
export function shoot(table: Table, start: Vec, dir: Vec, bounces: number): Bounce[] {
  const out: Bounce[] = [];
  let p = start;
  let d = scale(dir, 1 / norm(dir));
  for (let i = 0; i < bounces; i++) {
    const h = firstHit(table, p, d);
    if (!h) break;
    d = reflect(d, h.normal);
    const l = norm(d);
    d = { x: d.x / l, y: d.y / l };
    let s = NaN;
    let pc = NaN;
    if (h.piece >= 0) {
      s = (table.offsets[h.piece] + h.along) / table.perimeter;
      s -= Math.floor(s);
      pc = dot(d, tangentAt(table.walls[h.piece], h.normal));
    }
    out.push({ point: h.point, dir: d, piece: h.piece, s, p: pc });
    p = h.point;
  }
  return out;
}

export interface Ball {
  pos: Vec;
  dir: Vec;
}

/**
 * Move a ball a distance `dist` along its path, reflecting as needed.
 * Returns the new state and the bounce points passed on the way.
 */
export function advance(table: Table, ball: Ball, dist: number): { ball: Ball; bounces: Vec[] } {
  let { pos, dir } = ball;
  let left = dist;
  const bounces: Vec[] = [];
  for (let guard = 0; guard < 10000 && left > 0; guard++) {
    const h = firstHit(table, pos, dir);
    if (!h || h.t > left) {
      pos = add(pos, scale(dir, left));
      left = 0;
      break;
    }
    pos = h.point;
    left -= h.t;
    const r = reflect(dir, h.normal);
    const l = norm(r);
    dir = { x: r.x / l, y: r.y / l };
    bounces.push(pos);
  }
  return { ball: { pos, dir }, bounces };
}

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export function circleTable(r = 1): Table {
  return makeTable([{ kind: 'arc', c: { x: 0, y: 0 }, r, from: 0, to: TWO_PI }]);
}

export function ellipseTable(a: number, b: number): Table {
  return makeTable([{ kind: 'ellipse', c: { x: 0, y: 0 }, a, b, from: 0, to: TWO_PI }]);
}

/** Bunimovich's stadium: two semicircles of radius r joined by straight sides of length 2L. */
export function stadiumTable(L: number, r = 1): Table {
  return makeTable([
    { kind: 'segment', a: { x: -L, y: -r }, b: { x: L, y: -r } },
    { kind: 'arc', c: { x: L, y: 0 }, r, from: -Math.PI / 2, to: Math.PI / 2 },
    { kind: 'segment', a: { x: L, y: r }, b: { x: -L, y: r } },
    { kind: 'arc', c: { x: -L, y: 0 }, r, from: Math.PI / 2, to: (3 * Math.PI) / 2 },
  ]);
}

/** Polygon from anticlockwise vertices. */
export function polygonTable(vertices: Vec[]): Table {
  return makeTable(
    vertices.map((a, i) => ({ kind: 'segment' as const, a, b: vertices[(i + 1) % vertices.length] }))
  );
}

/** Sinai's billiard: a square of half-width h with a disc of radius ρ removed from its centre. */
export function sinaiTable(h: number, rho: number): Table {
  const sq = polygonTable([
    { x: -h, y: -h },
    { x: h, y: -h },
    { x: h, y: h },
    { x: -h, y: h },
  ]);
  return makeTable(sq.walls, [{ kind: 'arc', c: { x: 0, y: 0 }, r: rho, from: 0, to: TWO_PI }]);
}

/**
 * Bunimovich's mushroom: a half-disc cap of radius R on a rectangular stem of
 * width w and height h. Orbits that stay in the cap are regular; orbits that
 * enter the stem are chaotic. Both kinds fill sets of positive area.
 */
export function mushroomTable(R: number, w: number, h: number): Table {
  const s = w / 2;
  return makeTable([
    { kind: 'segment', a: { x: -s, y: -h }, b: { x: s, y: -h } },
    { kind: 'segment', a: { x: s, y: -h }, b: { x: s, y: 0 } },
    { kind: 'segment', a: { x: s, y: 0 }, b: { x: R, y: 0 } },
    { kind: 'arc', c: { x: 0, y: 0 }, r: R, from: 0, to: Math.PI },
    { kind: 'segment', a: { x: -R, y: 0 }, b: { x: -s, y: 0 } },
    { kind: 'segment', a: { x: -s, y: 0 }, b: { x: -s, y: -h } },
  ]);
}

/** Point on the outer boundary at arclength fraction s, with its inward normal. */
function boundaryPoint(table: Table, s: number): { point: Vec; inward: Vec; tangent: Vec } {
  let target = (((s % 1) + 1) % 1) * table.perimeter;
  let i = table.offsets.findIndex((o, k) => target < o + pieceLength(table.walls[k]));
  if (i < 0) i = table.walls.length - 1;
  target -= table.offsets[i];
  const piece = table.walls[i];
  if (piece.kind === 'segment') {
    const e = sub(piece.b, piece.a);
    const l = norm(e);
    const tangent = { x: e.x / l, y: e.y / l };
    return { point: add(piece.a, scale(tangent, target)), tangent, inward: { x: -tangent.y, y: tangent.x } };
  }
  let phi: number;
  if (piece.kind === 'arc') phi = piece.from + target / piece.r;
  else {
    // invert arclength by bisection
    let lo = piece.from;
    let hi = piece.to;
    for (let k = 0; k < 40; k++) {
      const mid = (lo + hi) / 2;
      if (ellipseArcLength(piece.a, piece.b, piece.from, mid, 48) < target) lo = mid;
      else hi = mid;
    }
    phi = (lo + hi) / 2;
  }
  const sx = piece.kind === 'arc' ? piece.r : piece.a;
  const sy = piece.kind === 'arc' ? piece.r : piece.b;
  const point = { x: piece.c.x + sx * Math.cos(phi), y: piece.c.y + sy * Math.sin(phi) };
  const t = { x: -sx * Math.sin(phi), y: sy * Math.cos(phi) };
  const l = norm(t);
  const tangent = { x: t.x / l, y: t.y / l };
  return { point, tangent, inward: { x: -tangent.y, y: tangent.x } };
}

/** Start a ball on the boundary at Birkhoff coordinates (s, p): p = cos of the angle to the tangent. */
export function launchFromBoundary(table: Table, s: number, p: number): Ball {
  const { point, tangent, inward } = boundaryPoint(table, s);
  const q = Math.sqrt(Math.max(0, 1 - p * p));
  const dir = add(scale(tangent, p), scale(inward, q));
  // nudge inside so the first hit is the far wall
  return { pos: add(point, scale(dir, 1e-7)), dir };
}

/** Sample points along the walls, for drawing. */
export function outline(pieces: Piece[], perArc = 96): Vec[][] {
  return pieces.map((piece) => {
    if (piece.kind === 'segment') return [piece.a, piece.b];
    const pts: Vec[] = [];
    const sx = piece.kind === 'arc' ? piece.r : piece.a;
    const sy = piece.kind === 'arc' ? piece.r : piece.b;
    const n = Math.max(8, Math.ceil(perArc * ((piece.to - piece.from) / TWO_PI)));
    for (let i = 0; i <= n; i++) {
      const phi = piece.from + ((piece.to - piece.from) * i) / n;
      pts.push({ x: piece.c.x + sx * Math.cos(phi), y: piece.c.y + sy * Math.sin(phi) });
    }
    return pts;
  });
}

/** Axis-aligned bounding box of a set of pieces. */
export function bounds(pieces: Piece[]): { xMin: number; xMax: number; yMin: number; yMax: number } {
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const poly of outline(pieces, 64))
    for (const p of poly) {
      xMin = Math.min(xMin, p.x);
      xMax = Math.max(xMax, p.x);
      yMin = Math.min(yMin, p.y);
      yMax = Math.max(yMax, p.y);
    }
  return { xMin, xMax, yMin, yMax };
}
