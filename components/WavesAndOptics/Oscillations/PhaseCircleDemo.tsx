'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { amplitudePhase, harmonic, rk4, type State } from '@/lib/waves/oscillators';
import { CanvasBox, INK, Key, Legend, PlayButtons, clamp, cssPoint, disc, fmt, label, line, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A mass on a spring obeying Hooke's law, F = −kx, stepped with RK4. Beside it, its state as a
 * point (x, v/ω) in phase space, which goes round a circle at a steady rate: simple harmonic
 * motion is uniform circular motion seen edge on.
 */

const H = 1 / 600;
const XMAX = 1.2;

export function PhaseCircleDemo() {
  const [k, setK] = useState(4);
  const [m, setM] = useState(1);
  const [running, setRunning] = useState(true);
  const [showExact, setShowExact] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const sim = useRef({ s: [0.8, 0] as State, t: 0, x0: 0.8, v0: 0, lastCross: NaN, period: NaN });
  const trail = useRef<[number, number][]>([]);
  const carry = useRef(0);
  const dragging = useRef(false);

  const omega = Math.sqrt(k / m);

  const restart = (x0: number, v0 = 0) => {
    sim.current = { s: [x0, v0], t: 0, x0, v0, lastCross: NaN, period: NaN };
    trail.current = [];
    redraw();
  };

  /** Where to let go after k or m changes: the same width of swing, not wherever the mass is now. */
  const releaseAgain = () => {
    const { x0, v0 } = sim.current;
    const a = Math.hypot(x0, v0 / omega);
    return a > 0.1 ? Math.min(a, XMAX) : 0.8;
  };

  useSimLoop(
    (dt) => {
      if (dragging.current) return;
      carry.current += dt;
      const s = sim.current;
      while (carry.current >= H) {
        carry.current -= H;
        const before = s.s[0];
        s.s = rk4((x) => -(k / m) * x, s.s, s.t, H);
        s.t += H;
        // Time each upward crossing of x = 0 to measure the period.
        if (before < 0 && s.s[0] >= 0) {
          const tc = s.t - (H * s.s[0]) / (s.s[0] - before);
          if (Number.isFinite(s.lastCross)) s.period = tc - s.lastCross;
          s.lastCross = tc;
        }
      }
      trail.current.push([s.t, s.s[0]]);
      if (trail.current.length > 360) trail.current.shift();
      redraw();
    },
    running,
    box,
  );

  const s = sim.current;
  const [x, v] = s.s;
  const exact = harmonic(s.x0, s.v0, omega, s.t);
  const { amplitude } = amplitudePhase(x, v, omega);
  const error = Math.abs(x - exact[0]);

  const layout = (width: number) => {
    const wide = width >= 560;
    const scene = wide ? { x: 0, y: 0, w: width * 0.55, h: 300 } : { x: 0, y: 0, w: width, h: 215 };
    const phase = wide ? { x: width * 0.55, y: 0, w: width * 0.45, h: 300 } : { x: 0, y: 215, w: width, h: 185 };
    return { scene, phase };
  };

  const ref = useCanvas(
    (ctx, width) => {
      const { scene, phase } = layout(width);
      // The spring scene: wall on the left, mass sliding on a track, x axis below.
      const cx = scene.x + scene.w * 0.58;
      const pxPerUnit = (scene.w * 0.36) / XMAX;
      const ty = scene.y + 70;
      const mx = cx + x * pxPerUnit;
      line(ctx, scene.x + 12, ty - 30, scene.x + 12, ty + 30, INK.matter, 3);
      line(ctx, scene.x + 12, ty + 26, scene.x + scene.w - 10, ty + 26, INK.matter, 1);
      const coils = 14;
      const pts: [number, number][] = [[scene.x + 12, ty]];
      const start = scene.x + 22;
      const end = mx - 20;
      for (let i = 0; i <= coils; i++) pts.push([start + ((end - start) * i) / coils, ty + (i === 0 || i === coils ? 0 : i % 2 ? -10 : 10)]);
      pts.push([mx - 18, ty]);
      polyline(ctx, pts, INK.dim, 1.5);
      ctx.fillStyle = INK.wave;
      ctx.fillRect(mx - 18, ty - 18, 36, 36);
      line(ctx, cx, ty - 34, cx, ty + 34, INK.muted, 1, [3, 4]);
      label(ctx, 'rest', cx, ty - 40, INK.dim, 'center');
      label(ctx, `x = ${fmt(x, 2)}`, mx, ty + 44, INK.wave, 'center');
      // The trace of x against time below the scene.
      const top = ty + 60;
      const bottom = scene.y + scene.h - 10;
      if (bottom - top > 30) {
        const mid = (top + bottom) / 2;
        const half = (bottom - top) / 2 - 4;
        line(ctx, scene.x + 10, mid, scene.x + scene.w - 10, mid, INK.grid);
        const tr = trail.current;
        const t1 = tr.length ? tr[tr.length - 1][0] : 0;
        const span = 6;
        const toX = (t: number) => cx + ((t - t1) / span) * (cx - scene.x - 10);
        polyline(ctx, tr.map(([t, xx]) => [toX(t), mid - (xx / XMAX) * half] as [number, number]), INK.wave, 1.5);
        label(ctx, 'x against time ←', scene.x + 14, top + 6, INK.dim);
      }
      // Phase space: x across, v/ω up. The state goes round a circle.
      const pcx = phase.x + phase.w / 2;
      const pcy = phase.y + phase.h / 2;
      const R = Math.min(phase.w, phase.h) / 2 - 22;
      const scale = R / XMAX;
      line(ctx, pcx - R - 6, pcy, pcx + R + 6, pcy, INK.axis);
      line(ctx, pcx, pcy - R - 6, pcx, pcy + R + 6, INK.axis);
      label(ctx, 'x', pcx + R + 8, pcy - 8, INK.dim);
      label(ctx, 'v/ω', pcx + 6, pcy - R - 4, INK.dim);
      if (showExact) {
        ctx.save();
        ctx.strokeStyle = INK.exact;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pcx, pcy, Math.hypot(s.x0, s.v0 / omega) * scale, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      const px = pcx + x * scale;
      const py = pcy - (v / omega) * scale;
      line(ctx, pcx, pcy, px, py, INK.waveSoft, 2);
      line(ctx, px, py, px, pcy, INK.wave, 1, [2, 3]);
      disc(ctx, px, py, 6, INK.wave);
      disc(ctx, px, pcy, 3, INK.measured);
    },
    [tick, showExact, k, m],
  );

  const drag = useSinglePointerDrag<boolean>({
    onStart: (e) => {
      const [px, py] = cssPoint(e);
      const { scene } = layout(e.currentTarget.clientWidth);
      const cx = scene.x + scene.w * 0.58;
      const pxPerUnit = (scene.w * 0.36) / XMAX;
      const mx = cx + sim.current.s[0] * pxPerUnit;
      if (Math.abs(px - mx) > 36 || Math.abs(py - (scene.y + 70)) > 40) return null;
      dragging.current = true;
      return true;
    },
    onMove: (e) => {
      const [px] = cssPoint(e);
      const { scene } = layout(e.currentTarget.clientWidth);
      const cx = scene.x + scene.w * 0.58;
      const pxPerUnit = (scene.w * 0.36) / XMAX;
      restart(clamp((px - cx) / pxPerUnit, -XMAX, XMAX));
    },
    onEnd: () => {
      dragging.current = false;
      setRunning(true);
    },
    onCancel: () => {
      dragging.current = false;
    },
  });

  const formula = 2 * Math.PI * Math.sqrt(m / k);

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas
            ref={ref}
            {...drag}
            className="h-[400px] w-full cursor-grab touch-pinch-zoom sm:h-[300px]"
            role="img"
            aria-label={`A mass on a spring at x = ${fmt(x, 2)}, and its state going round a circle of radius ${fmt(amplitude, 2)} in phase space. Drag the mass to pull it aside.`}
          />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={() => restart(0.8)}>
          <ToggleButton pressed={showExact} onPressedChange={setShowExact}>
            Exact circle
          </ToggleButton>
        </PlayButtons>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Pull to</span>
          {[0.2, 0.5, 1.1].map((a) => (
            <ActionButton key={a} onClick={() => restart(a)}>
              x = {a}
            </ActionButton>
          ))}
          <ActionButton onClick={() => restart(0, 0.8 * omega)}>kick from rest</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Spring stiffness k" value={k} displayValue={`${fmt(k, 1)} N/m`} min={1} max={16} step={0.5} onValueChange={(value) => { setK(value); restart(releaseAgain()); }} />
          <LabeledSlider label="Mass m" value={m} displayValue={`${fmt(m, 2)} kg`} min={0.25} max={4} step={0.25} onValueChange={(value) => { setM(value); restart(releaseAgain()); }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(s.period) ? `${fmt(s.period, 3)} s` : '–'} label="period, timed" tone="amber" />
          <DemoStat value={`${fmt(formula, 3)} s`} label="2π√(m/k)" tone="teal" />
          <DemoStat value={fmt(amplitude, 3)} label="amplitude: radius of the circle" />
          <DemoStat value={error < 1e-9 ? '< 10⁻⁹' : error.toExponential(1)} label="RK4 minus the exact solution" tone="emerald" />
        </div>
        <DemoCallout>
          {Number.isFinite(s.period) ? (
            <>
              Timed: {fmt(s.period, 3)} s, against 2π√(m/k) = {fmt(formula, 3)} s. Pull the mass further and time it again: the circle grows, but it is still covered
              at the same angular speed ω = √(k/m) = {fmt(omega, 2)} rad/s, so the period does not change.
            </>
          ) : (
            <>The stopwatch starts when the mass first crosses the middle going right. Drag the mass to any position and let go.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>the mass and its state</Key>
          <Key colour={INK.exact} dashed>
            exact solution
          </Key>
          <Key colour={INK.measured} dot>
            the shadow of the state on the x axis
          </Key>
        </Legend>
        <DemoNote>
          Stepped with the classical fourth-order Runge–Kutta method, 600 steps a second, and compared at every frame with the exact solution x = x<sub>0</sub> cos ωt + (v<sub>0</sub>/ω) sin ωt.
          No friction. The phase plane is drawn with v/ω up the side so that the path is a circle rather than an ellipse.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
