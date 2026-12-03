'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { mulberry32, randomKCnf } from '@/lib/complexity/cnf';
import type { Formula } from '@/lib/complexity/cnf';
import { dpll } from '@/lib/complexity/dpll';
import { bruteForceWork } from '@/lib/complexity/dpll-trace';
import { ppszRate, schoningRate } from '@/lib/complexity/bounds';
import { SchoeningWalk } from '@/lib/complexity/walk';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { MathText } from '@/components/shared/MathText';

/**
 * Three algorithms race on the same satisfiable random 3-SAT formulas at
 * clause density 4.26. Work is plotted on a log scale against n, so an
 * exponential cⁿ is a straight line of slope log₂ c; fitted slopes give the
 * measured bases. Beside them, the worst-case records for 3-SAT.
 */

const HEIGHT = 420;
const ALPHA = 4.26;
const SIZES = Array.from({ length: 16 }, (_, i) => 10 + 4 * i); // 10, 14, …, 70
const SAMPLES = 6;
/** An algorithm drops out once one size costs it more than this. */
const BUDGET_MS = 1500;
const WALK_FLIP_CAP = 30_000_000;
const X_RANGE: [number, number] = [8, 72];
const Y_RANGE: [number, number] = [0, 72];

type Algo = 'brute' | 'dpll' | 'walk';

const ALGOS: { key: Algo; name: string; unit: string; colour: string }[] = [
  { key: 'brute', name: 'Brute force', unit: 'assignments tried', colour: INK.brute },
  { key: 'dpll', name: 'DPLL', unit: 'branching nodes', colour: INK.cool },
  { key: 'walk', name: 'Schöning', unit: 'flips', colour: INK.accent },
];

interface RecordRow {
  id: string;
  year: string;
  who: string;
  base: string;
  rate: number;
  kind: string;
  colour: string;
  note: string;
}

const RECORDS: RecordRow[] = [
  {
    id: 'brute',
    year: '—',
    who: 'Brute force',
    base: '2ⁿ',
    rate: 1,
    kind: 'deterministic',
    colour: INK.brute,
    note: 'Try every assignment. The yardstick every other bound is measured against.',
  },
  {
    id: 'ms',
    year: '1985',
    who: 'Monien & Speckenmeyer',
    base: '1.618ⁿ',
    rate: Math.log2(1.618),
    kind: 'deterministic',
    colour: '#94a3b8',
    note: 'Branching on the literals of a short clause, cleverly, so the search tree has about 1.618ⁿ leaves instead of 2ⁿ.',
  },
  {
    id: 'schoning',
    year: '1999',
    who: 'Schöning',
    base: '1.334ⁿ',
    rate: schoningRate(3),
    kind: 'randomized',
    colour: INK.accent,
    note: 'The random walk of the previous demo: (4/3)ⁿ tries times a polynomial, which is below 1.334ⁿ for large n.',
  },
  {
    id: 'ppsz',
    year: '1998 / 2005',
    who: 'Paturi, Pudlák, Saks & Zane',
    base: '1.36406ⁿ',
    rate: Math.log2(1.36406),
    kind: 'randomized',
    colour: '#d97706',
    note: 'PPSZ (conference 1998, J. ACM 2005). 1.36406ⁿ for general 3-SAT — worse than Schöning — but 1.30704ⁿ when the formula has a unique solution.',
  },
  {
    id: 'hertli',
    year: '2011',
    who: 'Hertli',
    base: '1.30704ⁿ',
    rate: ppszRate(3),
    kind: 'randomized',
    colour: INK.warm,
    note: 'Hertli proved that PPSZ’s unique-solution bound 1.30704ⁿ holds for every 3-SAT formula, however many solutions it has.',
  },
  {
    id: 'hkzz',
    year: '2019',
    who: 'Hansen, Kaplan, Zamir & Zwick',
    base: '≈ 1.307ⁿ',
    rate: Math.log2(1.307),
    kind: 'randomized',
    colour: '#fde68a',
    note: 'Biased PPSZ: a small, carefully tuned bias in the random choices lowers the unique-solution bound from 1.308ⁿ to 1.307ⁿ and nudges the general bound just below Hertli’s. Later refinements shave further decimals. On this chart it sits on top of Hertli’s line.',
  },
];

