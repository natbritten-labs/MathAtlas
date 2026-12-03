'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type SpringState, springExact, springPeriod, springStep, upwardCrossing } from '@/lib/geometry/waves';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp, useSimulation } from '../shared/ui';

/**
 * A mass bouncing on a spring, its motion computed step by step from
 * Newton's law m·a = −k·x, beside a point going round a circle at the rate
 * ω = √(k/m), whose height (its shadow on the upright line) is exactly
 * x₀ cos ωt. The two move together, and the period measured from the
 * mass's motion matches 2π√(m/k).
 */

/** Largest starting displacement, metres. */
const X_MAX = 0.2;

interface Sim {
  state: SpringState;
  t: number;
  /** Times the mass rose through its rest position. */
  ups: number[];
  /** Recent (t, x) samples for the trace. */
  trace: [number, number][];
}

const fresh = (x0: number): Sim => ({ state: { x: x0, v: 0 }, t: 0, ups: [], trace: [[0, x0]] });

/** Where things go on a w × h canvas, in screen pixels. */
function layout(w: number, h: number) {
  const yRest = h * 0.52;
  const rMax = Math.max(24, Math.min(h * 0.36, (0.6 * w - 80) / 2));
  const springX = 42;
  const cx = 84 + rMax + 8;
  return { yRest, perMetre: rMax / X_MAX, springX, cx, gx0: cx + rMax + 26, gx1: w - 12 };
}

