'use client';

import {
  COMPLEXES,
  CONE_APEX,
  GRAPHS,
  TOUCH_VERTEX,
  complexVerdict,
  edgeDegree,
  graphVerdict,
  verdictFromDegree,
  verdictFromEdgeDegree,
  verdictFromLink,
  vertexDegree,
  vertexLink,
  type Complex2,
  type Graph,
  type LinkShape,
  type LocalVerdict,
  type V2,
  type WholeVerdict,
} from '@/lib/poincare/charts';

/**
 * The shapes of "Is it a manifold?" and what a tiny neighbourhood of a tapped point looks like.
 * Curves are graphs (GRAPHS in lib/poincare/charts) drawn as polylines; a tap near a vertex is
 * judged by the vertex's degree, a tap elsewhere on an edge is an ordinary point of a curve. Surfaces
 * are triangulated complexes (COMPLEXES) drawn as pictures with their special points marked; those
 * are judged by their links, every other point lies inside a triangle.
 */

export type ShapeId = 'circle' | 'segment' | 'figureEight' | 'letterT' | 'sphere' | 'cone' | 'touching' | 'torus';

export const SHAPES: { value: ShapeId; label: string }[] = [
  { value: 'circle', label: 'Circle' },
  { value: 'segment', label: 'Line segment' },
  { value: 'figureEight', label: 'Figure eight' },
  { value: 'letterT', label: 'Letter T' },
  { value: 'sphere', label: 'Sphere' },
  { value: 'cone', label: 'Cone' },
  { value: 'touching', label: 'Two spheres touching' },
  { value: 'torus', label: 'Torus' },
];

/** World view for every shape (y up). */
export const VIEW = { xMin: -1.7, xMax: 1.7, yMin: -1.15, yMax: 1.15 };

interface CurveShape {
  dim: 1;
  graph: Graph;
  /** Vertex positions. */
  at: V2[];
  /** One polyline per graph edge, in the same order, running from its first vertex to its second. */
  paths: V2[][];
  /** Where the first tap goes. */
  start: Pick;
}

/** A model neighbourhood for the magnifier. */
type Model = 'disc' | 'cone' | 'fold' | 'twoDiscs';

interface SurfaceShape {
  dim: 2;
  complex: Complex2;
  inside: (p: V2) => boolean;
  /** Special points: the cone's tip and rim, the point where the spheres touch. */
  specials: { at: V2; name: string; local: () => Local; radius: number; onRim?: boolean }[];
  start: Pick;
}

export type Shape = CurveShape | SurfaceShape;

export interface Local {
  verdict: LocalVerdict;
  /** What a small circle (or sphere) round the point cuts out of the shape. */
  link: string;
  /** Directions of the branches leaving the point (curves only), radians. */
  branches?: number[];
  model?: Model;
  /** Where the point is, in words. */
  where: string;
}

export interface Pick {
  at: V2;
  local: Local;
}

const arcPath = (cx: number, cy: number, r: number, a0: number, a1: number, n = 48): V2[] =>
  Array.from({ length: n + 1 }, (_, k) => {
    const t = a0 + ((a1 - a0) * k) / n;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)] as V2;
  });

const lemniscate = (t0: number, t1: number, a = 1.45, n = 60): V2[] =>
  Array.from({ length: n + 1 }, (_, k) => {
    const t = t0 + ((t1 - t0) * k) / n;
    const d = 1 + Math.sin(t) ** 2;
    return [(a * Math.cos(t)) / d, (a * Math.sin(t) * Math.cos(t)) / d] as V2;
  });

const line = (a: V2, b: V2, n = 30): V2[] => Array.from({ length: n + 1 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n] as V2);

