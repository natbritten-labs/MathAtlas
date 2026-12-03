'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { rk4Step } from '@/lib/mechanics/integrators';
import { dampedState, dampingRegime, drivenDerivative, settlingTime } from '@/lib/mechanics/oscillators';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { F0, OMEGA0 } from './DrivenPanel';
import { Key, Legend, SimButtons, block, clamp, drawSpring, line, useRedraw, useStepBudget } from './shared';

/**
 * The same mass and spring with the motor off: pull the mass down, let go
 * and watch it return. The damping slider runs through the three regimes;
 * the live run (RK4) is drawn over the exact curves for light, critical and
 * heavy damping.
 */

const H = 1 / 480;
const DURATION = 8;
const X_MAX = 0.12;
/** Damping as a fraction of critical, γ / 2ω₀. */
const RATIOS = [0.02, 0.05, 0.1, 0.2, 0.35, 0.5, 0.7, 1, 1.5, 2, 3, 5];
const REFERENCES = [
  { ratio: 0.1, name: 'light', colour: INK.dim },
  { ratio: 1, name: 'critical', colour: INK.exact },
  { ratio: 3, name: 'heavy', colour: INK.acceleration },
];

const sceneWidth = (width: number) => Math.min(120, width * 0.28);
const REST_Y = 150;
const PPM = 650;

