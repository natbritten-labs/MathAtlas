'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { advanceWieferich, createWieferichSearch, expectedWieferichCount, MAX_WIEFERICH_LIMIT, type WieferichSearch as Search } from '@/lib/abc/wieferich';
import { INK, drawAxes, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Test every prime up to a limit: is base^(p−1) ≡ 1 mod p²? The Fermat quotient q_p = (base^(p−1) − 1)/p
 * mod p decides, and its values look uniformly spread over 0..p−1, which is the heuristic that
 * predicts about log log N Wieferich primes below N.
 */

const BASES = [2, 3, 5] as const;
const T_MIN = 3;
const T_MAX = Math.log10(MAX_WIEFERICH_LIMIT);
const limitOf = (t: number) => Math.round(10 ** Math.min(T_MAX, Math.max(T_MIN, t)));

const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

interface View {
  tested: number;
  total: number;
  found: number[];
  histogram: number[];
  done: boolean;
  reachedP: number;
}

const viewOf = (s: Search): View => ({
  tested: s.next,
  total: s.primes.length,
  found: [...s.found],
  histogram: [...s.histogram],
  done: s.done,
  reachedP: s.next > 0 ? s.primes[s.next - 1] : 0,
});

export function WieferichSearch() {
  const [base, setBase] = useState<(typeof BASES)[number]>(2);
  const [t, setT] = useState(4);
  const limit = limitOf(t);
  const search = useRef<Search>(createWieferichSearch(2, limitOf(4)));
  const [view, setView] = useState<View>(() => viewOf(search.current));
  const [running, setRunning] = useState(false);

  const reset = (b: number, L: number) => {
    setRunning(false);
    search.current = createWieferichSearch(b, L);
    setView(viewOf(search.current));
  };

  useChunkedLoop(
    (budgetMs) => {
      const s = search.current;
      const start = performance.now();
      while (!s.done && performance.now() - start < budgetMs) advanceWieferich(s, 400);
      setView(viewOf(s));
      return !s.done;
    },
    running,
    { budgetMs: 14, onDone: () => setRunning(false) },
  );

  const run = () => {
    if (search.current.done) reset(base, limit);
    setRunning(true);
  };

  const expected = expectedWieferichCount(3, Math.max(4, view.reachedP));

  const ref = useCanvas(
    (ctx, w, h) => {
      const bins = view.histogram.length;
      const maxCount = Math.max(1, ...view.histogram);
      const plot = makePlot(w, h, [0, 1], [0, maxCount * 1.15], { left: 48, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [0, Math.round(maxCount / 2), maxCount], {
        xLabel: 'Fermat quotient q_p / p',
        yLabel: 'primes',
        fmtX: (v) => v.toFixed(2),
      });
      for (let i = 0; i < bins; i++) {
        const x0 = plot.x(i / bins) + 1;
        const x1 = plot.x((i + 1) / bins) - 1;
        const y = plot.y(view.histogram[i]);
        ctx.fillStyle = i === 0 ? INK.hit : INK.c;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x0, y, Math.max(1, x1 - x0), plot.y(0) - y);
        ctx.globalAlpha = 1;
      }
      if (view.tested > 0) {
        const mean = (view.tested - 1) / bins;
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = INK.conjecture;
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(mean));
        ctx.lineTo(plot.left + plot.width, plot.y(mean));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'uniform', plot.left + plot.width - 4, plot.y(mean) - 10, INK.conjecture, 'right');
      }
    },
    [view],
  );

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Base" options={BASES.map((b) => ({ value: b, label: `base ${b}` }))} value={base} onValueChange={(b) => { setBase(b); reset(b, limit); }} />
        <LabeledSlider
          label="Test every prime up to (log scale)"
          min={T_MIN}
          max={T_MAX}
          step={0.01}
          value={t}
          displayValue={grouped(limit)}
          onValueChange={(v) => { setT(v); reset(base, limitOf(v)); }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={!running} onClick={running ? () => setRunning(false) : run}>
            {running ? 'Pause' : view.done ? 'Run again' : view.tested > 0 ? 'Continue' : 'Run the search'}
          </ActionButton>
          <ActionButton onClick={() => reset(base, limit)}>Clear</ActionButton>
        </div>
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <canvas ref={ref} className="h-64 w-full rounded-md sm:h-72" aria-label="Histogram of Fermat quotients" />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={`${grouped(view.tested)} / ${grouped(view.total)}`} label="primes tested" />
            <DemoStat value={view.reachedP ? grouped(view.reachedP) : '—'} label="largest prime tested" />
            <DemoStat value={view.found.length ? view.found.map(grouped).join(', ') : 'none yet'} label={`Wieferich primes, base ${base}`} tone="emerald" />
            <DemoStat value={view.reachedP ? expected.toFixed(2) : '—'} label="expected by the heuristic, Σ 1/p" />
          </div>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.c}>primes by their Fermat quotient</Key>
          <Key colour={INK.hit}><span>the bin holding q<sub>p</sub> = 0, where the Wieferich primes fall</span></Key>
        </Legend>
        <WieferichCallout base={base} view={view} />
        <DemoNote>
          For each prime p the demo computes {base}<sup>p−1</sup> modulo p² with exact BigInt arithmetic. Fermat’s little theorem makes it 1 + p·q<sub>p</sub> for some q<sub>p</sub> between 0
          and p − 1; p is a Wieferich prime when q<sub>p</sub> = 0. If q<sub>p</sub> behaved like a random residue, p would be one with chance 1/p, and the expected number below N would
          grow like log log N, which reaches only about 3.6 at N = 10¹⁷.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function WieferichCallout({ base, view }: { base: number; view: View }) {
  if (view.tested === 0) {
    return <DemoCallout>Press Run to test the primes one by one. The bars fill in as Fermat quotients arrive.</DemoCallout>;
  }
  if (base === 2) {
    const has = (p: number) => view.found.includes(p);
    return (
      <DemoCallout tone={has(1093) ? 'emerald' : undefined}>
        {has(3511)
          ? 'Both known base-2 Wieferich primes, 1093 (Meissner, 1913) and 3511 (Beeger, 1922), have turned up. Distributed searches far beyond this range have found no third one, yet without abc nobody can prove that infinitely many primes are not Wieferich primes.'
          : has(1093)
            ? '1093 found: 2^1092 leaves remainder 1 on division by 1093², not just by 1093. Waldemar Meissner found it in 1913. Keep going for the second one.'
            : `No Wieferich prime below ${view.reachedP} yet. The first is 1093.`}{' '}
        The bars are flat: the Fermat quotients look like random residues, which is the whole heuristic.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone={view.found.length ? 'emerald' : undefined}>
      {view.found.length
        ? `In base ${base} the search has found ${view.found.length > 1 ? `${view.found.slice(0, -1).join(', ')} and ${view.found[view.found.length - 1]}` : view.found[0]}.`
        : `No Wieferich primes in base ${base} so far.`}{' '}
      {base === 3 ? 'The known base-3 ones are 11 and 1006003; set the limit above a million to reach the second.' : 'Silverman’s theorem covers every base: abc would give infinitely many primes that are not Wieferich primes in base ' + base + '.'}
    </DemoCallout>
  );
}
