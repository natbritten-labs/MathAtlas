'use client';

import * as THREE from 'three';
import type { SliceImage } from '@/lib/poincare/clifford';

/**
 * Drawing the picture of a round 2-sphere of S³ (a slice, or a ball's boundary) in a three.js scene.
 * `sliceImage` can return a sphere of any size, a plane, a point or the point at infinity; this keeps
 * one mesh of each kind and shows the right one. A sphere too large to draw sensibly is drawn as the
 * nearly flat piece of it nearest the origin, which is what the camera would see anyway.
 */

/** Spheres larger than this are drawn as their tangent plane nearest the origin. */
const MAX_RADIUS = 120;
const PLANE_SIZE = 160;
const Z = new THREE.Vector3(0, 0, 1);

export interface SliceShape {
  group: THREE.Group;
  update(image: SliceImage | null, options?: { colour?: string; opacity?: number; insideOutWire?: boolean }): void;
}

export function makeSliceShape(clipping: THREE.Plane[] = []): SliceShape {
  const group = new THREE.Group();
  const fillMat = new THREE.MeshPhongMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    side: THREE.DoubleSide,
    shininess: 50,
    clippingPlanes: clipping,
  });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, clippingPlanes: clipping });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), fillMat);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 18, 12)), wireMat);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(PLANE_SIZE, PLANE_SIZE, 1, 1), fillMat);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  group.add(sphere, wire, plane, dot);

  const hideAll = () => {
    sphere.visible = false;
    wire.visible = false;
    plane.visible = false;
    dot.visible = false;
  };

  const showPlane = (normal: THREE.Vector3, point: THREE.Vector3) => {
    plane.visible = true;
    plane.position.copy(point);
    plane.quaternion.setFromUnitVectors(Z, normal);
  };

  return {
    group,
    update(image, { colour = '#38bdf8', opacity = 0.25, insideOutWire = true } = {}) {
      hideAll();
      if (!image || image.kind === 'infinity') return;
      fillMat.color.set(colour);
      fillMat.opacity = opacity;
      wireMat.color.set(colour);
      (dot.material as THREE.MeshBasicMaterial).color.set(colour);
      if (image.kind === 'point') {
        dot.visible = true;
        dot.position.set(image.at[0], image.at[1], image.at[2]);
        return;
      }
      if (image.kind === 'plane') {
        const n = new THREE.Vector3(image.normal[0], image.normal[1], image.normal[2]);
        const len = n.length();
        if (!(len > 1e-12)) return;
        n.divideScalar(len);
        showPlane(n, n.clone().multiplyScalar(image.offset / len));
        return;
      }
      const c = new THREE.Vector3(image.centre[0], image.centre[1], image.centre[2]);
      if (image.radius > MAX_RADIUS) {
        const d = c.length();
        // Concentric with the origin and huge: nothing of it is in view.
        if (d < 1e-9) return;
        const n = c.clone().divideScalar(d);
        showPlane(n, c.clone().sub(n.clone().multiplyScalar(image.radius)));
        return;
      }
      sphere.visible = true;
      sphere.position.copy(c);
      sphere.scale.setScalar(Math.max(1e-4, image.radius));
      wire.visible = image.capOutside ? insideOutWire : opacity < 0.5;
      wire.position.copy(c);
      wire.scale.setScalar(Math.max(1e-4, image.radius));
      wireMat.opacity = image.capOutside ? 0.6 : 0.3;
      fillMat.opacity = image.capOutside ? opacity * 0.4 : opacity;
    },
  };
}

/** A number with a real minus sign, rounded, or "—" if it is not finite. */
export function fmt(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  return Number(s) === 0 ? (0).toFixed(digits) : s.replace('-', '−');
}

/** A point as "(x, y, z)" with real minus signs. */
export function fmtPoint(p: readonly number[], digits = 2): string {
  return `(${p.map((c) => fmt(c, digits)).join(', ')})`;
}
