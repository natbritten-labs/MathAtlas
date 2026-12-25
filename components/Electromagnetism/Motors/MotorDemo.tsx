'use client';

import React, { useCallback, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { backEmf, coupling, stepDc, torque, type DcMachine, type DcState } from '@/lib/electromagnetism/motor';
import { DemoCallout, INK, Key, Legend, PlayButtons, above, drawAxes, drawCurve, fmt, panel, tick, useCanvas, useLatest, useOverlay, useRedraw, useRunning } from '../shared/kit';
import { Stage3, type Scene3 } from '../shared/Stage3';
import { makeMachine } from './machine';

/** A direct-current motor in three dimensions, turned by the push of a magnetic field on its coils. */

const BASE = { k: 0.9, ohms: 6, henries: 0.02, inertia: 0.03, friction: 0.01 };
const WINDOW = 3;
interface Point {
  t: number;
  amps: number;
  back: number;
}

export function MotorDemo() {
  const [volts, setVolts] = useState(9);
  const [load, setLoad] = useState(0.3);
  const [coils, setCoils] = useState<1 | 2 | 6>(1);
  const [ends, setEnds] = useState<'commutator' | 'rings'>('commutator');
  const [held, setHeld] = useState(false);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [, redraw] = useRedraw();
  const n = ends === 'rings' ? 1 : coils;
  const machine: DcMachine = { ...BASE, coils: n, load: held ? 60 : load, commutator: ends === 'commutator' };
  const live = useLatest({ machine, volts });
  const sim = useRef<{ s: DcState; log: Point[]; flow: number; turning: number; pull: number; draw: number; idle: number }>({ s: { angle: 0.6, omega: 0, amps: 0, t: 0 }, log: [], flow: 0, turning: 0, pull: 0, draw: 0, idle: 0 });

  const make = useCallback(
    (s: Scene3) => {
      const rig = makeMachine(s.scene, false);
      let shown = 0;
      return (dt: number) => {
        const q = sim.current;
        const { machine: m, volts: V } = live.current;
        const time = Math.min(dt, 0.05);
        for (let left = time; left > 1e-6; left -= 5e-4) {
          const e = Math.min(5e-4, left);
          q.s = stepDc(m, q.s, V, 0, e);
          const c = 1 - Math.exp(-e / 0.4);
          q.turning += c * (q.s.omega - q.turning);
          q.pull += c * (torque(m, q.s) - q.pull);
          q.draw += c * (q.s.amps - q.draw);
          if (Math.round(q.s.t / 5e-4) % 8 === 0) q.log.push({ t: q.s.t, amps: q.s.amps, back: backEmf(m, q.s) });
        }
        while (q.log.length && q.log[0].t < q.s.t - WINDOW) q.log.shift();
        q.idle = Math.abs(q.s.omega) < 0.02 ? q.idle + time : 0;
        const { coil } = coupling(m, q.s.angle);
        const own = q.s.angle - (coil * Math.PI) / m.coils;
        // The commutator has turned the current round in every other half turn.
        const real = q.s.amps * (m.commutator ? Math.sign(Math.sin(own)) || 1 : 1);
        q.flow += time * 0.25 * real;
        rig.set({ angle: q.s.angle, coils: m.coils, coil, amps: real, push: -real * 0.75, commutator: m.commutator, flow: q.flow });
        const now = performance.now();
        if (dt > 0 && now - shown > 50) {
          shown = now;
          redraw();
        }
      };
    },
    [live, redraw],
  );

  const q = sim.current;
  const top = 14;
  const plot = panel(w, h, { x: 0, y: 0, w, h }, [-WINDOW, 0], [-Math.max(2, 0), top], { left: 46, right: 14, top: 30, bottom: 40 });
  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      drawAxes(ctx, plot, [-3, -2, -1, 0], [0, 4, 8, 12], { xLabel: 'seconds before now', fmtX: tick, fmtY: tick });
      above(ctx, plot, 'volts; amperes');
      drawCurve(ctx, plot, [[-WINDOW, volts], [0, volts]], INK.exact, 1.6, [6, 5]);
      drawCurve(ctx, plot, q.log.map((p) => [p.t - q.s.t, p.back] as [number, number]), INK.measured, 2.2);
      drawCurve(ctx, plot, q.log.map((p) => [p.t - q.s.t, p.amps] as [number, number]), INK.current, 2.2);
    },
    [w, h, q.s.t, volts],
  );
  const inPower = volts * q.draw;
  const out = held ? 0 : Math.min(load, Math.abs(q.pull)) * Math.abs(q.turning);
  const stuck = q.idle > 0.4;
  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={`${n}|${ends}`} view={{ turn: 0.55, tilt: 0.42 }} distance={10.5} label="An electric motor: coils on a shaft between the poles of a magnet. Drag the background to turn it." className="h-[350px] sm:h-[450px]" />
      <div ref={box} className="relative h-[200px] w-full" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`The motor turns at ${fmt((q.turning * 30) / Math.PI, 0)} turns a minute and draws ${fmt(q.draw, 1)} amperes.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Connection to the shaft" options={[{ value: 'commutator', label: 'Commutator' }, { value: 'rings', label: 'Plain rings' }]} value={ends} onValueChange={setEnds} />
          <OptionGroup aria-label="Number of coils" options={([1, 2, 6] as const).map((c) => ({ value: c, label: c === 1 ? 'One coil' : `${c} coils`, disabled: ends === 'rings' && c > 1 }))} value={n as 1 | 2 | 6} onValueChange={setCoils} />
          <ToggleButton pressed={held} onPressedChange={setHeld}>Hold the shaft still</ToggleButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Battery" value={volts} displayValue={`${fmt(volts, 1)} V`} min={0} max={12} step={0.5} onValueChange={setVolts} />
          <LabeledSlider label="Load on the shaft" value={load} displayValue={`${fmt(load, 2)} N·m`} min={0} max={1.5} step={0.05} onValueChange={setLoad} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt((q.turning * 30) / Math.PI, 0)} label="turns a minute" />
          <DemoStat value={`${fmt(q.pull, 2)} N·m`} label="turning force, averaged" />
          <DemoStat value={`${fmt(inPower, 1)} W`} label="drawn from the battery" />
          <DemoStat value={`${fmt(out, 1)} W`} label="delivered to the load" />
        </div>
        <DemoCallout>
          {volts === 0 ? (
            <>No battery. A spinning coil would still make a voltage of its own, but there is nothing to keep it spinning.</>
          ) : held ? (
            <>Held still, the motor makes no voltage of its own to oppose the battery, so the current is as large as the wire allows: {fmt(volts / BASE.ohms, 1)} A, all of it heating the coil. Jammed motors burn out this way.</>
          ) : ends === 'rings' ? (
            <>Without a commutator the current never changes direction. The coil swings round until it faces along the field, rocks, and stops.</>
          ) : stuck ? (
            <>{coils === 1 && (load < 0.9 * (BASE.k * volts) / BASE.ohms) ? 'With a single coil there is a dead spot, where the two pushes are in line with the shaft. It has stopped there or close to it.' : `The load is too heavy for ${fmt(volts, 1)} V.`} {coils === 1 ? 'More coils, or a lighter load, would keep it going.' : 'Give it more voltage or less to do.'}</>
          ) : (
            <>
              Turning in the field, the coil makes a voltage of its own that opposes the battery. Only what is left over drives current. Add load and the motor slows, that opposing voltage falls, and the current rises to match. {coils === 1 ? 'With one coil the push comes in pulses.' : ''}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.B}>north pole</Key>
          <Key colour="#e2e8f0">south pole</Key>
          <Key colour={INK.current} dot>current in the live coil</Key>
          <Key colour={INK.force}>push on its sides</Key>
          <Key colour={INK.measured}>voltage the motor makes itself</Key>
          <Key colour={INK.exact} dashed>battery</Key>
        </Legend>
        <DemoNote>
          In real time. Each coil has 300 turns, 10 cm square, in a field of 0.3 T, so that one ampere gives up to {BASE.k} N·m, and its wire has a resistance of {BASE.ohms} Ω. The copper bars at the near end are the commutator; two still brushes rub on them and always feed the coil that is best placed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
