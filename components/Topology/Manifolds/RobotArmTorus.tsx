'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ARM, OBSTACLE_SETS, cellAngle, cellOf, collides, configGrid, gridPath, joints } from '@/lib/topology/robotArm';
import type { Pt } from '@/lib/topology/plane-curves';
import { Viewer3D } from '../shared/Viewer3D';
import { parametricGeometry } from '../shared/parametricMesh';
import { INK, INK_HEX, colourOf } from '../shared/palette';

/**
 * A two-joint arm and its configuration space. Each pose is a pair of angles, a point of the torus;
 * the poses that hit a post are computed on a 72 × 72 grid and shaded rose on the square and on the
 * torus. The free poses split into components, and a path between two poses exists exactly when
 * they lie in the same one.
 */

const N = 72;
const TAU = 2 * Math.PI;
// The configuration square sits in a slightly larger viewBox, leaving room for its axis labels.
const SQUARE_VIEW = { x: -0.08, y: -0.02, size: 1.12 };
const R_BIG = 0.78;
const R_TUBE = 0.34;

const torusPoint = (t1: number, t2: number): [number, number, number] => [
  (R_BIG + R_TUBE * Math.cos(t2)) * Math.cos(t1),
  R_TUBE * Math.sin(t2),
  -(R_BIG + R_TUBE * Math.cos(t2)) * Math.sin(t1),
];

const norm = (t: number) => ((t % TAU) + TAU) % TAU;

