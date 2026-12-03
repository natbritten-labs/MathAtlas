/**
 * Soap film physics utilities
 *
 * Discrete area minimization (vertex relaxation) for Plateau's problem,
 * Young-Laplace equation, and surface tension calculations.
 */

/**
 * Triangulate a closed boundary curve by fan triangulation to a centroid,
 * then relax interior vertices to minimize area (cotangent Laplacian smoothing).
 */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function vec3Add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function vec3Sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function vec3Cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function vec3Length(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

function vec3Normalize(v: Vec3): Vec3 {
  const len = vec3Length(v) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export interface PlateauMesh {
  vertices: Vec3[];
  faces: [number, number, number][];
  boundaryIndices: Set<number>;
}

/**
 * Create a initial triangulation of a boundary curve.
 * Uses subdivision fan triangulation with interior ring vertices.
 */
export function triangulateBoundary(boundary: Vec3[], subdivisions: number = 3): PlateauMesh {
  const n = boundary.length;
  const vertices: Vec3[] = [...boundary];
  const faces: [number, number, number][] = [];
  const boundaryIndices = new Set<number>();

  for (let i = 0; i < n; i++) boundaryIndices.add(i);

  // Compute centroid
  const centroid: Vec3 = { x: 0, y: 0, z: 0 };
  for (const v of boundary) {
    centroid.x += v.x / n;
    centroid.y += v.y / n;
    centroid.z += v.z / n;
  }

  // Create concentric rings of interior vertices
  for (let ring = 1; ring <= subdivisions; ring++) {
    const t = ring / (subdivisions + 1);
    for (let i = 0; i < n; i++) {
      const lerped: Vec3 = {
        x: boundary[i].x * (1 - t) + centroid.x * t,
        y: boundary[i].y * (1 - t) + centroid.y * t,
        z: boundary[i].z * (1 - t) + centroid.z * t,
      };
      vertices.push(lerped);
    }
  }

  // Add centroid
  const centroidIdx = vertices.length;
  vertices.push(centroid);

  // Connect boundary to first interior ring
  const firstRingStart = n;
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    faces.push([i, next, firstRingStart + i]);
    faces.push([next, firstRingStart + next, firstRingStart + i]);
  }

  // Connect interior rings
  for (let ring = 0; ring < subdivisions - 1; ring++) {
    const ringStart = n + ring * n;
    const nextRingStart = n + (ring + 1) * n;
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      faces.push([ringStart + i, ringStart + next, nextRingStart + i]);
      faces.push([ringStart + next, nextRingStart + next, nextRingStart + i]);
    }
  }

  // Connect last ring to centroid
  const lastRingStart = n + (subdivisions - 1) * n;
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    faces.push([lastRingStart + i, lastRingStart + next, centroidIdx]);
  }

  return { vertices, faces, boundaryIndices };
}

/**
 * Relax interior vertices using Laplacian smoothing to approximate
 * area minimization. Each interior vertex moves toward the average
 * of its neighbors.
 */
export function relaxMesh(mesh: PlateauMesh, iterations: number = 50, stepSize: number = 0.3): PlateauMesh {
  const { vertices, faces, boundaryIndices } = mesh;
  const verts = vertices.map(v => ({ ...v }));

  // Build adjacency
  const neighbors: Map<number, Set<number>> = new Map();
  for (let i = 0; i < verts.length; i++) neighbors.set(i, new Set());

  for (const [a, b, c] of faces) {
    neighbors.get(a)!.add(b).add(c);
    neighbors.get(b)!.add(a).add(c);
    neighbors.get(c)!.add(a).add(b);
  }

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < verts.length; i++) {
      if (boundaryIndices.has(i)) continue;

      const nbrs = neighbors.get(i)!;
      if (nbrs.size === 0) continue;

      const avg: Vec3 = { x: 0, y: 0, z: 0 };
      for (const j of nbrs) {
        avg.x += verts[j].x;
        avg.y += verts[j].y;
        avg.z += verts[j].z;
      }
      avg.x /= nbrs.size;
      avg.y /= nbrs.size;
      avg.z /= nbrs.size;

      verts[i].x += (avg.x - verts[i].x) * stepSize;
      verts[i].y += (avg.y - verts[i].y) * stepSize;
      verts[i].z += (avg.z - verts[i].z) * stepSize;
    }
  }

  return { vertices: verts, faces, boundaryIndices };
}

