'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import { getEntry } from '@/lib/bsd/catalogue';
import { agreeingDigits, periodAgmInputs, quarterPeriodIntegral } from '@/lib/bsd/local';
import { agm, agmSteps, realPeriodByIntegration } from '@/lib/bsd/period';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fixed, num, useAfterMount } from './shared';

/**
 * Gauss's arithmetic–geometric mean, animated. Two numbers a and b (dragged on a number line, or
 * taken from a curve's roots) are replaced step by step by their arithmetic and geometric means;
 * each row of the ladder is one step, and the table colours the digits the two already share,
 * which roughly double every step. Beside it, the same period computed the slow way, by numerical
 * integration, with its cost.
 */

type Mode = 'free' | '37a1' | '11a1' | '5077a1' | '571a1';
const MODES: { value: Mode; label: string }[] = [
  { value: 'free', label: 'Choose a and b' },
  { value: '37a1', label: '37a1 (two pieces)' },
  { value: '11a1', label: '11a1 (one piece)' },
  { value: '5077a1', label: '5077a1' },
  { value: '571a1', label: '571a1' },
];

const STEPS = 6;
const LADDER_GAP = 1;
const FREE_MAX = 10;
const INTEGRATION_STEPS = 20000;

export function GausssMean() {
  const [mode, setMode] = useState<Mode>('free');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Where a and b come from" options={MODES} value={mode} onValueChange={setMode} />
      </DemoControls>
      <MeanPanel key={mode} mode={mode} />
    </DemoFrame>
  );
}

function MeanPanel({ mode }: { mode: Mode }) {
  const entry = mode === 'free' ? null : getEntry(mode);
  const inputs = useMemo(() => (entry ? periodAgmInputs(entry.curve) : null), [entry]);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);

  const top = inputs ? Math.max(inputs.a, inputs.b) * 1.15 : FREE_MAX;
  const initial = inputs ? { A: vec(inputs.a, 0), B: vec(inputs.b, 0) } : { A: vec(1, 0), B: vec(8, 0) };

  useAnimationLoop((dt) => {
    const next = clock + dt;
    if (next >= 0.75) {
      setClock(0);
      const k = Math.min(STEPS, shown + 1);
      setShown(k);
      if (k >= STEPS) setRunning(false);
    } else setClock(next);
  }, running);

  const board = useBoard<'A' | 'B'>({
    view: { xMin: -0.04 * top, xMax: top * 1.02, yMin: -(STEPS + 0.6) * LADDER_GAP * (top / FREE_MAX), yMax: 0.9 * (top / FREE_MAX) },
    initial,
    draggable: () => mode === 'free',
    constrain: (_id, p) => ({ x: Math.max(0.05, Math.min(FREE_MAX, Math.round(p.x * 100) / 100)), y: 0 }),
    deps: [shown, mode],
    draw: (b, pts) => drawLadder(b, pts.A.x, pts.B.x, shown, top, mode === 'free'),
  });

  const a = board.points.A.x;
  const b = board.points.B.x;
  const steps = useMemo(() => agmSteps(a, b, STEPS), [a, b]);
  const mean = useMemo(() => agm(a, b), [a, b]);
  const stepsTo15 = steps.findIndex(([x, y]) => agreeingDigits(x, y) >= 15);

  return (
    <>
      <div className="space-y-3 p-4">
        <canvas
          ref={board.ref}
          {...board.bind}
          className={`h-[300px] w-full rounded-lg sm:h-[340px] ${mode === 'free' ? 'touch-none' : ''}`}
          aria-label="A number line with the two numbers a and b, and below it one row per step of the arithmetic–geometric mean, the two numbers closing in on each other."
        />
        <StepTable steps={steps} shown={shown} />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (shown >= STEPS) setShown(0);
            setRunning((r) => !r);
          }}
          onStep={() => setShown((k) => Math.min(STEPS, k + 1))}
          onReset={() => {
            setRunning(false);
            setShown(0);
            setClock(0);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(a, 2)} label="a, the first number" tone="orange" />
          <DemoStat value={fixed(b, 2)} label="b, the second number" />
          <DemoStat value={stepsTo15 >= 0 ? stepsTo15 : `> ${STEPS}`} label="steps to agree in 15 digits" />
          <DemoStat value={fixed(mean, 12)} label="AGM(a, b)" tone="orange" />
        </div>
        {entry && inputs ? (
          <TwoRoutes label={entry.label} numerator={inputs.numerator} mean={mean} components={inputs.components} reference={entry.ref?.realPeriod} />
        ) : (
          <EllipticIntegral a={a} b={b} mean={mean} />
        )}
        <Legend>
          <Key colour={INK.period}>a, then the arithmetic means (a + b)/2</Key>
          <Key colour={INK.measured}>b, then the geometric means √(ab)</Key>
          <Key colour={INK.accent}>the common limit, AGM(a, b)</Key>
        </Legend>
        <DemoNote>
          {mode === 'free'
            ? 'Drag a and b along the number line (or focus the picture and use the arrow keys). In the table, coloured digits are those the two numbers already share; they roughly double each step.'
            : 'Here a and b come from the real roots of 4x³ + b₂x² + 2b₄x + b₆, the cubic whose square root is 2y + a₁x + a₃, exactly as the module’s period library computes them.'}
        </DemoNote>
      </DemoControls>
    </>
  );
}

