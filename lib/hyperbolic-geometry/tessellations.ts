/**
 * Generation of regular hyperbolic tilings {p,q}.
 * Uses reflection across edges of tiles (Wythoff construction) to generate tiles.
 */

import type { PoincareDiskPoint, HyperbolicTile, HyperbolicPolygon } from './types';
import { reflectAcrossGeodesic, poincareDiskGeodesic } from './geodesics';

// ============================================================================
// Validation
// ============================================================================

/**
 * Check if {p,q} produces a hyperbolic tiling.
 * Hyperbolic when 1/p + 1/q < 1/2
 */
export function isHyperbolicTiling(p: number, q: number): boolean {
  return 1 / p + 1 / q < 0.5;
}

// ============================================================================
// Fundamental geometry
// ============================================================================

/**
 * Compute the circumradius (center-to-vertex distance) of the central
 * regular p-gon in a {p,q} tiling.
 * cosh(R) = cot(pi/p) * cot(pi/q)
 * (cos(pi/q) / sin(pi/p) is the inradius, not the circumradius.)
 */
export function centralPolygonCircumradius(p: number, q: number): number {
  const coshR =
    (Math.cos(Math.PI / p) * Math.cos(Math.PI / q)) /
    (Math.sin(Math.PI / p) * Math.sin(Math.PI / q));
  if (coshR < 1) return 0;
  const R = Math.acosh(coshR);

  // Convert hyperbolic radius to Poincare disk Euclidean radius
  return Math.tanh(R / 2);
}

/**
 * Fundamental triangle for the (p, q, r) Coxeter triangle group:
 * angle pi/p at the origin, pi/q and pi/r at the other two vertices.
 * Side lengths come from the hyperbolic law of cosines for angles:
 * cosh(side opposite angle X) = (cos X + cos Y cos Z) / (sin Y sin Z).
 */
function coxeterFundamentalTriangle(
  p: number,
  q: number,
  r: number
): [PoincareDiskPoint, PoincareDiskPoint, PoincareDiskPoint] {
  const A = Math.PI / p;
  const B = Math.PI / q;
  const C = Math.PI / r;

  // Side AB is opposite angle C; side AC is opposite angle B
  const coshAB =
    (Math.cos(C) + Math.cos(A) * Math.cos(B)) / (Math.sin(A) * Math.sin(B));
  const coshAC =
    (Math.cos(B) + Math.cos(A) * Math.cos(C)) / (Math.sin(A) * Math.sin(C));

  // Convert hyperbolic distances from the origin to Poincare disk radii
  const rB = Math.tanh(Math.acosh(Math.max(1, coshAB)) / 2);
  const rC = Math.tanh(Math.acosh(Math.max(1, coshAC)) / 2);

  return [
    { x: 0, y: 0 },
    { x: rB, y: 0 },
    { x: rC * Math.cos(A), y: rC * Math.sin(A) },
  ];
}

/**
 * Compute the fundamental triangle for a {p,q} tiling.
 * Returns vertices at: center of polygon, vertex, midpoint of edge.
 * Angles: pi/p at center, pi/q at vertex, pi/2 at edge midpoint.
 */
export function fundamentalTriangle(
  p: number,
  q: number
): [PoincareDiskPoint, PoincareDiskPoint, PoincareDiskPoint] {
  return coxeterFundamentalTriangle(p, q, 2);
}

// ============================================================================
// Tile generation
// ============================================================================

/**
 * Generate the central tile (regular p-gon) for a {p,q} tiling.
 */
function centralTile(p: number, q: number): HyperbolicTile {
  const R = centralPolygonCircumradius(p, q);
  const vertices: PoincareDiskPoint[] = [];

  for (let i = 0; i < p; i++) {
    const angle = (2 * Math.PI * i) / p;
    vertices.push({
      x: R * Math.cos(angle),
      y: R * Math.sin(angle),
    });
  }

  return {
    vertices,
    center: { x: 0, y: 0 },
    depth: 0,
    colorIndex: 0,
  };
}

/**
 * Reflect a tile across one of its edges.
 * Returns the new tile on the other side of the edge.
 */
function reflectTile(
  tile: HyperbolicTile,
  edgeIndex: number
): HyperbolicTile {
  const p = tile.vertices.length;
  const v1 = tile.vertices[edgeIndex];
  const v2 = tile.vertices[(edgeIndex + 1) % p];

  // Compute the geodesic for this edge
  const geo = poincareDiskGeodesic(v1, v2);

  // Reflect all vertices across this geodesic
  const newVertices = tile.vertices.map((v) =>
    reflectAcrossGeodesic(v, geo)
  );

  // Reflect the center
  const newCenter = reflectAcrossGeodesic(tile.center, geo);

  return {
    vertices: newVertices,
    center: newCenter,
    depth: tile.depth + 1,
    colorIndex: (tile.colorIndex + 1) % 2,
  };
}

/**
 * Generate all tiles up to a given depth using BFS.
 * Stops at maxDepth or maxTiles, whichever comes first.
 */
