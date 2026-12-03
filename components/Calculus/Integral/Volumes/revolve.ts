import * as THREE from 'three';

/**
 * Lathe helpers for solids of revolution in the calculus modules’ z-up
 * scenes. Profiles are lists of [along-axis, distance-from-axis] or
 * [distance-from-axis, height] pairs; three.js lathes about its own y-axis,
 * so the geometry is re-oriented here.
 */

/**
 * Lathe local (r sin φ, t, r cos φ) → (t, −r sin φ, r cos φ): spin about the
 * x-axis with φ = 0 pointing up (+z). A proper rotation, so faces keep their
 * winding and lighting stays right on double-sided materials.
 */
const ABOUT_X = new THREE.Matrix4().set(0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
/** Lathe local (r sin φ, h, r cos φ) → (r cos φ, r sin φ, h): spin about the z-axis, φ measured from +x. */
const ABOUT_Z = new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);

/**
 * Revolve a profile of [x, d] points (d = distance from the axis) about the
 * x-axis. Profiles should run anticlockwise in the (d, x) plane so the
 * faces point outwards.
 */
export function latheAboutX(profile: [number, number][], segments = 96, phiStart = 0, phiLength = 2 * Math.PI) {
  const g = new THREE.LatheGeometry(
    profile.map(([x, d]) => new THREE.Vector2(Math.max(0, d), x)),
    segments,
    phiStart,
    phiLength
  );
  g.applyMatrix4(ABOUT_X);
  return g;
}

/** Revolve a profile of [r, z] points about the z-axis; φ = θ, measured from +x towards +y. */
export function latheAboutZ(profile: [number, number][], segments = 96, phiStart = 0, phiLength = 2 * Math.PI) {
  // lathe φ runs from +z_local (which becomes +x) towards +x_local (which becomes +y)
  const g = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(Math.max(0, r), z)),
    segments,
    phiStart,
    phiLength
  );
  g.applyMatrix4(ABOUT_Z);
  return g;
}

/** A closed rectangular profile: the cross-section of a washer or a shell. */
export function boxProfile(t0: number, t1: number, d0: number, d1: number): [number, number][] {
  return [
    [t0, d0],
    [t0, d1],
    [t1, d1],
    [t1, d0],
    [t0, d0],
  ];
}

/** The same rectangle with [r, z] order, for shells and horizontal washers. */
export function ringProfile(r0: number, r1: number, z0: number, z1: number): [number, number][] {
  return [
    [r0, z0],
    [r1, z0],
    [r1, z1],
    [r0, z1],
    [r0, z0],
  ];
}
