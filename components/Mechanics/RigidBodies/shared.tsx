'use client';

import * as THREE from 'three';
import type { Vec3 } from '@/lib/mechanics/vec';

/** Small pieces shared by the three "Spinning Bodies" demos. Scenes are z-up. */

export { DEG, Key, Legend, SimButtons, clamp, useSimulation } from '../Rotation/shared';

/** Physics time step for the simulations in this lesson, s. */
export const STEP = 1 / 960;

export const three = (v: Vec3, scale = 1) => new THREE.Vector3(v.x * scale, v.y * scale, v.z * scale);

/** The fixed viewpoint of `project`: the x, y and z axes all point towards the viewer. */
const AZIMUTH = 2.3;
const ELEVATION = 0.42;

/** Orthographic view of a z-up scene: right, up and towards the viewer. */
export function project(v: Vec3): { right: number; up: number; depth: number } {
  const c = Math.cos(AZIMUTH);
  const s = Math.sin(AZIMUTH);
  const right = c * v.x + s * v.y;
  const away = -s * v.x + c * v.y;
  return {
    right,
    up: Math.cos(ELEVATION) * v.z + Math.sin(ELEVATION) * away,
    depth: Math.sin(ELEVATION) * v.z - Math.cos(ELEVATION) * away,
  };
}

/** The unit vector seen at (right, up) on the near side of the unit sphere; points outside are pulled to the edge. */
export function unproject(right: number, up: number): Vec3 {
  const r = Math.hypot(right, up);
  const k = r > 1 ? 1 / r : 1;
  const x = right * k;
  const y = up * k;
  const depth = Math.sqrt(Math.max(0, 1 - x * x - y * y));
  const c = Math.cos(AZIMUTH);
  const s = Math.sin(AZIMUTH);
  const away = Math.sin(ELEVATION) * y - Math.cos(ELEVATION) * depth;
  return { x: c * x - s * away, y: s * x + c * away, z: Math.cos(ELEVATION) * y + Math.sin(ELEVATION) * depth };
}

/** A polyline that grows at one end and, once full, forgets the other. */
export class Trail {
  readonly line: THREE.Line;
  private readonly data: Float32Array;
  private count = 0;

  constructor(
    private readonly capacity: number,
    colour: THREE.ColorRepresentation,
    opacity = 0.9,
  ) {
    this.data = new Float32Array(capacity * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.data, 3));
    geometry.setDrawRange(0, 0);
    this.line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: colour, transparent: opacity < 1, opacity }));
    this.line.frustumCulled = false;
  }

  /** Replace the whole line with the given points. */
  set(points: readonly Vec3[], scale = 1) {
    this.count = Math.min(points.length, this.capacity);
    const from = points.length - this.count;
    for (let i = 0; i < this.count; i++) {
      const p = points[from + i];
      this.data[3 * i] = p.x * scale;
      this.data[3 * i + 1] = p.y * scale;
      this.data[3 * i + 2] = p.z * scale;
    }
    const geometry = this.line.geometry;
    geometry.setDrawRange(0, this.count);
    geometry.attributes.position.needsUpdate = true;
  }
}

/** Append to an array in place, dropping the oldest entries beyond `limit`. */
export function pushLimited<T>(list: T[], item: T, limit: number) {
  list.push(item);
  if (list.length > limit) list.splice(0, list.length - limit);
}
