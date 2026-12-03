'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type Wrench, centreOfMass, makeWrench, projectile, stepWrench, totalMomentum, wrenchBodies, wrenchPoint } from '@/lib/mechanics/collisions';
import { type Vec2, length2, scale2, sub2 } from '@/lib/mechanics/vec';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, ground, useRedraw } from '../Newton/shared';
import { SLOW, tiny } from './shared';

/**
 * A thrown wrench: two unequal masses on a light rod, tumbling under gravity.
 * The two masses are simulated as separate particles joined by a very stiff
 * spring (`stepWrench`, velocity Verlet at 2400 steps a second); nothing in
 * the simulation knows about the centre of mass, which is computed afterwards
 * from the two positions.
 */

const STEP = 1 / 240;
const FROM = { x: 0.7, y: 1.2 };
const M_LIGHT = 0.25;
const ROD = 0.6;
const WORLD = { width: 8.6, height: 5.2 };
const MAX_SPEED = 10;

interface Shot {
  q: number[];
  marked: Vec2;
  centre: Vec2;
}

export function WrenchPanel() {
  const [heavy, setHeavy] = useState(1);
  const [spin, setSpin] = useState(1.5); // turns per second
  const [mark, setMark] = useState(1);
  const [velocity, setVelocity] = useState<Vec2>({ x: 4, y: 7.5 });
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();

  const build = (mA = heavy, turns = spin, v = velocity): Wrench =>
    makeWrench({ mA, mB: M_LIGHT, length: ROD, from: FROM, velocity: v, spin: -2 * Math.PI * turns, tilt: 0.4 });
  const sim = useRef<Wrench>(build());
  const path = useRef<Shot[]>([]);
  const clock = useRef(0);
  const drag = useRef<Vec2 | null>(null);
  const ppmRef = useRef(50);

  const landed = (w: Wrench) => w.q[1] <= 0 || w.q[3] <= 0;
  const record = (m = mark) => {
    const w = sim.current;
    path.current.push({ q: [...w.q], marked: wrenchPoint(w, m), centre: centreOfMass(wrenchBodies(w)) });
  };

  const advance = (dt: number) => {
    clock.current += dt * (slow ? SLOW : 1);
    const w = sim.current;
    while (clock.current >= STEP && !landed(w)) {
      clock.current -= STEP;
      stepWrench(w, STEP);
      record();
    }
    if (landed(w)) setRunning(false);
    redraw();
  };
  useAnimationLoop(advance, running);

  const restart = (mA = heavy, turns = spin, v = velocity, play = true) => {
    sim.current = build(mA, turns, v);
    path.current = [];
    clock.current = 0;
    setRunning(play);
    redraw();
  };

  const w = sim.current;
  const total = heavy + M_LIGHT;
  const sCentre = M_LIGHT / total;
  const centre = centreOfMass(wrenchBodies(w));
  const momentum = totalMomentum(wrenchBodies(w));
  const ideal = projectile(FROM, velocity, w.t);
  const off = Math.hypot(centre.x - ideal.x, centre.y - ideal.y);
  const atCentre = Math.abs(mark - sCentre) < 0.026;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const floor = height - 20;
      const ppm = Math.min(width / WORLD.width, (floor - 8) / WORLD.height);
      ppmRef.current = ppm;
      const X = (p: Vec2) => p.x * ppm;
      const Y = (p: Vec2) => floor - p.y * ppm;
      ground(ctx, 0, width, floor);

      // Predicted parabola for the centre of mass.
      ctx.strokeStyle = INK.exact;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const q = projectile(FROM, velocity, (i / 90) * 2.6);
        if (q.y < -0.2) break;
        if (i === 0) ctx.moveTo(X(q), Y(q));
        else ctx.lineTo(X(q), Y(q));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const body = (q: number[], alpha: number) => {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(q[0] * ppm, floor - q[1] * ppm);
        ctx.lineTo(q[2] * ppm, floor - q[3] * ppm);
        ctx.stroke();
        disc(ctx, q[0] * ppm, floor - q[1] * ppm, 4 + 5 * Math.sqrt(heavy), INK.body);
        disc(ctx, q[2] * ppm, floor - q[3] * ppm, 4 + 5 * Math.sqrt(M_LIGHT), INK.other);
        ctx.globalAlpha = 1;
      };
      // Stroboscopic images, eight a second.
      for (let i = 0; i < path.current.length; i += 30) body(path.current[i].q, 0.28);

      const trail = (pick: (s: Shot) => Vec2, colour: string, lineWidth: number) => {
        if (path.current.length < 2) return;
        ctx.strokeStyle = colour;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        path.current.forEach((s, i) => {
          const q = pick(s);
          if (i === 0) ctx.moveTo(X(q), Y(q));
          else ctx.lineTo(X(q), Y(q));
        });
        ctx.stroke();
      };
      trail((s) => s.marked, INK.accent, 1.6);
      trail((s) => s.centre, INK.conserved, 2.5);
      body(w.q, 1);
      const marked = wrenchPoint(w, mark);
      disc(ctx, X(marked), Y(marked), 4, '#ffffff');
      ctx.strokeStyle = INK.conserved;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(X(centre), Y(centre), 6, 0, 2 * Math.PI);
      ctx.stroke();

      const pull = drag.current;
      if (pull) arrow(ctx, X(FROM), Y(FROM), (pull.x - FROM.x) * ppm, -(pull.y - FROM.y) * ppm, INK.velocity, 2.5);
      label(ctx, w.t === 0 ? 'drag anywhere to throw it' : `t = ${fixed(w.t, 2)} s`, 10, 13, INK.dim);
    },
    [tick, mark, heavy],
  );

  const world = (ev: React.PointerEvent<HTMLCanvasElement>): Vec2 => {
    const [px, py] = pointerPos(ev);
    return { x: px / ppmRef.current, y: (ev.currentTarget.clientHeight - 20 - py) / ppmRef.current };
  };
  const aim = (to: Vec2): Vec2 => {
    let v = scale2(sub2(to, FROM), 2.5);
    const speed = length2(v);
    if (speed > MAX_SPEED) v = scale2(v, MAX_SPEED / speed);
    return { x: Math.round(v.x * 10) / 10, y: Math.round(v.y * 10) / 10 };
  };
  const throwing = {
    onPointerDown: (ev: React.PointerEvent<HTMLCanvasElement>) => {
      ev.currentTarget.setPointerCapture(ev.pointerId);
      drag.current = world(ev);
      restart(heavy, spin, velocity, false);
    },
    onPointerMove: (ev: React.PointerEvent<HTMLCanvasElement>) => {
      if (!drag.current) return;
      drag.current = world(ev);
      redraw();
    },
    onPointerUp: () => {
      const to = drag.current;
      if (!to) return;
      drag.current = null;
      const v = length2(sub2(to, FROM)) > 0.3 ? aim(to) : velocity;
      setVelocity(v);
      restart(heavy, spin, v);
    },
    onPointerCancel: () => {
      drag.current = null;
    },
  };

  const remark = (m: number) => {
    setMark(m);
    // Redraw the marked point's path for the flight so far.
    const replay = build();
    path.current = [];
    const steps = Math.round(w.t / STEP);
    for (let i = 0; i < steps; i++) {
      stepWrench(replay, STEP);
      path.current.push({ q: [...replay.q], marked: wrenchPoint(replay, m), centre: centreOfMass(wrenchBodies(replay)) });
    }
    redraw();
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[300px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`A wrench, a heavy end of ${fixed(heavy, 2)} kilograms and a light end of ${M_LIGHT} kilograms on a rod, tumbles through the air. Its centre of mass is ${fixed(off, 3)} metres from a parabola; the marked point follows a looping path`}
          {...throwing}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => (landed(w) ? restart() : setRunning((r) => !r))} onStep={() => advance(1 / 30)} onReset={() => restart()} resetLabel="Throw again" slow={slow} onSlow={setSlow} />
          <ActionButton onClick={() => remark(Math.round(sCentre * 100) / 100)}>Mark the centre of mass</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Marked point: where along the handle"
            value={mark}
            displayValue={mark === 0 ? 'the heavy end' : mark === 1 ? 'the light end' : `${fixed(mark * ROD * 100, 0)} cm from the heavy end`}
            min={0}
            max={1}
            step={0.05}
            onValueChange={remark}
          />
          <LabeledSlider label="Mass of the heavy end" value={heavy} displayValue={`${fixed(heavy, 2)} kg`} min={0.25} max={2} step={0.25} onValueChange={(v) => { setHeavy(v); restart(v); }} />
          <LabeledSlider label="Spin" value={spin} displayValue={`${fixed(spin, 1)} turns per second`} min={0} max={3} step={0.1} onValueChange={(v) => { setSpin(v); restart(heavy, v); }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat className="col-span-2" value={`(${fixed(centre.x, 3)}, ${fixed(centre.y, 3)}) m`} label="centre of mass: across, up" tone="emerald" />
          <DemoStat className="col-span-2" value={`(${fixed(ideal.x, 3)}, ${fixed(ideal.y, 3)}) m`} label="a point mass thrown the same way (formula)" tone="teal" />
          <DemoStat className="col-span-2" value={`${tiny(off)} m`} label="distance between those two" tone="teal" />
          <DemoStat className="col-span-2" value={`(${fixed(momentum.x, 3)}, ${fixed(momentum.y, 3)})`} label={`total momentum, kg·m/s: the upward part falls by the weight, ${fixed(total * G_EARTH, 2)} N, each second`} tone="fuchsia" />
        </div>
        <DemoCallout>
          {atCentre ? (
            <>
              The marked point is now the centre of mass, {fixed(sCentre * ROD * 100, 0)} cm from the heavy end, and its
              path is a clean parabola. It is the only point of the wrench that moves like a thrown stone; the rest of
              the wrench turns steadily around it.
            </>
          ) : (
            <>
              The marked point loops and wobbles. The green ring, the centre of mass, {fixed(sCentre * ROD * 100, 0)} cm
              from the heavy end, does not: it stays on the dashed parabola, {Math.abs(off) < 1e-9 ? 'to within a billionth of a metre' : `within ${tiny(off)} m`}. The pull of the rod on
              the two ends is an internal force, so gravity alone steers the centre of mass.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>heavy end</Key>
          <Key colour={INK.other}>light end, {M_LIGHT} kg</Key>
          <Key colour={INK.accent}>path of the marked point (white dot)</Key>
          <Key colour={INK.conserved}>centre of mass and its path</Key>
          <Key colour={INK.exact} dashed>
            parabola of a point mass thrown the same way
          </Key>
        </Legend>
        <DemoNote>
          The handle is {ROD * 100} cm long. Drag on the picture to throw: the arrow from the starting point sets the
          velocity of the centre of mass, up to {MAX_SPEED} m/s. Idealised: no air, a rod with no mass of its own, and
          two point masses. The rod is simulated as a very stiff spring, so its length changes by little more than
          a millimetre at the fastest spin.
        </DemoNote>
      </DemoControls>
    </>
  );
}
