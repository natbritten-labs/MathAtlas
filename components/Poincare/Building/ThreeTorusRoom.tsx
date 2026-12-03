'use client';

import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { clearGroup, useThreeScene } from '@/components/Calculus/shared/three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { cellDirection, headingVector, roomOf, type Cell, type Point3, type RoomGluing } from '@/lib/poincare/lens';
import { GLUE, INK } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Inside the 3-torus. A ship flies straight through a cube room whose opposite faces are glued; it
 * leaves through one face and comes in through the opposite one. The flight is computed in the
 * unwrapped space (the lattice of copies of the room), where it is a straight line, and folded back
 * into the room with `roomOf`. Three views: the room itself, the lattice of copies seen from outside,
 * and the ship’s own view, where the copies are what an observer inside would actually see.
 */

const HEIGHT = 380;
const SPEED = 0.6;
const STEP_DIST = 0.5;
const TRAIL = 900;
const SPAN = 2; // lattice cells −2…2 in each direction (5³ for the ship’s view, 3³ shown from outside)

type View = 'room' | 'lattice' | 'ship';

const START: Point3 = [-0.2, -0.5, -0.4];
const START_HEADING = 30;
const START_CLIMB = 20;
const START_FLIGHT = 3; // distance already flown on first paint, so the first picture shows a crossing

interface Crossing {
  axis: 0 | 1 | 2;
  dir: 1 | -1;
  turned: boolean;
  headingBefore: number;
  headingAfter: number;
}

interface Sim {
  P: Point3; // unwrapped position
  trail: Point3[];
  crossings: number;
  last: Crossing | null;
  heading: number;
}

/** Fly `dist` along the room direction (heading, climb), in small steps so every face crossing is seen. */
function fly(sim: Sim, dist: number, climb: number, gluing: RoomGluing): Sim {
  let { P, heading, crossings, last } = sim;
  const trail = sim.trail.slice();
  let left = dist;
  while (left > 1e-12) {
    const d = Math.min(0.04, left);
    left -= d;
    const before = roomOf(gluing, P).cell;
    // The direction in the unwrapped space is the room direction carried into this copy of the room.
    const V = cellDirection(gluing, before[2], headingVector(heading, climb));
    P = [P[0] + V[0] * d, P[1] + V[1] * d, P[2] + V[2] * d];
    const after = roomOf(gluing, P).cell;
    for (const axis of [0, 1, 2] as const) {
      if (after[axis] === before[axis]) continue;
      const turned = axis === 2 && gluing === 'half-turn';
      const headingAfter = turned ? (heading + 180) % 360 : heading;
      // In the room, which face did the ship leave through? Read the room direction it was flying in.
      const roomDir = headingVector(heading, climb)[axis];
      last = { axis, dir: roomDir >= 0 ? 1 : -1, turned, headingBefore: heading, headingAfter };
      heading = headingAfter;
      crossings++;
    }
    const tail = trail[trail.length - 1];
    if (!tail || Math.hypot(P[0] - tail[0], P[1] - tail[1], P[2] - tail[2]) > 0.03) trail.push(P);
  }
  if (trail.length > TRAIL) trail.splice(0, trail.length - TRAIL);
  return { P, trail, crossings, last, heading };
}

const initialSim = (gluing: RoomGluing): Sim => fly({ P: START, trail: [START], crossings: 0, last: null, heading: START_HEADING }, START_FLIGHT, START_CLIMB, gluing);

const FACE_NAMES: [string, string][] = [
  ['east wall (x = 1)', 'west wall (x = −1)'],
  ['north wall (y = 1)', 'south wall (y = −1)'],
  ['ceiling (z = 1)', 'floor (z = −1)'],
];

const num = (x: number) => (Math.abs(x) < 0.005 ? '0.00' : x.toFixed(2).replace('-', '−'));
const int = (x: number) => String(x).replace('-', '−');

/** The twelve edges of the cube [−1, 1]³. */
function cubeEdges(colour: THREE.ColorRepresentation, opacity: number) {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)),
    new THREE.LineBasicMaterial({ color: colour, transparent: opacity < 1, opacity })
  );
}