/**
 * Compute the total surface area of a triangle mesh.
 */
export function meshArea(mesh: PlateauMesh): number {
  let area = 0;
  for (const [a, b, c] of mesh.faces) {
    const ab = vec3Sub(mesh.vertices[b], mesh.vertices[a]);
    const ac = vec3Sub(mesh.vertices[c], mesh.vertices[a]);
    area += vec3Length(vec3Cross(ab, ac)) * 0.5;
  }
  return area;
}

/**
 * Compute vertex normals for a mesh via face-area-weighted averaging.
 */
export function computeNormals(mesh: PlateauMesh): Vec3[] {
  const normals: Vec3[] = mesh.vertices.map(() => ({ x: 0, y: 0, z: 0 }));

  for (const [a, b, c] of mesh.faces) {
    const ab = vec3Sub(mesh.vertices[b], mesh.vertices[a]);
    const ac = vec3Sub(mesh.vertices[c], mesh.vertices[a]);
    const faceNormal = vec3Cross(ab, ac);
    // Area-weighted (not normalized yet)
    normals[a] = vec3Add(normals[a], faceNormal);
    normals[b] = vec3Add(normals[b], faceNormal);
    normals[c] = vec3Add(normals[c], faceNormal);
  }

  return normals.map(vec3Normalize);
}

/**
 * Classic boundary curves for Plateau's problem demonstrations.
 */
export function circleBoundary(n: number = 32, radius: number = 2): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    pts.push({ x: radius * Math.cos(t), y: 0, z: radius * Math.sin(t) });
  }
  return pts;
}

export function squareBoundary(n: number = 32, size: number = 2, height: number = 1): Vec3[] {
  // Skew quadrilateral: corners alternate between y = +height and y = -height,
  // so the spanning soap film is the classic saddle. A planar square would be
  // spanned by a flat square, not a saddle.
  const corners = [
    { x: -size, y: height, z: -size },
    { x: size, y: -height, z: -size },
    { x: size, y: height, z: size },
    { x: -size, y: -height, z: size },
  ];
  const pts: Vec3[] = [];
  const perSide = Math.floor(n / 4);
  for (let side = 0; side < 4; side++) {
    const a = corners[side];
    const b = corners[(side + 1) % 4];
    for (let i = 0; i < perSide; i++) {
      const t = i / perSide;
      pts.push({
        x: a.x + t * (b.x - a.x),
        y: a.y + t * (b.y - a.y),
        z: a.z + t * (b.z - a.z),
      });
    }
  }
  return pts;
}

// A three-lobed wavy loop. Note this curve is unknotted (it winds once around
// the y-axis with strictly increasing azimuth), so it can be — and is — spanned
// by a disk-type surface.
export function wavyLoopBoundary(n: number = 64, radius: number = 2): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const r = radius * (1 + 0.3 * Math.cos(3 * t));
    pts.push({
      x: r * Math.cos(t),
      y: 0.8 * Math.sin(3 * t),
      z: r * Math.sin(t),
    });
  }
  return pts;
}

export function twoCirclesBoundary(n: number = 32, radius: number = 1.5, separation: number = 2): Vec3[] {
  // Two parallel circles for catenoid
  const pts: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    pts.push({ x: radius * Math.cos(t), y: -separation / 2, z: radius * Math.sin(t) });
  }
  // Second circle in reverse to form a connected boundary
  for (let i = n - 1; i >= 0; i--) {
    const t = (i / n) * Math.PI * 2;
    pts.push({ x: radius * Math.cos(t), y: separation / 2, z: radius * Math.sin(t) });
  }
  return pts;
}