export function generateTiling(
  p: number,
  q: number,
  maxDepth: number,
  maxTiles: number = 5000
): HyperbolicTile[] {
  if (!isHyperbolicTiling(p, q)) return [];

  const center = centralTile(p, q);
  const tiles: HyperbolicTile[] = [center];
  const queue: { tile: HyperbolicTile; depth: number }[] = [
    { tile: center, depth: 0 },
  ];

  // Track visited tile centers to avoid duplicates
  const visited = new Set<string>();
  visited.add(pointKey(center.center));

  while (queue.length > 0 && tiles.length < maxTiles) {
    const { tile, depth } = queue.shift()!;

    if (depth >= maxDepth) continue;

    // Reflect across each edge
    for (let edge = 0; edge < p; edge++) {
      const newTile = reflectTile(tile, edge);
      const key = pointKey(newTile.center);

      if (!visited.has(key) && isInsideDisk(newTile.center, 0.999)) {
        visited.add(key);
        newTile.depth = depth + 1;
        tiles.push(newTile);
        queue.push({ tile: newTile, depth: depth + 1 });

        if (tiles.length >= maxTiles) break;
      }
    }
  }

  return tiles;
}

/**
 * Generate the dual tiling: connect centers of adjacent tiles.
 */
export function generateDualTiling(
  tiles: HyperbolicTile[],
  _p: number,
  _q: number
): HyperbolicTile[] {
  // Build adjacency: tiles sharing an edge
  // Each center of the dual is a vertex of the original tiling
  // For simplicity, collect vertex->neighboring tile centers mapping

  const vertexTiles = new Map<string, PoincareDiskPoint[]>();

  for (const tile of tiles) {
    for (const v of tile.vertices) {
      const key = pointKey(v);
      if (!vertexTiles.has(key)) {
        vertexTiles.set(key, []);
      }
      vertexTiles.get(key)!.push(tile.center);
    }
  }

  // Each dual tile is a polygon whose vertices are the tile centers
  // around a shared vertex, ordered by angle
  const dualTiles: HyperbolicTile[] = [];
  let idx = 0;

  for (const [, centers] of vertexTiles) {
    if (centers.length < 3) continue;

    // Sort by angle around the centroid
    const cx = centers.reduce((s, c) => s + c.x, 0) / centers.length;
    const cy = centers.reduce((s, c) => s + c.y, 0) / centers.length;
    const sorted = [...centers].sort(
      (a, b) =>
        Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)
    );

    dualTiles.push({
      vertices: sorted,
      center: { x: cx, y: cy },
      depth: 0,
      colorIndex: idx % 2,
    });
    idx++;
  }

  return dualTiles;
}

// ============================================================================
// Coxeter triangle groups
// ============================================================================

/**
 * Generate a Coxeter triangle group tiling for (p, q, r).
 * Valid when 1/p + 1/q + 1/r < 1.
 */
export function generateCoxeterTiling(
  p: number,
  q: number,
  r: number,
  maxDepth: number
): { triangles: HyperbolicPolygon[]; reflectionCount: number[] } {
  if (1 / p + 1 / q + 1 / r >= 1) {
    return { triangles: [], reflectionCount: [] };
  }

  // Build fundamental triangle with angles pi/p, pi/q, pi/r
  const tri = coxeterFundamentalTriangle(p, q, r);
  const triangles: HyperbolicPolygon[] = [];
  const reflectionCounts: number[] = [];

  // Start with the fundamental triangle
  const edges = [
    poincareDiskGeodesic(tri[0], tri[1]),
    poincareDiskGeodesic(tri[1], tri[2]),
    poincareDiskGeodesic(tri[2], tri[0]),
  ];

  const initialPoly: HyperbolicPolygon = {
    vertices: [tri[0], tri[1], tri[2]],
    edges,
  };

  triangles.push(initialPoly);
  reflectionCounts.push(0);

  // BFS to generate reflections
  const queue: { poly: HyperbolicPolygon; depth: number }[] = [
    { poly: initialPoly, depth: 0 },
  ];
  const visited = new Set<string>();
  visited.add(triKey(initialPoly.vertices));

  while (queue.length > 0 && triangles.length < 3000) {
    const { poly, depth } = queue.shift()!;
    if (depth >= maxDepth) continue;

    // Reflect across each of the three edges
    for (const edge of poly.edges) {
      const newVerts = poly.vertices.map((v) =>
        reflectAcrossGeodesic(v, edge)
      );
      const key = triKey(newVerts);

      if (!visited.has(key) && newVerts.every((v) => isInsideDisk(v, 0.999))) {
        visited.add(key);

        const newEdges = [
          poincareDiskGeodesic(newVerts[0], newVerts[1]),
          poincareDiskGeodesic(newVerts[1], newVerts[2]),
          poincareDiskGeodesic(newVerts[2], newVerts[0]),
        ];

        const newPoly: HyperbolicPolygon = {
          vertices: newVerts,
          edges: newEdges,
        };

        triangles.push(newPoly);
        reflectionCounts.push(depth + 1);
        queue.push({ poly: newPoly, depth: depth + 1 });
      }
    }
  }

  return { triangles, reflectionCount: reflectionCounts };
}

// ============================================================================
// Helpers
// ============================================================================

function pointKey(p: PoincareDiskPoint): string {
  return `${Math.round(p.x * 1000)},${Math.round(p.y * 1000)}`;
}

function triKey(verts: PoincareDiskPoint[]): string {
  const cx = verts.reduce((s, v) => s + v.x, 0) / verts.length;
  const cy = verts.reduce((s, v) => s + v.y, 0) / verts.length;
  return `${Math.round(cx * 500)},${Math.round(cy * 500)}`;
}

function isInsideDisk(p: PoincareDiskPoint, maxRadius: number): boolean {
  return p.x * p.x + p.y * p.y < maxRadius * maxRadius;
}
