'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { countSquarefreeValues, predictedSquarefreeShare, SQUAREFREE_POLYNOMIALS } from '@/lib/abc/squarefree-values';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * How often is f(n) squarefree? Count exactly for n up to N, a slice at a time, and compare the
 * running share with the prediction ∏(1 − ρ(p²)/p²).
 */

const N_CAP = 20_000;
const degreeOf = (coeffs: readonly number[]) => coeffs.length - 1;

export function SquarefreeValues() {
  const [id, setId] = useState<string>('n4+2');
  const poly = SQUAREFREE_POLYNOMIALS.find((p) => p.id === id)!;
  const maxN = Math.min(N_CAP, poly.maxN);
  const [N, setN] = useState(5000);
  const target = Math.min(N, maxN);
  const predicted = useMemo(() => predictedSquarefreeShare(poly.coeffs), [poly]);

  const state = useRef({ tested: 0, squarefree: 0, curve: [] as [number, number][] });
  const [, setTick] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    state.current = { tested: 0, squarefree: 0, curve: [] };
    setRunning(true);
    setTick((t) => t + 1);
  }, [id, target]);

  useChunkedLoop(
    (budgetMs) => {
      const s = state.current;
      const start = performance.now();
      while (s.tested < target && performance.now() - start < budgetMs) {
        const to = Math.min(target, s.tested + 50);
        s.squarefree += countSquarefreeValues(poly, s.tested, to);
        s.tested = to;
        s.curve.push([s.tested, s.squarefree / s.tested]);
      }
      setTick((t) => t + 1);
      return s.tested < target;
    },
    running,
    { budgetMs: 12, onDone: () => setRunning(false) },
  );

  const { tested, squarefree, curve } = state.current;
  const share = tested > 0 ? squarefree / tested : Number.NaN;

  const ref = useCanvas(
    (ctx, w, h) => {
      const lo = Math.max(0, predicted - 0.15);
      const hi = Math.min(1, predicted + 0.15);
      const plot = makePlot(w, h, [0, target], [lo, hi], { left: 48, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, Math.round(target / 2), target], [lo, predicted, hi], {
        xLabel: 'n',
        yLabel: 'share squarefree',
        fmtY: (v) => v.toFixed(3),
      });
      drawCurve(ctx, plot, [[0, predicted], [target, predicted]], INK.conjecture, 1.5, [6, 4]);
      label(ctx, 'predicted', plot.left + 6, plot.y(predicted) - 10, INK.conjecture);
      drawCurve(ctx, plot, curve.map(([x, y]) => [x, Math.min(hi, Math.max(lo, y))]), INK.hit, 2);
    },
    [tested, target, predicted],
  );

  const deg = degreeOf(poly.coeffs);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Polynomial" options={SQUAREFREE_POLYNOMIALS.map((p) => ({ value: p.id, label: `f(n) = ${p.label}` }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Test n = 1 to N" min={100} max={N_CAP} step={100} value={N} displayValue={target.toLocaleString('en-US')} onValueChange={setN} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <canvas ref={ref} className="h-64 w-full rounded-md sm:h-72" aria-label="Running share of squarefree values" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`${tested.toLocaleString('en-US')}`} label={`values tested${target < N ? ` (capped at ${target.toLocaleString('en-US')} so f(n) stays below 2⁵³)` : ''}`} />
          <DemoStat value={squarefree.toLocaleString('en-US')} label="squarefree" tone="emerald" />
          <DemoStat value={Number.isFinite(share) ? share.toFixed(4) : '—'} label="observed share" tone="emerald" />
          <DemoStat value={predicted.toFixed(4)} label="predicted ∏(1 − ρ(p²)/p²)" />
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.hit}>observed share of squarefree f(n)</Key>
          <Key colour={INK.conjecture} dashed>
            prediction from counting roots modulo p²
          </Key>
        </Legend>
        <DemoCallout>
          {tested < target ? 'Counting… ' : ''}
          {Number.isFinite(share) ? `Of f(1), …, f(${tested}), a share of ${share.toFixed(4)} is squarefree, against a prediction of ${predicted.toFixed(4)}. ` : ''}
          {deg <= 3
            ? `For degree ${deg} the prediction is a theorem: Erdős (1953) showed that cubics take infinitely many squarefree values and Hooley (1967) proved the predicted share for cubics; quadratics were settled earlier.`
            : `For degree ${deg} the prediction is proved only on the assumption of abc (Granville, 1998). Without it there is no general result for degree 4 or more.`}
        </DemoCallout>
        <DemoNote>
          Each f(n) is tested exactly: divide by primes in increasing order until p³ exceeds what is left; the remainder then has at most two prime factors and is
          squarefree unless it is a perfect square. ρ(p²) is the number of roots of f modulo p², counted directly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