/** Landmarks placed without symmetry, so a turned copy of the room is easy to spot. */
function landmarks() {
  const g = new THREE.Group();
  const mat = (c: string) => new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, shininess: 50 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), mat(INK.loop));
  ball.position.set(0.5, 0.45, -0.55);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), mat(INK.hyperbolic));
  box.position.set(0.35, -0.55, 0.3);
  box.rotation.set(0.4, 0.3, 0.2);
  // An L-shaped block: turning it a half turn is unmistakable.
  const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.12), mat(INK.good));
  l1.position.set(-0.4, 0.45, 0.45);
  const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), mat(INK.good));
  l2.position.set(-0.59, 0.24, 0.45);
  g.add(ball, box, l1, l2);
  return g;
}

function shipMesh(colour: string, opacity = 1) {
  const g = new THREE.Group();
  const material = new THREE.MeshPhongMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.35, transparent: opacity < 1, opacity });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 16), material);
  body.position.set(0, 0.04, 0);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), material);
  tail.position.set(0, -0.08, 0);
  g.add(body, tail);
  return g;
}

export function ThreeTorusRoom() {
  const [gluing, setGluing] = useState<RoomGluing>('torus');
  const [view, setView] = useState<View>('room');
  const [heading, setHeadingState] = useState(START_HEADING);
  const [climb, setClimb] = useState(START_CLIMB);
  const [running, setRunning] = useState(false);
  const [sim, setSimState] = useState<Sim>(() => initialSim('torus'));

  // The scene reads the latest state through this ref; the simulation lives here between renders.
  const live = useRef({ gluing, view, climb, running, sim, version: 0 });
  live.current.gluing = gluing;
  live.current.view = view;
  live.current.climb = climb;
  live.current.running = running;

  const setSim = useCallback((s: Sim) => {
    live.current.sim = s;
    live.current.version++;
    setSimState(s);
    setHeadingState(s.heading);
  }, []);

  const setHeading = (h: number) => {
    setHeadingState(h);
    setSim({ ...live.current.sim, heading: h });
  };

  const reset = (g: RoomGluing = gluing) => {
    setRunning(false);
    setClimb(START_CLIMB);
    setSim(initialSim(g));
  };

  const changeGluing = (g: RoomGluing) => {
    setGluing(g);
    live.current.gluing = g;
    reset(g);
  };

  const ref = useThreeScene({ height: HEIGHT, cameraPosition: [3.4, -4.6, 2.8], minDistance: 2, maxDistance: 30 }, ({ scene, camera, controls }) => {
    // The room: coloured translucent faces (each pair of glued faces shares a colour) and the gluing marks.
    const roomFaces = new THREE.Group();
    const faceMat = (c: string) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false });
    const faceFrame = (c: string) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.9 });
    for (const axis of [0, 1, 2]) {
      for (const side of [1, -1]) {
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.96), faceMat(GLUE[axis]));
        const frame = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-0.96, -0.96, 0),
            new THREE.Vector3(0.96, -0.96, 0),
            new THREE.Vector3(0.96, 0.96, 0),
            new THREE.Vector3(-0.96, 0.96, 0),
          ]),
          faceFrame(GLUE[axis])
        );
        const holder = new THREE.Group();
        holder.add(plane, frame);
        if (axis === 0) holder.rotation.y = Math.PI / 2;
        if (axis === 1) holder.rotation.x = Math.PI / 2;
        holder.position.setComponent(axis, side);
        roomFaces.add(holder);
      }
    }
    // A mark on the ceiling and the point of the floor it is glued to (straight below, or turned).
    const marks = new THREE.Group();
    roomFaces.add(marks);
    scene.add(roomFaces);

    // The lattice of copies; cell (0, 0, 0) is the room itself.
    const cells: { group: THREE.Group; cell: Cell; ship: THREE.Group }[] = [];
    const lattice = new THREE.Group();
    for (let i = -SPAN; i <= SPAN; i++)
      for (let j = -SPAN; j <= SPAN; j++)
        for (let k = -SPAN; k <= SPAN; k++) {
          const home = i === 0 && j === 0 && k === 0;
          const group = new THREE.Group();
          const edges = cubeEdges(home ? 0xe2e8f0 : 0x64748b, home ? 0.9 : 0.35);
          const ship = shipMesh(INK.accent, home ? 1 : 0.85);
          group.add(edges, landmarks(), ship);
          group.position.set(2 * i, 2 * j, 2 * k);
          lattice.add(group);
          cells.push({ group, cell: [i, j, k], ship });
        }
    scene.add(lattice);

    // Trails: in the room (broken at every crossing) and unwrapped (one straight line).
    const roomTrailGeo = new THREE.BufferGeometry();
    roomTrailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3));
    const roomTrail = new THREE.LineSegments(roomTrailGeo, new THREE.LineBasicMaterial({ color: INK.loop }));
    const flatTrailGeo = new THREE.BufferGeometry();
    flatTrailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
    const flatTrail = new THREE.Line(flatTrailGeo, new THREE.LineBasicMaterial({ color: INK.loop }));
    scene.add(roomTrail, flatTrail);

    const up = new THREE.Vector3(0, 1, 0);
    let seenGluing: RoomGluing | null = null;
    let seenView: View | null = null;
    let seenVersion = -1;
    let sinceReadout = 0;

    const rebuildMarks = (g: RoomGluing) => {
      clearGroup(marks);
      const arrowShape = (z: number, turned: boolean) => {
        const s = turned ? -1 : 1;
        const pts = [
          [0.15, 0.25],
          [0.65, 0.25],
          [0.65, 0.45],
          [0.85, 0.15],
          [0.65, -0.15],
          [0.65, 0.05],
          [0.15, 0.05],
        ].map(([x, y]) => new THREE.Vector3(s * x, s * y, z));
        return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: INK.cut }));
      };
      marks.add(arrowShape(0.985, false), arrowShape(-0.985, g === 'half-turn'));
    };

    return (_time, dt) => {
      const v = live.current;
      if (v.gluing !== seenGluing) {
        seenGluing = v.gluing;
        rebuildMarks(v.gluing);
        for (const c of cells) c.group.rotation.z = cellDirection(v.gluing, c.cell[2], [1, 0, 0])[0] < 0 ? Math.PI : 0;
      }
      if (v.view !== seenView) {
        seenView = v.view;
        const ship = v.view === 'ship';
        controls.enabled = !ship;
        controls.minDistance = ship ? 0.001 : 2;
        camera.fov = ship ? 75 : 40;
        camera.updateProjectionMatrix();
        scene.fog = v.view === 'ship' ? new THREE.Fog(0x0a0a1a, 1.2, 9) : null;
        if (v.view === 'room') camera.position.set(3.4, -4.6, 2.8);
        if (v.view === 'lattice') camera.position.set(8.5, -11.5, 7);
        if (!ship) controls.target.set(0, 0, 0);
        roomFaces.visible = v.view === 'room';
        roomTrail.visible = v.view === 'room';
        flatTrail.visible = v.view === 'lattice';
        for (const c of cells) {
          const far = Math.max(...c.cell.map(Math.abs));
          const home = far === 0;
          c.group.visible = v.view === 'room' ? home : v.view === 'lattice' ? far <= 1 : true;
        }
        seenVersion = -1;
      }

      // Fly.
      if (v.running && dt > 0) {
        const before = v.sim.crossings;
        const next = fly(v.sim, SPEED * dt, v.climb, v.gluing);
        v.sim = next;
        v.version++;
        sinceReadout += dt;
        if (sinceReadout > 0.1 || next.crossings !== before) {
          sinceReadout = 0;
          setSim(next);
        }
      }

      const { cell, room } = roomOf(v.gluing, v.sim.P);
      const dir = headingVector(v.sim.heading, v.climb);
      const q = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(...dir));
      for (const c of cells) {
        c.ship.position.set(...room);
        c.ship.quaternion.copy(q);
        c.ship.visible = !(v.view === 'ship' && c.cell.every((x) => x === 0));
      }

      if (v.view === 'ship') {
        camera.position.set(room[0] - dir[0] * 0.05, room[1] - dir[1] * 0.05, room[2] - dir[2] * 0.05);
        controls.target.set(room[0] + dir[0] * 0.5, room[1] + dir[1] * 0.5, room[2] + dir[2] * 0.5);
      }

      if (v.version !== seenVersion) {
        seenVersion = v.version;
        const trail = v.sim.trail;
        // Room trail: consecutive points in the same copy, folded back into the room.
        const rp = roomTrailGeo.attributes.position.array as Float32Array;
        let n = 0;
        for (let i = 1; i < trail.length; i++) {
          const a = roomOf(v.gluing, trail[i - 1]);
          const b = roomOf(v.gluing, trail[i]);
          if (a.cell.some((x, k) => x !== b.cell[k])) continue;
          rp.set([...a.room, ...b.room], n * 6);
          n++;
        }
        roomTrailGeo.setDrawRange(0, n * 2);
        roomTrailGeo.attributes.position.needsUpdate = true;
        // Unwrapped trail, moved so the ship’s current copy is the middle cell.
        const fp = flatTrailGeo.attributes.position.array as Float32Array;
        trail.forEach((P, i) => {
          const local = cellDirection(v.gluing, cell[2], [P[0] - 2 * cell[0], P[1] - 2 * cell[1], P[2] - 2 * cell[2]]);
          fp.set(local, i * 3);
        });
        flatTrailGeo.setDrawRange(0, trail.length);
        flatTrailGeo.attributes.position.needsUpdate = true;
      }
    };
  });

  const { cell, room } = roomOf(gluing, sim.P);
  const last = sim.last;
  let message: string;
  if (!last) {
    message = 'Press Play to fly. Steer with the heading and climb sliders, and watch what happens at a wall.';
  } else {
    const out = FACE_NAMES[last.axis][last.dir > 0 ? 0 : 1];
    const back = FACE_NAMES[last.axis][last.dir > 0 ? 1 : 0];
    message = `Last crossing: out through the ${out}, in through the ${back}.`;
    if (last.turned) {
      message += ` The floor and ceiling are glued with a half turn, so the ship came back turned round about the vertical: its heading went from ${last.headingBefore}° to ${last.headingAfter}°. The copies of the room in the layers above and below are turned the same way.`;
    } else {
      message += ' The faces are glued straight across, so the heading is unchanged: there is no wall, only more of the same room.';
    }
  }

  return (
    <DemoFrame>
      <div className="border-b">
        <div ref={ref} className="w-full" style={{ height: HEIGHT }} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="View"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'room', label: 'The room' },
              { value: 'lattice', label: 'Copies, from outside' },
              { value: 'ship', label: 'Ship’s view' },
            ]}
          />
          <OptionGroup
            aria-label="Gluing"
            value={gluing}
            onValueChange={changeGluing}
            options={[
              { value: 'torus', label: '3-torus' },
              { value: 'half-turn', label: 'Ceiling turned half a turn' },
            ]}
          />
        </div>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => setSim(fly(live.current.sim, STEP_DIST, climb, gluing))}
          onReset={() => reset()}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Heading" value={heading} displayValue={`${heading}°`} min={0} max={359} step={1} onValueChange={setHeading} />
          <LabeledSlider label="Climb" value={climb} displayValue={`${int(climb)}°`} min={-75} max={75} step={1} onValueChange={setClimb} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={num(room[0])} label="x in the room (−1 to 1)" />
          <DemoStat value={num(room[1])} label="y in the room" />
          <DemoStat value={num(room[2])} label="z in the room" />
          <DemoStat value={`(${int(cell[0])}, ${int(cell[1])}, ${int(cell[2])})`} label="copy of the room it is in, unwrapped" />
          <DemoStat value={sim.crossings} label="faces crossed" />
          <DemoStat value={`${heading}°`} label="heading" />
        </div>
        <DemoCallout tone={last?.turned ? 'amber' : undefined}>{message}</DemoCallout>
        <Legend>
          <Key colour={GLUE[0]}>east and west walls, glued</Key>
          <Key colour={GLUE[1]}>north and south walls, glued</Key>
          <Key colour={GLUE[2]}>floor and ceiling, glued</Key>
          <Key colour={INK.cut}>a mark on the ceiling and where it lands on the floor</Key>
          <Key colour={INK.loop}>the flight path</Key>
          <Key colour={INK.accent}>the ship and its copies</Key>
        </Legend>
        <DemoNote>
          The flight is computed in the unwrapped space, where it is a straight line, and folded back into the room. Copies, from outside shows the 27 nearest copies of
          the room with the path unwrapped; the ship’s view shows what someone inside would see, light running straight through the glued walls. The ball, box and L
          are fixed in the room, so you can tell a turned copy from a straight one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
