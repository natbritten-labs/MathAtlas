'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { ramp } from './plot';

/**
 * Three.js scaffolding for the calculus modules. Scenes are **z-up**, as in
 * every multivariable textbook: the floor is the xy-plane and height is z.
 */

export interface ThreeContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  container: HTMLDivElement;
}

interface SceneOptions {
  height: number;
  cameraPosition?: [number, number, number];
  target?: [number, number, number];
  minDistance?: number;
  maxDistance?: number;
  autoRotate?: boolean;
  fov?: number;
}

/**
 * Dark scene, z-up perspective camera, damped orbit controls, soft lights,
 * resize handling and full disposal on unmount. `setup` builds the scene once
 * and may return a per-frame callback `(time, dt)` in seconds; push React
 * state in through refs. Without WebGL, `setup` is never called and the
 * container shows a short message instead.
 */
export function useThreeScene(
  options: SceneOptions,
  setup: (ctx: ThreeContext) => ((time: number, dt: number) => void) | void
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const setupRef = useRef(setup);
  setupRef.current = setup;
  const {
    height,
    cameraPosition = [6, -7, 5],
    target = [0, 0, 0],
    minDistance = 2,
    maxDistance = 40,
    autoRotate = false,
    fov = 40,
  } = options;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const width = container.clientWidth || 600;

    const renderer = createRenderer(container, height);
    if (!renderer) return () => removeFallback(container);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(fov, width / height, 0.05, 400);
    camera.up.set(0, 0, 1);
    camera.position.set(...cameraPosition);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.localClippingEnabled = true;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.target.set(...target);
    controls.minDistance = minDistance;
    controls.maxDistance = maxDistance;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.6;

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.0);
    key.position.set(5, -4, 8);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x93c5fd, 0.35);
    fill.position.set(-6, 5, 3);
    scene.add(fill);
    const under = new THREE.DirectionalLight(0xa5b4fc, 0.25);
    under.position.set(0, 0, -6);
    scene.add(under);

    const onFrame = setupRef.current({ scene, camera, renderer, controls, container });

    let frame = 0;
    let last = performance.now();
    const start = last;
    const animate = (now: number) => {
      frame = requestAnimationFrame(animate);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      onFrame?.((now - start) / 1000, dt);
      controls.update();
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(animate);

    const handleResize = () => {
      const w = container.clientWidth;
      if (!w) return;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    const observer = new ResizeObserver(handleResize);
    observer.observe(container);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      disposeTree(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
    // The scene is built once; demos push state changes in through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return containerRef;
}

/** Dispose every geometry, material and texture under `root`. */
function disposeTree(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    mesh.geometry?.dispose();
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    const mats = Array.isArray(material) ? material : material ? [material] : [];
    for (const m of mats) {
      const map = (m as THREE.MeshBasicMaterial).map;
      map?.dispose();
      m.dispose();
    }
  });
}

/** Remove and dispose every child of a group (for rebuilding a piece of a scene). */
export function clearGroup(group: THREE.Object3D) {
  for (const child of [...group.children]) {
    group.remove(child);
    disposeTree(child);
  }
}

export interface SurfaceOptions {
  /** samples per side */
  n?: number;
  /** colour by height between these z values (defaults to the sampled range) */
  zRange?: [number, number];
  /** clip z to this range so poles do not shoot off to infinity */
  clip?: [number, number];
  /** a fixed colour instead of the height ramp */
  color?: THREE.ColorRepresentation;
}

/**
 * Geometry for the graph z = f(x, y) over a rectangle, with vertex colours
 * from the shared height ramp. Non-finite samples are clipped to the range.
 */
