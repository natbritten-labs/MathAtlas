'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { getEntry } from '@/lib/bsd/catalogue';
import { lCoefficients, lDataOf } from '@/lib/bsd/formula';
import { digitsCorrect, fastSeriesL1, fastSeriesLength, fastSeriesLprime1, taylorAtOne, type SeriesRun } from '@/lib/bsd/l-series';
import { lValue } from '@/lib/langlands/lfunction';
import { INK, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fixed, num, powerOfTen, useAfterMount } from './shared';

/**
 * Reaching the centre: the fast series for L(E, 1) (root number +1) or L′(E, 1) (root number −1),
 * added term by term. Each term is a bar on a log scale, shrinking like e^(−2πn/√N); the digits that
 * agree with the value from the modular integral climb as terms are added. A larger conductor needs
 * more terms, about √N of them.
 */

const CURVES = ['11a1', '37b1', '571a1', '37a1', '43a1', '65a1'] as const;
type CurveId = (typeof CURVES)[number];

/** Common horizontal scale for every curve, so conductors can be compared. */
const N_AXIS = 160;
const Y_LOW = -17;

interface CurveRun {
  run: SeriesRun;
  /** The value the series should reach, from the modular integral. */
  reference: number;
  /** L(E, 1) from the integral (0 for root number −1). */
  lAtOne: number;
  /** Terms needed for 10 correct digits. */
  termsFor10: number;
}

function computeRun(id: CurveId): CurveRun {
  const e = getEntry(id);
  const a = lCoefficients(e.curve, fastSeriesLength(e.conductor));
  const plus = e.rank % 2 === 0;
  const run = plus ? fastSeriesL1(a, e.conductor) : fastSeriesLprime1(a, e.conductor);
  const data = lDataOf(e);
  const reference = taylorAtOne(data, 1)[plus ? 0 : 1];
  const i = run.partial.findIndex((p) => digitsCorrect(p, reference) >= 10);
  return { run, reference, lAtOne: lValue(data, 1), termsFor10: i < 0 ? run.partial.length : i + 1 };
}

export function ReachingTheCentre() {
  const [id, setId] = useState<CurveId>('11a1');
  const all = useAfterMount(() => Object.fromEntries(CURVES.map((c) => [c, computeRun(c)])) as Record<CurveId, CurveRun>, 'all');
  const entry = getEntry(id);
  const plus = entry.rank % 2 === 0;
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Curve"
          options={CURVES.map((c) => ({ value: c, label: `${c} (N = ${getEntry(c).conductor}, w = ${getEntry(c).rank % 2 === 0 ? '+1' : '−1'})` }))}
          value={id}
          onValueChange={setId}
        />
        <div className="text-xs text-muted-foreground">
          {entry.equation}. Root number {plus ? '+1' : '−1'}, so the series computes{' '}
          {plus ? (
            <>
              L(E, 1) = 2 Σ (a<sub>n</sub>/n) e<sup>−2πn/√N</sup>.
            </>
          ) : (
            <>
              L′(E, 1) = 2 Σ (a<sub>n</sub>/n) E<sub>1</sub>(2πn/√N).
            </>
          )}
        </div>
      </DemoControls>
      {all ? <SeriesPanel key={id} id={id} runs={all} /> : <div className="p-4 text-sm text-muted-foreground">computing the series…</div>}
    </DemoFrame>
  );
}

