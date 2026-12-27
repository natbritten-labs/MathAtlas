import { add, cross, dot, norm, scale, sub, unit, type Vec } from '@/lib/polytopes/vec';
import type { Surface } from './surface';

/**
 * Hair on a surface: one flat direction at every corner, as an angle in that corner's own frame.
 *
 * Going along an edge, a frame is carried over by the smallest turn that takes one normal to the other. The hair then
 * turns by some angle between −π and π. Round a triangle the turns add up to a whole number of revolutions once the
 * bending of the surface itself is counted, and that whole number is the index. Every edge is used twice, in opposite
 * directions, so all the indices together depend on the surface alone.
 */
export interface Combed {
  s: Surface;
  frames: [number[], number[]][];
  /** For each edge, the angle of the first corner's frame as it arrives at the second. */
  carry: number[];
  /** For each face, how much its frames turn when carried round once. */
  bend: number[];
}
const wrap = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export function comb(s: Surface): Combed {
  const frames = s.normals.map((n): [number[], number[]] => {
    const e = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n));
    return [e, cross(n, e)];
  });
  const carry = s.edges.map(([a, b]) => {
    const v = carried(s.normals[a], s.normals[b], frames[a][0]);
    return Math.atan2(dot(v, frames[b][1]), dot(v, frames[b][0]));
  });
  const bend = s.faceEdges.map((f) => wrap(f.reduce((t, [e, sign]) => t + sign * carry[e], 0)));
  return { s, frames, carry, bend };
}
function carried(n: Vec, m: Vec, v: Vec): number[] {
  const axis = cross(n, m);
  const c = dot(n, m);
  // Rodrigues' formula for the smallest turn from n to m.
  return add(add(scale(v, c), cross(axis, v)), scale(axis, dot(axis, v) / (1 + Math.max(-0.999, c))));
}
export const indicesOf = (c: Combed, angle: ArrayLike<number>): number[] => c.s.faceEdges.map((f, k) => {
  let t = c.bend[k];
  for (const [e, sign] of f) {
    const [a, b] = c.s.edges[e];
    t += sign * wrap(angle[b] - angle[a] - c.carry[e]);
  }
  return Math.round(t / (2 * Math.PI));
});
/** What the indices of any hair on this surface must add up to: the bending of all faces together, in full turns. */
export const totalBend = (c: Combed): number => Math.round(c.bend.reduce((a, b) => a + b, 0) / (2 * Math.PI)) + 0;
export const vectorAt = (c: Combed, v: number, angle: number): number[] => add(scale(c.frames[v][0], Math.cos(angle)), scale(c.frames[v][1], Math.sin(angle)));
export function angleOf(c: Combed, v: number, w: Vec): number {
  return Math.atan2(dot(w, c.frames[v][1]), dot(w, c.frames[v][0]));
}
/** Hair that follows a flow in space as well as it can. */
export function fromFlow(c: Combed, flow: (p: Vec) => Vec): number[] {
  return c.s.points.map((p, v) => {
    const w = flow(p);
    return angleOf(c, v, norm(w) > 1e-12 ? w : [1, 0, 0]);
  });
}
/** Turns the hair under a brush towards the way the brush moves. */
export function stroke(c: Combed, angle: readonly number[], at: Vec, along: Vec, width: number, strength = 0.8): number[] {
  return angle.map((a, v) => {
    const d = norm(sub(c.s.points[v], at));
    if (d > 2.5 * width) return a;
    const w = sub(along, scale(c.s.normals[v], dot(along, c.s.normals[v])));
    if (norm(w) < 1e-9) return a;
    const k = strength * Math.exp(-((d / width) ** 2));
    const [now, goal] = [vectorAt(c, v, a), unit(w)];
    const mixed = add(scale(now, 1 - k), scale(goal, k));
    return norm(mixed) < 1e-6 ? a : angleOf(c, v, mixed);
  });
}
/** One pass of smoothing: every hair goes towards the mean of its neighbours, carried over. */
export function settle(c: Combed, angle: readonly number[], rounds = 1, pull = 0.6): number[] {
  let now = angle.slice();
  for (let r = 0; r < rounds; r++) {
    const x = now.map((a) => (1 - pull) * Math.cos(a));
    const y = now.map((a) => (1 - pull) * Math.sin(a));
    c.s.edges.forEach(([a, b], e) => {
      const [to, back] = [now[a] + c.carry[e], now[b] - c.carry[e]];
      const [ka, kb] = [pull / c.s.around[a].length, pull / c.s.around[b].length];
      x[b] += kb * Math.cos(to);
      y[b] += kb * Math.sin(to);
      x[a] += ka * Math.cos(back);
      y[a] += ka * Math.sin(back);
    });
    now = x.map((v, i) => (Math.hypot(v, y[i]) < 1e-9 ? now[i] : Math.atan2(y[i], v)));
  }
  return now;
}