export function surfaceGeometry(
  f: (x: number, y: number) => number,
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
  { n = 80, zRange, clip = [-1e3, 1e3], color }: SurfaceOptions = {}
): THREE.BufferGeometry {
  const positions = new Float32Array((n + 1) * (n + 1) * 3);
  const colors = new Float32Array((n + 1) * (n + 1) * 3);
  let zMin = Infinity;
  let zMax = -Infinity;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * j) / n;
      let z = f(x, y);
      if (!Number.isFinite(z)) z = Number.isNaN(z) ? 0 : z > 0 ? clip[1] : clip[0];
      z = Math.max(clip[0], Math.min(clip[1], z));
      const k = (j * (n + 1) + i) * 3;
      positions[k] = x;
      positions[k + 1] = y;
      positions[k + 2] = z;
      zMin = Math.min(zMin, z);
      zMax = Math.max(zMax, z);
    }
  const [lo, hi] = zRange ?? [zMin, zMax];
  const fixed = color !== undefined ? new THREE.Color(color) : null;
  for (let v = 0; v < (n + 1) * (n + 1); v++) {
    if (fixed) {
      colors[3 * v] = fixed.r;
      colors[3 * v + 1] = fixed.g;
      colors[3 * v + 2] = fixed.b;
      continue;
    }
    const t = hi > lo ? (positions[3 * v + 2] - lo) / (hi - lo) : 0.5;
    const [r, g, b] = ramp(t);
    colors[3 * v] = r / 255;
    colors[3 * v + 1] = g / 255;
    colors[3 * v + 2] = b / 255;
  }
  const index: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      const b = a + 1;
      const c = a + n + 1;
      const d = c + 1;
      index.push(a, b, d, a, d, c);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A glossy double-sided material that uses vertex colours. */
export function surfaceMaterial({ opacity = 1, vertexColors = true, color = 0xffffff } = {}) {
  return new THREE.MeshPhongMaterial({
    vertexColors,
    color,
    side: THREE.DoubleSide,
    shininess: 40,
    specular: 0x222244,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
  });
}

/** A text sprite that always faces the camera; `size` is its height in world units. */
export function textSprite(text: string, { color = '#e2e8f0', size = 0.35, font = 'italic 64px Georgia, serif' } = {}): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 16;
  canvas.width = w;
  canvas.height = 88;
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 8, 46);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true }));
  sprite.scale.set((size * w) / 88, size, 1);
  sprite.renderOrder = 10;
  return sprite;
}

/**
 * x, y, z axes through the origin with labels at the positive ends, and an
 * optional faint grid on the floor.
 */
export function axesGroup({
  size = 3,
  negative = true,
  grid = true,
  gridStep = 1,
  labels = ['x', 'y', 'z'],
}: { size?: number | [number, number, number]; negative?: boolean; grid?: boolean; gridStep?: number; labels?: [string, string, string] } = {}): THREE.Group {
  const group = new THREE.Group();
  const [sx, sy, sz] = typeof size === 'number' ? [size, size, size] : size;
  const material = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.7 });
  const pts = [
    new THREE.Vector3(negative ? -sx : 0, 0, 0), new THREE.Vector3(sx, 0, 0),
    new THREE.Vector3(0, negative ? -sy : 0, 0), new THREE.Vector3(0, sy, 0),
    new THREE.Vector3(0, 0, negative ? -sz : 0), new THREE.Vector3(0, 0, sz),
  ];
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), material));
  const ends: [number, number, number][] = [[sx * 1.08, 0, 0], [0, sy * 1.08, 0], [0, 0, sz * 1.08]];
  ends.forEach((p, i) => {
    const label = textSprite(labels[i], { size: Math.max(0.25, Math.min(sx, sy, sz) * 0.12) });
    label.position.set(...p);
    group.add(label);
  });
  if (grid) {
    const g: THREE.Vector3[] = [];
    for (let x = -Math.floor(sx / gridStep) * gridStep; x <= sx + 1e-9; x += gridStep) {
      g.push(new THREE.Vector3(x, -sy, 0), new THREE.Vector3(x, sy, 0));
    }
    for (let y = -Math.floor(sy / gridStep) * gridStep; y <= sy + 1e-9; y += gridStep) {
      g.push(new THREE.Vector3(-sx, y, 0), new THREE.Vector3(sx, y, 0));
    }
    group.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(g),
        new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.35 })
      )
    );
  }
  return group;
}

