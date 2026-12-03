'use client';

import * as THREE from 'three';
import type { ThreeContext } from '../shared/three';

/**
 * Small pieces shared by the vector calculus scenes: meshes whose shape is
 * updated in place every frame (segments, quads, polylines), and dragging
 * handles in 3D along a plane — either a fixed plane or the plane through the
 * handle facing the camera, which is what makes a 3D drag feel predictable.
 */

export type P3 = readonly [number, number, number];

/** A vivid palette for vectors, kept the same across the vector demos. */
export const VEC = {
  u: '#38bdf8',
  v: '#f472b6',
  w: '#34d399',
  cross: '#fbbf24',
  proj: '#a78bfa',
  point: '#f8fafc',
  warn: '#f43f5e',
};

const Y = new THREE.Vector3(0, 1, 0);
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

/** A solid rod; place it with `setSegment`. */
export function segmentMesh(color: THREE.ColorRepresentation, radius = 0.02, opacity = 1): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 1, 10, 1, true),
    new THREE.MeshPhongMaterial({ color, transparent: opacity < 1, opacity, shininess: 30 })
  );
}

export function setSegment(mesh: THREE.Object3D, a: P3, b: P3) {
  tmpA.set(a[0], a[1], a[2]);
  tmpB.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = tmpB.length();
  mesh.visible = len > 1e-6;
  if (!mesh.visible) return;
  mesh.scale.set(1, len, 1);
  mesh.position.copy(tmpA).addScaledVector(tmpB, 0.5);
  mesh.quaternion.setFromUnitVectors(Y, tmpB.normalize());
}

/** A sphere marker. */
export function dotMesh(color: THREE.ColorRepresentation, radius = 0.07): THREE.Mesh {
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), new THREE.MeshPhongMaterial({ color, shininess: 80 }));
}

/** An invisible, larger sphere that catches pointer rays for a handle. */
export function hitSphere(radius = 0.24): THREE.Mesh {
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
}

/** A translucent flat polygon with a fixed number of corners, updated with `setPolygon`. */
export function polygonMesh(corners: number, color: THREE.ColorRepresentation, opacity = 0.3): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners * 3), 3));
  const index: number[] = [];
  for (let i = 1; i < corners - 1; i++) index.push(0, i, i + 1);
  geometry.setIndex(index);
  return new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })
  );
}

export function setPolygon(mesh: THREE.Mesh, pts: readonly P3[]) {
  const attr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  pts.forEach((p, i) => attr.setXYZ(i, p[0], p[1], p[2]));
  attr.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
}

/** A polyline with room for `max` points; `setLine` changes its points in place. */
export function dynamicLine(
  max: number,
  color: THREE.ColorRepresentation,
  { opacity = 1, dashed = false, dash = 0.08 }: { opacity?: number; dashed?: boolean; dash?: number } = {}
): THREE.Line {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3));
  geometry.setDrawRange(0, 0);
  const material = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: dash, gapSize: dash * 0.8, transparent: opacity < 1, opacity })
    : new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
  const line = new THREE.Line(geometry, material);
  line.frustumCulled = false;
  return line;
}

export function setLine(line: THREE.Line, pts: readonly P3[]) {
  const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
  const n = Math.min(pts.length, attr.count);
  for (let i = 0; i < n; i++) attr.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]);
  attr.needsUpdate = true;
  line.geometry.setDrawRange(0, n);
  if (line.material instanceof THREE.LineDashedMaterial) line.computeLineDistances();
}

/**
 * Points on the circular arc of radius `r` about `centre`, turning from the
 * direction of `a` towards the direction of `b` (the short way round).
 */
export function arcPoints(centre: P3, a: P3, b: P3, r: number, n = 32, fraction = 1): P3[] {
  const ua = new THREE.Vector3(...a).normalize();
  const ub = new THREE.Vector3(...b).normalize();
  const angle = ua.angleTo(ub) * fraction;
  // the unit vector in the plane of a and b perpendicular to a, towards b
  const perp = ub.clone().addScaledVector(ua, -ua.dot(ub));
  if (perp.lengthSq() < 1e-12) return [];
  perp.normalize();
  const pts: P3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (angle * i) / n;
    const c = Math.cos(t) * r;
    const s = Math.sin(t) * r;
    pts.push([centre[0] + c * ua.x + s * perp.x, centre[1] + c * ua.y + s * perp.y, centre[2] + c * ua.z + s * perp.z]);
  }
  return pts;
}

export interface DragHandle {
  id: string;
  object: THREE.Object3D;
}

/**
 * Let the reader drag handles. A pointer-down on a handle grabs it (and
 * pauses the orbit controls); moving the pointer slides it along the plane
 * returned by `planeFor` — by default the plane through the handle facing the
 * camera — and `onDrag` receives the new point. Elsewhere, drags orbit.
 */
