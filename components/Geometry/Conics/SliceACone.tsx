'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clearGroup, lineFromPoints, textSprite, tubeFromPoints, useThreeScene } from '@/components/Calculus/shared/three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { type Vec, DEG, dist, vec } from '@/lib/geometry/core';
import {
  type DandelinSphere,
  type Section,
  type Slice,
  type Vec3,
  dandelinSpheres,
  planeToSpace,
  rulingContact,
  section,
  sectionCurves,
  slantLength,
} from '@/lib/geometry/conics';
import { useBoard } from '../shared/board';
import { INK, SIDES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { KIND_NAME, nearestSample, num, thin, units } from './format';

/**
 * A double cone cut by a tilted plane. The cut is drawn on the cone in 3D and,
 * beside it, flat in the plane's own coordinates; Dandelin's spheres find the
 * foci, and a point dragged round the curve shows the focal distances.
 */

/** Each half of the cone is drawn up to this height from the apex. */
const Z = 2.4;
const HEIGHT = 360;
/** Spheres bigger than this are not drawn (they would swallow the picture). */
const MAX_DRAWN_RADIUS = 3.2;

const hex = (css: string) => new THREE.Color(css);
const v3 = (p: Vec3) => new THREE.Vector3(p.x, p.y, p.z);
const tuple = (p: Vec3): [number, number, number] => [p.x, p.y, p.z];

function coneGeometry(k: number): THREE.BufferGeometry {
  const rows = 48;
  const cols = 72;
  const positions: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const z = -Z + (2 * Z * i) / rows;
    const r = Math.abs(z) * k;
    for (let j = 0; j <= cols; j++) {
      const phi = (2 * Math.PI * j) / cols;
      positions.push(r * Math.cos(phi), r * Math.sin(phi), z);
    }
  }
  const index: number[] = [];
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      index.push(a, b, d, a, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function circle3(z: number, r: number, colour: string, opacity = 1): THREE.Line {
  const pts: [number, number, number][] = [];
  for (let j = 0; j <= 96; j++) pts.push([r * Math.cos((2 * Math.PI * j) / 96), r * Math.sin((2 * Math.PI * j) / 96), z]);
  return lineFromPoints(pts, colour, opacity);
}

function dot3(p: Vec3, colour: string, radius = 0.06): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), new THREE.MeshPhongMaterial({ color: hex(colour), emissive: hex(colour), emissiveIntensity: 0.4 }));
  m.position.copy(v3(p));
  return m;
}

const rod = (a: Vec3, b: Vec3, colour: string, radius = 0.02) => tubeFromPoints([tuple(a), tuple(b)], colour, radius);

interface SceneState {
  slice: Slice;
  sec: Section;
  curves: Vec[][];
  balls: DandelinSphere[];
  showSpheres: boolean;
  P: Vec | null;
  sceneKey: string;
  pointKey: string;
}

function buildScene(group: THREE.Group, s: SceneState) {
  clearGroup(group);
  const k = Math.tan(s.slice.halfAngle);
  const cone = new THREE.Mesh(
    coneGeometry(k),
    new THREE.MeshPhongMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, shininess: 30 }),
  );
  group.add(cone);
  // rulings through the apex, and the rims
  const rulings: THREE.Vector3[] = [];
  for (let j = 0; j < 16; j++) {
    const phi = (2 * Math.PI * j) / 16;
    rulings.push(new THREE.Vector3(-Z * k * Math.cos(phi), -Z * k * Math.sin(phi), -Z), new THREE.Vector3(Z * k * Math.cos(phi), Z * k * Math.sin(phi), Z));
  }
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rulings), new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 })));
  group.add(circle3(Z, Z * k, '#94a3b8', 0.7), circle3(-Z, Z * k, '#94a3b8', 0.7));
  group.add(lineFromPoints([[0, 0, -Z - 0.5], [0, 0, Z + 0.5]], '#64748b', 0.6));

  // the cutting plane, a square round the foot of the perpendicular from the apex
  const S = slantLength(s.slice.halfAngle, Z) + 0.3;
  const corners = [vec(-S, -S), vec(S, -S), vec(S, S), vec(-S, S)].map((c) => planeToSpace(s.slice, c));
  const planeGeometry = new THREE.BufferGeometry().setFromPoints(corners.map(v3));
  planeGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  group.add(
    new THREE.Mesh(planeGeometry, new THREE.MeshBasicMaterial({ color: hex(INK.accent), transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })),
  );
  group.add(lineFromPoints([...corners, corners[0]].map(tuple), INK.accent, 0.7));

  // the cut
  if (s.sec.kind === 'point') group.add(dot3({ x: 0, y: 0, z: 0 }, INK.result, 0.08));
  for (const curve of s.curves) {
    const pts = thin(curve, 320).map((p) => tuple(planeToSpace(s.slice, p)));
    if (pts.length >= 2) group.add(tubeFromPoints(pts, INK.result, 0.04));
  }

  if (s.showSpheres) {
    s.balls.forEach((ball, i) => {
      if (ball.radius > MAX_DRAWN_RADIUS) return;
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(ball.radius, 48, 32),
        new THREE.MeshPhongMaterial({ color: hex(INK.other), transparent: true, opacity: 0.22, depthWrite: false, shininess: 60 }),
      );
      sphere.position.set(0, 0, ball.centreZ);
      group.add(sphere);
      group.add(circle3(ball.contactZ, ball.contactRadius, INK.other, 0.95));
      const F = planeToSpace(s.slice, ball.focus);
      group.add(dot3(F, INK.tangent, 0.07));
      const tag = textSprite(s.balls.length > 1 ? `F${i === 0 ? '₁' : '₂'}` : 'F', { color: INK.tangent, size: 0.3 });
      tag.position.set(F.x + 0.18, F.y - 0.18, F.z + 0.18);
      group.add(tag);
    });
  }
}

