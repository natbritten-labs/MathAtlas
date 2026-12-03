'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { clearGroup, useThreeScene } from '@/components/Calculus/shared/three';
import { flowStatus, fromBall, loopFromPoints, loopLength, shortenStep, toBalls, type SurfaceLoop } from '@/lib/poincare/loops';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { MARKS, PIECE_A, PIECE_B, headingFromPicture, signed, travel } from './pieces';

/**
 * Step 2 of "Two balls make a 3-sphere": the same gluing one dimension up. Two solid balls sit side by
 * side; a ship flies straight (along a great circle of the 3-sphere in ℝ⁴), reaches the boundary sphere
 * of one ball and comes in through the matching point of the other's. Its whole route is a closed loop,
 * and "Pull the route tight" runs the curve-shortening flow on the 3-sphere to show it shrink to a point.
 */

type Piece = 'A' | 'B';
type Course = 'centre' | 'offset' | 'skim';

const CENTRE: Record<Piece, [number, number, number]> = { A: [-1.35, 0, 0], B: [1.35, 0, 0] };
const SPEED = 0.6;
const TRAIL = 420;
const S3 = { kind: 'sphere' as const, radius: 1 };
const SPACING = 0.06;
const EPSILON = 0.01;
const STEPS_PER_FRAME = 12;

const COURSES: Record<Course, { label: string; start: number[]; direction: number[] }> = {
  centre: { label: 'Through the centres', start: [-0.55, 0, 0], direction: [1, 0, 0] },
  offset: { label: 'Off-centre', start: [-0.5, -0.35, 0.2], direction: [1, 0.15, 0.35] },
  skim: { label: 'Near the boundary', start: [-0.2, 0.8, 0], direction: [1, 0.05, 0.25] },
};

function startOf(course: Course) {
  const c = COURSES[course];
  const p = fromBall('A', c.start);
  return { p, t: headingFromPicture(p, c.direction) ?? [0, 1, 0, 0] };
}

/** Scene position of a point of the 3-sphere: its ball's centre plus its position in the ball. */
function scenePoint(p: number[]): { ball: Piece; v: THREE.Vector3; position: number[] } | null {
  const b = toBalls(p);
  if (!b) return null;
  const c = CENTRE[b.ball];
  return { ball: b.ball, v: new THREE.Vector3(c[0] + b.position[0], c[1] + b.position[1], c[2] + b.position[2]), position: b.position };
}

/** Split a closed loop of 3-sphere points into runs inside one ball, each drawn as a tube. */
function loopTubes(group: THREE.Group, points: number[][], colour: string) {
  const pts = points.map(scenePoint);
  if (pts.some((q) => !q) || pts.length < 2) return;
  const all = pts as NonNullable<ReturnType<typeof scenePoint>>[];
  // Start the walk where the ball changes, so no run is cut in two by the start of the list.
  let start = all.findIndex((q, i) => q.ball !== all[(i + all.length - 1) % all.length].ball);
  if (start < 0) start = 0;
  const closedInOneBall = all.every((q) => q.ball === all[0].ball);
  const runs: THREE.Vector3[][] = [];
  let run: THREE.Vector3[] = [];
  for (let k = 0; k <= all.length; k++) {
    const q = all[(start + k) % all.length];
    const prev = k > 0 ? all[(start + k - 1) % all.length] : null;
    if (prev && prev.ball !== q.ball) {
      runs.push(run);
      run = [];
    }
    run.push(q.v);
  }
  runs.push(run);
  const material = new THREE.MeshPhongMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.3 });
  for (const r of runs) {
    if (r.length < 2) continue;
    const curve = new THREE.CatmullRomCurve3(closedInOneBall ? r.slice(0, -1) : r, closedInOneBall, 'centripetal');
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, r.length * 3), 0.025, 6, closedInOneBall), material));
  }
}

interface Pull {
  loop: SurfaceLoop;
  lengths: number[];
}