export function attachDrag(
  ctx: ThreeContext,
  handles: () => DragHandle[],
  onDrag: (id: string, p: THREE.Vector3) => void,
  planeFor?: (id: string, at: THREE.Vector3) => THREE.Plane | null
) {
  const el = ctx.renderer.domElement;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();
  let active: { id: string; plane: THREE.Plane; offset: THREE.Vector3; pointer: number } | null = null;

  const aim = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, ctx.camera);
  };
  const pick = (): DragHandle | null => {
    const list = handles().filter((h) => {
      let o: THREE.Object3D | null = h.object;
      while (o) {
        if (!o.visible) return false;
        o = o.parent;
      }
      return true;
    });
    const hits = raycaster.intersectObjects(
      list.map((h) => h.object),
      true
    );
    if (!hits.length) return null;
    for (const h of list) {
      let o: THREE.Object3D | null = hits[0].object;
      while (o) {
        if (o === h.object) return h;
        o = o.parent;
      }
    }
    return null;
  };
  const cameraPlane = (at: THREE.Vector3) => {
    const normal = new THREE.Vector3();
    ctx.camera.getWorldDirection(normal);
    return new THREE.Plane().setFromNormalAndCoplanarPoint(normal, at);
  };

  el.addEventListener(
    'pointerdown',
    (e) => {
      aim(e);
      const h = pick();
      if (!h) return;
      const at = h.object.getWorldPosition(new THREE.Vector3());
      const plane = planeFor?.(h.id, at) ?? cameraPlane(at);
      if (!raycaster.ray.intersectPlane(plane, hit)) return;
      active = { id: h.id, plane, offset: at.clone().sub(hit), pointer: e.pointerId };
      ctx.controls.enabled = false;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = 'grabbing';
      e.stopImmediatePropagation();
      e.preventDefault();
    },
    { capture: true }
  );
  el.addEventListener('pointermove', (e) => {
    aim(e);
    if (!active) {
      if (e.pointerType === 'mouse' && e.buttons === 0) el.style.cursor = pick() ? 'grab' : '';
      return;
    }
    if (raycaster.ray.intersectPlane(active.plane, hit)) onDrag(active.id, hit.add(active.offset));
  });
  const release = (e: PointerEvent) => {
    if (!active || e.pointerId !== active.pointer) return;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    active = null;
    ctx.controls.enabled = true;
    el.style.cursor = '';
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
}

/** The plane z = c, for dragging along the floor. */
export const horizontalPlane = (c = 0) => new THREE.Plane(new THREE.Vector3(0, 0, 1), -c);

/** A number for a readout, with a true minus sign and no “−0.00”. */
export function fmt(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '—';
  const s = x.toFixed(digits);
  return Number(s) === 0 ? (0).toFixed(digits) : s.replace('-', '−');
}

/** A number in parentheses when negative, for writing out products term by term. */
export function paren(x: number, digits = 2): string {
  const s = fmt(x, digits);
  return s.startsWith('−') ? `(${s})` : s;
}

/**
 * A tube along a circular arc (centre, points on the arc, axis), with its
 * triangles ordered along the arc so that `geometry.setDrawRange(0, k)`
 * reveals a growing piece of it: an arrow that sweeps without reallocating.
 * Returns the geometry and the index count per arc segment.
 */
export function arcTubeGeometry(centre: P3, pts: readonly P3[], axis: P3, radius = 0.025, radial = 8) {
  const ax = new THREE.Vector3(...axis).normalize();
  const positions = new Float32Array(pts.length * radial * 3);
  const normals = new Float32Array(pts.length * radial * 3);
  const er = new THREE.Vector3();
  pts.forEach((p, i) => {
    er.set(p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]).normalize();
    for (let j = 0; j < radial; j++) {
      const a = (2 * Math.PI * j) / radial;
      const nx = Math.cos(a) * er.x + Math.sin(a) * ax.x;
      const ny = Math.cos(a) * er.y + Math.sin(a) * ax.y;
      const nz = Math.cos(a) * er.z + Math.sin(a) * ax.z;
      const k = 3 * (i * radial + j);
      positions[k] = p[0] + radius * nx;
      positions[k + 1] = p[1] + radius * ny;
      positions[k + 2] = p[2] + radius * nz;
      normals[k] = nx;
      normals[k + 1] = ny;
      normals[k + 2] = nz;
    }
  });
  const index: number[] = [];
  for (let i = 0; i < pts.length - 1; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j;
      const b = i * radial + ((j + 1) % radial);
      index.push(a, a + radial, b, b, a + radial, b + radial);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return { geometry, perSegment: 6 * radial };
}