function buildPoint(group: THREE.Group, s: SceneState) {
  clearGroup(group);
  if (!s.P) return;
  const P = planeToSpace(s.slice, s.P);
  group.add(dot3(P, '#f8fafc', 0.075));
  if (!s.showSpheres) return;
  const drawn = s.balls.map((ball) => ball.radius <= MAX_DRAWN_RADIUS);
  const contacts = s.balls.map((ball) => rulingContact(P, ball));
  // the line of the cone through P (and the apex), long enough to reach the contact circles it meets
  if (Math.abs(P.z) > 1e-9) {
    const along = [0, 1, ...contacts.filter((q, i): q is Vec3 => q !== null && drawn[i]).map((q) => q.z / P.z)];
    const at = (t: number): Vec3 => ({ x: P.x * t, y: P.y * t, z: P.z * t });
    group.add(rod(at(Math.min(...along)), at(Math.max(...along)), '#cbd5e1', 0.01));
  }
  s.balls.forEach((ball, i) => {
    if (!drawn[i]) return;
    const colour = SIDES[i];
    const F = planeToSpace(s.slice, ball.focus);
    group.add(rod(P, F, colour, 0.022));
    const Q = contacts[i];
    if (Q) {
      group.add(rod(P, Q, colour, 0.022));
      group.add(dot3(Q, colour, 0.05));
    }
  });
}

type Id = 'P';

