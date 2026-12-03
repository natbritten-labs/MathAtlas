import * as THREE from 'three';

/**
 * Hanson parameterization of the Calabi–Yau cross-section z1^n + z2^n = 1 in C^2.
 *
 * The surface is covered by n×n patches indexed by phases (k1, k2). Each patch
 * is parameterized by (x, y) with:
 *
 *   z1 = e^{2πi k1/n} [cos(x + iy)]^{2/n}
 *   z2 = e^{2πi k2/n} [sin(x + iy)]^{2/n}
 *
 * for x ∈ [0, π/2], y ∈ [-Y_MAX, Y_MAX]. The 4D point (z1, z2) ∈ C^2 is
 * projected to 3D as (Re z1, Re z2, cos(a)·Im z1 + sin(a)·Im z2) where a is
 * the projection angle.
 *
 * Rendered here is a 2D cross-section of the 6D manifold — not the manifold
 * itself, which cannot be embedded in 3D.
 */

interface CalabiYauBuildOptions {
  /** Degree n of z1^n + z2^n = 1 (the quintic cross-section has n = 5) */
  n: number;
  /** Grid segments per patch per direction (default: scaled from n) */
  resolution?: number;
  /** Overall scale applied to projected coordinates */
  scale?: number;
  /** Shift applied to the patch color palette hue (0..1) */
  hueShift?: number;
  /** Parity-flip the x axis (used for the mirror partner) */
  mirrorX?: boolean;
}

export interface CalabiYauData {
  geometry: THREE.BufferGeometry;
  /** Per-vertex components of (z1, z2) ∈ C^2 for fast reprojection */
  reZ1: Float32Array;
  imZ1: Float32Array;
  reZ2: Float32Array;
  imZ2: Float32Array;
  /** Per-vertex Re(z1·z2), used for the schematic ε·z1·z2 deformation */
  reZ1Z2: Float32Array;
  vertexCount: number;
  scale: number;
  mirrorX: boolean;
}

/** Half-height of the y (imaginary direction) parameter strip per patch */
const Y_MAX = 1.15;

/** Reasonable per-patch resolution so total vertex count stays balanced across n */
function defaultResolution(n: number): number {
  return Math.min(40, Math.max(12, Math.round(96 / n)));
}

/** Principal-branch complex power (re + i·im)^p, returned as [re, im] */
function cpow(re: number, im: number, p: number): [number, number] {
  const r = Math.hypot(re, im);
  if (r === 0) return [0, 0];
  const theta = Math.atan2(im, re);
  const rp = Math.pow(r, p);
  return [rp * Math.cos(p * theta), rp * Math.sin(p * theta)];
}

/**
 * Build the patched surface. Positions are left at zero — call
 * updateCalabiYauProjection() immediately after to project into 3D.
 */
