'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { circleEnergy, circleEnergySplit, circleIntegral, circleShape, type CircleShapeKind } from '@/lib/hodge/harmonic';
import { ActionButton, DemoCallout, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, mixColour, sci } from './surfaces';
import { tickLabel, ticks } from './drawing';

/**
 * The one-dimensional picture: on a circle, ω = (c + A f′(θ)) dθ. The integral round the circle is 2πc
 * whatever f is, while the energy ∫ ω² dθ = 2πc² + A² ∫ f′² dθ is least, exactly 2πc², when A = 0:
 * the constant flow c dθ is the harmonic one. Drag along the parabola to change A.
 */

const A_MAX = 2;
const C_MAX = 2;
const ARROWS = 40;

export function CircleEnergy() {
  const [c, setC] = useState(1);
  const [amplitude, setAmplitude] = useState(1);
  const [kind, setKind] = useState<CircleShapeKind>('one-bump');
  const [seed, setSeed] = useState(1);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const shape = useMemo(() => circleShape(kind, seed), [kind, seed]);
  const maxSlope = useMemo(() => {
    let m = 0;
    for (let i = 0; i < 720; i++) m = Math.max(m, Math.abs(shape.df((2 * Math.PI * i) / 720)));
    return m;
  }, [shape]);
  const total = circleIntegral(c, amplitude, shape);
  const direct = circleEnergy(c, amplitude, shape);
  const split = circleEnergySplit(c, amplitude, shape);
  const floor = split.winding;
  /** ∫ f′² for the shape at amplitude 1, so the parabola is floor + A² · slopeEnergy */
  const slopeEnergy = useMemo(() => circleEnergySplit(0, 1, shape).gradient, [shape]);
  const curve = useMemo(
    () => Array.from({ length: 81 }, (_, i) => {
      const a = -A_MAX + (2 * A_MAX * i) / 80;
      return [a, circleEnergy(c, a, shape)] as [number, number];
    }),
    [c, shape],
  );
  const share = direct > 0 ? split.gradient / direct : 0;
  const flowColour = mixColour(INK.harmonic, INK.exact, Math.sqrt(share));

  const circleRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 4;
      const R = Math.max(40, Math.min(width, height) / 2 - 46);
      // The circle, shaded by the potential A·f: sky where it is high, dark where it is low.
      const N = 180;
      for (let i = 0; i < N; i++) {
        const t0 = (2 * Math.PI * i) / N;
        const t1 = (2 * Math.PI * (i + 1)) / N;
        const v = amplitude * shape.f((t0 + t1) / 2);
        const u = Math.max(-1, Math.min(1, v / A_MAX));
        ctx.strokeStyle = u >= 0 ? mixColour('#475569', INK.exact, u) : mixColour('#475569', '#0b1220', -u);
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(cx, cy, R, -t0, -t1, true);
        ctx.stroke();
      }
      // The harmonic part c dθ, as small arrows inside.
      const unit = Math.min(26, R / (C_MAX + A_MAX * Math.max(1, maxSlope)) * 1.6);
      for (let i = 0; i < 24; i++) {
        const t = (2 * Math.PI * i) / 24;
        const r = R - 22;
        const x = cx + r * Math.cos(t);
        const y = cy - r * Math.sin(t);
        const len = Math.max(-18, Math.min(18, 0.6 * unit * c));
        arrow(ctx, x - (-Math.sin(t) * len) / 2, y - (-Math.cos(t) * len) / 2, -Math.sin(t) * len, -Math.cos(t) * len, INK.harmonic, 1.5);
      }
      // The whole flow ω, tangent to the circle, outside it.
      for (let i = 0; i < ARROWS; i++) {
        const t = (2 * Math.PI * i) / ARROWS;
        const value = c + amplitude * shape.df(t);
        const len = Math.max(-44, Math.min(44, unit * value));
        const r = R + 14;
        const x = cx + r * Math.cos(t);
        const y = cy - r * Math.sin(t);
        arrow(ctx, x - (-Math.sin(t) * len) / 2, y - (-Math.cos(t) * len) / 2, -Math.sin(t) * len, -Math.cos(t) * len, flowColour, 2);
      }
      label(ctx, 'θ = 0', cx + R + 30, cy + 4, INK.dim, 'left');
      label(ctx, 'ω = (c + A f′) dθ', 10, 18, flowColour, 'left');
      label(ctx, 'c dθ inside', 10, 36, INK.harmonic, 'left');
    },
    [c, amplitude, shape, maxSlope, flowColour],
  );

  const graphRef = useCanvas(
    (ctx, width, height) => {
      const yMax = Math.max(1, (C_MAX + A_MAX * maxSlope) * 1.05);
      const plot = makePlot(width, height, [0, 2 * Math.PI], [-yMax, yMax], { left: 40, right: 12, top: 12, bottom: 32 });
      const xt = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, 2 * Math.PI];
      const names = ['0', 'π/2', 'π', '3π/2', '2π'];
      drawAxes(ctx, plot, xt, ticks(-yMax, yMax, 4), { fmtX: (v) => names[xt.indexOf(v)] ?? '', fmtY: tickLabel });
      const thetas = Array.from({ length: 241 }, (_, i) => (2 * Math.PI * i) / 240);
      // Shade the area under ω: its net amount is the integral 2πc.
      ctx.save();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
      ctx.beginPath();
      ctx.moveTo(plot.x(0), plot.y(0));
      for (const t of thetas) ctx.lineTo(plot.x(t), plot.y(Math.max(-yMax, Math.min(yMax, c + amplitude * shape.df(t)))));
      ctx.lineTo(plot.x(2 * Math.PI), plot.y(0));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawCurve(ctx, plot, thetas.map((t) => [t, amplitude * shape.f(t)]), INK.exact, 1.5, [5, 4]);
      drawCurve(ctx, plot, [[0, c], [2 * Math.PI, c]], INK.harmonic, 1.5, [6, 4]);
      drawCurve(ctx, plot, thetas.map((t) => [t, c + amplitude * shape.df(t)]), flowColour, 2);
      label(ctx, 'c + A f′(θ)', plot.left + 6, plot.top + 10, flowColour, 'left');
      label(ctx, 'A f(θ)', plot.left + plot.width - 6, plot.top + 10, INK.exact, 'right');
    },
    [c, amplitude, shape, maxSlope, flowColour],
  );

  const yTop = useMemo(() => Math.max(1, 2 * Math.PI * C_MAX * C_MAX + A_MAX * A_MAX * slopeEnergy) * 1.05, [slopeEnergy]);
  const plotFor = (width: number, height: number) => makePlot(width, height, [-A_MAX, A_MAX], [0, yTop], { left: 46, right: 14, top: 14, bottom: 36 });
  const parabolaRef = useCanvas(
    (ctx, width, height) => {
      const plot = plotFor(width, height);
      drawAxes(ctx, plot, ticks(-A_MAX, A_MAX, 4), ticks(0, yTop, 4), { xLabel: 'amplitude A of f', fmtX: tickLabel, fmtY: tickLabel });
      drawCurve(ctx, plot, [[-A_MAX, floor], [A_MAX, floor]], INK.harmonic, 1.5, [6, 4]);
      label(ctx, `2πc² = ${fmt(floor, 3)}`, plot.left + plot.width - 4, plot.y(floor) - 8, INK.harmonic, 'right');
      drawCurve(ctx, plot, curve, INK.accent, 2);
      disc(ctx, plot.x(0), plot.y(floor), 4, INK.harmonic);
      const px = plot.x(amplitude);
      const py = plot.y(direct);
      disc(ctx, px, py, 8, '#ffffff');
      disc(ctx, px, py, 6, INK.handle);
      label(ctx, 'energy ∫ ω² dθ', plot.left + 8, plot.top + 10, INK.accent, 'left');
    },
    [curve, floor, amplitude, direct, yTop],
  );

  const dragging = useRef(false);
  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x] = pointerPos(e);
    const el = e.currentTarget;
    const plot = plotFor(el.clientWidth, el.clientHeight);
    const a = Math.max(-A_MAX, Math.min(A_MAX, plot.xInv(x)));
    setAmplitude(Math.round(a * 100) / 100);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <canvas
          ref={circleRef}
          className="h-[300px] w-full rounded-lg"
          aria-label="A circle with the flow drawn as arrows along it, and the constant harmonic part drawn inside; the circle is shaded by the function f."
        />
        <canvas
          ref={parabolaRef}
          className="h-[300px] w-full cursor-pointer touch-none rounded-lg"
          aria-label="Energy against the amplitude of f: a parabola whose lowest point, at amplitude 0, is 2π c squared. Drag along it to change the amplitude."
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) setFromPointer(e);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
      </div>
      <canvas ref={graphRef} className="h-[190px] w-full rounded-lg" aria-label="Graph over one turn of the circle of the flow c plus A f prime, the constant c, and the function A f." />
      <OptionGroup
        options={[
          { value: 'one-bump' as CircleShapeKind, label: 'f: one bump' },
          { value: 'two-bumps' as CircleShapeKind, label: 'f: two bumps' },
          { value: 'wiggle' as CircleShapeKind, label: 'f: a random wiggle' },
        ]}
        value={kind}
        onValueChange={setKind}
        aria-label="The shape of f"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <LabeledSlider label="Winding part c" value={c} min={-C_MAX} max={C_MAX} step={0.05} displayValue={fmt(c, 2)} onValueChange={setC} tone="emerald" />
        <LabeledSlider label="Amplitude A of f" value={amplitude} min={-A_MAX} max={A_MAX} step={0.01} displayValue={fmt(amplitude, 2)} onValueChange={setAmplitude} tone="blue" />
      </div>
      <div className="flex flex-wrap gap-2">
        <ActionButton onClick={() => setAmplitude(0)} primary={amplitude !== 0}>
          Flatten f (A = 0)
        </ActionButton>
        {kind === 'wiggle' && <ActionButton onClick={() => setSeed((s) => s + 1)}>New wiggle</ActionButton>}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={fmt(total, 6)} label="∮ ω, computed (2πc whatever f is)" tone="emerald" />
        <DemoStat value={fmt(direct, 6)} label="energy ∫ ω² dθ, computed from ω" tone="cyan" />
        <DemoStat value={fmt(split.total, 6)} label="2πc² + ∫ (A f′)² dθ, computed separately" />
        <DemoStat value={fmt(floor, 6)} label="the least energy, 2πc², at A = 0" tone="emerald" />
      </div>
      <DemoCallout>
        {amplitude === 0 ? (
          <>
            With f flat the flow is the constant c dθ, the harmonic flow on the circle, and its energy is the least possible for this
            integral: 2πc² = {fmt(floor, 4)}.
          </>
        ) : c === 0 ? (
          <>
            With c = 0 the flow is a pure gradient: its integral is 0 and the only flow with that integral and least energy is no flow at
            all. Every bit of its energy, {fmt(direct, 4)}, is wasted.
          </>
        ) : (
          <>
            The integral is still 2πc = {fmt(2 * Math.PI * c, 4)}, but the energy is {fmt(direct, 4)}, of which {fmt(100 * share, 1)}% is
            spent on the gradient A f′ dθ. The two parts add with no cross term
            {mounted ? <> (the routes differ by {sci(Math.abs(direct - split.total))})</> : null}, so flattening f is the only way down.
          </>
        )}
      </DemoCallout>
      <Legend>
        <Key colour={INK.accent}>energy</Key>
        <Key colour={INK.harmonic} dashed>
          c, and the least energy 2πc²
        </Key>
        <Key colour={INK.exact} dashed>
          the function A f (the circle is shaded by it)
        </Key>
        <Key colour={INK.handle}>drag along the parabola</Key>
      </Legend>
      <DemoNote>
        Arrows show ω along the circle, anticlockwise for positive values, at one fixed scale. Integrals use the trapezoid rule with 512
        points, which for smooth periodic functions is accurate to rounding. The cross term 2cA ∫ f′ dθ = 2cA (f(2π) − f(0)) is zero
        because f returns to its start.
      </DemoNote>
    </div>
  );
}
