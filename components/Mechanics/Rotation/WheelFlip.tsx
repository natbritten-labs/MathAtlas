'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { arrowMesh, setArrow, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type WheelRig, stepWheelRig, wheelVertical } from '@/lib/mechanics/rotation';
import { INK, arrow, label, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, clamp, useSimulation } from './shared';

/**
 * A person on a frictionless turntable holding a spinning bicycle wheel.
 * Tilting the axle changes the vertical part of the wheel's angular momentum,
 * and since nothing outside can twist the turntable about the vertical, the
 * person must take up the difference. Stepped with RK4 (`stepWheelRig`); the
 * 3D scene reads the simulation state from refs, and is z-up.
 */

const PLATFORM = 4; // kg·m²: person, turntable and the wheel's mass held in front
const WHEEL_INERTIA = 0.18; // kg·m²: a 2 kg rim of radius 0.3 m
const TILT_RATE = 90 * DEG; // rad/s
const TURNS_MIN = 1;
const TURNS_MAX = 8;
const TWO_PI = 2 * Math.PI;
/** Metres of arrow per kg·m²/s. */
const ARROW = 0.085;

const STARTS = [
  { value: 0, label: 'Start with the axle upright' },
  { value: 90, label: 'Start with the axle level' },
];

const rigOf = (turns: number): WheelRig => ({ platformInertia: PLATFORM, wheelSpin: WHEEL_INERTIA * turns * TWO_PI });

/** A cylinder stretched between two points. */
function strut(radius: number, colour: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), new THREE.MeshPhongMaterial({ color: colour }));
}

const UP = new THREE.Vector3(0, 1, 0);
function stretch(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) {
  const along = to.clone().sub(from);
  mesh.position.copy(from).addScaledVector(along, 0.5);
  mesh.scale.set(1, along.length(), 1);
  mesh.quaternion.setFromUnitVectors(UP, along.normalize());
}

