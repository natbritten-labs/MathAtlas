'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { expectedCurve, khintchineCounts, logCheckpoints, PSI, randomAlpha15, seededRandom, type PsiId } from '@/lib/diophantine/metric';
import { INK, drawAxes, drawCurve, label, makePlot, niceTicks, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Khintchine’s theorem, tested. For each of a few random α, count the q ≤ Q with ‖qα‖ < ψ(q) and
 * plot the running count against log q (thin teal lines; their mean thick). The rose dashed curve
 * is the expected count Σ 2ψ(q). With “reduced only”, only fractions p/q in lowest terms count, as
 * in the Duffin–Schaeffer conjecture, and the expectation gains the factor φ(q)/q. One α is
 * processed per frame, so Q = 10⁶ never blocks the page.
 */

const PSI_IDS: readonly PsiId[] = ['one-over-q', 'one-over-q-log-q', 'one-over-q-log2-q'];

export function KhintchineCounts() {
  const [psiId, setPsiId] = useState<PsiId>('one-over-q-log-q');
  const [logQ, setLogQ] = useState(5);
  const [count, setCount] = useState(16);
  const [reduced, setReduced] = useState(false);
  const [seed, setSeed] = useState(1);
  const Q = Math.round(10 ** logQ);
  const psi = PSI[psiId];
  const checkpoints = useMemo(() => logCheckpoints(Q, 28), [Q]);
  const alphas = useMemo(() => {
    const rand = seededRandom(seed * 104729 + 7);
    return Array.from({ length: count }, () => randomAlpha15(rand));
  }, [seed, count]);
  const expected = useMemo(() => expectedCurve(psi.psi, checkpoints, reduced), [psi, checkpoints, reduced]);

  // Results per α, filled in a chunk at a time; the key resets them when any input changes.
  const key = `${psiId}|${Q}|${reduced}|${seed}|${count}`;
  const results = useRef<{ key: string; rows: number[][] }>({ key, rows: [] });
  if (results.current.key !== key) results.current = { key, rows: [] };
  const [, setTick] = useState(0);
  const done = results.current.rows.length >= alphas.length;

  useChunkedLoop(
    (budget) => {
      const t0 = performance.now();
      const r = results.current;
      while (r.rows.length < alphas.length && performance.now() - t0 < budget) {
        r.rows.push(khintchineCounts([alphas[r.rows.length]], psi.psi, Q, checkpoints, reduced)[0]);
      }
      setTick((x) => (x + 1) % 1_000_000);
      return r.rows.length < alphas.length;
    },
    !done,
    { budgetMs: 10 }
  );

  const rows = results.current.rows;
  const mean = checkpoints.map((_, i) => (rows.length ? rows.reduce((s, r) => s + r[i], 0) / rows.length : 0));
  const finalMean = mean[mean.length - 1] ?? 0;
  const finalExpected = expected[expected.length - 1] ?? 0;
  const half = Math.floor(checkpoints.length / 2);
  const lateGain = rows.length ? finalMean - mean[half] : 0;

  const ref = useCanvas(
    (ctx, width, height) => {
      const yMax = Math.max(4, ...rows.map((r) => r[r.length - 1]), finalExpected) * 1.1;
      const plot = makePlot(width, height, [1, logQ], [0, yMax], { left: 44, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(1, logQ, 5).filter((v) => Number.isInteger(v)), niceTicks(0, yMax, 4), {
        xLabel: 'q',
        fmtX: (v) => `10${superscript(v)}`,
        fmtY: (v) => String(Math.round(v)),
      });
      const xs = checkpoints.map((c) => Math.log10(c));
      for (const r of rows) drawCurve(ctx, plot, r.map((v, i) => [xs[i], v] as [number, number]), INK.convergentSoft, 1);
      if (rows.length) drawCurve(ctx, plot, mean.map((v, i) => [xs[i], v] as [number, number]), INK.convergent, 2.5);
      drawCurve(ctx, plot, expected.map((v, i) => [xs[i], v] as [number, number]), INK.bound, 2, [5, 4]);
      if (!done) label(ctx, `${rows.length} of ${alphas.length} numbers…`, plot.left + 8, plot.top + 10, INK.dim);
    },
    [rows.length, key, expected]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label="Number of solutions of the distance from q alpha to an integer below psi of q, for random alpha" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={finalMean.toFixed(2)} label={`mean count up to q = ${Q.toLocaleString('en-US')}`} tone="teal" />
          <DemoStat value={finalExpected.toFixed(2)} label={reduced ? 'expected: Σ 2ψ(q)·φ(q)/q' : 'expected: Σ 2ψ(q)'} tone="rose" />
          <DemoStat value={psi.diverges ? 'diverges' : 'converges'} label={`Σ ψ(q) for ψ = ${psi.label}`} />
          <DemoStat value={lateGain.toFixed(2)} label={`mean gained after q = ${checkpoints[half].toLocaleString('en-US')}`} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="psi" value={psiId} onValueChange={setPsiId} options={PSI_IDS.map((id) => ({ value: id, label: `ψ = ${PSI[id].label}` }))} />
        <LabeledSlider label="Q (log scale)" min={2} max={6} step={0.1} value={logQ} displayValue={Q.toLocaleString('en-US')} onValueChange={setLogQ} />
        <LabeledSlider label="random numbers α" min={4} max={40} value={count} onValueChange={(v) => setCount(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={reduced} onPressedChange={setReduced}>
            Reduced fractions only
          </ToggleButton>
          <ActionButton primary onClick={() => setSeed((s) => s + 1)}>
            Resample
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.convergent}>mean count over the random α (thin: each α)</Key>
          <Key colour={INK.bound} dashed>
            expected count
          </Key>
        </Legend>
        <KhintchineCallout diverges={psi.diverges} label={psi.label} lateGain={lateGain} done={done} reduced={reduced} ratio={finalExpected ? finalMean / finalExpected : 0} />
        <DemoNote>
          Each α is a random decimal with 15 digits, so q·α is exact in integer arithmetic for every q up to 10⁶. A finite run cannot show “infinitely many”
          directly; what it shows is the count tracking Σ 2ψ(q), which grows without bound exactly when the series diverges.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function KhintchineCallout({
  diverges,
  label: psiLabel,
  lateGain,
  done,
  reduced,
  ratio,
}: {
  diverges: boolean;
  label: string;
  lateGain: number;
  done: boolean;
  reduced: boolean;
  ratio: number;
}) {
  if (!done) return <DemoCallout>Counting…</DemoCallout>;
  if (!diverges) {
    return (
      <DemoCallout tone="rose">
        Σ 1/(q log² q) converges, so the expected number of solutions beyond any point is small and shrinks to zero: by the Borel–Cantelli lemma almost
        every α has only finitely many. The mean gained only {lateGain.toFixed(2)} over the second half of the range.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="teal">
      Σ ψ(q) diverges for ψ = {psiLabel}, and the counts keep climbing ({lateGain.toFixed(2)} more on average over the second half), at {Math.round(ratio * 100)}% of the
      expected rate. Khintchine’s theorem says almost every α has infinitely many solutions.{' '}
      {reduced
        ? 'Counting reduced fractions only keeps about 6/π² ≈ 61% of the solutions, the average of the factor φ(q)/q that the expectation gains: this is the setting of the Duffin–Schaeffer conjecture, proved by Koukoulopoulos and Maynard.'
        : 'Switch on “reduced fractions only” to see the Duffin–Schaeffer version.'}
    </DemoCallout>
  );
}