function drawLadder(b: Board, a0: number, b0: number, shown: number, top: number, free: boolean) {
  const unit = top / FREE_MAX;
  const gap = LADDER_GAP * unit;
  const steps = agmSteps(a0, b0, STEPS);
  const limit = agm(a0, b0);
  // The number line with ticks.
  b.segment(vec(0, 0), vec(top, 0), { colour: INK.axis, width: 1.2 });
  const tickStep = top > 20 ? 5 : top > 5 ? 1 : top > 1 ? 0.25 : 0.05;
  for (let t = 0; t <= top + 1e-9; t += tickStep) {
    b.segment(vec(t, -0.08 * unit), vec(t, 0.08 * unit), { colour: INK.axis, width: 1 });
    const major = top / tickStep <= 12 || Math.abs(t / (tickStep * 5) - Math.round(t / (tickStep * 5))) < 1e-9;
    if (major && t > 0) b.text(vec(t, 0), String(Number(t.toPrecision(4))), { colour: INK.dim, align: 'center', dy: -14 });
  }
  // Rows of the ladder.
  for (let k = 1; k <= shown; k++) {
    const [pa, pb] = steps[k - 1];
    const [na, nb] = steps[k];
    const yPrev = -(k - 1) * gap;
    const y = -k * gap;
    b.segment(vec(pa, yPrev), vec(na, y), { colour: INK.period, width: 1, dash: [3, 3] });
    b.segment(vec(pb, yPrev), vec(na, y), { colour: INK.period, width: 1, dash: [3, 3] });
    b.segment(vec(pa, yPrev), vec(nb, y), { colour: INK.measured, width: 1, dash: [3, 3] });
    b.segment(vec(pb, yPrev), vec(nb, y), { colour: INK.measured, width: 1, dash: [3, 3] });
    b.segment(vec(Math.min(na, nb), y), vec(Math.max(na, nb), y), { colour: INK.accent, width: 3 });
    b.point(vec(na, y), INK.period, 4);
    b.point(vec(nb, y), INK.measured, 4);
    const digits = agreeingDigits(na, nb);
    const onRight = limit < top / 2;
    b.text(vec(onRight ? top : 0, y), `step ${k}: ${digits >= 15 ? '15+' : Math.floor(digits)} digits agree`, { colour: INK.dim, align: onRight ? 'right' : 'left', dy: -10 });
  }
  if (shown > 0) {
    b.segment(vec(limit, 0.2 * unit), vec(limit, -(STEPS + 0.3) * gap), { colour: INK.accent, width: 1, dash: [2, 5] });
  }
  const handle = (p: Vec, name: string, colour: string) => {
    if (free) b.handle(p, name, colour);
    else {
      b.point(p, colour, 6);
      b.text(p, name, { colour, dy: 14, align: 'center' });
    }
  };
  handle(vec(a0, 0), 'a', INK.period);
  handle(vec(b0, 0), 'b', INK.measured);
}

