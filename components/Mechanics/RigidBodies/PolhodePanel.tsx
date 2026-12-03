'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { arrowMesh, clearGroup, lineFromPoints, setArrow, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { rk4Step } from '@/lib/mechanics/integrators';
import { type Vec3, dot3, length3, sub3 } from '@/lib/mechanics/vec';
import {
  type PointMass,
  type Triple,
  bodyMomentum,
  bodyOmega,
  centreOfMass,
  energyRange,
  freeBodyDerivative,
  inertiaTensor,
  orientation,
  polhode,
  polhodeAxis,
  principalAxes,
  rotateBy,
  rotationalEnergy,
  spaceMomentum,
  stateOnPolhode,
} from '@/lib/mechanics/rigid-body';
import { INK, arrow, disc, label, useCanvas } from '../shared/canvas';
import { Key, Legend, STEP, SimButtons, Trail, project, pushLimited, three, useSimulation } from './shared';
import type { BodyPreset } from './BuildBodyPanel';

/**
 * The sphere of constant |L| in the body frame with its curves of constant
 * energy, and a torque-free body (RK4, 960 steps a second) whose L runs along
 * one of them.
 */

const R = 1.5;
const FAMILY = [0.04, 0.14, 0.28, 0.45, 0.65, 0.85];

type Shape = 'good' | 'line' | 'ball';

function shapeOf(I: Triple): Shape {
  if (!(I[0] > 0.02 * I[2])) return 'line';
  if (I[2] - I[0] < 0.002 * I[2]) return 'ball';
  return 'good';
}

/** Moments used for the curves: the body's own, or a harmless stand-in when it has no curves to show. */
const usable = (I: Triple): Triple => (shapeOf(I) === 'good' ? I : [1, 1.6, 2.2]);