export function buildCalabiYau(opts: CalabiYauBuildOptions): CalabiYauData {
  const { n } = opts;
  const res = opts.resolution ?? defaultResolution(n);
  const scale = opts.scale ?? 1;
  const hueShift = opts.hueShift ?? 0;
  const mirrorX = opts.mirrorX ?? false;

  const patches = n * n;
  const vertsPerRow = res + 1;
  const vertsPerPatch = vertsPerRow * vertsPerRow;
  const vertexCount = patches * vertsPerPatch;

  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const reZ1 = new Float32Array(vertexCount);
  const imZ1 = new Float32Array(vertexCount);
  const reZ2 = new Float32Array(vertexCount);
  const imZ2 = new Float32Array(vertexCount);
  const reZ1Z2 = new Float32Array(vertexCount);
  const indices = new Uint32Array(patches * res * res * 6);

  const color = new THREE.Color();
  const power = 2 / n;
  let v = 0;
  let idx = 0;

  for (let k1 = 0; k1 < n; k1++) {
    for (let k2 = 0; k2 < n; k2++) {
      const patchIndex = k1 * n + k2;
      // Indigo → violet → cyan family palette, one hue per (k1, k2) patch
      const t = patches > 1 ? patchIndex / (patches - 1) : 0;
      const hue = (0.52 + 0.26 * t + hueShift) % 1;

      const phi1 = (2 * Math.PI * k1) / n;
      const phi2 = (2 * Math.PI * k2) / n;
      const c1 = Math.cos(phi1);
      const s1 = Math.sin(phi1);
      const c2 = Math.cos(phi2);
      const s2 = Math.sin(phi2);

      const base = v;
      for (let i = 0; i <= res; i++) {
        const x = (Math.PI / 2) * (i / res);
        const cosX = Math.cos(x);
        const sinX = Math.sin(x);
        for (let j = 0; j <= res; j++) {
          const y = -Y_MAX + (2 * Y_MAX * j) / res;
          const coshY = Math.cosh(y);
          const sinhY = Math.sinh(y);

          // cos(x+iy) and sin(x+iy)
          const cosRe = cosX * coshY;
          const cosIm = -sinX * sinhY;
          const sinRe = sinX * coshY;
          const sinIm = cosX * sinhY;

          // [cos(x+iy)]^{2/n} and [sin(x+iy)]^{2/n}
          const [aRe, aIm] = cpow(cosRe, cosIm, power);
          const [bRe, bIm] = cpow(sinRe, sinIm, power);

          // Multiply by the patch phases e^{2πi k/n}
          const z1r = c1 * aRe - s1 * aIm;
          const z1i = c1 * aIm + s1 * aRe;
          const z2r = c2 * bRe - s2 * bIm;
          const z2i = c2 * bIm + s2 * bRe;

          reZ1[v] = z1r;
          imZ1[v] = z1i;
          reZ2[v] = z2r;
          imZ2[v] = z2i;
          reZ1Z2[v] = z1r * z2r - z1i * z2i;

          // Rim brightening toward the patch's outer flares (fresnel-ish glow)
          const rim = Math.pow(Math.abs(y) / Y_MAX, 3);
          color.setHSL(hue, 0.75 - 0.15 * rim, 0.45 + 0.24 * rim);
          colors[v * 3] = color.r;
          colors[v * 3 + 1] = color.g;
          colors[v * 3 + 2] = color.b;

          v++;
        }
      }

      for (let i = 0; i < res; i++) {
        for (let j = 0; j < res; j++) {
          const a = base + i * vertsPerRow + j;
          const b = a + vertsPerRow;
          indices[idx++] = a;
          indices[idx++] = b;
          indices[idx++] = a + 1;
          indices[idx++] = b;
          indices[idx++] = b + 1;
          indices[idx++] = a + 1;
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));

  return { geometry, reZ1, imZ1, reZ2, imZ2, reZ1Z2, vertexCount, scale, mirrorX };
}

/**
 * Project (z1, z2) ∈ C^2 into 3D:
 *   (Re z1, Re z2, cos(a)·Im z1 + sin(a)·Im z2)
 * with an optional schematic ε deformation (radial displacement by Re(z1·z2),
 * standing in for the ε·z1·z2 term added to the defining equation).
 */
export function updateCalabiYauProjection(
  data: CalabiYauData,
  angle: number,
  epsilon = 0
): void {
  const pos = data.geometry.attributes.position as THREE.BufferAttribute;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const sx = data.mirrorX ? -1 : 1;
  const s = data.scale;

  for (let v = 0; v < data.vertexCount; v++) {
    let px = data.reZ1[v];
    let py = data.reZ2[v];
    let pz = ca * data.imZ1[v] + sa * data.imZ2[v];
    if (epsilon !== 0) {
      const f = Math.min(1.9, Math.max(0.4, 1 + 0.35 * epsilon * data.reZ1Z2[v]));
      px *= f;
      py *= f;
      pz *= f;
    }
    pos.setXYZ(v, sx * s * px, s * py, s * pz);
  }

  pos.needsUpdate = true;
  data.geometry.computeVertexNormals();
  data.geometry.computeBoundingSphere();
}

/** Dispose of the geometry owned by a CalabiYauData */
export function disposeCalabiYau(data: CalabiYauData): void {
  data.geometry.dispose();
}