/** The pairs (aₙ, bₙ) with the digits they share in colour, and a bar for how many. */
function StepTable({ steps, shown }: { steps: [number, number][]; shown: number }) {
  return (
    <div className="relative overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[480px] font-mono text-xs tabular-nums">
        <thead>
          <tr className="text-left font-sans text-muted-foreground">
            <th className="px-2 py-1 font-normal">step</th>
            <th className="px-2 py-1 font-normal">
              a<sub>n</sub> (arithmetic)
            </th>
            <th className="px-2 py-1 font-normal">
              b<sub>n</sub> (geometric)
            </th>
            <th className="px-2 py-1 font-normal">digits shared</th>
          </tr>
        </thead>
        <tbody>
          {steps.slice(0, shown + 1).map(([x, y], n) => {
            const sx = x.toPrecision(16);
            const sy = y.toPrecision(16);
            let same = 0;
            while (same < sx.length && sx[same] === sy[same]) same++;
            const digits = agreeingDigits(x, y);
            return (
              <tr key={n} className="border-t border-border/50">
                <td className="px-2 py-0.5 text-muted-foreground">{n}</td>
                <td className="px-2 py-0.5">
                  <span style={{ color: INK.accent }}>{sx.slice(0, same)}</span>
                  <span className="text-muted-foreground">{sx.slice(same)}</span>
                </td>
                <td className="px-2 py-0.5">
                  <span style={{ color: INK.accent }}>{sy.slice(0, same)}</span>
                  <span className="text-muted-foreground">{sy.slice(same)}</span>
                </td>
                <td className="px-2 py-0.5">
                  <div className="flex items-center gap-2">
                    <div className="h-2 rounded-sm" style={{ width: `${(Math.min(16, digits) / 16) * 80}px`, background: INK.accent }} />
                    <span>{digits >= 15 ? '15+' : num(digits, 2)}</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Free mode: Gauss's identity ∫₀^{π/2} dθ/√(a²cos²θ + b²sin²θ) = π/(2 AGM(a, b)), both sides computed. */
function EllipticIntegral({ a, b, mean }: { a: number; b: number; mean: number }) {
  const integral = useMemo(() => quarterPeriodIntegral(a, b, 2000), [a, b]);
  const viaAgm = Math.PI / (2 * mean);
  const digits = integral !== null ? agreeingDigits(integral, viaAgm) : 0;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <DemoStat value={fixed(viaAgm, 12)} label="π ÷ (2 AGM): six square roots" tone="orange" />
        <DemoStat value={integral !== null ? fixed(integral, 12) : '—'} label="the integral, 2,000 sample points" />
        <DemoStat value={integral !== null ? (digits >= 15 ? '15+' : num(digits, 3)) : '—'} label="digits the two routes share" />
      </div>
      <DemoCallout tone="orange">
        Gauss’s identity: ∫ dθ / √(a² cos²θ + b² sin²θ) from 0 to π/2 equals π / (2 AGM(a, b)). The integral is an elliptic integral, the kind that measures an
        elliptic curve; the mean computes it with a handful of square roots.
      </DemoCallout>
    </div>
  );
}

interface SlowRoute {
  value: number;
  ms: number;
}

/** Curve mode: Ω from the mean against Ω by numerical integration along the curve, with its cost. */
function TwoRoutes({ label, numerator, mean, components, reference }: { label: string; numerator: number; mean: number; components: 1 | 2; reference?: number }) {
  const slow = useAfterMount<SlowRoute>(() => {
    const E = getEntry(label).curve;
    const t0 = performance.now();
    const value = realPeriodByIntegration(E, INTEGRATION_STEPS);
    return { value, ms: performance.now() - t0 };
  }, label);
  const omega = numerator / mean;
  const digits = slow ? agreeingDigits(slow.value, omega) : 0;
  const evaluations = (components === 2 ? 2 : 1) * INTEGRATION_STEPS;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={fixed(omega, 12)} label={`Ω = ${components === 2 ? '2π' : 'π'} ÷ AGM, after a few square roots`} tone="orange" />
        <DemoStat value={slow ? fixed(slow.value, 12) : 'computing…'} label={`Ω by integration, ${String(evaluations).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} evaluations`} />
        <DemoStat value={slow ? `${num(slow.ms, 2)} ms` : '—'} label="time the integration took here" />
        <DemoStat value={slow ? (digits >= 15 ? '15+' : num(digits, 3)) : '—'} label="digits the two routes share" />
      </div>
      <DemoCallout tone="orange">
        Two routes, one number. {reference !== undefined ? `The LMFDB lists Ω = ${fixed(reference, 12)} for ${label}. ` : ''}
        {components === 2
          ? 'With three real roots e₁ < e₂ < e₃ the mean is taken of √(e₃ − e₁) and √(e₃ − e₂), and Ω = 2π / AGM: π / AGM for each of the two pieces.'
          : 'With one real root e and complex roots α ± iβ, put ρ = |e − (α + iβ)|; the mean is taken of √ρ and √((ρ + e − α)/2), and Ω = π / AGM.'}
      </DemoCallout>
    </div>
  );
}
