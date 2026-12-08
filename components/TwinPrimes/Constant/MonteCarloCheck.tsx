'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { MC_MAX_EXPONENT, MC_MIN_EXPONENT, createMonteCarlo, monteCarloRatio, stepMonteCarlo, type MonteCarlo } from '@/lib/twin-primes/constant';
import { TWIN_PRIME_CONSTANT } from '@/lib/twin-primes/hardy-littlewood';
import { INK, drawAxes, drawCurve, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Throw random numbers n in [X, 2X], test n and n + 2 for primality, and compare the number of twin
 * pairs hit with Σ 1/(log n)², the count if the two events were independent. The ratio tends to
 * 2C₂ ≈ 1.32, not 1.
 */

const MAX_SAMPLES = 2_000_000;

export function MonteCarloCheck() {
  const [e, setE] = useState(9);
  const mcRef = useRef<MonteCarlo>(createMonteCarlo(9, 1));
  const [history, setHistory] = useState<[number, number][]>([]);
  const [running, setRunning] = useState(false);
  const [, bump] = useState(0);
  const mc = mcRef.current;

  // Start sampling on arrival, so the chart is not empty; Reset or the slider stops it.
  useEffect(() => setRunning(true), []);

  const reset = (exp: number) => {
    mcRef.current = createMonteCarlo(exp, Math.floor(Math.random() * 1e9));
    setHistory([]);
    bump((v) => v + 1);
  };

  useChunkedLoop(
    (budget) => {
      const m = mcRef.current;
      const t0 = performance.now();
      while (performance.now() - t0 < budget && m.samples < MAX_SAMPLES) stepMonteCarlo(m, 500);
      setHistory((h) => [...h.slice(-400), [m.samples, monteCarloRatio(m)]]);
      const more = m.samples < MAX_SAMPLES;
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const ratio = monteCarloRatio(mc);
  const expectedNaive = mc.naiveSum;
  const sigma = mc.naiveSum > 0 ? Math.sqrt(Math.max(1, mc.twinHits)) / mc.naiveSum : 0;

  const ref = useCanvas(
    (ctx, width, height) => {
      const xMax = Math.max(10_000, history.length ? history[history.length - 1][0] : 0);
      const plot = makePlot(width, height, [0, xMax], [0, 2.4], { left: 46, right: 30, top: 14, bottom: 38 });
      const xt = [0, xMax / 2, xMax].map(Math.round);
      drawAxes(ctx, plot, xt, [0, 1, 1.32, 2], { xLabel: 'numbers sampled', fmtX: (v) => grouped(v), fmtY: (v) => v.toFixed(2) });
      drawCurve(ctx, plot, [[0, 1], [xMax, 1]], INK.muted, 1.5, [3, 4]);
      drawCurve(ctx, plot, [[0, 2 * TWIN_PRIME_CONSTANT], [xMax, 2 * TWIN_PRIME_CONSTANT]], INK.proved, 1.5, [6, 4]);
      drawCurve(ctx, plot, history, INK.twin, 2);
    },
    [history]
  );

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[260px] w-full sm:h-[300px]" role="img" aria-label="Running ratio of twin pairs found to the independent guess" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(mc.samples)} label={`random n in [X, 2X]`} />
          <DemoStat value={grouped(mc.twinHits)} label="n and n + 2 both prime" />
          <DemoStat value={expectedNaive.toFixed(1)} label="expected if independent" tone="cyan" />
          <DemoStat value={mc.samples ? ratio.toFixed(3) : '—'} label="found ÷ independent guess" />
        </div>
        <Legend>
          <Key colour={INK.twin}>running ratio</Key>
          <Key colour={INK.proved} dashed>
            2C₂ ≈ 1.3203
          </Key>
          <Key colour={INK.muted} dashed>
            1, independence
          </Key>
        </Legend>
        <LabeledSlider
          label={<>sample near X = 10<sup>k</sup></>}
          aria-label="sample near X = 10 to the k"
          min={MC_MIN_EXPONENT}
          max={MC_MAX_EXPONENT}
          step={1}
          value={e}
          displayValue={`10^${e}`}
          onValueChange={(v) => {
            setE(v);
            setRunning(false);
            reset(v);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={mc.samples >= MAX_SAMPLES}>
            {running ? 'Pause' : mc.samples ? 'Continue' : 'Start sampling'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              reset(e);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoCallout>
          {mc.twinHits < 20
            ? `Sampling near 10^${e}: ${mc.twinHits} twin pairs so far. A few hundred are needed before the ratio settles.`
            : `${grouped(mc.twinHits)} twin pairs among ${grouped(mc.samples)} random numbers near 10^${e}, where independent primality would predict ${expectedNaive.toFixed(0)}. The ratio is ${ratio.toFixed(3)} ± ${sigma.toFixed(3)}, ${
                Math.abs(ratio - 2 * TWIN_PRIME_CONSTANT) < 2.5 * sigma ? 'consistent with 2C₂ = 1.320' : 'not yet settled'
              }${Math.abs(ratio - 1) > 3 * sigma ? ', and clearly not 1: being odd together and avoiding 3 together makes n and n + 2 more likely to be prime as a pair' : ''}.`}
        </DemoCallout>
        <DemoNote>
          Each number is tested exactly (trial division below 10⁷, otherwise the Miller–Rabin test with fixed bases, which is deterministic in this
          range). The ± is one standard deviation from counting.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