export function SliceACone() {
  const [alpha, setAlpha] = useState(30);
  const [tau, setTau] = useState(35);
  const [d, setD] = useState(1);
  const [showSpheres, setShowSpheres] = useState(false);

  const slice = useMemo<Slice>(() => ({ halfAngle: alpha * DEG, tilt: tau * DEG, offset: d }), [alpha, tau, d]);
  const sec = useMemo(() => section(slice), [slice]);
  const curves = useMemo(() => sectionCurves(slice, Z, 1200), [slice]);
  const balls = useMemo(() => dandelinSpheres(slice), [slice]);
  const R = slantLength(slice.halfAngle, Z);
  const half = R * 1.12;

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: { xMin: -half, xMax: half, yMin: -half, yMax: half },
    initial: { P: nearestSample(curves, vec(0.4, 2.5)) ?? vec(0.4, 2.5) },
    constrain: (_id, p) => nearestSample(curves, p) ?? p,
    deps: [curves, balls, showSpheres, half],
    draw: (b, pts) => {
      b.grid(1);
      b.line(vec(0, 0), vec(1, 0), { colour: INK.axis, width: 1 });
      b.text(vec(b.visible.xMax, 0), 's: up the slope', { colour: INK.muted, align: 'right', dx: -6, dy: -8 });
      const P = nearestSample(curves, pts.P);
      if (sec.kind === 'point') b.point(vec(0, 0), INK.result, 6);
      for (const curve of curves) b.path(curve, { colour: INK.result, width: 3 });
      if (showSpheres && P) {
        balls.forEach((ball, i) => {
          if (ball.directrix !== null && Math.abs(ball.directrix) < 4 * half) {
            b.line(vec(ball.directrix, 0), vec(ball.directrix, 1), { colour: INK.construct, width: 1.25, dash: [6, 5] });
            b.text(vec(ball.directrix, b.visible.yMax), balls.length > 1 ? `D_${i + 1}` : 'D', { colour: INK.muted, dx: 6, dy: 14 });
          }
        });
        if (balls[0]?.directrix != null) {
          b.segment(P, vec(balls[0].directrix, P.y), { colour: SIDES[0], width: 1.5, dash: [3, 4] });
        }
        balls.forEach((ball, i) => {
          b.segment(P, ball.focus, { colour: SIDES[i], width: 2.5 });
        });
        balls.forEach((ball, i) => {
          b.point(ball.focus, INK.tangent, 5);
          b.text(ball.focus, balls.length > 1 ? `F_${i + 1}` : 'F', { colour: INK.tangent, align: 'center', dy: 18 });
        });
      }
      if (P) b.handle(P, 'P');
    },
  });

  // Keep the stored point on the curve, so the handle is grabbed where it is drawn.
  useEffect(() => {
    setPoints((old) => {
      const next = nearestSample(curves, old.P);
      return next && (next.x !== old.P.x || next.y !== old.P.y) ? { P: next } : old;
    });
  }, [curves, setPoints]);

  const P = nearestSample(curves, points.P);

  // ---------------------------------------------------------------- 3D
  const stateRef = useRef<SceneState | null>(null);
  stateRef.current = {
    slice,
    sec,
    curves,
    balls,
    showSpheres,
    P,
    sceneKey: `${alpha}|${tau}|${d}|${showSpheres}`,
    pointKey: `${alpha}|${tau}|${d}|${showSpheres}|${P?.x}|${P?.y}`,
  };
  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [8.5, -9.5, 4.2], target: [0, 0, 0], minDistance: 5, maxDistance: 30 },
    ({ scene, camera, controls }) => {
      const sceneGroup = new THREE.Group();
      const pointGroup = new THREE.Group();
      scene.add(sceneGroup, pointGroup);
      let seenScene = '';
      let seenPoint = '';
      let fittedAspect = 0;
      const baseDistance = camera.position.distanceTo(controls.target);
      return () => {
        if (Math.abs(camera.aspect - fittedAspect) > 0.02) {
          // pull the camera back on narrow canvases so the cone stays in frame
          fittedAspect = camera.aspect;
          const offset = camera.position.clone().sub(controls.target);
          offset.setLength(baseDistance * Math.max(1, 1.15 / camera.aspect));
          camera.position.copy(controls.target).add(offset);
        }
        const s = stateRef.current;
        if (!s) return;
        if (s.sceneKey !== seenScene) {
          seenScene = s.sceneKey;
          buildScene(sceneGroup, s);
        }
        if (s.pointKey !== seenPoint) {
          seenPoint = s.pointKey;
          buildPoint(pointGroup, s);
        }
      };
    },
  );

  // ---------------------------------------------------------------- readouts
  const side = 90 - alpha;
  const pf = balls.map((ball) => (P ? dist(P, ball.focus) : null));
  const pd = P && balls[0]?.directrix != null ? Math.abs(P.x - balls[0].directrix) : null;
  const ratio = pf[0] !== null && pd !== null && pd > 1e-9 ? pf[0] / pd : null;
  const hidden = showSpheres ? balls.filter((ball) => ball.radius > MAX_DRAWN_RADIUS) : [];
  const ellipseCut = sec.kind === 'ellipse' && !(curves.length === 1 && dist(curves[0][0], curves[0][curves[0].length - 1]) < 1e-9);

  let focalStats: React.ReactNode = null;
  if (showSpheres) {
    if (sec.kind === 'ellipse' && pf[1] !== undefined) {
      focalStats = (
        <>
          <DemoStat label="PF_1 + PF_2, measured" value={units(pf[0] !== null && pf[1] !== null ? pf[0] + pf[1] : null)} />
          <DemoStat label="2a, from the equation" value={units(2 * (sec.a ?? NaN))} tone="teal" />
        </>
      );
    } else if (sec.kind === 'hyperbola' && pf[1] !== undefined) {
      focalStats = (
        <>
          <DemoStat label="|PF_1 − PF_2|, measured" value={units(pf[0] !== null && pf[1] !== null ? Math.abs(pf[0] - pf[1]) : null)} />
          <DemoStat label="2a, from the equation" value={units(2 * (sec.a ?? NaN))} tone="teal" />
        </>
      );
    } else if (sec.kind === 'parabola') {
      focalStats = (
        <>
          <DemoStat label="PF, measured" value={units(pf[0])} tone="cyan" />
          <DemoStat label="PD, measured" value={units(pd)} />
        </>
      );
    } else if (sec.kind === 'circle') {
      focalStats = (
        <>
          <DemoStat label="PF, measured" value={units(pf[0])} tone="cyan" />
          <DemoStat label="radius d·tan α, predicted" value={units(Math.abs(d) * Math.tan(slice.halfAngle))} tone="teal" />
        </>
      );
    } else {
      focalStats = (
        <>
          <DemoStat label="focal distances" value="—" />
          <DemoStat label="2a" value="—" />
        </>
      );
    }
  }

  let story: string;
  switch (sec.kind) {
    case 'circle':
      story = `The plane is level, square to the axis, so every point of the cut is the same distance from the axis: a circle.`;
      break;
    case 'ellipse':
      story = `The plane is tilted ${tau}°, less than the side of the cone (${side}°), so it cuts right across one half of the cone: a closed ellipse.${ellipseCut ? ' The cone goes on for ever; only part of it is drawn, so only part of this ellipse shows.' : ''}`;
      break;
    case 'parabola':
      story = `The plane is tilted ${tau}°, exactly as steep as the side of the cone: it runs parallel to one line of the cone, so the cut never closes up and never reaches the other half. A parabola.`;
      break;
    case 'hyperbola':
      story = `The plane is tilted ${tau}°, steeper than the side of the cone (${side}°), so it cuts both halves: the two branches of a hyperbola.`;
      break;
    case 'point':
      story = 'The plane passes through the apex and is tilted less than the side, so it meets the cone only at the apex: a single point, the ellipse shrunk to nothing.';
      break;
    case 'line':
      story = 'The plane passes through the apex parallel to a side: it touches the cone along one straight line, the parabola squashed flat.';
      break;
    default:
      story = 'The plane passes through the apex and is steeper than the side: it cuts the cone in two straight lines crossing at the apex, the hyperbola collapsed onto its asymptotes.';
  }

  return (
    <DemoFrame>
      <div className="grid gap-px lg:grid-cols-2" style={{ background: INK.background }}>
        <div
          ref={containerRef}
          role="img"
          aria-label={`A double cone of half-angle ${alpha}° cut by a plane tilted ${tau}° at distance ${d} units from the apex. The cut is ${KIND_NAME[sec.kind].toLowerCase()}. Drag to turn the picture.`}
          className="w-full"
          style={{ height: HEIGHT }}
        />
        <canvas
          ref={ref}
          {...bind}
          className="h-[360px] w-full touch-none"
          aria-label={`The cut laid flat in the plane: ${KIND_NAME[sec.kind].toLowerCase()}. Drag P along the curve, or focus the picture and use the arrow keys.`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Tilt of the plane τ" value={tau} min={0} max={90} step={1} onValueChange={setTau} displayValue={`${tau}°`} />
          <LabeledSlider
            label="Distance of the plane from the apex"
            value={d}
            min={-2}
            max={2}
            step={0.05}
            onValueChange={setD}
            displayValue={units(d)}
          />
          <LabeledSlider label="Half-angle of the cone α" value={alpha} min={15} max={60} step={1} onValueChange={setAlpha} displayValue={`${alpha}°`} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setTau(0)}>Level: circle</ActionButton>
          <ActionButton onClick={() => setTau(Math.round(side / 2))}>Tilt a little: ellipse</ActionButton>
          <ActionButton onClick={() => setTau(side)}>Parallel to the side: parabola</ActionButton>
          <ActionButton onClick={() => setTau(Math.min(90, side + 15))}>Steeper: hyperbola</ActionButton>
          <ActionButton onClick={() => setD(0)}>Through the apex</ActionButton>
          <ToggleButton pressed={showSpheres} onPressedChange={setShowSpheres}>
            Dandelin spheres
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="the cut" value={KIND_NAME[sec.kind]} tone="emerald" />
          <DemoStat label="tilt τ against the side’s 90° − α" value={`${tau}° vs ${side}°`} />
          <DemoStat label="e = sin τ / cos α, predicted" value={num(sec.e)} tone="teal" />
          <DemoStat
            label="PF_1 / PD_1, measured"
            value={showSpheres ? num(ratio) : 'spheres off'}
          />
          {focalStats}
        </div>
        <DemoCallout tone={sec.kind === 'point' || sec.kind === 'line' || sec.kind === 'two lines' ? 'amber' : 'blue'}>{story}</DemoCallout>
        {showSpheres && balls.length > 0 && (
          <DemoCallout tone="blue">
            {`Each green sphere touches the cone along a circle and the plane at one point, a focus. The line of the cone through P meets the circles; PF and the matching piece of that line are both tangents from P to the same sphere, so they are equal (same colour).${hidden.length ? ` One sphere has radius ${num(hidden[0].radius, 1)} units, too big to draw; its focus is still marked.` : ''}`}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.result}>the cut</Key>
          <Key colour={INK.accent}>cutting plane</Key>
          {showSpheres && (
            <>
              <Key colour={INK.other}>Dandelin spheres and their circles</Key>
              <Key colour={INK.tangent}>foci</Key>
              <Key colour={SIDES[0]}>PF<sub>1</sub></Key>
              <Key colour={SIDES[1]}>PF<sub>2</sub></Key>
              <Key colour={INK.construct} dashed>
                directrices
              </Key>
            </>
          )}
        </Legend>
        <DemoNote>
          The second picture is the cut laid flat, in the plane’s own coordinates; drag P along it. τ is measured from level, so
          τ = 0° is square to the axis. Distances are measured from the drawn points; e and 2a come from the curve’s equation.
          Drag the 3D picture to turn it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