export function PolhodePanel({
  masses,
  onMasses,
  presets,
}: {
  masses: PointMass[];
  onMasses: (masses: PointMass[]) => void;
  presets: BodyPreset[];
}) {
  const [fraction, setFraction] = useState(0.35);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);

  const principal = useMemo(() => principalAxes(inertiaTensor(masses)), [masses]);
  const shape = shapeOf(principal.moments);
  const I = useMemo(() => usable(principal.moments), [principal]);
  const L = 3 * I[1];
  const [lo, hi] = energyRange(I, L);
  const cross = (L * L) / (2 * I[1]);
  const crossFraction = (cross - lo) / (hi - lo);
  // Within half a percent of the separatrix, sit exactly on it.
  const energyOf = (f: number) => (Math.abs(f - crossFraction) < 0.005 ? cross : lo + f * (hi - lo));
  const energy = energyOf(fraction);
  const around = polhodeAxis(I, L, energy);

  const state = useRef({ y: stateOnPolhode(I, L, energy), trail: [] as Vec3[], counter: 0, I, energy });
  if (state.current.I !== I || state.current.energy !== energy) {
    // A new body or a new energy starts a new motion.
    state.current = { y: stateOnPolhode(I, L, energy), trail: [], counter: 0, I, energy };
  }
  const derivative = useMemo(() => freeBodyDerivative(I), [I]);
  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const s = state.current;
      s.y = rk4Step(derivative, 0, s.y, h);
      if (s.counter++ % 8 === 0) pushLimited(s.trail, bodyMomentum(I, s.y), 300);
    },
    running,
    slow ? 0.25 : 1,
    STEP,
  );
  const restart = () => {
    state.current = { y: stateOnPolhode(I, L, energy), trail: [], counter: 0, I, energy };
    redraw();
  };

  const balls = useMemo(() => {
    const com = centreOfMass(masses);
    const points = masses.map((p) => {
      const r = sub3(p.r, com);
      return { m: p.m, r: { x: dot3(r, principal.axes[0]), y: dot3(r, principal.axes[1]), z: dot3(r, principal.axes[2]) } };
    });
    const far = Math.max(1e-6, ...points.map((p) => length3(p.r)));
    return points.map((p) => ({ m: p.m, r: { x: p.r.x / far, y: p.r.y / far, z: p.r.z / far } }));
  }, [masses, principal]);

  const s = state.current;
  const LNow = bodyMomentum(I, s.y);
  const energyNow = rotationalEnergy(I, bodyOmega(s.y));

  // ---- the sphere ------------------------------------------------------
  const view = useRef({ I, L, energy, balls });
  view.current = { I, L, energy, balls };
  const sceneRef = useThreeScene(
    { height: 420, cameraPosition: [5.1, 4.6, 3.1], target: [0, 0, 0], minDistance: 3, maxDistance: 12, fov: 36 },
    ({ scene }) => {
      scene.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(R * 0.992, 48, 32),
          new THREE.MeshPhongMaterial({ color: 0x1e293b, transparent: true, opacity: 0.72, shininess: 30 }),
        ),
      );
      const family = new THREE.Group();
      const current = new THREE.Group();
      const ballGroup = new THREE.Group();
      scene.add(family, current, ballGroup);
      ['1', '2', '3'].forEach((text, i) => {
        const e = new THREE.Vector3(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0);
        const end = e.clone().multiplyScalar(R * 1.22);
        scene.add(lineFromPoints([[-end.x, -end.y, -end.z], [end.x, end.y, end.z]], INK.exact, 0.8));
        const tag = textSprite(text, { color: INK.exact, size: 0.24, font: '60px ui-sans-serif, system-ui, sans-serif' });
        tag.position.copy(e).multiplyScalar(R * 1.32);
        scene.add(tag);
      });
      const LArrow = arrowMesh(INK.momentum, 0.035);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshPhongMaterial({ color: INK.momentum }));
      const LTag = textSprite('L', { color: INK.momentum, size: 0.28 });
      const trail = new Trail(300, INK.momentum, 1);
      scene.add(LArrow, dot, LTag, trail.line);

      const origin = new THREE.Vector3();
      const addCurve = (group: THREE.Group, points: Vec3[], colour: THREE.ColorRepresentation, opacity: number) =>
        group.add(lineFromPoints(points.map((p) => [p.x * R, p.y * R, p.z * R]), colour, opacity));
      let builtI: Triple | null = null;
      let builtEnergy = NaN;
      let builtBalls: typeof balls | null = null;
      return () => {
        const v = view.current;
        if (builtI !== v.I) {
          builtI = v.I;
          builtEnergy = NaN;
          clearGroup(family);
          const [low, high] = energyRange(v.I, v.L);
          const middle = (v.L * v.L) / (2 * v.I[1]);
          for (const sign of [1, -1] as const) {
            for (const f of FAMILY) {
              if (middle - low > 1e-6 * low) addCurve(family, polhode(v.I, v.L, low + f * (middle - low), sign), 0x94a3b8, 0.45);
              if (high - middle > 1e-6 * low) addCurve(family, polhode(v.I, v.L, high - f * (high - middle), sign), 0x94a3b8, 0.45);
            }
            addCurve(family, polhode(v.I, v.L, middle, sign), INK.text, 0.95);
          }
        }
        if (builtEnergy !== v.energy) {
          builtEnergy = v.energy;
          clearGroup(current);
          for (const sign of [1, -1] as const) addCurve(current, polhode(v.I, v.L, v.energy, sign), INK.conserved, 1);
        }
        if (builtBalls !== v.balls) {
          builtBalls = v.balls;
          clearGroup(ballGroup);
          for (const p of v.balls) {
            const ball = new THREE.Mesh(
              new THREE.SphereGeometry(0.06 * Math.cbrt(p.m), 16, 12),
              new THREE.MeshPhongMaterial({ color: 0xfb923c }),
            );
            ball.position.copy(three(p.r, 0.7));
            ballGroup.add(ball, lineFromPoints([[0, 0, 0], [p.r.x * 0.7, p.r.y * 0.7, p.r.z * 0.7]], 0xfb923c, 0.6));
          }
        }
        const tip = three(bodyMomentum(v.I, state.current.y), R / v.L);
        setArrow(LArrow, origin, tip);
        dot.position.copy(tip);
        LTag.position.copy(tip).multiplyScalar(1.16);
        trail.set(state.current.trail, (R * 1.004) / v.L);
      };
    },
  );

  // ---- the same motion in space ----------------------------------------
  const spaceRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 14;
      const k = Math.min(width, height) / 2 - 56;
      label(ctx, 'seen from space: L is fixed, the body tumbles', 10, 16, INK.dim);
      const q = orientation(s.y);
      const turned = balls
        .map((b) => {
          const p = project(rotateBy(q, b.r));
          return { x: cx + p.right * k, y: cy - p.up * k, depth: p.depth, m: b.m };
        })
        .sort((a, b) => a.depth - b.depth);
      const l = project(spaceMomentum(I, s.y));
      const lk = (1.25 * k) / L;
      const drawBall = (b: (typeof turned)[number]) => {
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.globalAlpha = 0.65 + 0.35 * Math.max(-1, Math.min(1, b.depth));
        disc(ctx, b.x, b.y, (8 + 2 * b.depth) * Math.cbrt(b.m), INK.body);
        ctx.globalAlpha = 1;
      };
      turned.filter((b) => b.depth < 0).forEach(drawBall);
      arrow(ctx, cx, cy, l.right * lk, -l.up * lk, INK.momentum, 3.5);
      label(ctx, 'L', cx + l.right * lk + 10, cy - l.up * lk - 2, INK.momentum);
      const w = project(rotateBy(q, bodyOmega(s.y)));
      const wk = Math.min((1.1 * k * I[1]) / L, (1.35 * k) / length3(bodyOmega(s.y)));
      arrow(ctx, cx, cy, w.right * wk, -w.up * wk, INK.acceleration, 2.5);
      label(ctx, 'ω', cx + w.right * wk - 12, cy - w.up * wk - 4, INK.acceleration);
      turned.filter((b) => b.depth >= 0).forEach(drawBall);
    },
    [tick, I, balls, energy],
  );

  const preset = presets.find((p) => p.masses === masses)?.value ?? '';
  const name = ['least', 'middle', 'greatest'][around];

  return (
    <>
      <div className="grid sm:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <div
          ref={sceneRef}
          className="h-[420px] w-full overflow-hidden"
          role="img"
          aria-label={`The sphere of constant angular momentum in the body frame, with curves of constant energy. The current curve goes round the axis of ${name} moment. Drag to look round`}
        />
        <canvas
          ref={spaceRef}
          className="h-[300px] w-full border-t border-white/10 sm:h-[420px] sm:border-l sm:border-t-0"
          role="img"
          aria-label="The same body tumbling in space with its angular momentum fixed"
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(1 / 30)}
          onReset={restart}
          slow={slow}
          onSlow={setSlow}
        />
        <OptionGroup options={presets} value={preset} onValueChange={(v) => onMasses(presets.find((p) => p.value === v)!.masses)} aria-label="Body to tumble" />
        {shape !== 'good' ? (
          <DemoCallout>
            {shape === 'line' ? (
              <>
                All the balls lie on one line, so the body has no moment of inertia about that line and cannot carry angular
                momentum along it. The curves shown belong to an imaginary body instead; pick another body, or go back and pull a
                ball off the line.
              </>
            ) : (
              <>
                All three moments are equal, so every axis is a principal axis, the energy is fixed once |L| is, and L never moves in
                the body. The curves shown belong to an imaginary body instead; pick another body.
              </>
            )}
          </DemoCallout>
        ) : null}
        <LabeledSlider
          label="Kinetic energy, from the least to the greatest possible at this |L|"
          value={fraction}
          displayValue={`${fixed(energy, 4)} J`}
          min={0.01}
          max={0.99}
          step={0.005}
          tone="emerald"
          onValueChange={setFraction}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setFraction(0.02)}>Near axis 3</ActionButton>
          <ActionButton onClick={() => setFraction(Math.max(0.01, crossFraction - 0.012))}>Just below the cross</ActionButton>
          <ActionButton onClick={() => setFraction(crossFraction)}>On the cross</ActionButton>
          <ActionButton onClick={() => setFraction(Math.min(0.99, crossFraction + 0.012))}>Just above the cross</ActionButton>
          <ActionButton onClick={() => setFraction(0.98)}>Near axis 1</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(energyNow, 7)} J`} label={`kinetic energy, simulated (curve: ${fixed(energy, 7)})`} tone="emerald" />
          <DemoStat value={fixed(length3(LNow), 7)} label={`|L|, kg·m²/s (sphere: ${fixed(L, 7)})`} tone="emerald" />
          <DemoStat value={`${fixed(I[0], 2)}, ${fixed(I[1], 2)}, ${fixed(I[2], 2)}`} label="principal moments 1, 2, 3, kg·m²" tone="teal" className="col-span-2 sm:col-span-1" />
          <DemoStat value={around === 1 ? 'the cross' : `axis ${around + 1}`} label={around === 1 ? 'the curve through the middle axis' : 'the axis this curve goes round'} />
        </div>
        <DemoCallout>
          {around === 1 ? (
            <>
              This energy belongs to the cross, the two circles that pass through the middle axis. A body exactly on it would take for
              ever to arrive at the axis. The simulation creeps up to it and then, because no number in a computer is exact, slides
              off along one arm or another.
            </>
          ) : (
            <>
              With |L| fixed by having no torque and the energy fixed by having no friction, L can go only where the sphere and the
              energy surface meet: this green curve, round the axis of {name} moment. A small loop round axis 1 or axis 3 stays small,
              so those axes are stable. Near the middle axis there are no small loops, only the four arms of the cross, and a body
              that starts there is carried right round to the other side. That is the flip of the tumbling book.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.momentum}>angular momentum L and where it has been</Key>
          <Key colour={INK.conserved}>curve of this energy</Key>
          <Key colour={INK.text}>the cross (separatrix)</Key>
          <Key colour={INK.acceleration}>angular velocity ω</Key>
          <Key colour={INK.exact}>principal axes</Key>
        </Legend>
        <DemoNote>
          The sphere is drawn in the body’s own frame, so the body sits still inside it. The curves are called polhodes. They are
          computed from the formulas; the moving L is a separate simulation of the tumbling body, with fixed-step Runge–Kutta, and it
          stays on its curve without being held there. The body has the masses you placed, starts with L = 3 rad/s × the middle moment, and
          feels no torque.
        </DemoNote>
      </DemoControls>
    </>
  );
}
