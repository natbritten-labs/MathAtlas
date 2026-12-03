/**
 * Visualization utilities for hyperbolic geometry.
 * Color mapping, Poincare disk rendering, mesh generation.
 */

import type {
  PoincareDiskPoint,
  PoincareDiskGeodesic,
  Color,
} from './types';

// ============================================================================
// Color schemes
// ============================================================================

/**
 * Alternating two-color scheme for tilings.
 */
export function tilingAlternatingColor(
  colorIndex: number,
  colors: [Color, Color] = [
    { r: 99, g: 102, b: 241 },   // indigo-500
    { r: 199, g: 210, b: 254 },  // indigo-200
  ]
): Color {
  return colors[colorIndex % 2];
}

// ============================================================================
// Canvas rendering helpers
// ============================================================================

/**
 * Convert Poincare disk coordinates to canvas pixel coordinates.
 */
export function diskToCanvas(
  point: PoincareDiskPoint,
  canvasCenterX: number,
  canvasCenterY: number,
  diskPixelRadius: number
): { x: number; y: number } {
  return {
    x: canvasCenterX + point.x * diskPixelRadius,
    y: canvasCenterY - point.y * diskPixelRadius, // flip y for canvas
  };
}

/**
 * Convert canvas pixel coordinates to Poincare disk coordinates.
 */
export function canvasToDisk(
  canvasX: number,
  canvasY: number,
  canvasCenterX: number,
  canvasCenterY: number,
  diskPixelRadius: number
): PoincareDiskPoint {
  return {
    x: (canvasX - canvasCenterX) / diskPixelRadius,
    y: -(canvasY - canvasCenterY) / diskPixelRadius, // flip y
  };
}

/**
 * Draw a geodesic (circular arc or diameter) on a Canvas 2D context.
 */
export function drawGeodesicOnCanvas(
  ctx: CanvasRenderingContext2D,
  geodesic: PoincareDiskGeodesic,
  centerX: number,
  centerY: number,
  radius: number
): void {
  if (geodesic.arcCenter === null) {
    // Diameter case: draw a straight line
    const start = diskToCanvas(geodesic.startPoint, centerX, centerY, radius);
    const end = diskToCanvas(geodesic.endPoint, centerX, centerY, radius);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  } else {
    // Arc case: draw a circular arc
    const arcCx = centerX + geodesic.arcCenter.x * radius;
    const arcCy = centerY - geodesic.arcCenter.y * radius;
    const arcR = geodesic.arcRadius * radius;

    const startAngle = -geodesic.arcAngles[0]; // flip for canvas y-axis
    const endAngle = -geodesic.arcAngles[1];

    // Determine direction to take the shorter arc
    let delta = endAngle - startAngle;
    if (delta > Math.PI) delta -= 2 * Math.PI;
    if (delta < -Math.PI) delta += 2 * Math.PI;

    ctx.beginPath();
    ctx.arc(arcCx, arcCy, arcR, startAngle, startAngle + delta, delta < 0);
    ctx.stroke();
  }
}

/**
 * Draw the Poincare disk boundary circle.
 */