export function BallsPanel() {
  const [course, setCourse] = useState<Course>('centre');
  const [running, setRunning] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [, setTick] = useState(0);
  const ship = useRef(startOf('centre'));
  const trail = useRef<number[][]>([ship.current.p]);
  const crossings = useRef(0);
  const flash = useRef<{ position: number[]; age: number } | null>(null);
  const pull = useRef<Pull | null>(null);
  const version = useRef(0);
  const bump = () => {
    version.current += 1;
    setTick((t) => (t + 1) % 1_000_000);
  };

  const move = (theta: number) => {
    const before = toBalls(ship.current.p);
    ship.current = travel(ship.current.p, ship.current.t, theta);
    const after = toBalls(ship.current.p);
    if (before && after && before.ball !== after.ball) {
      crossings.current += 1;
      flash.current = { position: after.position, age: 0 };
    }
    trail.current.push(ship.current.p);
    if (trail.current.length > TRAIL) trail.current.splice(0, trail.current.length - TRAIL);
  };

  const pullStatus = pull.current ? (pull.current.lengths.length > 1 ? flowStatus(pull.current.lengths, EPSILON) : 'moving') : null;

  useAnimationLoop((dt) => {
    if (running) {
      for (let i = 0; i < 4; i++) move((SPEED * dt) / 4);
      if (flash.current) {
        flash.current.age += dt;
        if (flash.current.age > 1.2) flash.current = null;
      }
    }
    if (pulling && pull.current) {
      const r = pull.current;
      for (let i = 0; i < STEPS_PER_FRAME; i++) {
        if (r.lengths.length > 1 && flowStatus(r.lengths, EPSILON) !== 'moving') break;
        const step = shortenStep(r.loop, { spacing: SPACING });
        r.loop = step.loop;
        r.lengths.push(step.length);
      }
      if (flowStatus(r.lengths, EPSILON) !== 'moving') setPulling(false);
    }
    bump();
  }, running || pulling);

  const reset = (c: Course = course) => {
    setRunning(false);
    setPulling(false);
    pull.current = null;
    ship.current = startOf(c);
    trail.current = [ship.current.p];
    crossings.current = 0;
    flash.current = null;
    bump();
  };

  const startPull = () => {
    setRunning(false);
    // The ship's whole route: the great circle it is on, one full turn.
    const route = Array.from({ length: 160 }, (_, i) => travel(ship.current.p, ship.current.t, (2 * Math.PI * i) / 160).p);
    const loop = loopFromPoints(S3, route, SPACING);
    if (!loop) return;
    pull.current = { loop, lengths: [loopLength(loop)] };
    setPulling(true);
    bump();
  };

  const state = useRef({ ship, trail, flash, pull, version });

  const ref = useThreeScene({ height: 340, cameraPosition: [0.6, -5.4, 2.6], minDistance: 2.5, maxDistance: 12 }, ({ scene }) => {
    for (const piece of ['A', 'B'] as Piece[]) {
      const colour = piece === 'A' ? PIECE_A : PIECE_B;
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(1, 48, 32),
        new THREE.MeshPhongMaterial({ color: colour, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }),
      );
      ball.position.set(...CENTRE[piece]);
      scene.add(ball);
      const rim = new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 16, 10)),
        new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: 0.18 }),
      );
      rim.position.set(...CENTRE[piece]);
      scene.add(rim);
      const centreDot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: colour }));
      centreDot.position.set(...CENTRE[piece]);
      scene.add(centreDot);
      // Matching marks on the boundary sphere: the six points ±x, ±y, ±z, same colours on both balls.
      const dirs = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ];
      dirs.forEach((d, k) => {
        const mark = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial({ color: MARKS[k] }));
        mark.position.set(CENTRE[piece][0] + d[0], CENTRE[piece][1] + d[1], CENTRE[piece][2] + d[2]);
        scene.add(mark);
      });
    }

    const shipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 16), new THREE.MeshPhongMaterial({ color: INK.loop, emissive: INK.loop, emissiveIntensity: 0.35 }));
    scene.add(shipMesh);
    const trailGroup = new THREE.Group();
    const flashGroup = new THREE.Group();
    const pullGroup = new THREE.Group();
    scene.add(trailGroup, flashGroup, pullGroup);
    const up = new THREE.Vector3(0, 1, 0);
    let seen = -1;

    return () => {
      const s = state.current;
      if (s.version.current === seen) return;
      seen = s.version.current;
      const pulled = s.pull.current;
      shipMesh.visible = !pulled;
      clearGroup(trailGroup);
      clearGroup(flashGroup);
      clearGroup(pullGroup);
      if (pulled) {
        const status = pulled.lengths.length > 1 ? flowStatus(pulled.lengths, EPSILON) : 'moving';
        if (status === 'shrunk') {
          const q = scenePoint(pulled.loop.points[0]);
          if (q) {
            const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshPhongMaterial({ color: INK.good, emissive: INK.good, emissiveIntensity: 0.4 }));
            dot.position.copy(q.v);
            pullGroup.add(dot);
          }
        } else {
          loopTubes(pullGroup, pulled.loop.points, INK.loop);
        }
        return;
      }
      // The ship, pointing along its direction of travel in the ball it is in.
      const here = scenePoint(s.ship.current.p);
      const ahead = scenePoint(travel(s.ship.current.p, s.ship.current.t, 0.01).p);
      if (here) {
        shipMesh.position.copy(here.v);
        if (ahead && ahead.ball === here.ball) {
          const dir = ahead.v.clone().sub(here.v);
          if (dir.lengthSq() > 1e-14) shipMesh.quaternion.setFromUnitVectors(up, dir.normalize());
        }
      }
      // The trail, broken where the ship passes from one ball to the other.
      const segs: THREE.Vector3[] = [];
      const pts = s.trail.current.map(scenePoint);
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        if (!a || !b || a.ball !== b.ball) continue;
        segs.push(a.v, b.v);
      }
      if (segs.length) {
        trailGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), new THREE.LineBasicMaterial({ color: INK.loop, transparent: true, opacity: 0.8 })));
      }
      const f = s.flash.current;
      if (f) {
        for (const piece of ['A', 'B'] as Piece[]) {
          const ring = new THREE.Mesh(
            new THREE.SphereGeometry(0.06 + 0.12 * f.age, 16, 12),
            new THREE.MeshBasicMaterial({ color: INK.cut, transparent: true, opacity: Math.max(0, 0.7 - f.age * 0.55) }),
          );
          const c = CENTRE[piece];
          ring.position.set(c[0] + f.position[0], c[1] + f.position[1], c[2] + f.position[2]);
          flashGroup.add(ring);
        }
      }
    };
  });

  const here = toBalls(ship.current.p);
  const pos = here?.position ?? [NaN, NaN, NaN];
  const distance = Math.hypot(pos[0], pos[1], pos[2]);
  const pullLength = pull.current ? pull.current.lengths[pull.current.lengths.length - 1] : NaN;

  let message: string;
  if (pull.current) {
    message =
      pullStatus === 'shrunk'
        ? 'Shrunk to a point. The ship’s route was a closed loop in the 3-sphere, and it pulled tight to nothing, as every loop in the 3-sphere does.'
        : 'Pulling the route tight: the loop slides through both balls and across the glued boundary, getting shorter.';
  } else if (crossings.current === 0) {
    message = 'Press Play: the ship flies straight across ball A towards its boundary sphere.';
  } else {
    message = `Crossed ${crossings.current === 1 ? 'once' : `${crossings.current} times`}. At the boundary of one ball the ship comes in through the same point of the other’s boundary (flashed in yellow), heading inwards. There is no edge to fall off: after one full turn it is back where it started.`;
  }

  return (
    <>
      <div className="border-b">
        <div ref={ref} className="w-full" style={{ height: 340 }} />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Course"
          options={(Object.keys(COURSES) as Course[]).map((c) => ({ value: c, label: COURSES[c].label }))}
          value={course}
          onValueChange={(c) => {
            setCourse(c);
            reset(c);
          }}
        />
        <SimButtons
          running={running}
          onToggle={() => {
            if (pull.current) reset();
            setRunning((r) => !r);
          }}
          onStep={() => {
            if (pull.current) return;
            for (let i = 0; i < 6; i++) move(0.02);
            bump();
          }}
          onReset={() => reset()}
        >
          <ActionButton onClick={startPull} disabled={pulling}>
            Pull the route tight
          </ActionButton>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pull.current ? '—' : here ? `ball ${here.ball}` : '—'} label="the ship is in" />
          <DemoStat value={pull.current ? '—' : `(${pos.map((c) => signed(c)).join(', ')})`} label="position in that ball" />
          <DemoStat value={pull.current ? '—' : signed(distance)} label="distance from its centre (boundary = 1)" />
          <DemoStat value={pull.current ? signed(pullLength, 3) : crossings.current} label={pull.current ? 'length of the route' : 'times across the boundary'} />
        </div>
        <DemoCallout tone={pullStatus === 'shrunk' ? 'emerald' : undefined}>{message}</DemoCallout>
        <Legend>
          <Key colour={PIECE_A}>ball A</Key>
          <Key colour={PIECE_B}>ball B</Key>
          <Key colour={INK.loop}>the ship and its route</Key>
          <Key colour={INK.good}>route shrunk to a point</Key>
        </Legend>
        <DemoNote>
          Boundary points with the same coloured mark are glued, and so is every other pair of matching points. The ship flies along a great circle of the 3-sphere in
          ℝ⁴; each ball is drawn so that distance from its centre is distance in the 3-sphere from that ball’s pole. The route length is measured in the 3-sphere of
          radius 1, where a great circle is 2π ≈ 6.283 long.
        </DemoNote>
      </DemoControls>
    </>
  );
}
