import { add, cross, dot, norm, scale, sub, unit, type Vec } from '@/lib/polytopes/vec';
import { torusPoint } from '@/lib/topology/vector-fields';
import { comb, type Combed } from './fields';
import { makeSurface, surfaceOf, type Surface } from './surface';
import { carry } from './turning';
import { blow, ground, upAt, windAt, type Winds, type World } from './winds';

/** A place without wind, and how many times the wind turns on a walk round it */
export interface Still { at: number[]; count: number }
export interface Counted {
  spots: Still[];
  sum: number;
}

/** A world cut into small triangles, with a direction to measure from at every corner */
export function triangles(world: World): Combed {
  return comb(mesh(world));
}
function mesh(world: World): Surface {
  if (world === 'ring') {
    const [long, round] = [96, 40];
    const points: number[][] = [];
    const faces: number[][] = [];
    for (let i = 0; i < long; i++) for (let j = 0; j < round; j++) {
      points.push([...torusPoint((2 * Math.PI * (i + 0.5 * (j % 2))) / long, (2 * Math.PI * j) / round)]);
      const [a, b] = [(k: number) => ((i + k + long) % long) * round + j, (k: number) => ((i + k + long) % long) * round + ((j + 1) % round)];
      if (j % 2) faces.push([a(0), a(1), b(1)], [a(0), b(1), b(0)]);
      else faces.push([a(0), a(1), b(0)], [a(1), b(1), b(0)]);
    }
    return withUps(world, points, faces);
  }
  const rough = makeSurface(world === 'ball' ? 'sphere' : 'double', world === 'ball' ? 0.083 : 0.078);
  return withUps(world, rough.points.map((p) => ground(world, p)), rough.faces);
}
function withUps(world: World, points: number[][], faces: number[][]): Surface {
  const s = surfaceOf(points, faces);
  s.normals = points.map((p) => upAt(world, p));
  return s;
}

const TURN = 2 * Math.PI;
const wrap = (a: number) => a - TURN * Math.round(a / TURN);
const out = [0, 0, 0];

/**
 * Finds every still spot. At each corner the wind has an angle. Along each edge it turns by some amount, and where that is
 * more than a little the edge is cut in half and looked at again, so the turning is followed and not guessed. Round a
 * triangle the turns add up to a whole number once the bending of the ground is counted: 0, or the count of the still spot
 * inside. Each edge is measured once and used from both sides, so a spot on an edge goes to one side and is never lost or
 * counted twice. Two spots of opposite sign in one triangle cancel, and are shown as soon as they are further apart.
 */
export function stillSpots(c: Combed, w: Winds): Counted {
  const { points, normals, edges, faceEdges, faces } = c.s;
  const angle = new Float64Array(points.length);
  for (let i = 0; i < points.length; i++) {
    const [p, n, [e, g]] = [points[i], normals[i], c.frames[i]];
    blow(w, p[0], p[1], p[2], n, out);
    angle[i] = Math.atan2(out[0] * g[0] + out[1] * g[1] + out[2] * g[2], out[0] * e[0] + out[1] * e[1] + out[2] * e[2]);
  }
  const turns = new Float64Array(edges.length);
  for (let e = 0; e < edges.length; e++) {
    const [a, b] = edges[e];
    const turn = wrap(angle[b] - angle[a] - c.carry[e]);
    turns[e] = Math.abs(turn) < 0.7 ? turn : followed(e, turn);
  }
  /** The angle of the wind part of the way along an edge, in the direction brought along from its first corner */
  function part(a: number, b: number, t: number): number {
    const p = ground(w.world, add(scale(points[a], 1 - t), scale(points[b], t)));
    const n = upAt(w.world, p);
    const from = carry(normals[a], n, c.frames[a][0]);
    const wind = windAt(w, p);
    return Math.atan2(dot(wind, cross(n, from)), dot(wind, from));
  }
  function followed(e: number, whole: number): number {
    const [a, b] = edges[e];
    const walk = (s: number, t: number, turn: number, from: number, depth: number): number => {
      // In the end a spot lies on the edge itself as far as numbers can tell, and either side may have it
      if (Math.abs(turn) < 0.7 || depth === 24) return turn;
      const mid = part(a, b, (s + t) / 2);
      const first = wrap(mid - from);
      // Together the halves must agree with the whole, up to full turns
      const second = wrap(from + turn - mid);
      return walk(s, (s + t) / 2, first, from, depth + 1) + walk((s + t) / 2, t, second, mid, depth + 1);
    };
    return walk(0, 1, whole, angle[a], 0);
  }

  const spots: Still[] = [];
  let sum = 0;
  for (let f = 0; f < faces.length; f++) {
    let t = c.bend[f];
    for (const [e, sign] of faceEdges[f]) t += sign * turns[e];
    const count = Math.round(t / TURN);
    if (!count) continue;
    sum += count;
    spots.push({ at: settle(w, faces[f].map((v) => points[v]), count), count });
  }
  return { spots, sum };
}

/** How the wind changes from place to place, in two flat directions: its determinant is positive at a whirl and negative at a pass */
function slope(w: Winds, p: Vec) {
  const n = upAt(w.world, p);
  const e = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n));
  const g = cross(n, e);
  const h = 1e-4;
  const read = (a: number, b: number) => {
    const v = windAt(w, ground(w.world, add(p, add(scale(e, a), scale(g, b)))));
    return [dot(v, e), dot(v, g)];
  };
  const [r, l, u, d] = [read(h, 0), read(-h, 0), read(0, h), read(0, -h)];
  const [xx, xy, yx, yy] = [(r[0] - l[0]) / (2 * h), (u[0] - d[0]) / (2 * h), (r[1] - l[1]) / (2 * h), (u[1] - d[1]) / (2 * h)];
  return { e, g, here: read(0, 0), xx, xy, yx, yy, det: xx * yy - xy * yx };
}
/** From a triangle to the very place where the wind is nil, by Newton's method */
function settle(w: Winds, corners: number[][], count: number): number[] {
  const middle = ground(w.world, scale(corners.reduce((s, p) => add(s, p)), 1 / 3));
  const reach = Math.max(...corners.map((p) => norm(sub(p, middle)))) * 1.5;
  let best = { at: middle, speed: norm(windAt(w, middle)) };
  for (const start of [middle, ...corners.map((p) => ground(w.world, add(scale(p, 0.7), scale(middle, 0.3))))]) {
    let p = start;
    for (let i = 0; i < 24; i++) {
      const s = slope(w, p);
      const speed = Math.hypot(s.here[0], s.here[1]);
      // Of two spots close together, take the one of the right kind
      const right = Math.abs(count) > 1 || s.det * count > 0;
      if (right && speed < best.speed && norm(sub(p, middle)) < reach) best = { at: p, speed };
      if (speed < 1e-10 || Math.abs(s.det) < 1e-14) break;
      const [a, b] = [-(s.here[0] * s.yy - s.here[1] * s.xy) / s.det, -(s.here[1] * s.xx - s.here[0] * s.yx) / s.det];
      const k = Math.min(1, (0.7 * reach) / (Math.hypot(a, b) || 1));
      p = ground(w.world, add(p, add(scale(s.e, a * k), scale(s.g, b * k))));
      if (norm(sub(p, middle)) > 2 * reach) break;
    }
    if (best.speed < 1e-9) break;
  }
  return best.at;
}
