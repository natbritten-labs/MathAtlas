'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { axesGroup, clearGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { flight, pictureScale, project, rotationQuat, sliceImage } from '@/lib/poincare/clifford';
import { qmul, sphereAngle, type Quat } from '@/lib/poincare/s3';
import { INK, SERIES, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmt, makeSliceShape } from './sliceShape';

/**
 * Fly through S³. A ship flies along a great circle of the 3-sphere, start · exp(t·u), drawn in the
 * stereographic picture: a great circle through −1 is a straight line, so the ship flies off to
 * infinity and comes back from the other side. Seven landmark balls sit at 1, ±i, ±j, ±k (none at the projection point −1); the
 * sliders turn the whole of S³ (left multiplication by a unit quaternion), and a ball carried near −1
 * balloons, and once it holds −1 its picture is turned inside out.
 */

const HEIGHT = 360;
const SPEED = 0.45;
const RHO = 0.3;
const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;
const ROUTE_SAMPLES = 720;
/** The ship is hidden while its picture is farther out than this. */
const FAR = 60;

type Route = 'through' | 'circle' | 'near';

const ROUTES: Record<Route, { label: string; start: Quat; axis: [number, number, number] }> = {
  through: { label: 'Through −1 (a straight line)', start: [1, 0, 0, 0], axis: [1, 0.35, 0.25] },
  circle: { label: 'Missing −1 (a circle)', start: [Math.cos(0.9), 0, 0, Math.sin(0.9)], axis: [1, 0, 0] },
  near: { label: 'Close to −1 (a huge circle)', start: [Math.cos(0.2), 0, Math.sin(0.2), 0], axis: [1, 0, 0] },
};

const LANDMARKS: { name: string; q: Quat; colour: string }[] = [
  { name: '1', q: [1, 0, 0, 0], colour: SERIES[0] },
  { name: 'i', q: [0, 1, 0, 0], colour: SERIES[2] },
  { name: '−i', q: [0, -1, 0, 0], colour: SERIES[4] },
  { name: 'j', q: [0, 0, 1, 0], colour: SERIES[3] },
  { name: '−j', q: [0, 0, -1, 0], colour: SERIES[7] },
  { name: 'k', q: [0, 0, 0, 1], colour: SERIES[5] },
  { name: '−k', q: [0, 0, 0, -1], colour: SERIES[6] },
];

const MINUS_ONE: Quat = [-1, 0, 0, 0];

function wrapDeg(d: number): number {
  let x = ((d + 180) % 360 + 360) % 360 - 180;
  if (x === -180) x = 180;
  return x;
}