type Series = Record<Algo, { n: number; logs: number[] }[]>;

const emptySeries = (): Series => ({ brute: [], dpll: [], walk: [] });

function median(xs: number[]): number {
  const s = xs.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Least-squares slope and intercept of median log₂(work) against n, for n ≥ 14. */
function fit(points: { n: number; logs: number[] }[]): { slope: number; intercept: number } | null {
  const pts = points.filter((p) => p.n >= 14 && p.logs.length > 0).map((p) => [p.n, median(p.logs)]);
  if (pts.length < 3) return null;
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  let sxy = 0;
  let sxx = 0;
  for (const [x, y] of pts) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
  }
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}

interface Progress {
  running: boolean;
  n: number | null;
  elapsed: number;
  unsat: number;
  dropped: Algo[];
  finished: boolean;
}

const IDLE: Progress = { running: false, n: null, elapsed: 0, unsat: 0, dropped: [], finished: false };

export function AlgorithmRace() {
  const [series, setSeries] = useState<Series>(emptySeries);
  const [progress, setProgress] = useState<Progress>(IDLE);
  const [seed, setSeed] = useState(1);
  const [highlight, setHighlight] = useState<string | null>('hertli');
  const jobRef = useRef({ id: 0 });

  useEffect(() => {
    const jobs = jobRef.current;
    return () => {
      jobs.id++;
    };
  }, []);

  const start = (raceSeed: number) => {
    const job = ++jobRef.current.id;
    const rng = mulberry32(raceSeed * 2654435761);
    const data = emptySeries();
    const active: Record<Algo, boolean> = { brute: true, dpll: true, walk: true };
    const t0 = performance.now();
    let sizeIdx = 0;
    let found = 0;
    let unsat = 0;
    let phase: 'gen' | 'brute' | 'walk' | 'next' = 'gen';
    let formula: Formula | null = null;
    let walk: SchoeningWalk | null = null;
    let spent: Record<Algo, number> = { brute: 0, dpll: 0, walk: 0 };

    const push = (algo: Algo, n: number, value: number) => {
      const list = data[algo];
      let entry = list.find((e) => e.n === n);
      if (!entry) {
        entry = { n, logs: [] };
        list.push(entry);
      }
      entry.logs.push(Math.log2(Math.max(1, value)));
    };

    const unit = () => {
      const n = SIZES[sizeIdx];
      const t = performance.now();
      if (phase === 'gen') {
        formula = randomKCnf(n, Math.round(ALPHA * n), 3, rng);
        const r = dpll(formula);
        spent.dpll += performance.now() - t;
        if (!r.satisfiable) {
          unsat++;
          return;
        }
        if (active.dpll) push('dpll', n, r.nodes);
        phase = active.brute ? 'brute' : active.walk ? 'walk' : 'next';
      } else if (phase === 'brute') {
        const b = bruteForceWork(formula!);
        spent.brute += performance.now() - t;
        if (!b.aborted) push('brute', n, b.tried);
        phase = active.walk ? 'walk' : 'next';
      } else if (phase === 'walk') {
        if (!walk) walk = new SchoeningWalk(formula!, { rng: mulberry32(raceSeed * 977 + n * 131 + found) });
        walk.run(walk.totalFlips + 20000);
        spent.walk += performance.now() - t;
        if (walk.solved || walk.totalFlips >= WALK_FLIP_CAP) {
          if (walk.solved) push('walk', n, walk.totalFlips);
          else active.walk = false;
          walk = null;
          phase = 'next';
        }
      } else {
        found++;
        phase = 'gen';
        if (found >= SAMPLES) {
          for (const a of ['brute', 'dpll', 'walk'] as Algo[]) if (spent[a] > BUDGET_MS) active[a] = false;
          spent = { brute: 0, dpll: 0, walk: 0 };
          found = 0;
          sizeIdx++;
        }
      }
    };

    const slice = () => {
      if (job !== jobRef.current.id) return;
      const s = performance.now();
      const done = () => sizeIdx >= SIZES.length || (!active.brute && !active.dpll && !active.walk);
      while (!done() && performance.now() - s < 10) unit();
      const finished = done();
      setSeries({ brute: [...data.brute], dpll: [...data.dpll], walk: [...data.walk] });
      setProgress({
        running: !finished,
        n: finished ? null : SIZES[sizeIdx],
        elapsed: (performance.now() - t0) / 1000,
        unsat,
        dropped: (['brute', 'dpll', 'walk'] as Algo[]).filter((a) => !active[a]),
        finished,
      });
      if (!finished) setTimeout(slice, 0);
    };
    setSeries(emptySeries());
    setProgress({ ...IDLE, running: true, n: SIZES[0] });
    setTimeout(slice, 0);
  };

  const stop = () => {
    jobRef.current.id++;
    setProgress((p) => ({ ...p, running: false }));
  };

  const fits: Record<Algo, ReturnType<typeof fit>> = {
    brute: fit(series.brute),
    dpll: fit(series.dpll),
    walk: fit(series.walk),
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, X_RANGE, Y_RANGE, { left: 48, right: 16, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [10, 20, 30, 40, 50, 60, 70], [0, 10, 20, 30, 40, 50, 60, 70], {
        xLabel: 'number of variables n',
        yLabel: 'log₂(work)',
        fmtY: (v) => (v === 0 ? '1' : `2^${v}`),
      });
      // worst-case records as dashed lines through the origin of the exponent
      for (const r of RECORDS) {
        const on = highlight === r.id;
        const pts: [number, number][] = [
          [X_RANGE[0], r.rate * X_RANGE[0]],
          [X_RANGE[1], r.rate * X_RANGE[1]],
        ];
        ctx.globalAlpha = highlight && !on ? 0.3 : 0.85;
        drawCurve(ctx, plot, pts, r.colour, on ? 2.5 : 1.25, [6, 5]);
        ctx.globalAlpha = 1;
        if (on) {
          const xEnd = Math.min(X_RANGE[1], Y_RANGE[1] / r.rate) - 2;
          label(ctx, `${r.who} ${r.base}`, plot.x(xEnd), plot.y(r.rate * xEnd) - 12, r.colour, 'right');
        }
      }
      // measured data: every instance faint, medians solid, fitted lines
      for (const a of ALGOS) {
        const pts = series[a.key];
        for (const p of pts) {
          for (const l of p.logs) disc(ctx, plot.x(p.n), plot.y(l), 1.8, a.colour + '66');
          disc(ctx, plot.x(p.n), plot.y(median(p.logs)), 4.5, a.colour);
        }
        const f = fits[a.key];
        if (f) {
          const last = pts[pts.length - 1].n;
          drawCurve(
            ctx,
            plot,
            [
              [12, f.intercept + f.slope * 12],
              [last + 2, f.intercept + f.slope * (last + 2)],
            ],
            a.colour,
            1.75
          );
          label(
            ctx,
            `${a.name} ≈ ${(2 ** f.slope).toFixed(3)}ⁿ`,
            plot.x(last + 2) + 4,
            plot.y(f.intercept + f.slope * (last + 2)) + (a.key === 'brute' ? -10 : 0),
            a.colour,
            last > 56 ? 'right' : 'left'
          );
        }
      }
      if (!series.dpll.length && !progress.running)
        label(ctx, 'Press “Start the race” to measure', plot.left + 16, plot.y(64), INK.dim, 'left');
    },
    [series, highlight, progress.running]
  );

  const active = RECORDS.find((r) => r.id === highlight);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="Work against n on a log scale" />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => start(seed)} disabled={progress.running}>
            {series.dpll.length ? 'Run again' : 'Start the race'}
          </ActionButton>
          {progress.running && <ActionButton onClick={stop}>Stop</ActionButton>}
          <ActionButton
            onClick={() => {
              const next = seed + 1;
              setSeed(next);
              start(next);
            }}
            disabled={progress.running}
          >
            New formulas
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            <MathText>{progress.running
              ? `Measuring n = ${progress.n} · ${progress.elapsed.toFixed(1)} s`
              : progress.finished
                ? `Done in ${progress.elapsed.toFixed(1)} s`
                : ''}</MathText>
            {progress.unsat > 0 && ` · ${progress.unsat} unsatisfiable formulas skipped`}
            {progress.dropped.length > 0 &&
              ` · out of time budget: ${progress.dropped.map((a) => ALGOS.find((x) => x.key === a)!.name).join(', ')}`}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {ALGOS.map((a) => (
            <DemoStat
              key={a.key}
              tone={a.key === 'brute' ? undefined : a.key === 'dpll' ? 'cyan' : 'fuchsia'}
              value={fits[a.key] ? `${(2 ** fits[a.key]!.slope).toFixed(3)}ⁿ` : '—'}
              label={`${a.name}: fitted base (${a.unit})`}
            />
          ))}
        </div>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="px-2 py-1.5 font-medium">Year</th>
                <th className="px-2 py-1.5 font-medium">Worst-case 3-SAT record</th>
                <th className="px-2 py-1.5 font-medium">Time</th>
                <th className="hidden px-2 py-1.5 font-medium sm:table-cell">Kind</th>
              </tr>
            </thead>
            <tbody>
              {RECORDS.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setHighlight(highlight === r.id ? null : r.id)}
                  className={`cursor-pointer border-b last:border-0 hover:bg-primary/10 ${highlight === r.id ? 'bg-primary/15' : ''}`}
                >
                  <td className="px-2 py-1.5 tabular-nums"><MathText>{r.year}</MathText></td>
                  <td className="px-2 py-1.5">
                    <span className="mr-2 inline-block h-0.5 w-4 align-middle" style={{ background: r.colour }} />
                    <MathText>{r.who}</MathText>
                  </td>
                  <td className="px-2 py-1.5 font-mono"><MathText>{r.base}</MathText></td>
                  <td className="hidden px-2 py-1.5 text-muted-foreground sm:table-cell"><MathText>{r.kind}</MathText></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          <MathText>{active ? `${active.who}${active.year !== '—' ? ` (${active.year})` : ''}: ${active.note} ` : ''}</MathText>
          {fits.dpll ? (
            <>
              On these formulas DPLL grows like about <MathText>{(2 ** fits.dpll.slope).toFixed(2)}</MathText>ⁿ
              {fits.walk && <> and Schöning’s walk like about <MathText>{(2 ** fits.walk.slope).toFixed(2)}</MathText>ⁿ</>} — far below the
              worst-case lines. Random formulas are easier than the worst case these records are about; nobody knows
              how to beat 1.307ⁿ on every formula.
            </>
          ) : (
            'Click a row to highlight its line. The dashed lines are guarantees for every 3-SAT formula; the dots will be measurements on random ones.'
          )}
        </DemoCallout>
        <DemoNote>
          Each size uses {SAMPLES} random formulas with {ALPHA}·n clauses, keeping only satisfiable ones (checked by DPLL)
          so all three algorithms solve the same instances. Small dots are single formulas, big dots medians, solid lines
          least-squares fits for n ≥ 14. Brute-force work is the exact number of assignments counting order tries before
          the first solution — computed by a search, not by trying them all. An algorithm drops out when one size takes
          it more than {BUDGET_MS / 1000} s. The vertical axis is log₂, so cⁿ is a straight line of slope log₂ c.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