export function RobotArmTorus() {
  const [setId, setSetId] = useState('pair');
  const [t1, setT1] = useState(0.3);
  const [t2, setT2] = useState(1.2);
  const [goal, setGoal] = useState<[number, number] | null>(null);
  const [path, setPath] = useState<[number, number][] | null>(null);
  const [follow, setFollow] = useState(0);
  const [planned, setPlanned] = useState(false);
  const armRef = useRef<SVGSVGElement>(null);
  const squareRef = useRef<SVGSVGElement>(null);
  const discs = OBSTACLE_SETS.find((s) => s.id === setId)!.discs;
  const grid = useMemo(() => configGrid(ARM, discs, N), [discs]);
  const { elbow, hand } = joints(ARM, t1, t2);
  const hit = collides(ARM, t1, t2, discs);
  const here: [number, number] = [cellOf(N, t1), cellOf(N, t2)];
  const hereComp = grid.component[here[0] * N + here[1]];
  const goalComp = goal ? grid.component[goal[0] * N + goal[1]] : -1;

  // Shared with the 3D view.
  const live = useRef({ t1, t2, grid, goal, path });
  live.current = { ...live.current, t1, t2, grid, goal, path };

  const setPose = (a: number, b: number) => {
    setT1(norm(a));
    setT2(norm(b));
    setPath(null);
    setPlanned(false);
  };

  const dragArm = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const box = armRef.current?.getBoundingClientRect();
    if (!box || !box.width) return;
    const x = ((e.clientX - box.left) / box.width) * 2.2 - 1.1;
    const y = -(((e.clientY - box.top) / box.height) * 2.2 - 1.1);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const dHand = Math.hypot(x - hand[0], y - hand[1]);
    const dElbow = Math.hypot(x - elbow[0], y - elbow[1]);
    if (dHand < dElbow) setPose(t1, Math.atan2(y - elbow[1], x - elbow[0]) - t1);
    else setPose(Math.atan2(y, x), t2);
  };
  const dragSquare = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const box = squareRef.current?.getBoundingClientRect();
    if (!box || !box.width) return;
    // Convert through the viewBox so the label margin is allowed for.
    const u = SQUARE_VIEW.x + ((e.clientX - box.left) / box.width) * SQUARE_VIEW.size;
    const v = 1 - (SQUARE_VIEW.y + ((e.clientY - box.top) / box.height) * SQUARE_VIEW.size);
    if (Number.isFinite(u) && Number.isFinite(v)) setPose(Math.min(0.9999, Math.max(0, u)) * TAU, Math.min(0.9999, Math.max(0, v)) * TAU);
  };

  const plan = () => {
    if (!goal) return;
    const p = gridPath(grid, here, goal);
    setPath(p);
    setPlanned(true);
    setFollow(0);
  };
  const followTo = (k: number) => {
    setFollow(k);
    if (path && path[k]) {
      setT1(cellAngle(N, path[k][0]));
      setT2(cellAngle(N, path[k][1]));
    }
  };

  // Runs of equal cells per column of the square, for drawing.
  const runs = useMemo(() => {
    const out: { i: number; j0: number; j1: number; c: number }[] = [];
    for (let i = 0; i < N; i++) {
      let j0 = 0;
      for (let j = 1; j <= N; j++) {
        const c0 = grid.component[i * N + j0];
        if (j === N || grid.component[i * N + j] !== c0) {
          out.push({ i, j0, j1: j, c: c0 });
          j0 = j;
        }
      }
    }
    return out;
  }, [grid]);
  const cellFill = (c: number) => (c < 0 ? INK.closed : grid.components > 1 ? colourOf(c + 1) : INK.space);

  const build = useCallback(() => {
    const group = new THREE.Group();
    const nu = N;
    const nv = 36;
    const geometry = parametricGeometry((u, v) => torusPoint(u * TAU, v * TAU), nu, nv);
    const colours = new Float32Array((nu + 1) * (nv + 1) * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }));
    group.add(mesh);
    const marker = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshStandardMaterial({ color: INK_HEX.highlight, emissive: INK_HEX.highlight, emissiveIntensity: 0.4 }));
    const goalMarker = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshStandardMaterial({ color: INK_HEX.path }));
    group.add(marker, goalMarker);
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * (N * N + 1)), 3));
    lineGeometry.setDrawRange(0, 0);
    const line = new THREE.Line(lineGeometry, new THREE.LineBasicMaterial({ color: INK_HEX.path }));
    group.add(line);
    group.userData = { geometry, colours, nu, nv, marker, goalMarker, line, seen: null as unknown };
    return group;
  }, []);

  const onFrame = useCallback((root: THREE.Object3D) => {
    const d = root.userData as {
      geometry: THREE.BufferGeometry;
      colours: Float32Array;
      nu: number;
      nv: number;
      marker: THREE.Mesh;
      goalMarker: THREE.Mesh;
      line: THREE.Line;
      seen: unknown;
    };
    const s = live.current;
    const lift = (a: number, b: number, k = 1.04): [number, number, number] => {
      const p = torusPoint(a, b);
      const c = [R_BIG * Math.cos(a), 0, -R_BIG * Math.sin(a)];
      return [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k, c[2] + (p[2] - c[2]) * k];
    };
    if (d.seen !== s.grid) {
      const col = new THREE.Color();
      for (let i = 0; i <= d.nu; i++) {
        for (let j = 0; j <= d.nv; j++) {
          const ci = Math.min(N - 1, Math.floor((i / d.nu) * N));
          const cj = Math.min(N - 1, Math.floor((j / d.nv) * N));
          const c = s.grid.component[ci * N + cj];
          col.set(c < 0 ? INK.closed : s.grid.components > 1 ? colourOf(c + 1) : INK.space);
          const k = i * (d.nv + 1) + j;
          d.colours[3 * k] = col.r;
          d.colours[3 * k + 1] = col.g;
          d.colours[3 * k + 2] = col.b;
        }
      }
      (d.geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
      d.seen = s.grid;
    }
    d.marker.position.set(...lift(s.t1, s.t2, 1.08));
    d.goalMarker.visible = !!s.goal;
    if (s.goal) d.goalMarker.position.set(...lift(cellAngle(N, s.goal[0]), cellAngle(N, s.goal[1]), 1.08));
    const pos = d.line.geometry.getAttribute('position') as THREE.BufferAttribute;
    const p = s.path ?? [];
    p.forEach(([i, j], k) => pos.setXYZ(k, ...lift(cellAngle(N, i), cellAngle(N, j))));
    pos.needsUpdate = true;
    d.line.geometry.setDrawRange(0, p.length);
  }, []);

  // The path on the square, broken where it wraps round an edge.
  const pathPieces: Pt[][] = [];
  if (path) {
    let cur: Pt[] = [];
    path.forEach(([i, j], k) => {
      const prev = path[k - 1];
      if (prev && (Math.abs(prev[0] - i) > 1 || Math.abs(prev[1] - j) > 1)) {
        pathPieces.push(cur);
        cur = [];
      }
      cur.push([(i + 0.5) / N, 1 - (j + 0.5) / N]);
    });
    pathPieces.push(cur);
  }

  let callout: string;
  if (hit) callout = 'This pose puts the arm through a post (rose). Every rose cell on the square is such a pose; the arm can never be there.';
  else if (planned && goal && !path)
    callout = `No path: the goal lies in a different piece of the free configuration space (${grid.components} pieces). However the arm wriggles, it cannot get there without passing through a post.`;
  else if (path)
    callout = `A path of ${path.length - 1} small moves, found by breadth-first search on the torus. It may leave one edge of the square and come back on the opposite edge: a full turn of a joint is a loop, not a wall. Slide “follow the path” to watch the arm.`;
  else if (grid.components > 1)
    callout = `The posts cut the torus into ${grid.components} pieces, coloured differently. Poses in different pieces cannot be reached from each other. Set a goal, move the arm, and plan.`;
  else if (discs.length)
    callout = 'The free poses form one piece, though the posts have taken bites out of the torus. Drag the elbow or the hand, set a goal and plan a path.';
  else callout = 'Drag the elbow to turn the shoulder and the hand to bend the elbow. Each pose is a pair of angles, one point on the square; since both angles wrap round, the square’s opposite edges are glued and the poses form a torus.';

  return (
    <DemoFrame>
      <div className="grid gap-2 p-3 md:grid-cols-3">
        <svg
          ref={armRef}
          viewBox="-1.1 -1.1 2.2 2.2"
          width="100%"
          style={{ maxWidth: 300, display: 'block', margin: '0 auto', touchAction: 'none' }}
          role="img"
          aria-label="The robot arm and the posts. Drag the elbow or the hand."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            dragArm(e);
          }}
          onPointerMove={dragArm}
        >
          <rect x={-1.1} y={-1.1} width={2.2} height={2.2} fill={INK.background} rx={0.04} />
          <circle cx={0} cy={0} r={ARM.l1 + ARM.l2} fill="none" stroke={INK.grid} strokeWidth={0.01} />
          {discs.map((o, i) => (
            <circle key={i} cx={o.c[0]} cy={-o.c[1]} r={o.r} fill={INK.closed} fillOpacity={0.7} />
          ))}
          <line x1={0} y1={0} x2={elbow[0]} y2={-elbow[1]} stroke={hit ? INK.closed : INK.image} strokeWidth={0.05} strokeLinecap="round" />
          <line x1={elbow[0]} y1={-elbow[1]} x2={hand[0]} y2={-hand[1]} stroke={hit ? INK.closed : INK.image} strokeWidth={0.04} strokeLinecap="round" />
          <circle cx={0} cy={0} r={0.05} fill={INK.text} />
          <circle cx={elbow[0]} cy={-elbow[1]} r={0.045} fill={INK.text} />
          <circle cx={hand[0]} cy={-hand[1]} r={0.05} fill={INK.highlight} />
        </svg>
        <svg
          ref={squareRef}
          viewBox={`${SQUARE_VIEW.x} ${SQUARE_VIEW.y} ${SQUARE_VIEW.size} ${SQUARE_VIEW.size}`}
          width="100%"
          style={{ maxWidth: 300, display: 'block', margin: '0 auto', touchAction: 'none' }}
          role="img"
          aria-label="The square of poses: shoulder angle across, elbow angle up. Forbidden poses in rose. Click to set a pose."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            dragSquare(e);
          }}
          onPointerMove={dragSquare}
        >
          <rect x={0} y={0} width={1} height={1} fill={INK.background} />
          {runs.map((r, k) => (
            <rect key={k} x={r.i / N} y={1 - r.j1 / N} width={1 / N + 0.0005} height={(r.j1 - r.j0) / N + 0.0005} fill={cellFill(r.c)} fillOpacity={r.c < 0 ? 0.75 : 0.28} />
          ))}
          {pathPieces.map((piece, k) => (
            <polyline key={k} points={piece.map((p) => p.join(',')).join(' ')} fill="none" stroke={INK.path} strokeWidth={0.01} />
          ))}
          {goal && <circle cx={(goal[0] + 0.5) / N} cy={1 - (goal[1] + 0.5) / N} r={0.022} fill={INK.path} />}
          <circle cx={norm(t1) / TAU} cy={1 - norm(t2) / TAU} r={0.022} fill={INK.highlight} />
          <rect x={0} y={0} width={1} height={1} fill="none" stroke={INK.muted} strokeWidth={0.004} />
          <text x={0.5} y={1.075} fontSize={0.045} fill={INK.dim} textAnchor="middle">
            shoulder θ₁
          </text>
          <text x={-0.035} y={0.5} fontSize={0.045} fill={INK.dim} textAnchor="middle" transform="rotate(-90 -0.035 0.5)">
            elbow θ₂
          </text>
        </svg>
        <Viewer3D build={build} contentKey="arm-torus" onFrame={onFrame} height={280} distance={3} ariaLabel="The torus of poses, coloured like the square, with the current pose in yellow." />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round((norm(t1) * 180) / Math.PI)}°, ${Math.round((norm(t2) * 180) / Math.PI)}°`} label="Pose (θ₁, θ₂)" />
          <DemoStat value={grid.components} label="Pieces of free space" tone={grid.components > 1 ? 'amber' : 'emerald'} />
          <DemoStat value={goal ? (hereComp >= 0 && hereComp === goalComp ? 'reachable' : 'not reachable') : 'no goal'} label="Goal from here" alarming={!!goal && hereComp !== goalComp} />
        </div>
        <OptionGroup aria-label="Obstacles" options={OBSTACLE_SETS.map((s) => ({ value: s.id, label: s.label }))} value={setId} onValueChange={(v) => { setSetId(v); setPath(null); setPlanned(false); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setGoal(here); setPath(null); setPlanned(false); }} disabled={hit}>
            Set goal here
          </ActionButton>
          <ActionButton primary onClick={plan} disabled={!goal || hit}>
            Plan a path
          </ActionButton>
        </div>
        {path && path.length > 1 && <LabeledSlider label="Follow the path" value={follow} min={0} max={path.length - 1} onValueChange={followTo} />}
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The posts are made up for the demo. Poses are tested at the centres of 72 × 72 cells, 5° apart, so very thin gaps may be missed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