/** Direction in which path leaves its start (forward) or its end (backward). */
function leaving(path: V2[], fromStart: boolean): number {
  const a = fromStart ? path[0] : path[path.length - 1];
  const b = fromStart ? path[2] : path[path.length - 3];
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

function curveLocalAtVertex(s: Omit<CurveShape, 'start'>, v: number): Local {
  const degree = vertexDegree(s.graph, v);
  const branches: number[] = [];
  s.graph.edges.forEach(([a, b], k) => {
    if (a === v) branches.push(leaving(s.paths[k], true));
    if (b === v) branches.push(leaving(s.paths[k], false));
  });
  return {
    verdict: verdictFromDegree(degree),
    link: `${degree} point${degree === 1 ? '' : 's'}`,
    branches,
    where: degree === 2 ? 'an ordinary point of the curve' : degree === 1 ? 'an end of the curve' : `a point where ${degree} branches meet`,
  };
}

function curveLocalOnEdge(path: V2[], k: number): Local {
  const a = path[Math.max(0, k - 1)];
  const b = path[Math.min(path.length - 1, k + 1)];
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return { verdict: verdictFromDegree(2), link: '2 points', branches: [t, t + Math.PI], where: 'an ordinary point of the curve' };
}

function curve(graph: Graph, at: V2[], paths: V2[][], startVertex: number | null): CurveShape {
  const base = { dim: 1 as const, graph, at, paths };
  const start: Pick =
    startVertex === null
      ? { at: paths[0][Math.floor(paths[0].length / 2)], local: curveLocalOnEdge(paths[0], Math.floor(paths[0].length / 2)) }
      : { at: at[startVertex], local: curveLocalAtVertex(base, startVertex) };
  return { ...base, start };
}

const surfaceLocal = (link: LinkShape, model: Model, where: string): Local => ({
  verdict: verdictFromLink(link),
  link: describeLink(link),
  model,
  where,
});

export const GENERIC_SURFACE_POINT: Local = surfaceLocal({ circles: 1, paths: 0, branched: false }, 'disc', 'a point inside one of the triangles');

function describeLink(link: LinkShape): string {
  const parts: string[] = [];
  if (link.circles) parts.push(link.circles === 1 ? 'one circle' : `${link.circles} circles`);
  if (link.paths) parts.push(link.paths === 1 ? 'one arc' : `${link.paths} arcs`);
  return (parts.join(' and ') || 'nothing') + (link.branched ? ', branched' : '');
}

const inEllipse = (p: V2, c: V2, a: number, b: number) => ((p[0] - c[0]) / a) ** 2 + ((p[1] - c[1]) / b) ** 2 <= 1;

export const CONE = { apex: [0, 0.95] as V2, base: [0, -0.62] as V2, a: 0.85, b: 0.26 };
export const TORUS = { c: [0, 0] as V2, a: 1.4, b: 0.8, holeA: 0.55, holeB: 0.2 };
export const TOUCHING = { r: 0.68 };

function buildShapes(): Record<ShapeId, Shape> {
  const circlePaths = [0, 1, 2].map((k) => arcPath(0, 0, 0.95, Math.PI / 2 + (2 * Math.PI * k) / 3, Math.PI / 2 + (2 * Math.PI * (k + 1)) / 3));
  const circleAt = circlePaths.map((p) => p[0]);
  const segA: V2 = [-1.3, -0.35];
  const segB: V2 = [1.3, 0.35];
  const segPath: V2[] = Array.from({ length: 41 }, (_, k) => {
    const t = k / 40;
    return [segA[0] + (segB[0] - segA[0]) * t, segA[1] + (segB[1] - segA[1]) * t + 0.35 * Math.sin(Math.PI * t)] as V2;
  });
  // figure eight: edges [0,1], [1,0], [0,2], [2,0] as in GRAPHS.figureEight
  const fe = [lemniscate(Math.PI / 2, Math.PI), lemniscate(Math.PI, (3 * Math.PI) / 2), lemniscate((3 * Math.PI) / 2, 2 * Math.PI), lemniscate(0, Math.PI / 2)];
  const feAt: V2[] = [
    [0, 0],
    [-1.45, 0],
    [1.45, 0],
  ];
  const tAt: V2[] = [
    [0, 0.7],
    [-1.2, 0.7],
    [1.2, 0.7],
    [0, -1],
  ];
  const coneApex = () => surfaceLocal(vertexLink(COMPLEXES.cone, CONE_APEX), 'cone', 'the tip of the cone');
  const coneRim = (): Local => ({
    verdict: verdictFromEdgeDegree(edgeDegree(COMPLEXES.cone, 1, 2)),
    link: 'one circle',
    model: 'fold',
    where: 'the rim, where the side meets the base',
  });
  const touch = () => surfaceLocal(vertexLink(COMPLEXES.touchingSpheres, TOUCH_VERTEX), 'twoDiscs', 'the point where the spheres touch');
  return {
    circle: curve(GRAPHS.circle, circleAt, circlePaths, null),
    segment: curve(GRAPHS.segment, [segA, segB], [segPath], 1),
    figureEight: curve(GRAPHS.figureEight, feAt, fe, 0),
    letterT: curve(GRAPHS.letterT, tAt, [line(tAt[0], tAt[1]), line(tAt[0], tAt[2]), line(tAt[0], tAt[3])], 0),
    sphere: {
      dim: 2,
      complex: COMPLEXES.sphere,
      inside: (p) => Math.hypot(p[0], p[1]) <= 0.95,
      specials: [],
      start: { at: [0.3, 0.35], local: GENERIC_SURFACE_POINT },
    },
    cone: {
      dim: 2,
      complex: COMPLEXES.cone,
      inside: (p) => {
        if (inEllipse(p, CONE.base, CONE.a, CONE.b)) return true;
        if (p[1] > CONE.apex[1] || p[1] < CONE.base[1]) return false;
        const t = (CONE.apex[1] - p[1]) / (CONE.apex[1] - CONE.base[1]);
        return Math.abs(p[0]) <= CONE.a * t;
      },
      specials: [
        { at: CONE.apex, name: 'tip', local: coneApex, radius: 0.12 },
        { at: [CONE.base[0], CONE.base[1] - CONE.b], name: 'rim', local: coneRim, radius: 0.09, onRim: true },
      ],
      start: { at: CONE.apex, local: coneApex() },
    },
    touching: {
      dim: 2,
      complex: COMPLEXES.touchingSpheres,
      inside: (p) => Math.hypot(p[0] + TOUCHING.r, p[1]) <= TOUCHING.r || Math.hypot(p[0] - TOUCHING.r, p[1]) <= TOUCHING.r,
      specials: [{ at: [0, 0], name: 'touch', local: touch, radius: 0.12 }],
      start: { at: [0, 0], local: touch() },
    },
    torus: {
      dim: 2,
      complex: COMPLEXES.torus,
      inside: (p) => inEllipse(p, TORUS.c, TORUS.a, TORUS.b) && !inEllipse(p, [0, 0.05], TORUS.holeA, TORUS.holeB),
      specials: [],
      start: { at: [0.85, -0.3], local: GENERIC_SURFACE_POINT },
    },
  };
}

export const GALLERY: Record<ShapeId, Shape> = buildShapes();

/** Whole-shape verdicts, from the library. */
export function wholeVerdict(shape: Shape): WholeVerdict {
  return shape.dim === 1 ? graphVerdict(shape.graph) : complexVerdict(shape.complex);
}

/** Where on the cone's rim (the front half of the base ellipse) is nearest to p, and how far. */
function rimDistance(p: V2): { at: V2; d: number } {
  let best = { at: p, d: Infinity };
  for (let k = 0; k <= 60; k++) {
    const t = Math.PI + (Math.PI * k) / 60;
    const q: V2 = [CONE.base[0] + CONE.a * Math.cos(t), CONE.base[1] + CONE.b * Math.sin(t)];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < best.d) best = { at: q, d };
  }
  return best;
}

