/**
 * Looking at a knot from many directions. A diagram depends on the direction it is seen from; the
 * knot does not. These helpers relax a curve into a roomy 3D shape, turn a camera direction into the
 * rotation that projects along it, and scan directions for the views with the fewest and most
 * crossings.
 */
import { type Rotation, type Vec3, projectCurves } from './project';
import { DEFAULT_RELAX, chainCurves, makeChain, recentre, relaxStep } from './relax';

/**
 * Relaxes curves for a fixed number of steps (the knot type cannot change; see ./relax.ts). A short
 * run only needs a roomy shape, not a settled one, so it takes double-length steps: the step cap and
 * the closest-approach rule still keep strands apart.
 */
export function relaxedCurves(curves: readonly (readonly Vec3[])[], steps = 300, beads = 140): Vec3[][] {
  const c = makeChain(curves, beads);
  const scratch = new Float64Array(c.pos.length);
  const p = { ...DEFAULT_RELAX, dt: 2 * DEFAULT_RELAX.dt };
  for (let k = 0; k < steps; k++) relaxStep(c, p, undefined, scratch);
  recentre(c);
  return chainCurves(c);
}

/**
 * The rotation seen by a camera at direction (sin y·cos p, sin p, cos y·cos p) looking at the
 * origin with the world's y axis up, as Three.js's lookAt builds it: rows are screen right, screen up
 * and towards the eye.
 */
export function cameraRotation(yaw: number, pitch: number): Rotation {
  const z: Vec3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const l = Math.hypot(z[2], z[0]) || 1;
  const x: Vec3 = [z[2] / l, 0, -z[0] / l];
  const y: Vec3 = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return [x, y, z];
}

export interface ViewSample {
  yaw: number;
  pitch: number;
  crossings: number;
}

/**
 * Crossing counts seen from `count` directions spread evenly over a hemisphere (the opposite
 * direction sees the mirror-image picture with the same crossings). Pitch stays within ±80°, where
 * the camera's up direction is well defined.
 */
export function scanViews(curves: readonly (readonly Vec3[])[], count = 160): ViewSample[] {
  const out: ViewSample[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const maxPitch = (80 * Math.PI) / 180;
  for (let i = 0; i < count; i++) {
    const s = (i + 0.5) / count; // sin(pitch) spread evenly in [−sin 80°, sin 80°]
    const pitch = Math.asin((2 * s - 1) * Math.sin(maxPitch));
    const yaw = ((i * golden) % (2 * Math.PI)) / 2; // half the circle of yaws: a hemisphere of directions
    try {
      const n = projectCurves(curves, cameraRotation(yaw, pitch)).diagram.x.length;
      out.push({ yaw, pitch, crossings: n });
    } catch {
      // A degenerate direction: skip it.
    }
  }
  return out;
}
