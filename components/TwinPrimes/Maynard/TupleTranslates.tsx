'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { grouped } from '@/lib/abc/bigint';
import { NAMED_TUPLES } from '@/lib/twin-primes/admissible-data';
import { checkAdmissible, coverage } from '@/lib/twin-primes/admissible';
import { translateCensus } from '@/lib/twin-primes/race';
import { primeTable } from '@/lib/twin-primes/sieve';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * The width-246 tuple of Polymath8b (and the tuples printed in two 2026 papers), checked prime by prime
 * for admissibility, and slid along the integers: how many of n + h₁, …, n + h_k are prime?
 */

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];

export function TupleTranslates() {
  const [id, setId] = useState('polymath-246');
  const tuple = NAMED_TUPLES.find((t) => t.id === id)!.tuple;
  const [pi, setPi] = useState(3);
  const p = PRIMES[Math.min(pi, PRIMES.length - 1)];
  const [t, setT] = useState(5);
  const N = Math.round(10 ** t);
  const report = useMemo(() => checkAdmissible(tuple), [tuple]);
  const cov = useMemo(() => coverage(tuple, p), [tuple, p]);
  const census = useMemo(() => translateCensus(tuple, N), [tuple, N]);
  const bestN = census.best[0];
  const bestPrimes = useMemo(() => {
    const table = primeTable(bestN + 250);
    return tuple.filter((h) => table[bestN + h]).map((h) => bestN + h);
  }, [bestN, tuple]);

  const ref = useCanvas(
    (ctx, width, height) => {
      // Residue strip for p on top.
      const stripH = 46;
      const cell = Math.min(28, (width - 20) / p);
      const ox = (width - cell * p) / 2;
      cov.occupied.forEach((o, r) => {
        ctx.fillStyle = o ? INK.twinSoft : 'rgba(45, 212, 191, 0.35)';
        ctx.fillRect(ox + r * cell + 1, 8, cell - 2, 22);
        if (cell >= 14) label(ctx, String(r), ox + r * cell + cell / 2, 19, o ? INK.text : INK.proved, 'center');
      });
      label(ctx, `residues mod ${p}: purple used, teal free`, width / 2, stripH - 6, INK.dim, 'center');
      // Histogram of primes per translate (log scale counts).
      const hist = census.histogram;
      let top = hist.length - 1;
      while (top > 0 && hist[top] === 0) top--;
      const maxLog = Math.log10(Math.max(10, ...hist.map((c) => c + 1)));
      const plot = makePlot(width, height - stripH, [-0.5, Math.max(top, 8) + 0.5], [0, maxLog * 1.1], { left: 52, right: 12, top: stripH + 10, bottom: 36 });
      const yt = Array.from({ length: Math.floor(maxLog) + 1 }, (_, i) => i);
      drawAxes(ctx, plot, Array.from({ length: Math.max(top, 8) + 1 }, (_, i) => i).filter((i) => i % (width < 500 ? 4 : 2) === 0), yt, {
        xLabel: 'primes among the k shifted numbers',
        fmtY: (v) => `10${'⁰¹²³⁴⁵⁶⁷'[v] ?? ''}`,
      });
      const bw = (plot.width / (Math.max(top, 8) + 1)) * 0.75;
      hist.forEach((c, m) => {
        if (!c) return;
        const y = plot.y(Math.log10(c + 1));
        ctx.fillStyle = m >= 2 ? INK.twin : INK.muted;
        ctx.fillRect(plot.x(m) - bw / 2, y, bw, plot.y(0) - y);
      });
    },
    [cov, census, p]
  );

  const atLeastTwo = census.histogram.slice(2).reduce((a, b) => a + b, 0);

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label="Residue classes used by the tuple, and a histogram of primes per translate" />
      <DemoControls>
        <OptionGroup
          aria-label="Tuple"
          options={NAMED_TUPLES.map((x) => ({ value: x.id, label: `width ${Math.max(...x.tuple)}`, tone: x.id === 'polymath-246' ? undefined : 'rose' }))}
          value={id}
          onValueChange={setId}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={tuple.length} label="numbers in the tuple" tone="cyan" />
          <DemoStat value={report.admissible ? 'admissible' : `blocked by ${report.blocker}`} label={`checked at every prime ≤ ${tuple.length}`} tone="teal" />
          <DemoStat value={grouped(atLeastTwo)} label={`translates n ≤ ${grouped(N)} with ≥ 2 primes`} />
          <DemoStat value={census.bestCount} label={`most primes, first at n = ${grouped(bestN)}`} />
        </div>
        <LabeledSlider label="look at residues mod p" min={0} max={PRIMES.length - 1} step={1} value={pi} displayValue={p} onValueChange={setPi} />
        <LabeledSlider label="slide n from 1 to N (log scale)" min={3} max={6.3} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <DemoCallout tone="teal">
          {`Mod ${p} the ${tuple.length} numbers use ${p - cov.free.length} of the ${p} classes and leave ${cov.free.length === 0 ? 'none free' : `${cov.free.slice(0, 6).join(', ')}${cov.free.length > 6 ? ', …' : ''} free`}. `}
          {p > tuple.length ? `With more classes than numbers some class is always free, so primes above ${tuple.length} never need checking. ` : ''}
          {`Every prime up to ${tuple.length} leaves a class free, so no prime divides n + h for every h at once. Sliding n up to ${grouped(N)}, ${grouped(atLeastTwo)} translates hold two or more primes; the best, n = ${grouped(bestN)}, holds ${census.bestCount}${bestPrimes.length ? `, from ${grouped(bestPrimes[0])} to ${grouped(bestPrimes[bestPrimes.length - 1])}` : ''}.`}
          {id === 'polymath-246'
            ? ' Polymath8b proved that infinitely many translates hold at least two primes, which is why two primes at most 246 apart keep appearing forever.'
            : ' The 2026 papers claim the same for this tuple; that claim is what remains to be verified.'}
        </DemoCallout>
        <DemoNote>A translate counts how many of n + h₁, …, n + h<sub>k</sub> are prime, for every n from 1 to N, using one sieve up to N + width.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
