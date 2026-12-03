'use client';

/**
 * Three.js pieces for the globe demos: a unit sphere with faint latitude and
 * longitude lines, great-circle arcs as tubes, dots, a spherical triangle's
 * fill and angle marks, and dragging points over the surface with a pointer
 * or a finger.
 */
import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { lineFromPoints, textSprite, tubeFromPoints } from '@/components/Calculus/shared/three';
import { type V3, cross3, dot3, fromLatLon, normalize3, scale3 } from '@/lib/geometry/sphere';

const tuple = (p: V3, r = 1): [number, number, number] => [p.x * r, p.y * r, p.z * r];

/** The globe itself: a dark translucent sphere, latitude and longitude lines every 30°, and a brighter equator. */
export function globeGroup(): THREE.Group {
  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.995, 64, 48),
      new THREE.MeshPhongMaterial({ color: 0x1e293b, transparent: true, opacity: 0.88, shininess: 25, specular: 0x334155 }),
    ),
  );
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts: [number, number, number][] = [];
    for (let lon = -180; lon <= 180; lon += 4) pts.push(tuple(fromLatLon(lat, lon), 1.001));
    group.add(lineFromPoints(pts, lat === 0 ? '#94a3b8' : '#475569', lat === 0 ? 0.9 : 0.55));
  }
  for (let lon = -180; lon < 180; lon += 30) {
    const pts: [number, number, number][] = [];
    for (let lat = -90; lat <= 90; lat += 4) pts.push(tuple(fromLatLon(lat, lon), 1.001));
    group.add(lineFromPoints(pts, lon === 0 ? '#64748b' : '#475569', 0.55));
  }
  const n = textSprite('N', { color: '#94a3b8', size: 0.12, font: 'bold 64px sans-serif' });
  n.position.set(0, 0, 1.12);
  group.add(n);
  return group;
}

/** A path of unit vectors drawn as a tube just above the surface. */
export function arcTube(path: readonly V3[], colour: string, radius = 0.012, lift = 1.004): THREE.Object3D | null {
  if (path.length < 2) return null;
  return tubeFromPoints(path.map((p) => tuple(p, lift)), colour, radius);
}

/** A small glowing ball on the surface. */
export function dot(p: V3, colour: string, radius = 0.035): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 20, 14),
    new THREE.MeshPhongMaterial({ color: new THREE.Color(colour), emissive: new THREE.Color(colour), emissiveIntensity: 0.45 }),
  );
  m.position.set(...tuple(p, 1.005));
  return m;
}

/** A text label floating just outside the surface at p. */
export function tag(p: V3, text: string, colour: string, size = 0.1): THREE.Sprite {
  const s = textSprite(text, { color: colour, size });
  s.position.set(...tuple(p, 1.12));
  return s;
}

/** A translucent fill of the spherical triangle ABC (the one with the shorter sides), as a subdivided mesh. */
export function triangleFill(A: V3, B: V3, C: V3, colour: string, opacity = 0.3, n = 28): THREE.Mesh {
  const positions: number[] = [];
  const index: number[] = [];
  const id = (i: number, j: number) => (i * (i + 1)) / 2 + j;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= i; j++) {
      const u = 1 - i / n;
      const v = (i - j) / n;
      const w = j / n;
      const p = normalize3({ x: u * A.x + v * B.x + w * C.x, y: u * A.y + v * B.y + w * C.y, z: u * A.z + v * B.z + w * C.z }) ?? A;
      positions.push(...tuple(p, 1.002));
    }
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= i; j++) {
      index.push(id(i, j), id(i + 1, j), id(i + 1, j + 1));
      if (j < i) index.push(id(i, j), id(i + 1, j + 1), id(i, j + 1));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(colour), transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }),
  );
}

/** A small arc at corner A marking the angle between the great-circle arcs towards B and towards C. */
export function angleMark(A: V3, B: V3, C: V3, colour: string, radius = 0.11): THREE.Object3D | null {
  const tb = normalize3({ x: B.x - A.x * dot3(A, B), y: B.y - A.y * dot3(A, B), z: B.z - A.z * dot3(A, B) });
  const tcRaw = { x: C.x - A.x * dot3(A, C), y: C.y - A.y * dot3(A, C), z: C.z - A.z * dot3(A, C) };
  const tc = normalize3(tcRaw);
  if (!tb || !tc) return null;
  const angle = Math.atan2(Math.hypot(...tuple(cross3(tb, tc))), dot3(tb, tc));
  // e2: the unit tangent square to tb on the side of tc
  const e2 = normalize3({ x: tc.x - tb.x * dot3(tb, tc), y: tc.y - tb.y * dot3(tb, tc), z: tc.z - tb.z * dot3(tb, tc) }) ?? normalize3(cross3(A, tb));
  if (!e2) return null;
  const pts: [number, number, number][] = [];
  const steps = Math.max(4, Math.round(angle * 16));
  for (let i = 0; i <= steps; i++) {
    const t = (angle * i) / steps;
    const dir = { x: tb.x * Math.cos(t) + e2.x * Math.sin(t), y: tb.y * Math.cos(t) + e2.y * Math.sin(t), z: tb.z * Math.cos(t) + e2.z * Math.sin(t) };
    const p = normalize3({ x: A.x + dir.x * radius, y: A.y + dir.y * radius, z: A.z + dir.z * radius }) ?? A;
    pts.push(tuple(p, 1.006));
  }
  return tubeFromPoints(pts, colour, 0.007);
}