function SeriesPanel({ id, runs }: { id: CurveId; runs: Record<CurveId, CurveRun> }) {
  const entry = getEntry(id);
  const plus = entry.rank % 2 === 0;
  const { run, reference, lAtOne, termsFor10 } = runs[id];
  const total = run.terms.length;
  const [k, setK] = useState(0);
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(false);
  const [clock, setClock] = useState(0);

  useAnimationLoop((dt) => {
    const rate = fast ? 40 : 8;
    const next = clock + dt * rate;
    const whole = Math.floor(next);
    if (whole > 0) {
      const target = Math.min(total, k + whole);
      setK(target);
      if (target >= total) setRunning(false);
    }
    setClock(next - whole);
  }, running);

  const partial = k > 0 ? run.partial[k - 1] : 0;
  const digits = k > 0 ? Math.floor(digitsCorrect(partial, reference)) : 0;
  const quantity = plus ? 'L(E, 1)' : 'L′(E, 1)';

  return (
    <>
      <div className="space-y-3 p-4">
        <SeriesCanvas id={id} run={run} reference={reference} k={k} termsFor10={termsFor10} />
        <DigitStrip partial={partial} reference={reference} k={k} />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (k >= total) setK(0);
            setRunning((r) => !r);
          }}
          onStep={() => setK((v) => Math.min(total, v + 1))}
          onReset={() => {
            setRunning(false);
            setK(0);
            setClock(0);
          }}
        >
          <ActionButton onClick={() => setFast((f) => !f)}>{fast ? 'Speed: 40 terms/s' : 'Speed: 8 terms/s'}</ActionButton>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${k} / ${total}`} label={`terms added, of the ${total} that matter`} />
          <DemoStat value={k > 0 ? fixed(partial, 12) : '—'} label={`partial sum for ${quantity}`} tone="fuchsia" />
          <DemoStat value={k > 0 ? (digits >= 15 ? '15+' : digits) : '—'} label="digits agreeing with the check" tone="fuchsia" />
          <DemoStat value={fixed(reference, 12)} label={`${quantity} from the modular integral (the check)`} />
        </div>
        {!plus && (
          <DemoCallout tone="fuchsia">
            Here the root number is −1, so the functional equation reads Λ(s) = −Λ(2 − s). At s = 1 that says Λ(1) = −Λ(1), so Λ(1) = 0 and L(E, 1) = 0
            exactly, by symmetry, whatever the coefficients. (The integral gives {num(lAtOne, 3)}.) The first thing worth computing is the slope, L′(E, 1), and that is
            what this series adds up.
          </DemoCallout>
        )}
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[420px] text-xs tabular-nums">
            <caption className="mb-1 text-left text-xs text-muted-foreground">Terms needed for 10 correct digits grow in proportion to √N</caption>
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="px-2 py-1 font-normal">curve</th>
                <th className="px-2 py-1 text-right font-normal">conductor N</th>
                <th className="px-2 py-1 text-right font-normal">√N</th>
                <th className="px-2 py-1 text-right font-normal">terms for 10 digits</th>
                <th className="px-2 py-1 text-right font-normal">value</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {CURVES.map((c) => {
                const e = getEntry(c);
                return (
                  <tr key={c} style={{ color: c === id ? INK.analytic : undefined }}>
                    <td className="px-2 py-0.5">{c}</td>
                    <td className="px-2 py-0.5 text-right">{e.conductor}</td>
                    <td className="px-2 py-0.5 text-right">{Math.sqrt(e.conductor).toFixed(1)}</td>
                    <td className="px-2 py-0.5 text-right">{runs[c].termsFor10}</td>
                    <td className="px-2 py-0.5 text-right">
                      {e.rank % 2 === 0 ? 'L' : 'L′'} = {fixed(runs[c].reference, 8)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={INK.analytic}>positive terms, partial sums</Key>
          <Key colour={INK.sum}>negative terms</Key>
          <Key colour={INK.accent}>the term just added</Key>
        </Legend>
        <DemoNote>
          Bars show log<sub>10</sub> of the size of each term, on a common scale of 160 terms for every curve. The a<sub>n</sub> come from point counts; the check is the
          same number from the integral of the theta series (for L′, its derivative), computed independently.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function SeriesCanvas({ id, run, reference, k, termsFor10 }: { id: string; run: SeriesRun; reference: number; k: number; termsFor10: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const split = Math.round(height * 0.56);
      const top = makePlot(width, split, [0, N_AXIS], [Y_LOW, 1], { left: 44, right: 12, top: 18, bottom: 22 });
      drawAxes(ctx, top, [0, 40, 80, 120, 160], [-15, -10, -5, 0], { fmtY: (v) => powerOfTen(v) });
      const slot = top.width / N_AXIS;
      for (let n = 1; n <= k; n++) {
        const t = run.terms[n - 1];
        if (t === 0) continue;
        const lg = Math.max(Y_LOW, Math.log10(Math.abs(t)));
        const x = top.x(n - 0.5);
        const y = top.y(lg);
        ctx.fillStyle = n === k ? INK.accent : t > 0 ? INK.analytic : INK.sum;
        ctx.fillRect(x - Math.max(0.6, slot * 0.35), y, Math.max(1.2, slot * 0.7), top.y(Y_LOW) - y);
      }
      label(ctx, `${id}: size of term n (log scale)`, top.left + 6, 10, INK.dim);
      if (run.terms.length < N_AXIS) {
        ctx.save();
        ctx.strokeStyle = INK.muted;
        ctx.setLineDash([3, 3]);
        const xe = top.x(run.terms.length);
        ctx.beginPath();
        ctx.moveTo(xe, top.top);
        ctx.lineTo(xe, top.top + top.height);
        ctx.stroke();
        ctx.restore();
      }

      // Digits agreeing with the check, as the terms are added.
      ctx.save();
      ctx.translate(0, split);
      const bottom = makePlot(width, height - split, [0, N_AXIS], [0, 16], { left: 44, right: 12, top: 14, bottom: 30 });
      drawAxes(ctx, bottom, [0, 40, 80, 120, 160], [0, 5, 10, 15], { xLabel: 'terms added, n' });
      ctx.strokeStyle = INK.muted;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(bottom.left, bottom.y(10));
      ctx.lineTo(bottom.left + bottom.width, bottom.y(10));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = INK.analytic;
      ctx.lineWidth = 2;
      ctx.beginPath();
      let prevY = bottom.y(0);
      ctx.moveTo(bottom.x(0), prevY);
      for (let n = 1; n <= k; n++) {
        const d = Math.min(16, digitsCorrect(run.partial[n - 1], reference));
        const y = bottom.y(d);
        ctx.lineTo(bottom.x(n - 1), prevY);
        ctx.lineTo(bottom.x(n - 1), y);
        prevY = y;
      }
      if (k > 0) ctx.lineTo(bottom.x(k), prevY);
      ctx.stroke();
      if (k >= termsFor10) {
        const x = bottom.x(termsFor10 - 1);
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.arc(x, bottom.y(10), 4, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, `10 digits after ${termsFor10} terms`, Math.min(x + 8, bottom.left + bottom.width - 150), bottom.y(10) - 12, INK.accent);
      }
      label(ctx, 'digits agreeing', bottom.left + 6, bottom.top + 8, INK.dim);
      ctx.restore();
    },
    [id, run, reference, k, termsFor10],
  );
  return (
    <canvas
      ref={ref}
      className="h-[380px] w-full rounded-lg"
      aria-label="Bars showing the size of each term of the fast series on a log scale, and below, the number of digits of the partial sum that agree with the check value."
    />
  );
}

/** The partial sum written out, with the digits that agree with the check in colour. */
function DigitStrip({ partial, reference, k }: { partial: number; reference: number; k: number }) {
  const a = k > 0 ? fixed(partial, 14) : '';
  const b = fixed(reference, 14);
  let same = 0;
  while (same < a.length && a[same] === b[same]) same++;
  return (
    <div className="relative overflow-x-auto rounded-lg border border-border/50 px-3 py-2 font-mono text-sm tabular-nums">
      <div className="whitespace-nowrap">
        <span className="mr-2 font-sans text-xs text-muted-foreground">partial sum</span>
        {k === 0 ? (
          <span className="text-muted-foreground">press Step or Play</span>
        ) : (
          <>
            <span style={{ color: INK.analytic }}>{a.slice(0, same)}</span>
            <span className="text-muted-foreground">{a.slice(same)}</span>
          </>
        )}
      </div>
      <div className="whitespace-nowrap">
        <span className="mr-2 font-sans text-xs text-muted-foreground">check value</span>
        <span style={{ color: INK.measured }}>{b}</span>
      </div>
    </div>
  );
}