/**
 * Judge a tap at world point p within `tolerance` world units: returns the snapped point and its
 * local picture, or null when the tap missed the shape.
 */
export function pickAt(shape: Shape, p: V2, tolerance: number): Pick | null {
  if (shape.dim === 1) {
    for (let v = 0; v < shape.at.length; v++) {
      const a = shape.at[v];
      if (Math.hypot(a[0] - p[0], a[1] - p[1]) <= tolerance * 1.2) return { at: a, local: curveLocalAtVertex(shape, v) };
    }
    let best: { at: V2; d: number; path: number; k: number } | null = null;
    shape.paths.forEach((path, e) => {
      path.forEach((q, k) => {
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (!best || d < best.d) best = { at: q, d, path: e, k };
      });
    });
    const b = best as { at: V2; d: number; path: number; k: number } | null;
    if (!b || b.d > tolerance) return null;
    return { at: b.at, local: curveLocalOnEdge(shape.paths[b.path], b.k) };
  }
  for (const s of shape.specials) {
    if (s.onRim) {
      const r = rimDistance(p);
      if (r.d <= Math.max(tolerance * 0.6, s.radius * 0.5)) return { at: r.at, local: s.local() };
    } else if (Math.hypot(s.at[0] - p[0], s.at[1] - p[1]) <= Math.max(tolerance, s.radius)) {
      return { at: s.at, local: s.local() };
    }
  }
  if (shape.inside(p)) return { at: p, local: GENERIC_SURFACE_POINT };
  return null;
}
