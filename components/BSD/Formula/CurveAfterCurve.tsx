'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CATALOGUE } from '@/lib/bsd/catalogue';
import { computeBreakdown, formatDistance, formatFixed, summariseSha } from '@/lib/bsd/formula-display';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { DistanceFromSquare, ShaOnSquares, type PlotRow } from './ShaPlots';

/**
 * Curve after curve: the whole formula for every catalogue curve, one curve
 * per tick, filling a table and a plot of the computed order of Sha against
 * the perfect squares. The three curves with Sha of order 4, 9 and 16 are
 * picked out in red.
 */

const SECONDS_PER_CURVE = 0.22;
const NONTRIVIAL = new Set(CATALOGUE.filter((c) => c.sha > 1).map((c) => c.label));

interface Row extends PlotRow {
  ms: number;
}

type View = 'sha' | 'distance';

export function CurveAfterCurve() {
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [view, setView] = useState<View>('sha');
  const [selected, setSelected] = useState<string | null>('571a1');
  const clock = useRef(0);

  // Start the run once the page is showing, so nothing computed in floating point is part of the first paint.
  useEffect(() => setRunning(true), []);

  const next = () => {
    if (rows.length >= CATALOGUE.length) return;
    const entry = CATALOGUE[rows.length];
    const t0 = performance.now();
    const b = computeBreakdown(entry);
    const ms = performance.now() - t0;
    const out = [...rows, { label: entry.label, b, ms }];
    setRows(out);
    if (out.length >= CATALOGUE.length) setRunning(false);
  };

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current >= SECONDS_PER_CURVE) {
      clock.current = 0;
      next();
    }
  }, running);

  const reset = () => {
    setRunning(false);
    setRows([]);
    clock.current = 0;
  };

  const summary = useMemo(() => summariseSha(rows), [rows]);
  const complete = rows.length === CATALOGUE.length;
  const totalMs = rows.reduce((s, r) => s + r.ms, 0);
  const plotRows: PlotRow[] = rows;

  return (
    <DemoFrame>
      <div className="grid gap-4 bg-[#050510] p-4 xl:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0 space-y-2">
          <div className="h-1.5 w-full overflow-hidden rounded bg-slate-800" role="progressbar" aria-valuemin={0} aria-valuemax={CATALOGUE.length} aria-valuenow={rows.length} aria-label="Curves computed">
            <div className="h-full bg-amber-400 transition-all" style={{ width: `${(100 * rows.length) / CATALOGUE.length}%` }} />
          </div>
          <div className="relative max-h-[420px] overflow-auto">
            <table className="w-full min-w-[700px] text-xs tabular-nums text-slate-200">
              <caption className="mb-1 text-left text-xs text-slate-400">
                Every term computed live, one curve at a time (select a row to find it in the plot)
              </caption>
              <thead className="sticky top-0 bg-[#050510]">
                <tr className="text-left text-slate-400">
                  <th className="px-1.5 py-1 font-normal">curve</th>
                  <th className="px-1.5 py-1 text-center font-normal">r</th>
                  <th className="px-1.5 py-1 text-right font-normal" style={{ color: INK.analytic }}>
                    L<sup>(r)</sup>(E, 1)/r!
                  </th>
                  <th className="px-1.5 py-1 text-right font-normal" style={{ color: INK.period }}>
                    Ω
                  </th>
                  <th className="px-1.5 py-1 text-right font-normal" style={{ color: INK.generator }}>
                    R
                  </th>
                  <th className="px-1.5 py-1 text-right font-normal" style={{ color: INK.tamagawa }}>
                    ∏c<sub>p</sub>
                  </th>
                  <th className="px-1.5 py-1 text-right font-normal" style={{ color: INK.torsion }}>
                    #tors
                  </th>
                  <th className="px-1.5 py-1 text-right font-normal" style={{ color: INK.sha }}>
                    #Sha computed
                  </th>
                  <th className="px-1.5 py-1 text-right font-normal">distance from a square</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {CATALOGUE.map((c, i) => {
                  const row = rows[i];
                  const b = row?.b;
                  const isSel = selected === c.label;
                  return (
                    <tr
                      key={c.label}
                      onClick={() => setSelected(c.label)}
                      className={cn(
                        'cursor-pointer border-t border-slate-800',
                        NONTRIVIAL.has(c.label) && 'bg-red-500/10',
                        isSel && 'outline outline-1 outline-amber-400',
                        !b && 'text-slate-600',
                      )}
                      aria-selected={isSel}
                    >
                      <td className="px-1.5 py-1" style={{ color: NONTRIVIAL.has(c.label) ? INK.sha : undefined }}>
                        {c.label}
                      </td>
                      <td className="px-1.5 py-1 text-center">{b ? b.analyticRank : '·'}</td>
                      <td className="px-1.5 py-1 text-right">{b ? formatFixed(b.leading, 8) : i === rows.length && running ? 'computing…' : '·'}</td>
                      <td className="px-1.5 py-1 text-right">{b ? formatFixed(b.realPeriod, 8) : '·'}</td>
                      <td className="px-1.5 py-1 text-right">{b ? formatFixed(b.regulator, 8) : '·'}</td>
                      <td className="px-1.5 py-1 text-right">{b ? b.tamagawaProduct : '·'}</td>
                      <td className="px-1.5 py-1 text-right">{b ? b.torsionOrder : '·'}</td>
                      <td className="px-1.5 py-1 text-right font-bold" style={{ color: b && NONTRIVIAL.has(c.label) ? INK.sha : undefined }}>
                        {b ? formatFixed(b.shaAnalytic, 10) : '·'}
                      </td>
                      <td className="px-1.5 py-1 text-right">{b?.nearest ? `${formatDistance(b.nearest.error)} from ${b.nearest.square}` : b ? '—' : '·'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <OptionGroup
            aria-label="Plot"
            options={[
              { value: 'sha' as View, label: 'order of Sha' },
              { value: 'distance' as View, label: 'distance from a square' },
            ]}
            value={view}
            onValueChange={setView}
          />
          {view === 'sha' ? (
            <ShaOnSquares curves={CATALOGUE} rows={plotRows} selected={selected} highlight={NONTRIVIAL} />
          ) : (
            <DistanceFromSquare curves={CATALOGUE} rows={plotRows} selected={selected} highlight={NONTRIVIAL} />
          )}
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (complete) {
              reset();
              setRunning(true);
            } else setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            next();
          }}
          onReset={reset}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${rows.length} / ${CATALOGUE.length}`} label="curves computed" />
          <DemoStat value={rows.length ? formatDistance(summary.worstDistance) : '—'} label="largest distance from a perfect square" tone="rose" />
          <DemoStat value={rows.length ? summary.nontrivial.length : '—'} label="curves whose Sha comes out above 1" tone="rose" />
          <DemoStat value={rows.length ? `${Math.max(1, Math.round(totalMs))} ms` : '—'} label="time for every term of every row so far" />
        </div>
        {complete && (
          <DemoCallout tone="rose">
            {summary.allSquares
              ? `${summary.count} curves, every computed order of Sha within 10⁻⁶ of a perfect square (the largest distance is ${formatDistance(summary.worstDistance)}). Three are not 1: ${summary.nontrivial.join(', ')}, with predicted orders 4, 9 and 16.`
              : 'Not every computed order of Sha landed within 10⁻⁶ of a perfect square here, which would need checking.'}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.point}>Sha computed as 1</Key>
          <Key colour={INK.sha}>Sha computed above 1 (571a1, 182b3, 210e8)</Key>
          <Key colour={INK.sha} dashed>
            the perfect squares
          </Key>
        </Legend>
        <DemoNote>
          These are the orders of Sha the formula predicts. For every curve here of rank 0 or 1 the prediction is proved: Creutz and Miller (2012) proved the
          whole formula for all curves of rank 0 or 1 with conductor below 5000, building on Heegner points and descents. For the curves of rank 2, 3 and 4 it is a
          prediction, and not even the finiteness of Sha is known. The ranks r are orders of vanishing judged numerically.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