export function SpringPanel() {
  const [mass, setMass] = useState(1);
  const [stiffness, setStiffness] = useState(10);
  const [x0, setX0] = useState(-0.12);
  const [running, setRunning] = useState(false);
  const sim = useRef<Sim>(fresh(-0.12));
  const params = useRef({ mass, stiffness });
  params.current = { mass, stiffness };
  const dragging = useRef(false);

  const restart = (start: number) => {
    sim.current = fresh(start);
    redraw();
  };

  const { tick, advance, redraw } = useSimulation((h) => {
    const s = sim.current;
    const next = springStep(s.state, params.current.mass, params.current.stiffness, h);
    const up = upwardCrossing(s.t, s.state.x, s.t + h, next.x);
    if (up !== null) s.ups.push(up);
    s.state = next;
    s.t += h;
    const last = s.trace[s.trace.length - 1];
    if (s.t - last[0] >= 1 / 90) s.trace.push([s.t, next.x]);
    if (s.trace.length > 4000) s.trace.splice(0, s.trace.length - 3000);
  }, running);

  const T = springPeriod(mass, stiffness) as number;
  const omega = Math.sqrt(stiffness / mass);
  const s = sim.current;
  const exactNow = springExact(x0, mass, stiffness, s.t);
  const measured = s.ups.length >= 2 ? (s.ups[s.ups.length - 1] - s.ups[0]) / (s.ups.length - 1) : null;

  const ref = useCanvas(
    (ctx, w, h) => {
      const g = layout(w, h);
      const yOf = (x: number) => g.yRest - x * g.perMetre;
      const { t, state } = sim.current;
      const yMass = yOf(state.x);
      const ceiling = 14;

      // Rest position, carried across the whole picture: it is also the graph's time axis.
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(g.springX - 30, g.yRest);
      ctx.lineTo(g.gx1, g.yRest);
      ctx.stroke();
      ctx.restore();

      // Ceiling and spring.
      ctx.save();
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(g.springX - 30, ceiling);
      ctx.lineTo(g.springX + 30, ceiling);
      ctx.stroke();
      ctx.lineWidth = 1;
      for (let x = g.springX - 28; x < g.springX + 30; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, ceiling);
        ctx.lineTo(x + 6, ceiling - 6);
        ctx.stroke();
      }
      const top = yMass - 13;
      const coils = 12;
      ctx.strokeStyle = INK.measured;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(g.springX, ceiling);
      ctx.lineTo(g.springX, ceiling + 6);
      const span = top - 6 - (ceiling + 6);
      for (let i = 0; i < coils; i++) ctx.lineTo(g.springX + (i % 2 === 0 ? 10 : -10), ceiling + 6 + (span * (i + 0.5)) / coils);
      ctx.lineTo(g.springX, top - 6);
      ctx.lineTo(g.springX, top);
      ctx.stroke();
      ctx.restore();

      // The mass.
      ctx.save();
      ctx.fillStyle = INK.handle;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.fillRect(g.springX - 18, yMass - 13, 36, 26);
      ctx.strokeRect(g.springX - 18, yMass - 13, 36, 26);
      ctx.restore();
      label(ctx, 'm', g.springX, yMass, '#0a0a1a', 'center');

      // The circle and its point, going round at ω, so its height is x₀ cos ωt.
      const R = Math.abs(x0) * g.perMetre;
      const phi = omega * t + (x0 >= 0 ? Math.PI / 2 : -Math.PI / 2);
      const px = g.cx + R * Math.cos(phi);
      const py = g.yRest - R * Math.sin(phi);
      ctx.save();
      ctx.strokeStyle = INK.exact;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(g.cx, g.yRest, R, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(g.cx, g.yRest);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.restore();

      // Graph: time across, displacement up, on the same scale as the mass.
      const W = 3 * T;
      const lo = Math.max(0, t - 0.75 * W);
      const gx = (time: number) => g.gx0 + ((time - lo) / W) * (g.gx1 - g.gx0);
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(g.gx0, yOf(X_MAX) - 4);
      ctx.lineTo(g.gx0, yOf(-X_MAX) + 4);
      ctx.stroke();
      const tickStep = T * 3 > 12 ? 5 : T * 3 > 5 ? 2 : T * 3 > 2 ? 1 : 0.5;
      for (let k = Math.ceil(lo / tickStep) * tickStep; k <= lo + W + 1e-9; k += tickStep) {
        const x = gx(k);
        if (x - g.gx0 < 14 && k !== 0) continue;
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(x, yOf(X_MAX));
        ctx.lineTo(x, yOf(-X_MAX));
        ctx.stroke();
        label(ctx, `${fixed(k, tickStep < 1 ? 1 : 0)} s`, x, yOf(-X_MAX) + 14, INK.dim, 'center');
      }
      label(ctx, '+20 cm', g.gx0 - 4, yOf(X_MAX), INK.muted, 'right');
      label(ctx, '−20 cm', g.gx0 - 4, yOf(-X_MAX), INK.muted, 'right');
      // The circle's shadow, exact, over the whole window.
      ctx.strokeStyle = INK.exact;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 300; i++) {
        const time = lo + (W * i) / 300;
        const y = yOf(springExact(x0, mass, stiffness, time));
        if (i === 0) ctx.moveTo(gx(time), y);
        else ctx.lineTo(gx(time), y);
      }
      ctx.stroke();
      // The mass's computed motion so far.
      ctx.setLineDash([]);
      ctx.strokeStyle = INK.measured;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let pen = false;
      for (const [time, x] of sim.current.trace) {
        if (time < lo) continue;
        if (pen) ctx.lineTo(gx(time), yOf(x));
        else ctx.moveTo(gx(time), yOf(x));
        pen = true;
      }
      ctx.stroke();
      ctx.restore();

      // Carry the heights across: the mass, the circle's point and the graph line up.
      ctx.save();
      ctx.strokeStyle = INK.exact;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(g.springX + 20, yMass);
      ctx.lineTo(gx(t), py);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = INK.exact;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = INK.measured;
      ctx.beginPath();
      ctx.arc(gx(t), yMass, 4, 0, 2 * Math.PI);
      ctx.fill();
      if (!running && t === 0) label(ctx, 'drag the mass, then let go', g.springX - 20, h - 12, INK.muted, 'left');
    },
    [tick, mass, stiffness, x0, running],
  );

  const grab = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const g = layout(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const yMass = g.yRest - sim.current.state.x * g.perMetre;
    const reach = e.pointerType === 'mouse' ? 6 : 18;
    if (Math.abs(px - g.springX) > 18 + reach || Math.abs(py - yMass) > 13 + reach) return;
    dragging.current = true;
    setRunning(false);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  };
  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging.current) return;
    const [, py] = pointerPos(e);
    const g = layout(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    let x = clamp((g.yRest - py) / g.perMetre, -X_MAX, X_MAX);
    if (Math.abs(x) < 0.01) x = x < 0 ? -0.01 : 0.01;
    x = Math.round(x * 100) / 100;
    setX0(x);
    restart(x);
  };
  const release = () => {
    if (!dragging.current) return;
    dragging.current = false;
    setRunning(true);
  };

  const change = (setter: (v: number) => void) => (v: number) => {
    setter(v);
    restart(x0);
  };

  const diff = measured === null ? null : ((measured - T) / T) * 100;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          tabIndex={0}
          onPointerDown={grab}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowUp' ? 0.01 : e.key === 'ArrowDown' ? -0.01 : 0;
            if (!d) return;
            e.preventDefault();
            let x = clamp(Math.round((x0 + d) * 100) / 100, -X_MAX, X_MAX);
            if (Math.abs(x) < 0.01) x = d > 0 ? 0.01 : -0.01;
            setRunning(false);
            setX0(x);
            restart(x);
          }}
          className="h-[300px] w-full touch-none sm:h-[340px]"
          aria-label={`A mass of ${fixed(mass, 1)} kg on a spring of stiffness ${fixed(stiffness, 0)} newtons per metre, released ${fixed(Math.abs(x0) * 100, 0)} cm ${x0 < 0 ? 'below' : 'above'} its rest position, beside a point going round a circle whose height matches it, and a graph of displacement against time. Drag the mass up or down to set where it starts, or focus the picture and use the up and down arrow keys, then press Play.`}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => advance(T / 8)}
          onReset={() => {
            setRunning(false);
            restart(x0);
          }}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Mass m" value={mass} min={0.2} max={4} step={0.1} displayValue={`${fixed(mass, 1)} kg`} onValueChange={change(setMass)} />
          <LabeledSlider label="Spring stiffness k" value={stiffness} min={2} max={50} step={1} displayValue={`${fixed(stiffness, 0)} N/m`} onValueChange={change(setStiffness)} />
          <LabeledSlider
            label="Released from"
            value={Math.round(x0 * 100)}
            min={-20}
            max={20}
            step={1}
            displayValue={`${fixed(Math.abs(x0) * 100, 0)} cm ${x0 < 0 ? 'below' : 'above'} rest`}
            onValueChange={(v) => {
              const x = (v === 0 ? 1 : v) / 100;
              setRunning(false);
              setX0(x);
              restart(x);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat label="period 2π√(m/k)" value={`${fixed(T, 3)} s`} tone="teal" />
          <DemoStat label={`measured from the motion (${Math.max(0, s.ups.length - 1)} swings)`} value={measured === null ? '—' : `${fixed(measured, 3)} s`} />
          <DemoStat label="difference" value={diff === null ? '—' : `${fixed(diff, 3)}%`} />
          <DemoStat label="mass, computed" value={`${fixed(s.state.x * 100, 2)} cm`} />
          <DemoStat label="circle’s shadow, x₀ cos ωt" value={`${fixed(exactNow * 100, 2)} cm`} tone="teal" />
        </div>
        <DemoCallout>
          {measured === null
            ? `Press Play. After two rises through the rest position the period can be measured from the motion; the formula says ${fixed(T, 3)} s.`
            : `Measured over ${s.ups.length - 1} swing${s.ups.length === 2 ? '' : 's'}: ${fixed(measured, 3)} s, against 2π√(m/k) = ${fixed(T, 3)} s.`}{' '}
          A heavier mass swings more slowly and a stiffer spring faster, but how far you pull it makes no difference to the period.
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>the mass: drag it</Key>
          <Key colour={INK.measured}>its motion, computed step by step</Key>
          <Key colour={INK.exact} dashed>
            the circle’s shadow, x₀ cos ωt, exact
          </Key>
        </Legend>
        <DemoNote>
          An idealised spring with no friction: the force pulling the mass back is proportional to its displacement, F = −kx.
          The mass’s motion is computed by applying Newton’s law in steps of 1/240 s; the point on the circle simply turns at
          ω = √(k/m) radians per second, and its height is exact. Displacement is measured from the rest position (gravity only
          moves where that is). The period is timed between rises through the rest position.
        </DemoNote>
      </DemoControls>
    </>
  );
}
