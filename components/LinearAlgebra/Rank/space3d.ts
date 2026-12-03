'use client';

/**
 * 3D pieces shared by the "Rank and Null Space" demos: a subspace drawn as a dot, a rod, a sheet or a
 * lattice filling space (optionally shifted off the origin, for a solution set or the inputs that
 * share one output), dots, arrows, labels, a right-angle mark, and a scene hook that rebuilds its
 * contents when the demo's state changes and moves animated objects every frame.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Vec } from '@/lib/linear-algebra/dense';
import { fmt } from '@/lib/linear-algebra/dense';
import { clipLineToBox } from '@/lib/linear-algebra/subspaces';
import { arrowMesh, axesGroup, clearGroup, setArrow, textSprite, useThreeScene } from '@/components/Calculus/shared/three';

export const v3 = (v: readonly number[]) => new THREE.Vector3(v[0] ?? 0, v[1] ?? 0, v[2] ?? 0);

/**
 * A number to two decimals, first snapped to six so that floating-point dust cannot tip a value across
 * a rounding boundary (A x and A x_r, equal in exact arithmetic, always show the same digits).
 */
export const show = (x: number) => fmt(Math.round(x * 1e6) / 1e6, 2);

/** A vector written as (1, −0.5, 2), two decimals, −0 shown as 0. */
export const showVec = (v: readonly number[]) => `(${v.map(show).join(', ')})`;

/** A rod between two points. */
function rod(a: THREE.Vector3, b: THREE.Vector3, colour: string, radius: number, opacity: number): THREE.Mesh {
  const d = b.clone().sub(a);
  const len = d.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, Math.max(len, 1e-6), 12),
    new THREE.MeshPhongMaterial({ color: colour, transparent: opacity < 1, opacity }),
  );
  mesh.position.copy(a.clone().add(b).multiplyScalar(0.5));
  if (len > 1e-9) mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return mesh;
}

/** A dashed straight line between two points. */
function dashedLine(a: THREE.Vector3, b: THREE.Vector3, colour: string): THREE.Line {
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([a, b]),
    new THREE.LineDashedMaterial({ color: colour, dashSize: 0.18, gapSize: 0.12 }),
  );
  line.computeLineDistances();
  return line;
}

export interface SubspaceStyle {
  /** The point the subspace passes through (the origin by default). */
  through?: Vec;
  /** Half the side of the cube it is drawn inside. */
  half?: number;
  /** Opacity of a sheet's fill. */
  opacity?: number;
  /** Draw a line as a dashed line instead of a rod, and a sheet without its grid. */
  light?: boolean;
}

/**
 * Draw the span of an orthonormal basis (shifted to pass through `through`): a dot for {0}, a rod for
 * a line, a sheet with grid lines for a plane, a lattice of dots for all of space.
 */
export function addSubspace(group: THREE.Object3D, basis: readonly Vec[], colour: string, style: SubspaceStyle = {}): void {
  const { through = [0, 0, 0], half = 4, opacity = 0.16, light = false } = style;
  const p = v3(through);
  if (basis.length === 0) {
    addDot(group, through, colour, 0.12);
  } else if (basis.length === 1) {
    const t = clipLineToBox(through, basis[0], half);
    if (!t) return;
    const a = p.clone().addScaledVector(v3(basis[0]), t[0]);
    const b = p.clone().addScaledVector(v3(basis[0]), t[1]);
    group.add(light ? dashedLine(a, b, colour) : rod(a, b, colour, 0.045, 0.85));
  } else if (basis.length === 2) {
    const e = v3(basis[0]);
    const f = v3(basis[1]);
    const S = half;
    const at = (s: number, t: number) => p.clone().addScaledVector(e, s).addScaledVector(f, t);
    const c = [at(-S, -S), at(S, -S), at(S, S), at(-S, S)];
    const geom = new THREE.BufferGeometry().setFromPoints([c[0], c[1], c[2], c[0], c[2], c[3]]);
    group.add(
      new THREE.Mesh(
        geom,
        new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }),
      ),
    );
    const g: THREE.Vector3[] = [];
    const lines = light ? [-S, S] : Array.from({ length: 2 * Math.floor(S) + 1 }, (_, k) => k - Math.floor(S));
    for (const s of lines) {
      g.push(at(s, -S), at(s, S), at(-S, s), at(S, s));
    }
    group.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(g),
        new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: light ? 0.6 : 0.32 }),
      ),
    );
  } else {
    const pts: number[] = [];
    const k = Math.floor(half * 0.75);
    for (let x = -k; x <= k; x++) for (let y = -k; y <= k; y++) for (let z = -k; z <= k; z++) pts.push(x, y, z);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    group.add(new THREE.Points(geom, new THREE.PointsMaterial({ color: colour, size: 0.08, transparent: true, opacity: 0.6 })));
  }
}

export function addDot(group: THREE.Object3D, at: Vec, colour: string, radius = 0.1): THREE.Mesh {
  const dot = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), new THREE.MeshPhongMaterial({ color: colour }));
  dot.position.copy(v3(at));
  group.add(dot);
  return dot;
}

export function addArrow(group: THREE.Object3D, from: Vec, to: Vec, colour: string, radius = 0.035): THREE.Group {
  const a = arrowMesh(colour, radius);
  setArrow(a, v3(from), v3(to).sub(v3(from)));
  group.add(a);
  return a;
}

export function moveArrow(arrow: THREE.Object3D, from: Vec, to: Vec): void {
  setArrow(arrow, v3(from), v3(to).sub(v3(from)));
}

export function addLabel(group: THREE.Object3D, text: string, at: Vec, colour: string, size = 0.34): THREE.Sprite {
  const s = textSprite(text, { color: colour, size });
  s.position.copy(v3(at));
  group.add(s);
  return s;
}

/** A small square in the corner between two perpendicular unit directions u and v at `at`. */
export function addRightAngle(group: THREE.Object3D, u: Vec, v: Vec, colour: string, size = 0.45, at: Vec = [0, 0, 0]): void {
  const o = v3(at);
  const a = o.clone().addScaledVector(v3(u), size);
  const b = a.clone().addScaledVector(v3(v), size);
  const c = o.clone().addScaledVector(v3(v), size);
  group.add(
    new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b, c]), new THREE.LineBasicMaterial({ color: colour })),
  );
}

/**
 * A z-up scene with axes that rebuilds its contents whenever `deps` change. `build` fills a fresh
 * group and may return a function run on every frame (to move animated objects from refs).
 */
export function useSubspaceScene(
  options: { height: number; axes: number; cameraPosition?: [number, number, number]; maxDistance?: number },
  build: (group: THREE.Group) => (() => void) | void,
  deps: unknown[],
) {
  const buildRef = useRef(build);
  buildRef.current = build;
  const dirty = useRef(true);
  useEffect(() => {
    dirty.current = true;
    // The caller's deps decide when the scene is rebuilt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return useThreeScene(
    { height: options.height, cameraPosition: options.cameraPosition ?? [6.5, -7.5, 5], maxDistance: options.maxDistance ?? 30 },
    ({ scene }) => {
      scene.add(axesGroup({ size: options.axes, gridStep: 1 }));
      const group = new THREE.Group();
      scene.add(group);
      let tick: (() => void) | void;
      return () => {
        if (dirty.current) {
          dirty.current = false;
          clearGroup(group);
          tick = buildRef.current(group);
        }
        tick?.();
      };
    },
  );
}
