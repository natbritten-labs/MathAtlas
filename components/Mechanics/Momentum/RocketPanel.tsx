'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type RocketParams, type RocketState, burnTime, planDeltaV, planRocket, startRocket, stepRocket } from '@/lib/mechanics/collisions';
import { INK, arrow, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, useRedraw } from '../Newton/shared';
import { LIGHT_MOMENTUM, SLOW } from './shared';

/**
 * A rocket burn, stepped by `stepRocket`: in every step of 0.05 s a parcel of
 * exhaust is thrown backwards and the rocket's gain in speed follows from
 * momentum conservation for that one throw. The final speed is compared with
 * the rocket equation, which the simulation does not use.
 */

const LIFT_OFF = 100_000; // kg
const STRUCTURE = 0.1; // tanks and engines, as a fraction of each stage
const STEP = 0.05; // s of flight
const SPEED_UP = 20; // seconds of flight per second on screen

const STAGES = [1, 2, 3].map((n) => ({ value: n, label: n === 1 ? 'One stage' : n === 2 ? 'Two stages' : 'Three stages' }));

/** [t, speed, mass, rocket momentum, exhaust and dropped stages, total] */
type Sample = [number, number, number, number, number, number];

export function RocketPanel() {
  const [ve, setVe] = useState(3);
  const [fuelPercent, setFuelPercent] = useState(80);
  const [rate, setRate] = useState(0.6); // tonnes per second
  const [stages, setStages] = useState(1);
  const [gravity, setGravity] = useState(false);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();

  const propellant = (fuelPercent / 100) * LIFT_OFF;
  const payload = LIFT_OFF - propellant / (1 - STRUCTURE);
  const plan = useMemo(() => planRocket(LIFT_OFF, payload, stages, STRUCTURE), [payload, stages]);
  const params: RocketParams = { exhaustSpeed: ve * 1000, burnRate: rate * 1000, gravity: gravity ? G_EARTH : 0 };
  const duration = burnTime(plan, params);
  // In free space the rocket coasts on for a moment; against gravity the run stops at burn-out.
  const end = gravity ? duration : duration * 1.08;
  const finished = (r: RocketState) => r.t >= end - 1e-9;

  const sim = useRef<RocketState | null>(null);
  const samples = useRef<Sample[]>([]);
  const clock = useRef(0);
  if (sim.current === null) sim.current = startRocket(plan, params);
  const s = sim.current;

  const sample = (r: RocketState): Sample => {
    const rocket = r.mass * r.v;
    const rest = r.exhaustMomentum + r.shedMomentum;
    return [r.t, r.v, r.mass, rocket, rest, rocket + rest];
  };

  const advance = (dt: number) => {
    clock.current += dt * SPEED_UP * (slow ? SLOW : 1);
    while (clock.current >= STEP && !finished(s)) {
      clock.current -= STEP;
      const stage = s.stage;
      stepRocket(plan, params, s, Math.min(STEP, end - s.t));
      // A few hundred points are enough for the charts, plus one at each staging.
      const last = samples.current[samples.current.length - 1];
      if (!last || s.t - last[0] >= end / 500 || s.stage !== stage || finished(s)) samples.current.push(sample(s));
    }
    if (finished(s)) setRunning(false);
    redraw();
  };
  useAnimationLoop(advance, running);

  // Any change to the rocket starts a new burn. The plan and parameters are passed in
  // because the state that produces them has not been committed yet.
  const restart = (next: { ve?: number; fuelPercent?: number; rate?: number; stages?: number; gravity?: boolean } = {}) => {
    const fuel = ((next.fuelPercent ?? fuelPercent) / 100) * LIFT_OFF;
    const nextPlan = planRocket(LIFT_OFF, LIFT_OFF - fuel / (1 - STRUCTURE), next.stages ?? stages, STRUCTURE);
    sim.current = startRocket(nextPlan, {
      exhaustSpeed: (next.ve ?? ve) * 1000,
      burnRate: (next.rate ?? rate) * 1000,
      gravity: (next.gravity ?? gravity) ? G_EARTH : 0,
    });
    samples.current = [];
    clock.current = 0;
    setRunning(true);
    redraw();
  };

  const stageDv = planDeltaV(plan, params.exhaustSpeed);
  const equation = stageDv.reduce((a, b) => a + b, 0);
  const single = planDeltaV(planRocket(LIFT_OFF, payload, 1, STRUCTURE), params.exhaustSpeed)[0];
  const thrust0 = params.burnRate * params.exhaustSpeed;
  const weight0 = LIFT_OFF * G_EARTH;
  const lifts = thrust0 > weight0;
  const loss = gravity ? G_EARTH * duration : 0;
  const predicted = gravity ? (lifts ? equation - loss : NaN) : equation;
  const burning = s.stage < plan.stages.length;
  const thrust = burning ? s.rate * params.exhaustSpeed : 0;
  const total = s.mass * s.v + s.exhaustMomentum + s.shedMomentum;
  const finalMass = payload + (stages === 1 ? STRUCTURE * (LIFT_OFF - payload) : plan.stages[stages - 1].structure);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      // The rocket itself, with the forces on it.
      const rx = 46;
      const base = 96;
      let y = base;
      plan.stages.forEach((stage, i) => {
        if (i < s.stage) return;
        const h = 7 + 46 * ((stage.propellant + stage.structure) / LIFT_OFF);
        const w = 22 - i * 4;
        ctx.fillStyle = INK.bodySoft;
        ctx.strokeStyle = INK.body;
        ctx.lineWidth = 1.5;
        ctx.fillRect(rx - w / 2, y - h, w, h);
        ctx.strokeRect(rx - w / 2, y - h, w, h);
        if (i === s.stage) {
          const full = stage.propellant > 0 ? s.fuel / stage.propellant : 0;
          ctx.fillStyle = INK.body;
          ctx.fillRect(rx - w / 2 + 2, y - 2 - (h - 4) * full, w - 4, (h - 4) * full);
        }
        y -= h;
      });
      ctx.fillStyle = INK.text;
      ctx.beginPath();
      ctx.moveTo(rx - 6, y);
      ctx.lineTo(rx, y - 12);
      ctx.lineTo(rx + 6, y);
      ctx.closePath();
      ctx.fill();
      if (burning) {
        ctx.fillStyle = INK.kinetic;
        ctx.beginPath();
        ctx.moveTo(rx - 7, base + 1);
        ctx.lineTo(rx, base + 12 + 6 * Math.sin(s.t * 3));
        ctx.lineTo(rx + 7, base + 1);
        ctx.closePath();
        ctx.fill();
      }
      const forceScale = 46 / Math.max(thrust0, weight0);
      if (thrust > 0) arrow(ctx, rx + 26, base - 20, 0, -Math.min(60, thrust * forceScale), INK.force, 3);
      if (gravity) arrow(ctx, rx + 40, base - 20, 0, Math.min(40, s.mass * G_EARTH * forceScale), INK.force, 2);
      const tx = rx + 58;
      label(ctx, burning ? `stage ${s.stage + 1} of ${stages} burning` : 'engines off: coasting', tx, 16, INK.text);
      label(ctx, `speed ${fixed(s.v / 1000, 3)} km/s`, tx, 34, INK.velocity);
      label(ctx, `mass ${fixed(s.mass / 1000, 1)} t of ${LIFT_OFF / 1000} t`, tx, 52, INK.body);
      label(ctx, `thrust ${fixed(thrust / 1000, 0)} kN${gravity ? `, weight ${fixed((s.mass * G_EARTH) / 1000, 0)} kN` : ''}`, tx, 70, INK.force);
      if (gravity) label(ctx, s.h <= 0 && s.t > 0 ? 'still on the pad: thrust is less than weight' : `height ${fixed(s.h / 1000, 1)} km`, tx, 88, INK.dim);

      const data = samples.current;
      const chartTop = 118;
      const each = (height - chartTop) / 3;
      const chart = (
        index: number,
        yLabel: string,
        range: [number, number],
        draw: (plot: ReturnType<typeof makePlot>) => void,
        last = false,
      ) => {
        const plot = makePlot(width, height, [0, end], range, {
          left: 50,
          right: 12,
          top: chartTop + index * each + 8,
          bottom: height - (chartTop + (index + 1) * each) + (last ? 34 : 14),
        });
        drawAxes(ctx, plot, last ? niceTicks(0, end, 4) : [], niceTicks(range[0], range[1], 3), {
          xLabel: last ? 'time (s)' : undefined,
          yLabel,
          fmtY: (v) => sig(v, 3),
        });
        draw(plot);
      };

      const vTop = Math.max(1, (equation / 1000) * 1.12);
      chart(0, 'speed (km/s)', [0, vTop], (plot) => {
        if (Number.isFinite(predicted)) {
          drawCurve(ctx, plot, [[0, predicted / 1000], [end, predicted / 1000]], INK.exact, 1.5, [6, 4]);
          label(ctx, gravity ? 'rocket equation minus g × burn time' : 'rocket equation', plot.left + 6, plot.y(predicted / 1000) + (predicted > 0.8 * equation ? 11 : -10), INK.exact);
        }
        drawCurve(ctx, plot, data.map((d): [number, number] => [d[0], d[1] / 1000]), INK.velocity, 2.2);
      });
      chart(1, 'mass (t)', [0, LIFT_OFF / 1000], (plot) => {
        drawCurve(ctx, plot, [[0, finalMass / 1000], [end, finalMass / 1000]], INK.exact, 1.2, [6, 4]);
        drawCurve(ctx, plot, [[0, LIFT_OFF / 1000], ...data.map((d): [number, number] => [d[0], d[2] / 1000])], INK.body, 2.2);
      });
      // In free space the rocket's momentum never passes v_e m_0 / e, reached at mass ratio e.
      const bound = (params.exhaustSpeed * LIFT_OFF) / Math.E / 1e6;
      const pTop = 1.15 * data.reduce((most, d) => Math.max(most, Math.abs(d[3]) / 1e6, Math.abs(d[4]) / 1e6), bound);
      chart(
        2,
        'momentum (10^6 kg·m/s)',
        [-pTop, pTop],
        (plot) => {
          drawCurve(ctx, plot, data.map((d): [number, number] => [d[0], d[3] / 1e6]), INK.momentum, 2);
          drawCurve(ctx, plot, data.map((d): [number, number] => [d[0], d[4] / 1e6]), LIGHT_MOMENTUM, 2);
          drawCurve(ctx, plot, data.map((d): [number, number] => [d[0], d[5] / 1e6]), INK.conserved, 2.5);
          label(ctx, 'rocket', plot.left + plot.width - 6, plot.top + 9, INK.momentum, 'right');
          label(ctx, stages > 1 ? 'exhaust and dropped stages' : 'exhaust', plot.left + plot.width - 6, plot.top + plot.height - 9, LIGHT_MOMENTUM, 'right');
        },
        true,
      );
    },
    [tick, plan, ve, rate, gravity, end],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[540px] w-full"
          role="img"
          aria-label={`A rocket of 100 tonnes burning ${fuelPercent} tonnes of propellant. Speed ${fixed(s.v / 1000, 3)} kilometres per second; the rocket equation predicts ${fixed(predicted / 1000, 3)}. Charts of speed, mass and momentum against time`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => (finished(s) ? restart() : setRunning((r) => !r))} onStep={() => advance(1 / 20)} onReset={() => restart()} resetLabel="Burn again" slow={slow} onSlow={setSlow} />
          <ToggleButton
            pressed={gravity}
            onPressedChange={(on) => {
              setGravity(on);
              restart({ gravity: on });
            }}
          >
            Launch straight up against gravity
          </ToggleButton>
        </div>
        <OptionGroup
          options={STAGES}
          value={stages}
          onValueChange={(n) => {
            setStages(n);
            restart({ stages: n });
          }}
          aria-label="Number of stages"
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Exhaust speed" value={ve} displayValue={`${fixed(ve, 1)} km/s`} min={2} max={4.5} step={0.1} onValueChange={(v) => { setVe(v); restart({ ve: v }); }} />
          <LabeledSlider label="Propellant, as a share of lift-off mass" value={fuelPercent} displayValue={`${fuelPercent}%`} min={50} max={88} step={1} onValueChange={(v) => { setFuelPercent(v); restart({ fuelPercent: v }); }} />
          <LabeledSlider label="Burn rate at lift-off" value={rate} displayValue={`${fixed(rate, 2)} t/s`} min={0.2} max={2} step={0.05} onValueChange={(v) => { setRate(v); restart({ rate: v }); }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(s.v / 1000, 4)} km/s`} label="speed, simulated" tone="blue" />
          <DemoStat value={`${fixed(predicted / 1000, 4)} km/s`} label={gravity ? `rocket equation, ${fixed(equation / 1000, 3)}, minus gravity loss g × burn time, ${fixed(loss / 1000, 3)}` : 'final speed from the rocket equation'} tone="teal" />
          <DemoStat className="col-span-2" value={`${fixed(thrust0 / 1000, 0)} / ${fixed(weight0 / 1000, 0)} kN`} label="thrust (burn rate × exhaust speed) / weight, at lift-off" tone="rose" alarming={gravity && !lifts} />
          <DemoStat value={Math.abs(total) < 1e-6 * LIFT_OFF * params.exhaustSpeed ? `${fixed(total, 4)}` : sig(total, 3)} label={gravity ? 'total momentum, kg·m/s: gravity is draining it' : 'total momentum of rocket, exhaust and dropped stages, kg·m/s'} tone="emerald" />
          <DemoStat value={`${fixed(payload / 1000, 1)} t`} label={`payload; tanks and engines are ${STRUCTURE * 100}% of each stage`} />
          <DemoStat value={`${fixed(duration, 0)} s`} label="burn time" />
          <DemoStat className={stages === 3 ? 'col-span-2' : undefined} value={stageDv.map((dv) => fixed(dv / 1000, 2)).join(' + ')} label="speed gained by each stage, from the rocket equation (km/s)" tone="teal" />
          <DemoStat value={`${fixed(Math.max(...samples.current.map((d) => d[3]), 0) / 1e6, 1)}`} label="largest momentum the rocket has had (millions of kg·m/s)" tone="fuchsia" />
        </div>
        <DemoCallout>
          {gravity && !lifts ? (
            <>
              The thrust, {fixed(thrust0 / 1000, 0)} kN, is less than the rocket’s weight, {fixed(weight0 / 1000, 0)} kN,
              so it sits on the pad burning propellant until it is light enough to rise. Raise the burn rate or the
              exhaust speed.
            </>
          ) : gravity ? (
            <>
              Every second spent burning costs {fixed(G_EARTH, 2)} m/s to gravity: {fixed(duration, 0)} s of burn loses{' '}
              {fixed(loss / 1000, 2)} km/s out of {fixed(equation / 1000, 2)}. The same propellant burnt faster arrives
              with more speed, which is why launch engines are so large.
            </>
          ) : stages > 1 ? (
            <>
              The same {LIFT_OFF / 1000} t rocket with the same {fixed(payload / 1000, 1)} t payload and the same
              propellant, but it drops each empty tank as soon as it is spent instead of carrying it to the end. The
              final speed is {fixed(equation / 1000, 2)} km/s, where a single stage reaches {fixed(single / 1000, 2)}. Watch the
              mass chart drop straight down at each staging.
            </>
          ) : (
            <>
              The rocket’s momentum (pink) and the exhaust’s (pale) grow in opposite directions and the green total stays
              at zero: in empty space the rocket moves only by throwing part of itself away.{' '}
              {equation > params.exhaustSpeed
                ? 'The exhaust’s momentum turns back upwards late in the burn, once the rocket is moving faster than its exhaust speed and the gas it leaves behind is itself travelling forwards.'
                : 'This rocket never gets faster than its own exhaust speed; give it more propellant and it will.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.velocity}>speed, simulated</Key>
          <Key colour={INK.exact} dashed>
            rocket equation; final mass
          </Key>
          <Key colour={INK.body}>mass of the rocket</Key>
          <Key colour={INK.momentum}>momentum of the rocket</Key>
          <Key colour={LIGHT_MOMENTUM}>momentum of the exhaust and dropped stages</Key>
          <Key colour={INK.conserved}>total momentum</Key>
          <Key colour={INK.force}>thrust and weight</Key>
        </Legend>
        <DemoNote>
          The burn is shown {SPEED_UP} times faster than life. Masses are in tonnes (1 t = 1000 kg). With more than one
          stage, each stage burns in proportion to the mass it has to lift. Idealised: empty space unless gravity is
          switched on, and then a constant 9.81 m/s² straight down with no air, where a real launch tilts over towards
          the horizontal and gravity weakens with height. The total momentum is the raw sum of rocket, exhaust and
          dropped stages, as the stepping left it; the speed approaches the rocket equation as the steps shrink.
        </DemoNote>
      </DemoControls>
    </>
  );
}