export function DecayPanel() {
  const [index, setIndex] = useState(2);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const sim = useRef({ y: [-0.1, 0], t: 0, x0: -0.1, lastOutside: 0, path: [[0, -0.1]] as [number, number][] });
  const dragging = useRef(false);
  const sampled = useRef(0);
  const budget = useStepBudget(H);

  const ratio = RATIOS[index];
  const gamma = 2 * OMEGA0 * ratio;
  const regime = dampingRegime(gamma, OMEGA0);

  const pluck = (x0: number) => {
    sim.current = { y: [x0, 0], t: 0, x0, lastOutside: 0, path: [[0, x0]] };
    redraw();
  };

  const step = (steps: number) => {
    const s = sim.current;
    const f = drivenDerivative({ omega0: OMEGA0, gamma, drive: 0 }, 1);
    for (let i = 0; i < steps && s.t < DURATION; i++) {
      s.y = rk4Step(f, s.t, s.y, H);
      s.t += H;
      if (Math.abs(s.y[0]) > 0.01 * Math.abs(s.x0)) s.lastOutside = s.t;
      if (++sampled.current % 4 === 0) s.path.push([s.t, s.y[0]]);
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    if (dragging.current) return;
    step(budget(dt));
    if (sim.current.t >= DURATION) setRunning(false);
  }, running);

  const s = sim.current;
  const done = s.t >= DURATION;
  const settle = settlingTime(gamma, OMEGA0);
  const settleCritical = settlingTime(2 * OMEGA0, OMEGA0);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const sw = sceneWidth(width);
      const cx = sw / 2 + 4;
      const massY = REST_Y - s.y[0] * PPM;
      line(ctx, cx - 26, 14, cx + 26, 14, INK.axis, 3);
      line(ctx, 4, REST_Y, sw, REST_Y, INK.muted, 1, [2, 4]);
      drawSpring(ctx, cx, 14, cx, massY - 14, 10, 8);
      block(ctx, cx - 20, massY - 14, 40, 28, INK.body, INK.bodySoft);
      label(ctx, '1 kg', cx, massY, INK.text, 'center');
      label(ctx, 'rest', 6, REST_Y - 9, INK.dim, 'left');

      const a = Math.abs(s.x0) * 100;
      const plot = makePlot(width, height, [0, DURATION], [-a * 1.1, a * 1.1], { left: sw + 46, right: 10, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 2, 4, 6, 8], [-a, 0, a], {
        xLabel: 'time since release (s)',
        yLabel: '',
        fmtY: (value) => `${fixed(value, 0)} cm`,
      });
      // The band within 1% of rest.
      line(ctx, plot.left, plot.y(0.01 * a), plot.left + plot.width, plot.y(0.01 * a), INK.conserved, 1, [2, 3]);
      line(ctx, plot.left, plot.y(-0.01 * a), plot.left + plot.width, plot.y(-0.01 * a), INK.conserved, 1, [2, 3]);
      for (const reference of REFERENCES) {
        const curve: [number, number][] = [];
        for (let t = 0; t <= DURATION; t += 0.02) curve.push([t, dampedState(s.x0, 0, 2 * OMEGA0 * reference.ratio, OMEGA0, t).x * 100]);
        drawCurve(ctx, plot, curve, reference.colour, 1.25, [5, 4]);
      }
      if (regime === 'underdamped') {
        const envelope: [number, number][] = [];
        for (let t = 0; t <= DURATION; t += 0.05) envelope.push([t, -Math.sign(s.x0) * a * Math.exp((-gamma * t) / 2)]);
        drawCurve(ctx, plot, envelope, INK.muted, 1, [1, 3]);
      }
      drawCurve(ctx, plot, s.path.map(([t, x]) => [t, x * 100]), INK.body, 2.5);
      if (settle < DURATION) {
        line(ctx, plot.x(settle), plot.top, plot.x(settle), plot.top + plot.height, INK.conserved, 1, [4, 4]);
        label(ctx, 'within 1%', plot.x(settle) + 4, plot.top + 10, INK.conserved, 'left');
      }
    },
    [tick, index],
  );

  const pointerX0 = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const sw = sceneWidth(e.currentTarget.clientWidth);
    return { x0: clamp((REST_Y - y) / PPM, -X_MAX, X_MAX), near: x < sw + 20 };
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[300px] w-full touch-none"
          role="img"
          aria-label={`A mass on a spring released ${fixed(Math.abs(s.x0) * 100, 0)} centimetres from rest with damping at ${fixed(ratio, 2)} of critical, and a plot of its return against time over the exact curves for light, critical and heavy damping. Drag the mass up or down and release it.`}
          onPointerDown={(e) => {
            const p = pointerX0(e);
            if (!p.near) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            pluck(p.x0);
          }}
          onPointerMove={(e) => {
            if (dragging.current) pluck(pointerX0(e).x0);
          }}
          onPointerUp={() => {
            if (!dragging.current) return;
            dragging.current = false;
            if (Math.abs(sim.current.x0) < 0.01) pluck(-0.1);
            setRunning(true);
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (done) pluck(s.x0);
            setRunning((value) => done || !value);
          }}
          onStep={() => step(16)}
          onReset={() => {
            pluck(s.x0);
            setRunning(true);
          }}
          resetLabel="Pluck it again"
        />
        <LabeledSlider
          label="Damping (friction)"
          value={index}
          displayValue={`γ = ${fixed(gamma, 2)} s⁻¹: ${fixed(ratio, 2)} × critical`}
          min={0}
          max={RATIOS.length - 1}
          step={1}
          onValueChange={(value) => {
            setIndex(value);
            pluck(s.x0);
            setRunning(true);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={regime === 'underdamped' ? 'underdamped' : regime === 'critical' ? 'critical' : 'overdamped'}
            label={regime === 'underdamped' ? `it rings; Q = ${fixed(1 / (2 * ratio), 1)}` : regime === 'critical' ? 'γ = 2ω_0 exactly' : 'too much friction: it creeps'}
          />
          <DemoStat value={settle > DURATION ? (done ? `over ${DURATION} s` : '…') : done || s.t > s.lastOutside + 0.5 ? `${fixed(s.lastOutside, 3)} s` : '…'} label="time to stay within 1% of rest, measured" tone="orange" />
          <DemoStat value={`${fixed(settle, 3)} s`} label="the same, from the exact solution" tone="teal" />
          <DemoStat value={`${fixed(settleCritical, 3)} s`} label="at critical damping" tone="teal" />
          {regime === 'underdamped' && (
            <>
              <DemoStat value={fixed(1 / (2 * ratio * Math.PI), 1)} label="swings for the amplitude to fall to 1/e ≈ 37%: Q/π" tone="teal" />
              <DemoStat value={`${fixed((Math.sqrt(1 - ratio * ratio) * F0), 3)} Hz`} label={`ringing frequency (undamped: ${fixed(F0, 3)} Hz)`} />
            </>
          )}
        </div>
        <DemoCallout>
          {regime === 'underdamped' ? (
            <>
              Underdamped: the mass overshoots and rings, each swing smaller than the last by the same factor. The
              dotted envelope is e<sup>−γt/2</sup>. Raise the damping until the overshoot just disappears.
            </>
          ) : regime === 'critical' ? (
            <>
              Critically damped: the quickest return that never overshoots. This is how a door closer and a car’s
              suspension are meant to behave: back to rest promptly, without bouncing.
            </>
          ) : (
            <>
              Overdamped: no overshoot, but the friction is now so strong that it holds the mass back, and the return
              takes {fixed(settle / settleCritical, 1)} times as long as at critical damping. More damping is not more
              settled.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>this run</Key>
          <Key colour={INK.dim} dashed>
            light (0.1 × critical)
          </Key>
          <Key colour={INK.exact} dashed>
            critical
          </Key>
          <Key colour={INK.acceleration} dashed>
            heavy (3 × critical)
          </Key>
          <Key colour={INK.conserved} dashed>
            within 1% of rest
          </Key>
        </Legend>
        <DemoNote>
          The same 1 kg mass and 40 N/m spring, with friction proportional to speed. The run is simulated with
          fourth-order Runge–Kutta; the dashed curves are exact solutions. With a 1% target, damping a little below
          critical (about 0.83 of it) gets there slightly sooner by overshooting by less than 1%: critical damping is
          the fastest with no overshoot at all.
        </DemoNote>
      </DemoControls>
    </>
  );
}