/**
 * Let the reader drag the named points over the globe. A press within reach of
 * a point on the visible side grabs it (and stops the orbit controls); a press
 * anywhere else turns the globe as usual. Listens on the renderer's canvas,
 * which is replaced whenever the scene is rebuilt, so nothing leaks.
 */
export function enableGlobeDrag(
  canvas: HTMLCanvasElement,
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  getPoints: () => Record<string, V3>,
  onMove: (id: string, p: V3) => void,
): void {
  const raycaster = new THREE.Raycaster();
  const sphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1);
  let dragging: { id: string; pointer: number } | null = null;

  const ndc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { r, v: new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1) };
  };

  /** The point of the globe under the pointer, or the nearest point of its outline if the pointer is off the globe. */
  const surfacePoint = (e: PointerEvent): V3 | null => {
    raycaster.setFromCamera(ndc(e).v, camera);
    const hit = raycaster.ray.intersectSphere(sphere, new THREE.Vector3());
    if (hit) return normalize3({ x: hit.x, y: hit.y, z: hit.z });
    const closest = raycaster.ray.closestPointToPoint(new THREE.Vector3(0, 0, 0), new THREE.Vector3());
    return normalize3({ x: closest.x, y: closest.y, z: closest.z });
  };

  const nearest = (e: PointerEvent): string | null => {
    const { r } = ndc(e);
    const reach = e.pointerType === 'mouse' ? 16 : 28;
    let best: string | null = null;
    let bestD = reach;
    const eye = camera.position;
    for (const [id, p] of Object.entries(getPoints())) {
      // only points on the side facing the camera
      if (p.x * eye.x + p.y * eye.y + p.z * eye.z - 1 <= 0) continue;
      const v = new THREE.Vector3(p.x, p.y, p.z).project(camera);
      const sx = ((v.x + 1) / 2) * r.width;
      const sy = ((1 - v.y) / 2) * r.height;
      const d = Math.hypot(sx - (e.clientX - r.left), sy - (e.clientY - r.top));
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  };

  canvas.addEventListener(
    'pointerdown',
    (e) => {
      const id = nearest(e);
      if (!id) return;
      dragging = { id, pointer: e.pointerId };
      controls.enabled = false;
      canvas.setPointerCapture?.(e.pointerId);
      e.stopImmediatePropagation();
      e.preventDefault();
    },
    { capture: true },
  );
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) {
      if (e.pointerType === 'mouse' && e.buttons === 0) canvas.style.cursor = nearest(e) ? 'grab' : '';
      return;
    }
    if (e.pointerId !== dragging.pointer) return;
    canvas.style.cursor = 'grabbing';
    const p = surfacePoint(e);
    if (p) onMove(dragging.id, p);
  });
  const end = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== dragging.pointer) return;
    dragging = null;
    controls.enabled = true;
    canvas.style.cursor = '';
    canvas.releasePointerCapture?.(e.pointerId);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

/**
 * Keep the whole globe in frame on narrow canvases (pull the camera back when
 * the view is taller than wide). Call every frame; cheap when nothing changed.
 */
export function makeFitter(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
  let fittedAspect = 0;
  const baseDistance = camera.position.distanceTo(controls.target);
  return () => {
    if (Math.abs(camera.aspect - fittedAspect) < 0.02) return;
    fittedAspect = camera.aspect;
    const offset = camera.position.clone().sub(controls.target);
    offset.setLength(baseDistance * Math.max(1, 1.1 / camera.aspect));
    camera.position.copy(controls.target).add(offset);
  };
}

/** Turn the camera to look at the globe from above the point p (keeping its distance). */
export function aimCamera(camera: THREE.PerspectiveCamera, controls: OrbitControls, p: V3, tilt = 0.25): void {
  const d = camera.position.distanceTo(controls.target);
  const up = normalize3({ x: p.x, y: p.y, z: p.z + tilt }) ?? p;
  const pos = scale3(up, d);
  camera.position.set(pos.x, pos.y, pos.z);
  camera.lookAt(0, 0, 0);
  controls.update();
}
