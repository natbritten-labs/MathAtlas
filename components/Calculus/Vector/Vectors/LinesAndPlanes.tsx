'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { arrowMesh, axesGroup, setArrow, textSprite, useThreeScene } from '../../shared/three';
import {
  type Vec3,
  add,
  clipLineToCube,
  dot,
  footOnPlane,
  linePlaneIntersection,
  norm,
  normalize,
  planeBasis,
  planeEquation,
  rejection,
  scale,
  signedDistanceToPlane,
  sub,
} from '@/lib/calculus/vectors';
import {
  VEC,
  attachDrag,
  dotMesh,
  dynamicLine,
  fmt,
  hitSphere,
  paren,
  polygonMesh,
  segmentMesh,
  setLine,
  setPolygon,
  setSegment,
} from '../sceneKit';
import { VectorSliders } from './VectorSliders';

/**
 * A plane through P₀ with normal n, a line Q + t d that pierces it, and a
 * free point X with its perpendicular drop to the plane. Everything is a
 * dot product: the plane is {X : n·(X − P₀) = 0}, the crossing solves one
 * linear equation for t, and the distance is |n·(X − P₀)|/|n|.
 */

const HEIGHT = 440;
const BOX = 3.6;
const PATCH = 2.4;
const PLANE = '#a78bfa';
const INITIAL = {
  p0: [0, 0, 0.6] as Vec3,
  n: [0.6, 0.4, 1.6] as Vec3,
  q: [-2, -1.6, 2.4] as Vec3,
  d: [1.2, 0.8, -1.4] as Vec3,
  x: [1.8, -1.6, 2.2] as Vec3,
};

type Edit = 'plane' | 'line' | 'point';

const clampPoint = (p: THREE.Vector3): Vec3 => {
  const c = (x: number) => Math.round(Math.max(-3, Math.min(3, x)) * 20) / 20;
  return [c(p.x), c(p.y), c(p.z)];
};

function signed(x: number, first = false): string {
  const s = fmt(Math.abs(x));
  if (first) return x < 0 ? `−${s}` : s;
  return x < 0 ? ` − ${s}` : ` + ${s}`;
}

