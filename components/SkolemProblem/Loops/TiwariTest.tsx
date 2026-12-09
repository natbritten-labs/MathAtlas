'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type RationalTermination2, type RealTermination, realTermination, terminatesOnRationals2 } from '@/lib/skolem/loops';
import { toMatrix, toVector } from '@/lib/skolem/matrix';
import { formatPoly } from '@/lib/skolem/poly';
import { INK, disc, drawAxes, drawCurve, intTicks, label, makePlot, useCanvas } from '../shared/canvas';
import { IntMatrixInput, IntVectorInput } from '../MatrixOrbits/IntGrid';
import { LOOP_PRESETS } from './presets';

/**
 * Does while (c·x > 0) x = A·x terminate on every input? Over the reals (Tiwari, CAV 2004) the answer
 * is exact: no, precisely when the minimal polynomial μ_c of the row sequence c, cA, cA², … has a
 * positive real root (counted with a Sturm sequence). Over the rationals and integers (Braverman,
 * CAV 2006) the answer can be different, and for 2×2 matrices it is decided too.
 */

interface TSetup {
  label: string;
  A: number[][];
  c: number[];
  /** An integer start to compare with the witness. */
  probe?: number[];
}

const SETUPS: readonly TSetup[] = [
  ...LOOP_PRESETS.map((p) => ({ label: p.label, A: p.A, c: p.c, probe: p.x })),
  { label: '3×3, an invisible eigenvalue 1', A: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], c: [1, 1, -2], probe: [3, 1, 0] },
  { label: '3×3, 2 beats a spiral', A: [[2, 0, 0], [0, -1, -1], [0, 1, -1]], c: [1, 1, 1], probe: [1, 0, 0] },
];

const STEPS = 60;

/** The normalised guard c·xₙ/(|c|·|xₙ|), a cosine, for a start run in double precision. */
function guardTrace(A: number[][], c: number[], x: number[]): number[] {
  const out: number[] = [];
  let v = x.slice();
  const cn = Math.hypot(...c) || 1;
  for (let n = 0; n <= STEPS; n++) {
    const r = Math.hypot(...v) || 1;
    out.push(v.reduce((s, t, i) => s + t * c[i], 0) / (cn * r));
    const w = A.map((row) => row.reduce((s, a, j) => s + a * v[j], 0));
    const m = Math.max(...w.map(Math.abs)) || 1;
    v = w.map((t) => t / m);
  }
  return out;
}