export function WheelFlip() {
  const [turns, setTurns] = useState(5);
  const [startDeg, setStartDeg] = useState(0);
  const [targetDeg, setTargetDeg] = useState(0);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const rig = rigOf(turns);

  // [platform angle, platform angular velocity, tilt of the axle], and the wheel's own turn for drawing.
  const state = useRef<number[]>([0, 0, 0]);
  const wheelTurn = useRef(0);
  const rigRef = useRef(rig);
  rigRef.current = rig;

  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const y = state.current;
      const rate = clamp((targetDeg * DEG - y[2]) / h, -TILT_RATE, TILT_RATE);
      state.current = stepWheelRig(rig, y, rate, h);
      wheelTurn.current = (wheelTurn.current + turns * TWO_PI * h) % TWO_PI;
    },
    running,
    slow ? 0.25 : 1,
  );

  const restart = (deg = startDeg) => {
    state.current = [0, 0, deg * DEG];
    setTargetDeg(deg);
    setRunning(true);
    redraw();
  };

  const [, omega, tilt] = state.current;
  const wheelL = wheelVertical(rig, tilt);
  const personL = PLATFORM * omega;
  const total = wheelL + personL;
  const startL = wheelVertical(rig, startDeg * DEG);
  const predicted = (startL - wheelL) / PLATFORM;
  const tiltDeg = tilt / DEG;

  const sceneRef = useThreeScene(
    { height: 380, cameraPosition: [4.2, -2.6, 2.6], target: [0, 0, 1.05], minDistance: 2.5, maxDistance: 9, fov: 36 },
    ({ scene }) => {
      const floor = new THREE.GridHelper(4, 8, 0x475569, 0x1e293b);
      floor.rotation.x = Math.PI / 2;
      scene.add(floor);
      // A fixed mark on the floor, so the turning shows.
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 0.01), new THREE.MeshPhongMaterial({ color: 0x94a3b8 }));
      mark.position.set(0.8, 0, 0.01);
      scene.add(mark);

      const person = new THREE.Group();
      scene.add(person);
      const add = (mesh: THREE.Mesh, x: number, y: number, z: number) => {
        mesh.position.set(x, y, z);
        person.add(mesh);
        return mesh;
      };
      const cloth = new THREE.MeshPhongMaterial({ color: 0x475569 });
      const skin = new THREE.MeshPhongMaterial({ color: 0xcbd5e1 });
      const table = add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 40), new THREE.MeshPhongMaterial({ color: 0x334155 })), 0, 0, 0.06);
      table.rotation.x = Math.PI / 2;
      add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.01), new THREE.MeshPhongMaterial({ color: 0xfb923c })), 0.4, 0, 0.106);
      for (const side of [-1, 1]) {
        const leg = add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.75, 12), cloth), 0, side * 0.1, 0.48);
        leg.rotation.x = Math.PI / 2;
      }
      const torso = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.36, 6, 16), cloth), 0, 0, 1.13);
      torso.rotation.x = Math.PI / 2;
      add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), skin), 0, 0, 1.64);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), skin), 0.12, 0, 1.63);

      // The wheel: `axle` carries the tilt and `wheel` the spin about the axle.
      const centre = new THREE.Vector3(0.58, 0, 1.16);
      const axle = new THREE.Group();
      axle.position.copy(centre);
      person.add(axle);
      const rod = strut(0.018, 0xe2e8f0);
      stretch(rod, new THREE.Vector3(0, 0, -0.24), new THREE.Vector3(0, 0, 0.24));
      axle.add(rod);
      const wheel = new THREE.Group();
      axle.add(wheel);
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 12, 48), new THREE.MeshPhongMaterial({ color: 0xfb923c })));
      for (let i = 0; i < 3; i++) {
        const a = (i * TWO_PI) / 3;
        const spoke = strut(0.01, 0xe2e8f0);
        stretch(spoke, new THREE.Vector3(), new THREE.Vector3(0.3 * Math.cos(a), 0.3 * Math.sin(a), 0));
        wheel.add(spoke);
      }
      const valve = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshPhongMaterial({ color: 0xf8fafc }));
      valve.position.set(0.3, 0, 0);
      wheel.add(valve);

      // Each arm is two struts bent at an elbow held out to the side, clear of the wheel.
      const arms = [-1, 1].map((side) => {
        const upper = strut(0.04, 0xcbd5e1);
        const lower = strut(0.035, 0xcbd5e1);
        person.add(upper, lower);
        return { side, upper, lower, shoulder: new THREE.Vector3(0.02, side * 0.19, 1.36) };
      });

      // Angular momentum arrows: the wheel's along its axle, the person's and the total beside the turntable.
      const wheelArrow = arrowMesh(INK.momentum, 0.028);
      person.add(wheelArrow);
      const personArrow = arrowMesh(INK.body, 0.028);
      const totalArrow = arrowMesh(INK.conserved, 0.028);
      scene.add(personArrow, totalArrow);
      const tags: [THREE.Sprite, THREE.Vector3][] = [];
      const tag = (text: string, color: string, at: THREE.Vector3) => {
        const sprite = textSprite(text, { color, size: 0.14, font: '56px ui-sans-serif, system-ui, sans-serif' });
        sprite.position.copy(at);
        scene.add(sprite);
        tags.push([sprite, at]);
      };
      const personBase = new THREE.Vector3(-0.3, -1.0, 1.1);
      const totalBase = new THREE.Vector3(-0.3, 1.0, 1.1);
      tag('person', INK.body, new THREE.Vector3(-0.3, -1.28, 1.1));
      tag('total', INK.conserved, new THREE.Vector3(-0.3, 1.25, 1.1));
      for (const base of [personBase, totalBase]) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshPhongMaterial({ color: 0x94a3b8 }));
        dot.position.copy(base);
        scene.add(dot);
      }

      const tip = new THREE.Vector3();
      return () => {
        const [angle, rate, lean] = state.current;
        const now = rigRef.current;
        person.rotation.z = angle;
        // Tilting about the person's forward direction carries the axle from upright to their right, then to straight down.
        axle.rotation.x = lean;
        wheel.rotation.z = wheelTurn.current;
        const axis = tip.set(0, -Math.sin(lean), Math.cos(lean));
        for (const { side, upper, lower, shoulder } of arms) {
          // The right hand (side −1) holds the end of the axle its angular momentum arrow leaves from.
          const hand = centre.clone().addScaledVector(axis, -side * 0.22);
          const elbow = new THREE.Vector3(0.15, side * 0.34, (shoulder.z + hand.z) / 2 - 0.08);
          stretch(upper, shoulder, elbow);
          stretch(lower, elbow, hand);
        }
        setArrow(wheelArrow, centre, axis.clone().multiplyScalar(now.wheelSpin * ARROW));
        setArrow(personArrow, personBase, new THREE.Vector3(0, 0, now.platformInertia * rate * ARROW));
        setArrow(totalArrow, totalBase, new THREE.Vector3(0, 0, (now.platformInertia * rate + wheelVertical(now, lean)) * ARROW));
      };
    },
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const zero = height / 2;
      const scale = (height / 2 - 50) / (1.1 * rig.wheelSpin);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(14, zero);
      ctx.lineTo(width - 14, zero);
      ctx.stroke();
      label(ctx, 'vertical angular momentum (kg·m²/s)', 10, 14, INK.dim);
      const columns = [
        { name: 'wheel', value: wheelL, colour: INK.momentum, from: 0 },
        { name: 'person', value: personL, colour: INK.body, from: wheelL },
        { name: 'total', value: total, colour: INK.conserved, from: 0 },
      ];
      columns.forEach((c, i) => {
        const x = (width * (i + 0.5)) / 3;
        arrow(ctx, x, zero - c.from * scale, 0, -c.value * scale, c.colour, 5);
        label(ctx, c.name, x, height - 28, c.colour, 'center');
        label(ctx, fixed(c.value, 3), x, height - 12, INK.text, 'center');
        if (i < 2) {
          // Each arrow starts where the one before it ended.
          const end = zero - (c.from + c.value) * scale;
          ctx.save();
          ctx.strokeStyle = INK.muted;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(x, end);
          ctx.lineTo(x + width / 3, end);
          ctx.stroke();
          ctx.restore();
        }
      });
    },
    [tick, turns],
  );

  const flipTo = targetDeg > 90 ? 0 : 180;
  const turningWord = Math.abs(omega) < 0.005 ? 'is not turning' : omega > 0 ? 'turns anticlockwise' : 'turns clockwise';

  return (
    <>
      <div className="grid sm:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <div
          ref={sceneRef}
          className="h-[380px] w-full overflow-hidden"
          role="img"
          aria-label={`A person on a turntable holding a spinning bicycle wheel in both hands, its axle tilted ${fixed(tiltDeg, 0)} degrees from upright, with arrows for the angular momentum of the wheel, the person and the total. Drag to look round`}
        />
        <canvas
          ref={chartRef}
          className="h-[380px] w-full border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label={`Vertical angular momentum: wheel ${fixed(wheelL, 2)}, person ${fixed(personL, 2)}, total ${fixed(total, 2)}`}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(1 / 30)}
          onReset={() => restart()}
          resetLabel="Start again"
          slow={slow}
          onSlow={setSlow}
        >
          <ActionButton
            primary
            onClick={() => {
              setTargetDeg(flipTo);
              setRunning(true);
            }}
          >
            {flipTo === 180 ? 'Flip the wheel over' : 'Turn it upright'}
          </ActionButton>
        </SimButtons>
        <OptionGroup
          options={STARTS}
          value={startDeg}
          onValueChange={(v) => {
            setStartDeg(v);
            restart(v);
          }}
          aria-label="How the wheel is held at the start, with the turntable at rest"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Tilt of the axle from upright"
            value={targetDeg}
            displayValue={`${targetDeg}°`}
            min={0}
            max={180}
            step={1}
            onValueChange={(v) => {
              setTargetDeg(v);
              setRunning(true);
            }}
          />
          <LabeledSlider
            label="Spin of the wheel"
            value={turns}
            displayValue={`${fixed(turns, 1)} turns per second`}
            min={TURNS_MIN}
            max={TURNS_MAX}
            step={0.5}
            tone="fuchsia"
            onValueChange={(v) => {
              setTurns(v);
              restart();
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <DemoStat value={fixed(wheelL, 4)} label="wheel: vertical part of its angular momentum, kg·m²/s" tone="fuchsia" />
          <DemoStat value={fixed(personL, 4)} label="person and turntable, kg·m²/s" />
          <DemoStat value={fixed(total, 6)} label={`total (started at ${fixed(startL, 4)})`} tone="emerald" />
          <DemoStat value={`${fixed(omega, 4)} rad/s`} label="angular velocity of the turntable, simulated" />
          <DemoStat value={`${fixed(predicted, 4)} rad/s`} label="predicted: change in the wheel’s vertical part ÷ I" tone="teal" />
        </div>
        <DemoCallout>
          {startDeg === 0 ? (
            <>
              Upright, the wheel carries {fixed(startL, 2)} kg·m²/s pointing up and the person stands still. Turned right over it
              carries the same amount pointing <em>down</em>, a change of twice that. The total cannot change, so the person takes
              up the difference and turns at 2 × {fixed(startL, 2)} ÷ {fixed(PLATFORM, 1)} = {fixed((2 * startL) / PLATFORM, 3)}{' '}
              rad/s, in the direction the wheel was spinning at first. Now the axle is tilted {fixed(tiltDeg, 0)}° and the person{' '}
              {turningWord}. Turn the wheel back and the person stops dead.
            </>
          ) : (
            <>
              With the axle level the wheel’s angular momentum points sideways and the vertical total is zero. Tilt it towards
              upright and the person turns one way; tilt it past level the other way and they turn the other. Wheel and person
              always carry equal and opposite amounts. Now the axle is tilted {fixed(tiltDeg, 0)}° and the person {turningWord}.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.momentum}>angular momentum of the wheel, along its axle</Key>
          <Key colour={INK.body}>angular momentum of the person and turntable</Key>
          <Key colour={INK.conserved}>vertical total</Key>
        </Legend>
        <DemoNote>
          An angular momentum arrow points along the axis, in the direction your right thumb points when the fingers curl with
          the spin. The wheel is a 2 kg rim of radius 0.3 m (I = {WHEEL_INERTIA} kg·m²); person, turntable and the wheel’s own mass
          together have I = {fixed(PLATFORM, 1)} kg·m² about the vertical, treated as constant, and the bearing has no friction.
          Only the vertical part is conserved: the turntable’s bearing and the floor supply whatever sideways torque is needed.
        </DemoNote>
        <DemoNote>
          A cat dropped upside down with no spin at all still lands on its feet. Its angular momentum is zero the whole way, and
          that does not forbid turning: the cat bends in the middle and twists its front and back halves, changing its shape as
          it goes, so that one part’s turning is always cancelled by another’s, and it finishes the same shape as it began but
          the other way up. Zero angular momentum means no turning for a rigid body, but a body that can change shape is
          free to turn over.
        </DemoNote>
      </DemoControls>
    </>
  );
}