export function FlyThroughS3() {
  const [route, setRoute] = useState<Route>('through');
  const [running, setRunning] = useState(false);
  const [angles, setAngles] = useState<[number, number, number]>([0, 0, 0]);
  const [turning, setTurning] = useState(false);
  const [, setTick] = useState(0);
  const travelled = useRef(0);

  const g = useMemo(() => rotationQuat(angles[0] * DEG, angles[1] * DEG, angles[2] * DEG), [angles]);
  const spec = ROUTES[route];
  const shipAt = (t: number) => qmul(g, flight(spec.start, spec.axis, t));

  useAnimationLoop((dt) => {
    if (running) {
      travelled.current += SPEED * dt;
      setTick((k) => (k + 1) % 1_000_000);
    }
    if (turning) setAngles(([a, b, c]) => [Math.round(wrapDeg(a + 14 * dt) * 100) / 100, b, c]);
  }, running || turning);

  // The whole route, sampled round the great circle and projected (null where it passes through ∞).
  const routePoints = useMemo(
    () => Array.from({ length: ROUTE_SAMPLES + 1 }, (_, k) => project(qmul(g, flight(spec.start, spec.axis, (TAU * k) / ROUTE_SAMPLES)))),
    [g, spec],
  );
  const balls = useMemo(
    () =>
      LANDMARKS.map((l) => {
        const c = qmul(g, l.q);
        return { ...l, centre: c, image: sliceImage([...c], Math.cos(RHO)), mark: project(c), toMinusOne: sphereAngle(c, MINUS_ONE) };
      }),
    [g],
  );

  const ship = shipAt(travelled.current);
  const shipPic = project(ship);
  const ahead = project(shipAt(travelled.current + 0.01));
  const lap = travelled.current % TAU;
  const laps = Math.floor(travelled.current / TAU);
  const shipDistance = shipPic ? Math.hypot(...shipPic) : Infinity;

  const view = useRef({ routePoints, balls, shipPic, ahead });
  view.current = { routePoints, balls, shipPic, ahead };

  const ref = useThreeScene({ height: HEIGHT, cameraPosition: [6.5, -8.5, 5], minDistance: 2, maxDistance: 45 }, ({ scene }) => {
    scene.add(axesGroup({ size: 1.6, grid: false }));
    const shapes = LANDMARKS.map(() => makeSliceShape());
    shapes.forEach((s) => scene.add(s.group));
    const labels = LANDMARKS.map((l) => {
      const sprite = textSprite(l.name, { size: 0.3, color: l.colour });
      scene.add(sprite);
      return sprite;
    });
    const routeGroup = new THREE.Group();
    scene.add(routeGroup);
    const shipMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.3, 16),
      new THREE.MeshPhongMaterial({ color: INK.loop, emissive: INK.loop, emissiveIntensity: 0.45 }),
    );
    scene.add(shipMesh);
    const up = new THREE.Vector3(0, 1, 0);
    let seenRoute: unknown = null;
    let seenBalls: unknown = null;

    return () => {
      const v = view.current;
      if (v.routePoints !== seenRoute) {
        seenRoute = v.routePoints;
        clearGroup(routeGroup);
        // Break the line where it runs off to infinity (a missing point or a long jump).
        const segs: THREE.Vector3[] = [];
        for (let k = 0; k + 1 < v.routePoints.length; k++) {
          const a = v.routePoints[k];
          const b = v.routePoints[k + 1];
          if (!a || !b) continue;
          if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 3 || Math.hypot(...a) > 150) continue;
          segs.push(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Vector3(b[0], b[1], b[2]));
        }
        if (segs.length)
          routeGroup.add(
            new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), new THREE.LineBasicMaterial({ color: INK.loop, transparent: true, opacity: 0.55 })),
          );
      }
      if (v.balls !== seenBalls) {
        seenBalls = v.balls;
        v.balls.forEach((b, i) => {
          shapes[i].update(b.image, { colour: b.colour, opacity: 0.32 });
          const m = b.mark;
          labels[i].visible = !!m && Math.hypot(...m) < 40;
          if (m) labels[i].position.set(m[0], m[1], m[2]);
        });
      }
      const p = v.shipPic;
      shipMesh.visible = !!p && Math.hypot(...p) < FAR;
      if (p) {
        shipMesh.position.set(p[0], p[1], p[2]);
        const a = v.ahead;
        if (a) {
          const dir = new THREE.Vector3(a[0] - p[0], a[1] - p[1], a[2] - p[2]);
          if (dir.lengthSq() > 1e-14 && dir.length() < 5) shipMesh.quaternion.setFromUnitVectors(up, dir.normalize());
        }
      }
    };
  });

  // Which ball is closest to −1, for the live explanation.
  const nearest = balls.reduce((best, b) => (b.toMinusOne < best.toMinusOne ? b : best), balls[0]);
  let message: string;
  let tone: 'amber' | 'emerald' | undefined;
  if (nearest.toMinusOne < RHO) {
    message = `The ${nearest.name} ball holds −1, the projection point, so its picture is turned inside out: the ball is everything outside its wire sphere, including the point at infinity. In S³ it is the same small ball as the others.`;
    tone = 'amber';
  } else if (nearest.toMinusOne < 2.2 * RHO) {
    message = `The ${nearest.name} ball is close to −1, so its picture balloons. Every ball has the same radius in S³; only the picture stretches them, more and more towards infinity.`;
  } else if (!shipPic || shipDistance > 8) {
    message = 'The ship is near −1, far out in the picture. It is not at an edge: S³ has none, and it comes back in from the opposite side.';
    tone = 'amber';
  } else if (laps > 0) {
    message = `Back where it started after ${laps === 1 ? 'one lap' : `${laps} laps`}: every great circle of S³ has length 2π, whatever it looks like in the picture.`;
    tone = 'emerald';
  } else {
    message = 'Press Play to fly the ship, and turn S³ with the sliders to carry the landmarks round. Watch what happens to a ball that passes near −1.';
  }

  const reset = () => {
    setRunning(false);
    setTurning(false);
    travelled.current = 0;
    setAngles([0, 0, 0]);
  };

  const setAngle = (i: number, value: number) => {
    setTurning(false);
    setAngles((prev) => {
      const next = [...prev] as [number, number, number];
      next[i] = value;
      return next;
    });
  };

  return (
    <DemoFrame>
      <div className="border-b">
        <div ref={ref} className="w-full" style={{ height: HEIGHT }} />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Route"
          options={(Object.keys(ROUTES) as Route[]).map((r) => ({ value: r, label: ROUTES[r].label }))}
          value={route}
          onValueChange={(r) => {
            setRoute(r);
            travelled.current = 0;
            setTick((k) => (k + 1) % 1_000_000);
          }}
        />
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => {
            travelled.current += 0.1;
            setTick((k) => (k + 1) % 1_000_000);
          }}
          onReset={reset}
        >
          <ToggleButton pressed={turning} onPressedChange={setTurning}>
            Turn S³ slowly
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          {(['i', 'j', 'k'] as const).map((axis, i) => (
            <LabeledSlider
              key={axis}
              label={`Turn S³ along ${axis}`}
              value={angles[i]}
              displayValue={`${fmt(angles[i], 0)}°`}
              min={-180}
              max={180}
              step={1}
              onValueChange={(v) => setAngle(i, v)}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat className="col-span-2" value={`(${ship.map((c) => fmt(c)).join(', ')})`} label="the ship’s point (w, x, y, z) of S³" />
          <DemoStat value={`${fmt(lap)} of ${fmt(TAU)}`} label={`distance flown this lap (laps done: ${laps})`} />
          <DemoStat value={shipPic && shipDistance < 1000 ? fmt(shipDistance) : '∞'} label="distance from the origin in the picture" />
          <DemoStat value={shipPic && shipDistance < 1000 ? `× ${fmt(pictureScale(shipPic))}` : '—'} label="how much the picture stretches lengths there" />
        </div>
        <DemoCallout tone={tone}>{message}</DemoCallout>
        <Legend>
          <Key colour={INK.loop}>the ship and its great circle</Key>
          {LANDMARKS.map((l) => (
            <Key key={l.name} colour={l.colour}>
              ball at {l.name}
            </Key>
          ))}
        </Legend>
        <DemoNote>
          Each landmark is a ball of radius 0.3 in S³ about a unit quaternion, labelled at the picture of its centre; its picture is computed exactly as a round
          sphere. Turning S³ multiplies every point on the left by exp(ai)·exp(bj)·exp(ck), with a, b, c the slider angles: a rigid motion of S³ that changes no
          distance. The ship flies at a steady speed in S³; the picture stretches lengths by (1 + |X|²)/2 at the point X.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