export function TiwariTest() {
  const [setup, setSetup] = useState<TSetup>(SETUPS[2]);
  const dim = setup.A.length;
  const A = useMemo(() => toMatrix(setup.A), [setup.A]);
  const c = useMemo(() => toVector(setup.c), [setup.c]);
  const real = useMemo(() => realTermination(A, c), [A, c]);
  const rational = useMemo(() => (dim === 2 ? terminatesOnRationals2(A, c) : null), [A, c, dim]);
  const intStart = rational?.witness?.map(Number) ?? setup.probe ?? null;
  const traces = useMemo(
    () => ({
      witness: real.witness ? guardTrace(setup.A, setup.c, real.witness) : null,
      probe: intStart ? guardTrace(setup.A, setup.c, intStart) : null,
    }),
    [real.witness, setup.A, setup.c, intStart]
  );
  const firstExit = (t: number[] | null) => (t ? t.findIndex((g) => !(g > 0)) : -1);
  const wExit = firstExit(traces.witness);
  const pExit = firstExit(traces.probe);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, STEPS], [-1.05, 1.05], { left: 40, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, intTicks(0, STEPS, 7), [-1, -0.5, 0, 0.5, 1], { xLabel: 'iteration n', fmtY: (v) => String(v).replace('-', '−') });
      ctx.fillStyle = INK.termSoft;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(plot.left, plot.y(1.05), plot.width, plot.y(0) - plot.y(1.05));
      ctx.globalAlpha = 1;
      drawCurve(ctx, plot, [[0, 0], [STEPS, 0]], INK.axis, 1);
      const draw = (t: number[] | null, colour: string, exit: number, name: string, dy: number) => {
        if (!t) return;
        const upto = exit < 0 ? t.length : exit + 1;
        drawCurve(ctx, plot, t.slice(0, upto).map((g, n) => [n, g] as [number, number]), colour, 1.8);
        t.slice(0, upto).forEach((g, n) => disc(ctx, plot.x(n), plot.y(g), 2.2, colour));
        if (exit >= 0) {
          disc(ctx, plot.x(exit), plot.y(t[exit]), 5, INK.zero);
        }
        // Fixed slots in the lower band, in the trace's own colour, so the two labels never trade places with the dots.
        label(ctx, exit >= 0 ? `${name} exits at n = ${exit}` : `${name}: no exit by n = ${STEPS}`, plot.left + 8, plot.y(dy), colour, 'left');
      };
      draw(traces.probe, INK.term, pExit, 'integer start', -0.88);
      draw(traces.witness, INK.dominant, wExit, 'real witness', -0.68);
    },
    [traces, wExit, pExit]
  );

  const setDim = (d: number) => {
    const A2 = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => setup.A[i]?.[j] ?? (i === j ? 1 : 0)));
    const pad = (x: number[]) => Array.from({ length: d }, (_, i) => x[i] ?? 0);
    setSetup({ label: 'custom', A: A2, c: pad(setup.c), probe: setup.probe ? pad(setup.probe) : undefined });
  };

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[260px] w-full rounded" role="img" aria-label="The guard c·x divided by the lengths, for the real witness and for an integer start" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={real.positiveRoots} label="positive real roots of μ_c (Sturm, exact)" tone="cyan" />
          <DemoStat value={real.terminatesOnAllReals ? 'all stop' : 'not all'} label="every real input stops?" tone={real.terminatesOnAllReals ? 'emerald' : 'rose'} />
          <DemoStat
            value={rational ? (rational.terminatesOnAllRationals ? 'all stop' : 'not all') : 'not computed'}
            label="every rational or integer input stops?"
            tone={rational ? (rational.terminatesOnAllRationals ? 'emerald' : 'rose') : 'violet'}
          />
          <DemoStat value={real.lambda === null ? '–' : real.lambda.toFixed(4)} label="largest positive root λ" tone="cyan" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Loops:</span>
          {SETUPS.map((s) => (
            <ActionButton key={s.label} onClick={() => setSetup(s)}>
              {s.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          <OptionGroup aria-label="Dimension" value={dim} onValueChange={setDim} options={[{ value: 2, label: '2×2' }, { value: 3, label: '3×3' }]} />
          <IntMatrixInput name="A" value={setup.A} onChange={(m) => setSetup({ ...setup, label: 'custom', A: m })} />
          <IntVectorInput name="c" value={setup.c} onChange={(v) => setSetup({ ...setup, label: 'custom', c: v })} />
        </div>
        <p className="break-words font-mono text-xs text-foreground/80">
          μ<sub>c</sub>(x) = {formatPoly(real.mu)}
          {real.witness ? `;  real witness ≈ (${real.witness.map((t) => t.toFixed(4)).join(', ')})`.replace(/-/g, '−') : ''}
          {intStart ? `;  integer start (${intStart.join(', ')})`.replace(/-/g, '−') : ''}
        </p>
        <Legend>
          <Key colour={INK.dominant}>a real start that runs forever (floating point)</Key>
          <Key colour={INK.term}>an integer start</Key>
          <Key colour={INK.zero}>exit</Key>
        </Legend>
        <TiwariCallout real={real} rational={rational} wExit={wExit} />
        <DemoNote>
          μ<sub>c</sub> is the least common multiple of the minimal polynomials of the coordinate sequences of c·Aⁿ, found exactly by Berlekamp–Massey; its roots are the
          eigenvalues some input can make visible to the guard. A. Tiwari, “Termination of linear programs”, CAV 2004 (decidable over ℝ); M. Braverman,
          “Termination of integer linear programs”, CAV 2006 (over ℚ, and over ℤ for homogeneous loops like this one). The rational verdict here is the 2×2 case;
          the real one works in any dimension. The vertical axis is c·xₙ/(|c|·|xₙ|), the cosine of the angle between c and the state.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TiwariCallout({ real, rational, wExit }: { real: RealTermination; rational: RationalTermination2 | null; wExit: number }) {
  if (real.mu.length <= 1) return <DemoCallout tone="violet">With c = 0 the guard is never true, so every input stops at once.</DemoCallout>;
  if (real.terminatesOnAllReals) {
    return (
      <DemoCallout tone="emerald">
        μ<sub>c</sub> has no positive real root, so every input stops: whatever the start, c·Aⁿx has no positive dominant root and must turn negative (Bell and Gerhold). How
        many iterations a start survives still depends on the start.
      </DemoCallout>
    );
  }
  const drift = wExit >= 0 ? ` In floating point even the witness leaves after ${wExit} steps: rounding gives it a tiny component along a growing direction.` : '';
  if (rational && rational.terminatesOnAllRationals) {
    return (
      <DemoCallout tone="violet">
        Over the reals the loop can run forever, along the eigenvector of λ ≈ {real.lambda?.toFixed(4)}. That direction is irrational, and {rational.reason}. So the
        loop stops on every integer input but not on every real one: Braverman’s distinction.{drift}
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="rose">
      Not every input stops: μ<sub>c</sub> has the positive root λ ≈ {real.lambda?.toFixed(4)}, and a start{real.jordan ? ' built from a generalised eigenvector (c cannot see the eigenvector itself)' : ' along its eigenvector'}{' '}
      keeps c·x positive forever.
      {rational ? (rational.witness ? ` An integer start does it too: (${rational.witness.map(String).join(', ')}).`.replace(/-/g, '−') : ` Over the integers: ${rational.reason}.`) : ''}
      {drift}
    </DemoCallout>
  );
}