export function drawDiskBoundary(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  radius: number,
  strokeColor: string = '#666'
): void {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a filled polygon (tile) in the Poincare disk on canvas.
 */
export function drawTileOnCanvas(
  ctx: CanvasRenderingContext2D,
  vertices: PoincareDiskPoint[],
  centerX: number,
  centerY: number,
  diskRadius: number,
  fillColor: Color,
  strokeColor: string = '#333',
  segments: number = 20
): void {
  if (vertices.length < 3) return;

  ctx.beginPath();

  // Draw each edge as a geodesic arc
  for (let i = 0; i < vertices.length; i++) {
    const v1 = vertices[i];
    const v2 = vertices[(i + 1) % vertices.length];

    // Simple approach: sample points along the arc
    const cross = v1.x * v2.y - v1.y * v2.x;
    const isStraight = Math.abs(cross) < 1e-8;

    if (isStraight) {
      // Straight line case
      const p = diskToCanvas(v1, centerX, centerY, diskRadius);
      if (i === 0) ctx.moveTo(p.x, p.y);
      const p2 = diskToCanvas(v2, centerX, centerY, diskRadius);
      ctx.lineTo(p2.x, p2.y);
    } else {
      // Arc case: compute arc and sample
      const px2py2 = v1.x * v1.x + v1.y * v1.y;
      const qx2qy2 = v2.x * v2.x + v2.y * v2.y;
      const det = 2 * (v1.x * v2.y - v2.x * v1.y);

      if (Math.abs(det) < 1e-12) {
        const p = diskToCanvas(v2, centerX, centerY, diskRadius);
        if (i === 0) {
          const pStart = diskToCanvas(v1, centerX, centerY, diskRadius);
          ctx.moveTo(pStart.x, pStart.y);
        }
        ctx.lineTo(p.x, p.y);
        continue;
      }

      const cx = (v2.y * (px2py2 + 1) - v1.y * (qx2qy2 + 1)) / det;
      const cy = (v1.x * (qx2qy2 + 1) - v2.x * (px2py2 + 1)) / det;
      const r = Math.sqrt(cx * cx + cy * cy - 1);

      const a1 = Math.atan2(v1.y - cy, v1.x - cx);
      const a2 = Math.atan2(v2.y - cy, v2.x - cx);

      let delta = a2 - a1;
      if (delta > Math.PI) delta -= 2 * Math.PI;
      if (delta < -Math.PI) delta += 2 * Math.PI;

      for (let j = (i === 0 ? 0 : 1); j <= segments; j++) {
        const t = j / segments;
        const angle = a1 + t * delta;
        const px = cx + r * Math.cos(angle);
        const py = cy + r * Math.sin(angle);
        const canvasP = diskToCanvas({ x: px, y: py }, centerX, centerY, diskRadius);
        if (i === 0 && j === 0) {
          ctx.moveTo(canvasP.x, canvasP.y);
        } else {
          ctx.lineTo(canvasP.x, canvasP.y);
        }
      }
    }
  }

  ctx.closePath();
  ctx.fillStyle = colorToCss(fillColor);
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 0.5;
  ctx.stroke();
}

/**
 * Generate points on a hyperbolic circle in the Poincare disk.
 */
export function hyperbolicCirclePoints(
  center: PoincareDiskPoint,
  hyperbolicRadius: number,
  nPoints: number
): PoincareDiskPoint[] {
  // A hyperbolic circle centered at `center` with radius r
  // is a Euclidean circle, but with different center and radius.
  // For center at origin: Euclidean radius = tanh(r/2)

  const points: PoincareDiskPoint[] = [];

  // Transform to center at origin, draw circle, transform back
  const r = Math.tanh(hyperbolicRadius / 2);

  for (let i = 0; i < nPoints; i++) {
    const angle = (2 * Math.PI * i) / nPoints;
    // Point on circle at origin
    const px = r * Math.cos(angle);
    const py = r * Math.sin(angle);

    // Mobius transform to move origin to center:
    // T(z) = (z + c) / (1 + conj(c)*z)
    const zRe = px;
    const zIm = py;
    const cRe = center.x;
    const cIm = center.y;

    const numRe = zRe + cRe;
    const numIm = zIm + cIm;
    const denomRe = 1 + cRe * zRe + cIm * zIm;
    const denomIm = cIm * zRe - cRe * zIm;
    const denomAbs2 = denomRe * denomRe + denomIm * denomIm;

    points.push({
      x: (numRe * denomRe + numIm * denomIm) / denomAbs2,
      y: (numIm * denomRe - numRe * denomIm) / denomAbs2,
    });
  }

  return points;
}

// ============================================================================
// Three.js mesh generation
// ============================================================================

/**
 * Generate Three.js buffer geometry data for the hyperboloid surface.
 * Parametrize by (u, theta): x = sinh(u)*cos(theta), y = sinh(u)*sin(theta), t = cosh(u)
 */
export function generateHyperboloidMesh(
  uSegments: number,
  thetaSegments: number,
  maxU: number
): {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  uvs: Float32Array;
} {
  const vertCount = (uSegments + 1) * (thetaSegments + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  let vi = 0;
  for (let i = 0; i <= uSegments; i++) {
    const u = (i / uSegments) * maxU;
    const sinhU = Math.sinh(u);
    const coshU = Math.cosh(u);

    for (let j = 0; j <= thetaSegments; j++) {
      const theta = (j / thetaSegments) * 2 * Math.PI;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Position (using t as the vertical axis in 3D)
      positions[vi * 3] = sinhU * cosT;
      positions[vi * 3 + 1] = coshU;
      positions[vi * 3 + 2] = sinhU * sinT;

      // Normal (outward from hyperboloid)
      const nx = cosT;
      const ny = -sinhU / coshU;
      const nz = sinT;
      const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz);
      normals[vi * 3] = nx / nLen;
      normals[vi * 3 + 1] = ny / nLen;
      normals[vi * 3 + 2] = nz / nLen;

      // UVs
      uvs[vi * 2] = j / thetaSegments;
      uvs[vi * 2 + 1] = i / uSegments;

      vi++;
    }
  }

  // Indices
  const triCount = uSegments * thetaSegments * 2;
  const indices = new Uint32Array(triCount * 3);
  let ti = 0;

  for (let i = 0; i < uSegments; i++) {
    for (let j = 0; j < thetaSegments; j++) {
      const a = i * (thetaSegments + 1) + j;
      const b = a + 1;
      const c = a + thetaSegments + 1;
      const d = c + 1;

      indices[ti++] = a;
      indices[ti++] = c;
      indices[ti++] = b;

      indices[ti++] = b;
      indices[ti++] = c;
      indices[ti++] = d;
    }
  }

  return { positions, normals, indices, uvs };
}

/**
 * Generate Three.js buffer geometry data for the pseudosphere (tractrix revolution).
 */
export function generatePseudosphereMesh(
  segments: number,
  rings: number
): {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
} {
  const vertCount = (segments + 1) * (rings + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);

  let vi = 0;
  for (let i = 0; i <= rings; i++) {
    const t = 0.1 + (i / rings) * (Math.PI - 0.2); // avoid singularity at t=0 and t=pi
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    const r = sinT; // radius at this height
    const y = cosT + Math.log(Math.tan(t / 2)); // tractrix height

    for (let j = 0; j <= segments; j++) {
      const theta = (j / segments) * 2 * Math.PI;

      positions[vi * 3] = r * Math.cos(theta);
      positions[vi * 3 + 1] = y;
      positions[vi * 3 + 2] = r * Math.sin(theta);

      // Approximate normal
      const nx = Math.cos(theta) * cosT;
      const ny = sinT;
      const nz = Math.sin(theta) * cosT;
      const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      normals[vi * 3] = nx / nLen;
      normals[vi * 3 + 1] = ny / nLen;
      normals[vi * 3 + 2] = nz / nLen;

      vi++;
    }
  }

  const triCount = segments * rings * 2;
  const indices = new Uint32Array(triCount * 3);
  let ti = 0;

  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segments; j++) {
      const a = i * (segments + 1) + j;
      const b = a + 1;
      const c = a + segments + 1;
      const d = c + 1;

      indices[ti++] = a;
      indices[ti++] = c;
      indices[ti++] = b;

      indices[ti++] = b;
      indices[ti++] = c;
      indices[ti++] = d;
    }
  }

  return { positions, normals, indices };
}

// ============================================================================
// Color utilities
// ============================================================================

export function colorToCss(color: Color): string {
  return `rgb(${color.r}, ${color.g}, ${color.b})`;
}