/**
 * A solid arrow (cylinder shaft + cone head) from `from` along `vec`.
 * Update an existing one with `setArrow`.
 */
export function arrowMesh(color: THREE.ColorRepresentation, radius = 0.035): THREE.Group {
  const group = new THREE.Group();
  const material = new THREE.MeshPhongMaterial({ color, shininess: 60 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), material);
  const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.8, 1, 16), material);
  shaft.name = 'shaft';
  head.name = 'head';
  group.add(shaft, head);
  return group;
}

const UP = new THREE.Vector3(0, 1, 0);

export function setArrow(arrow: THREE.Object3D, from: THREE.Vector3Like, vec: THREE.Vector3Like, headLength?: number) {
  const v = new THREE.Vector3(vec.x, vec.y, vec.z);
  const len = v.length();
  arrow.visible = len > 1e-6;
  if (!arrow.visible) return;
  const head = Math.min(headLength ?? Math.max(0.12, len * 0.18), len * 0.6);
  const shaft = arrow.getObjectByName('shaft')!;
  const cone = arrow.getObjectByName('head')!;
  shaft.scale.set(1, len - head, 1);
  shaft.position.set(0, (len - head) / 2, 0);
  cone.scale.set(1, head, 1);
  cone.position.set(0, len - head / 2, 0);
  arrow.position.set(from.x, from.y, from.z);
  arrow.quaternion.setFromUnitVectors(UP, v.normalize());
}

/** A polyline through points, as a Line with its own material. */
export function lineFromPoints(points: [number, number, number][], color: THREE.ColorRepresentation, opacity = 1): THREE.Line {
  const geometry = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
}

/** A tube along a curve, for curves that should read as solid objects. */
export function tubeFromPoints(points: [number, number, number][], color: THREE.ColorRepresentation, radius = 0.04): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(16, points.length * 2), radius, 8, false),
    new THREE.MeshPhongMaterial({ color, shininess: 50 })
  );
}

/** Contour lines of f on a rectangle at the given levels (marching squares), as line segments. */
export function contourSegments(
  f: (x: number, y: number) => number,
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
  levels: number[],
  n = 120
): { level: number; segments: [number, number, number, number][] }[] {
  const vals = new Float64Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) vals[j * (n + 1) + i] = f(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * j) / n);
  const X = (i: number) => x0 + ((x1 - x0) * i) / n;
  const Y = (j: number) => y0 + ((y1 - y0) * j) / n;
  return levels.map((level) => {
    const segments: [number, number, number, number][] = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = vals[j * (n + 1) + i] - level;
        const b = vals[j * (n + 1) + i + 1] - level;
        const c = vals[(j + 1) * (n + 1) + i + 1] - level;
        const d = vals[(j + 1) * (n + 1) + i] - level;
        if (![a, b, c, d].every(Number.isFinite)) continue;
        const pts: [number, number][] = [];
        const edge = (p: number, q: number, xa: number, ya: number, xb: number, yb: number) => {
          if ((p < 0) !== (q < 0)) {
            const t = p / (p - q);
            pts.push([xa + t * (xb - xa), ya + t * (yb - ya)]);
          }
        };
        edge(a, b, X(i), Y(j), X(i + 1), Y(j));
        edge(b, c, X(i + 1), Y(j), X(i + 1), Y(j + 1));
        edge(c, d, X(i + 1), Y(j + 1), X(i), Y(j + 1));
        edge(d, a, X(i), Y(j + 1), X(i), Y(j));
        if (pts.length >= 2) segments.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
        if (pts.length === 4) segments.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]]);
      }
    return { level, segments };
  });
}