export function LinesAndPlanes() {
  const [p0, setP0] = useState<Vec3>(INITIAL.p0);
  const [n, setN] = useState<Vec3>(INITIAL.n);
  const [q, setQ] = useState<Vec3>(INITIAL.q);
  const [d, setD] = useState<Vec3>(INITIAL.d);
  const [x, setX] = useState<Vec3>(INITIAL.x);
  const [edit, setEdit] = useState<Edit>('plane');
  const stateRef = useRef({ p0, n, q, d, x, version: 0 });
  stateRef.current = { p0, n, q, d, x, version: stateRef.current.version + 1 };
  const dragRef = useRef<(id: string, p: THREE.Vector3) => void>(() => {});
  dragRef.current = (id, p) => {
    const next = clampPoint(p);
    if (id === 'p0') setP0(next);
    else if (id === 'q') setQ(next);
    else setX(next);
  };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [7, -7.5, 5.5], target: [0, 0, 0.5] }, (ctx) => {
    const { scene } = ctx;
    scene.add(axesGroup({ size: BOX, gridStep: 1 }));

    const patch = polygonMesh(4, PLANE, 0.22);
    const gridGeometry = new THREE.BufferGeometry();
    const GRID = 7;
    gridGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(GRID * 4 * 3), 3));
    const grid = new THREE.LineSegments(gridGeometry, new THREE.LineBasicMaterial({ color: PLANE, transparent: true, opacity: 0.45 }));
    grid.frustumCulled = false;
    const normal = arrowMesh(VEC.cross, 0.04);
    const labelN = textSprite('n', { color: VEC.cross, size: 0.34 });
    const handle = (color: string, r = 0.08) => {
      const g = new THREE.Group();
      g.add(dotMesh(color, r), hitSphere());
      return g;
    };
    const p0Dot = handle(PLANE);
    const labelP0 = textSprite('P₀', { color: PLANE, size: 0.3 });

    const line = segmentMesh(VEC.u, 0.022);
    const dir = arrowMesh(VEC.v, 0.04);
    const qDot = handle(VEC.u);
    const labelQ = textSprite('Q', { color: VEC.u, size: 0.3 });
    const labelD = textSprite('d', { color: VEC.v, size: 0.3 });
    const meet = dotMesh('#fde68a', 0.11);
    const meetRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.018, 8, 40),
      new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.85 })
    );

    const xDot = handle(VEC.w, 0.085);
    const labelX = textSprite('X', { color: VEC.w, size: 0.3 });
    const drop = dynamicLine(2, VEC.w, { dashed: true, dash: 0.09 });
    const foot = dotMesh(VEC.w, 0.05);

    scene.add(patch, grid, normal, labelN, p0Dot, labelP0, line, dir, qDot, labelQ, labelD, meet, meetRing, xDot, labelX, drop, foot);

    attachDrag(
      ctx,
      () => [
        { id: 'p0', object: p0Dot },
        { id: 'q', object: qDot },
        { id: 'x', object: xDot },
      ],
      (id, p) => dragRef.current(id, p)
    );

    const zAxis = new THREE.Vector3(0, 0, 1);
    let seen = -1;
    return (time) => {
      const s = stateRef.current;
      meetRing.scale.setScalar(1 + 0.12 * Math.sin(time * 4));
      if (s.version === seen) return;
      seen = s.version;
      const okN = norm(s.n) > 1e-6;
      const nh = normalize(s.n);
      const [e1, e2] = planeBasis(s.n);
      patch.visible = okN;
      grid.visible = okN;
      normal.visible = okN;
      labelN.visible = okN;
      if (okN) {
        const corner = (a: number, b: number) => add(s.p0, add(scale(e1, a), scale(e2, b)));
        setPolygon(patch, [corner(-PATCH, -PATCH), corner(PATCH, -PATCH), corner(PATCH, PATCH), corner(-PATCH, PATCH)]);
        const attr = gridGeometry.getAttribute('position') as THREE.BufferAttribute;
        let k = 0;
        for (let i = 0; i < GRID; i++) {
          const c = -PATCH + (2 * PATCH * i) / (GRID - 1);
          attr.setXYZ(k++, ...corner(c, -PATCH));
          attr.setXYZ(k++, ...corner(c, PATCH));
          attr.setXYZ(k++, ...corner(-PATCH, c));
          attr.setXYZ(k++, ...corner(PATCH, c));
        }
        attr.needsUpdate = true;
        const len = Math.min(1.6, Math.max(0.6, norm(s.n) * 0.6));
        setArrow(normal, { x: s.p0[0], y: s.p0[1], z: s.p0[2] }, { x: nh[0] * len, y: nh[1] * len, z: nh[2] * len }, 0.2);
        labelN.position.set(...add(s.p0, scale(nh, len + 0.25)));
      }
      p0Dot.position.set(...s.p0);
      labelP0.position.set(s.p0[0] + 0.25, s.p0[1] - 0.2, s.p0[2] - 0.2);

      // the line, clipped to the scene box
      const range = clipLineToCube(s.q, s.d, BOX) ?? [0, 0];
      setSegment(line, add(s.q, scale(s.d, range[0])), add(s.q, scale(s.d, range[1])));
      setArrow(dir, { x: s.q[0], y: s.q[1], z: s.q[2] }, { x: s.d[0], y: s.d[1], z: s.d[2] }, 0.2);
      qDot.position.set(...s.q);
      labelQ.position.set(s.q[0] - 0.25, s.q[1], s.q[2] + 0.2);
      labelD.position.set(...add(s.q, scale(s.d, 1.15)));
      const hit = okN && norm(s.d) > 1e-6 ? linePlaneIntersection(s.q, s.d, s.p0, s.n) : null;
      const show = hit?.kind === 'point' && hit.point.every((c) => Math.abs(c) <= BOX + 0.5);
      meet.visible = !!show;
      meetRing.visible = !!show;
      if (hit?.kind === 'point' && show) {
        meet.position.set(...hit.point);
        meetRing.position.set(...hit.point);
        meetRing.quaternion.setFromUnitVectors(zAxis, new THREE.Vector3(...nh));
      }

      xDot.position.set(...s.x);
      labelX.position.set(s.x[0] + 0.25, s.x[1], s.x[2] + 0.2);
      const f = okN ? footOnPlane(s.x, s.p0, s.n) : s.x;
      setLine(drop, [s.x, f]);
      foot.position.set(...f);
      foot.visible = okN;
    };
  });

  const okN = norm(n) > 1e-6;
  const okD = norm(d) > 1e-6;
  const eq = planeEquation(p0, n);
  const hit = okN && okD ? linePlaneIntersection(q, d, p0, n) : null;
  const dist = okN ? signedDistanceToPlane(x, p0, n) : NaN;
  const nd = dot(n, d);

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="A plane with its normal vector, a line piercing it, and a point with its perpendicular drop to the plane. Drag the points P₀, Q and X."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={hit?.kind === 'point' ? fmt(hit.t) : hit?.kind === 'parallel' ? 'none' : hit?.kind === 'contained' ? 'every t' : '—'}
            label="t where the line meets the plane"
            tone="amber"
          />
          <DemoStat
            value={hit?.kind === 'point' ? `(${fmt(hit.point[0], 1)}, ${fmt(hit.point[1], 1)}, ${fmt(hit.point[2], 1)})` : '—'}
            label="crossing point"
            tone="amber"
          />
          <DemoStat value={fmt(nd)} label="n · d (0 means parallel)" />
          <DemoStat value={Number.isFinite(dist) ? fmt(Math.abs(dist), 3) : '—'} label="distance from X to the plane" tone="emerald" />
        </div>
        <div className="space-y-1 rounded-md border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
          <div>
            <span style={{ color: PLANE }}>plane</span>: n·(X − P₀) = 0, i.e. {signed(eq.a, true)}x{signed(eq.b)}y{signed(eq.c)}z ={' '}
            {fmt(eq.d)}
          </div>
          <div>
            <span style={{ color: VEC.u }}>line</span>: x = {fmt(q[0])}
            {signed(d[0])}t, y = {fmt(q[1])}
            {signed(d[1])}t, z = {fmt(q[2])}
            {signed(d[2])}t
          </div>
          <div>
            {hit?.kind === 'point'
              ? `meets where n·(Q + t d − P₀) = 0: t = n·(P₀ − Q)/(n·d) = ${fmt(dot(n, sub(p0, q)))}/${paren(nd)} = ${fmt(hit.t)}`
              : 'n·d = 0, so n·(Q + t d − P₀) does not depend on t'}
          </div>
          <div>
            <span style={{ color: VEC.w }}>distance</span> = |n·(X − P₀)|/|n| = |{fmt(dot(n, sub(x, p0)))}|/{fmt(norm(n), 3)} ={' '}
            {Number.isFinite(dist) ? fmt(Math.abs(dist), 3) : '—'}
          </div>
        </div>
        <DemoCallout tone={hit?.kind === 'point' ? 'amber' : hit?.kind === 'contained' ? 'emerald' : 'rose'}>
          {!okN
            ? 'n = 0 does not define a plane: every point would satisfy 0 = 0.'
            : !okD
              ? 'A line needs a non-zero direction d.'
              : hit?.kind === 'point'
                ? `The line crosses the plane once, at t = ${fmt(hit.t)}. Since n·d ≠ 0, the height above the plane, n·(r(t) − P₀), changes steadily with t and passes through 0 exactly once.`
                : hit?.kind === 'contained'
                  ? 'n·d = 0 and Q is on the plane, so the whole line lies in the plane: every t is a solution.'
                  : `n·d = 0: the line runs parallel to the plane and never meets it. It stays at distance ${fmt(Math.abs(signedDistanceToPlane(q, p0, n)), 3)} the whole way.`}
          {okN && Number.isFinite(dist) && ` X is ${Math.abs(dist) < 1e-3 ? 'on the plane' : dist > 0 ? 'on the side n points to' : 'on the side away from n'}.`}
        </DemoCallout>
        <OptionGroup<Edit>
          aria-label="What the sliders edit"
          value={edit}
          onValueChange={setEdit}
          options={[
            { value: 'plane', label: 'Plane: P₀ and n' },
            { value: 'line', label: 'Line: Q and d' },
            { value: 'point', label: 'Point X' },
          ]}
        />
        {edit === 'plane' && (
          <>
            <VectorSliders name="P₀" value={p0} onChange={setP0} tone="violet" componentLabels={['x', 'y', 'z']} />
            <VectorSliders name="n" value={n} onChange={setN} tone="amber" />
          </>
        )}
        {edit === 'line' && (
          <>
            <VectorSliders name="Q" value={q} onChange={setQ} tone="cyan" componentLabels={['x', 'y', 'z']} />
            <VectorSliders name="d" value={d} onChange={setD} tone="fuchsia" />
          </>
        )}
        {edit === 'point' && <VectorSliders name="X" value={x} onChange={setX} tone="emerald" componentLabels={['x', 'y', 'z']} />}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setD(rejection(d, n))}>
            Make the line parallel
          </ActionButton>
          <ActionButton
            onClick={() => {
              setD(rejection(d, n));
              setQ(footOnPlane(q, p0, n));
            }}
          >
            Lay it in the plane
          </ActionButton>
          <ActionButton onClick={() => setX(footOnPlane(x, p0, n))}>
            Drop X onto the plane
          </ActionButton>
          <ActionButton
            onClick={() => {
              setP0(INITIAL.p0);
              setN(INITIAL.n);
              setQ(INITIAL.q);
              setD(INITIAL.d);
              setX(INITIAL.x);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoNote>
          Drag P₀, Q or X in the plane facing you, or use the sliders. The plane patch is drawn as a square
          around P₀, but the plane goes on for ever, and so does the line. Scaling n or d changes the
          numbers in the equations but not the plane, the line or the distance.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
