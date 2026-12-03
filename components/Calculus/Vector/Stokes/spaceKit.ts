'use client';

import * as THREE from 'three';
import { type Field3, type Surface, type V3, surfaceNormal } from '@/lib/calculus/flux';
import { diverging, ramp } from '../../shared/plot';

/**
 * Pieces shared by the Stokes and divergence-theorem scenes: a grid of
 * instanced arrow cones for a field in space, streaming particles drawn as
 * short additive streaks, and a parametric surface mesh whose positions and
 * F · n colours are rewritten in place.
 */

const Y = new THREE.Vector3(0, 1, 0);
const tmpDir = new THREE.Vector3();
const tmpQuat = new THREE.Quaternion();
const tmpMat = new THREE.Matrix4();
const tmpPos = new THREE.Vector3();
const tmpScale = new THREE.Vector3();
const tmpColor = new THREE.Color();

/** A grid of arrow cones, one per point, re-aimed by `update`. */
export class FieldArrows {
  mesh: THREE.InstancedMesh;
  points: V3[];
  private f: V3 = [0, 0, 0];

  constructor(
    [x0, x1]: [number, number],
    [y0, y1]: [number, number],
    [z0, z1]: [number, number],
    [nx, ny, nz]: [number, number, number],
    { radius = 0.045, opacity = 0.85 } = {}
  ) {
    this.points = [];
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++)
          this.points.push([
            x0 + ((x1 - x0) * (i + 0.5)) / nx,
            y0 + ((y1 - y0) * (j + 0.5)) / ny,
            z0 + ((z1 - z0) * (k + 0.5)) / nz,
          ]);
    // a slim cone from its base at the origin to its tip at y = 1
    const geometry = new THREE.ConeGeometry(radius, 1, 8, 1);
    geometry.translate(0, 0.5, 0);
    const material = new THREE.MeshPhongMaterial({ shininess: 40, transparent: opacity < 1, opacity });
    this.mesh = new THREE.InstancedMesh(geometry, material, this.points.length);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
  }

  /**
   * Aim every cone along F, with length growing with |F| relative to `scale`
   * (capped at `maxLength`), and colour it on the magnitude ramp.
   * Arrows within `hide` of any point in `avoid` are hidden.
   */
  update(F: Field3, scale: number, { maxLength = 0.5, minLength = 0.12, avoid = [], hide = 0.25 }: { maxLength?: number; minLength?: number; avoid?: readonly V3[]; hide?: number } = {}) {
    const f = this.f;
    this.points.forEach((p, i) => {
      F(p[0], p[1], p[2], f);
      const m = Math.hypot(f[0], f[1], f[2]);
      const near = avoid.some((a) => Math.hypot(a[0] - p[0], a[1] - p[1], a[2] - p[2]) < hide);
      if (!Number.isFinite(m) || m < 1e-9 * scale || near) {
        tmpMat.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, tmpMat);
        return;
      }
      const t = Math.min(1, m / scale);
      const len = minLength + (maxLength - minLength) * Math.sqrt(t);
      tmpDir.set(f[0] / m, f[1] / m, f[2] / m);
      tmpQuat.setFromUnitVectors(Y, tmpDir);
      // centre the arrow on its grid point
      tmpPos.set(p[0] - (tmpDir.x * len) / 2, p[1] - (tmpDir.y * len) / 2, p[2] - (tmpDir.z * len) / 2);
      tmpScale.set(1, len, 1);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      this.mesh.setMatrixAt(i, tmpMat);
      const [r, g, b] = ramp(0.2 + 0.8 * t);
      tmpColor.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
      this.mesh.setColorAt(i, tmpColor);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

/** A robust size for |F|: the 80th percentile over a set of points. */
export function typicalMagnitude(F: Field3, points: readonly V3[]): number {
  const f: V3 = [0, 0, 0];
  const mags: number[] = [];
  for (const p of points) {
    F(p[0], p[1], p[2], f);
    const m = Math.hypot(f[0], f[1], f[2]);
    if (Number.isFinite(m)) mags.push(m);
  }
  if (!mags.length) return 1;
  mags.sort((a, b) => a - b);
  return mags[Math.floor(0.8 * (mags.length - 1))] || 1;
}

/**
 * Particles carried by a field in a box, drawn as short glowing streaks
 * (head bright, tail dark) with additive blending. Speeds are compressed
 * (|F| relative to `scale`, between 0.25 and 2.5) so both slow and very
 * fast regions stay readable. `spawn` decides where a particle (re)starts.
 */
export class StreakParticles {
  lines: THREE.LineSegments;
  private pos: Float32Array;
  private age: Float32Array;
  private life: Float32Array;
  private f: V3 = [0, 0, 0];
  private p: V3 = [0, 0, 0];

  constructor(
    public count: number,
    public box: [number, number, number, number, number, number],
    color: THREE.ColorRepresentation = 0xf8fafc
  ) {
    this.pos = new Float32Array(count * 3);
    this.age = new Float32Array(count);
    this.life = new Float32Array(count).fill(-1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 6), 3));
    const colors = new Float32Array(count * 6);
    const c = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      colors.set([c.r, c.g, c.b, c.r * 0.1, c.g * 0.1, c.b * 0.1], 6 * i);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.lines = new THREE.LineSegments(
      geometry,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.lines.frustumCulled = false;
  }

  reset() {
    this.life.fill(-1);
  }

  /** Advance by dt; `kill(p)` ends a particle early (e.g. on reaching a sink). */
  step(
    F: Field3,
    dt: number,
    scale: number,
    spawn: (out: V3, rand: () => number) => void,
    { speed = 0.9, streak = 0.16, kill }: { speed?: number; streak?: number; kill?: (p: V3) => boolean } = {}
  ) {
    const [x0, x1, y0, y1, z0, z1] = this.box;
    const geo = this.lines.geometry.getAttribute('position') as THREE.BufferAttribute;
    const out = geo.array as Float32Array;
    const f = this.f;
    const p = this.p;
    for (let i = 0; i < this.count; i++) {
      const k = 3 * i;
      if (this.life[i] < 0 || this.age[i] > this.life[i]) {
        spawn(p, Math.random);
        this.pos[k] = p[0];
        this.pos[k + 1] = p[1];
        this.pos[k + 2] = p[2];
        this.age[i] = 0;
        this.life[i] = 2 + 3 * Math.random();
      }
      const x = this.pos[k];
      const y = this.pos[k + 1];
      const z = this.pos[k + 2];
      F(x, y, z, f);
      const m = Math.hypot(f[0], f[1], f[2]);
      let ux = 0;
      let uy = 0;
      let uz = 0;
      let v = 0;
      if (Number.isFinite(m) && m > 1e-12) {
        ux = f[0] / m;
        uy = f[1] / m;
        uz = f[2] / m;
        v = speed * Math.min(2.5, Math.max(0.25, m / scale));
      }
      const nx = x + ux * v * dt;
      const ny = y + uy * v * dt;
      const nz = z + uz * v * dt;
      this.age[i] += dt;
      p[0] = nx;
      p[1] = ny;
      p[2] = nz;
      if (v === 0 || nx < x0 || nx > x1 || ny < y0 || ny > y1 || nz < z0 || nz > z1 || (kill && kill(p))) this.life[i] = -1;
      this.pos[k] = nx;
      this.pos[k + 1] = ny;
      this.pos[k + 2] = nz;
      // fade in and out over a particle’s life by shortening the streak
      const life = this.life[i] > 0 ? Math.min(1, this.age[i] * 3, (this.life[i] - this.age[i]) * 3) : 0;
      const L = streak * Math.min(1.6, v / speed) * Math.max(0, life);
      out[6 * i] = nx;
      out[6 * i + 1] = ny;
      out[6 * i + 2] = nz;
      out[6 * i + 3] = nx - ux * L;
      out[6 * i + 4] = ny - uy * L;
      out[6 * i + 5] = nz - uz * L;
    }
    geo.needsUpdate = true;
  }
}

/** A colour for a signed value t ∈ [−1, 1] on the shared diverging ramp, brightened for a lit surface. */
function fluxColor(t: number, out: THREE.Color) {
  const [r, g, b] = diverging(t);
  // lift the dark middle a little so the surface still reads where F · n ≈ 0
  out.setRGB((r + 50) / 305, (g + 50) / 305, (b + 60) / 315, THREE.SRGBColorSpace);
  return out;
}

/**
 * A mesh for a parametric surface on an (nu + 1) × (nv + 1) grid, rewritten
 * in place by `write`: positions from S, and colours from `value(p, n̂)`
 * scaled by `scale` (pass 0 to scale by the largest |value|). Returns the
 * values’ largest magnitude.
 */
export class SurfaceGrid {
  mesh: THREE.Mesh;
  private p: V3 = [0, 0, 0];
  private n: V3 = [0, 0, 0];
  private values: Float32Array;

  constructor(public nu: number, public nv: number, material?: THREE.Material) {
    const count = (nu + 1) * (nv + 1);
    this.values = new Float32Array(count);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const index: number[] = [];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        index.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
      }
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(
      geometry,
      material ??
        new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 30, transparent: true, opacity: 0.88, depthWrite: false })
    );
    this.mesh.frustumCulled = false;
  }

  write(S: Surface, value: (p: V3, n: V3) => number, scale = 0) {
    const { nu, nv, p, n } = this;
    const geo = this.mesh.geometry;
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const col = geo.getAttribute('color') as THREE.BufferAttribute;
    let max = 0;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        // keep clear of degenerate poles (an apex where r_v = 0) when finding normals
        const u = Math.min(1 - 1e-3, Math.max(1e-3, i / nu));
        const v = j / nv;
        const k = j * (nu + 1) + i;
        S(i / nu, v, p);
        pos.setXYZ(k, p[0], p[1], p[2]);
        surfaceNormal(S, u, v, n);
        const len = Math.hypot(n[0], n[1], n[2]) || 1;
        n[0] /= len;
        n[1] /= len;
        n[2] /= len;
        const val = value(p, n);
        this.values[k] = Number.isFinite(val) ? val : 0;
        max = Math.max(max, Math.abs(this.values[k]));
      }
    const s = scale > 0 ? scale : max || 1;
    for (let k = 0; k < this.values.length; k++) {
      const t = this.values[k] / s;
      // a gentle square-root compression so small values still show a tint
      fluxColor(Math.sign(t) * Math.sqrt(Math.min(1, Math.abs(t))), tmpColor);
      col.setXYZ(k, tmpColor.r, tmpColor.g, tmpColor.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return max;
  }
}
