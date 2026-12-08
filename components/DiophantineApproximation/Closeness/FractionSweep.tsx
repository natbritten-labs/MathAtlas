'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { dirichletHits, MAX_SWEEP_Q, sweep } from '@/lib/diophantine/approx';
import { numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { NumberPicker, short } from '../shared/NumberPicker';
import { INK, disc, drawAxes, label, makePlot, superscript, useCanvas } from '../shared/canvas';

/**
 * For every denominator q up to Q, the nearest fraction p/q and its error, scaled by q²:
 * q²·|α − p/q| = q·‖qα‖. Below the rose line at 1 the fraction beats 1/q². Dirichlet says that
 * happens infinitely often; the record-setters are the convergents.
 */

const OPTIONS: readonly NumberId[] = ['pi', 'sqrt2', 'phi', 'e', 'cbrt2'];
const LOG_MAX = Math.log10(MAX_SWEEP_Q);

export function FractionSweep() {
  const [id, setId] = useState<NumberId>('pi');
  const [t, setT] = useState(2.5);
  const Q = Math.max(1, Math.min(MAX_SWEEP_Q, Math.round(10 ** t)));
  const alpha = useMemo(() => numberValue(id, 60), [id]);
  const pts = useMemo(() => sweep(alpha, Q), [alpha, Q]);
  const hits = dirichletHits(pts);
  const records = pts.filter((p) => p.record && p.q > 1);
  const best = records.reduce((b, p) => (p.scaled < b.scaled ? p : b), pts[0]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const xMax = Math.max(1, Math.log10(Q));
      const ly = (v: number) => Math.log10(Math.max(v, 1e-12));
      const minL = Math.min(...pts.map((p) => ly(p.scaled)));
      const yMin = Math.max(-6, Math.min(-1, Math.floor(minL)));
      const yMax = Math.max(1, Math.ceil(Math.log10(Q / 2) + 0.2));
      const plot = makePlot(width, height, [0, xMax], [yMin, yMax], { left: 46, right: 12, top: 14, bottom: 38 });
      const xt: number[] = [];
      for (let k = 0; k <= Math.floor(xMax); k++) xt.push(k);
      const yt: number[] = [];
      const yStep = yMax - yMin > 6 ? 2 : 1;
      for (let k = yMin; k <= yMax; k += yStep) yt.push(k);
      const pow = (v: number) => (v === 0 ? '1' : `10${superscript(v)}`);
      drawAxes(ctx, plot, xt, yt, { xLabel: 'denominator q (log scale)', fmtX: pow, fmtY: pow });
      // Below the rose line, p/q is closer than 1/q².
      ctx.fillStyle = INK.boundSoft;
      ctx.fillRect(plot.left, plot.y(0), plot.width, plot.y(yMin) - plot.y(0));
      ctx.strokeStyle = INK.bound;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      const r = pts.length > 3000 ? 1 : pts.length > 400 ? 1.5 : 2.5;
      for (const p of pts) {
        if (p.record) continue;
        disc(ctx, plot.x(Math.log10(p.q)), plot.y(Math.max(yMin, ly(p.scaled))), r, INK.muted);
      }
      for (const p of pts) {
        if (!p.record) continue;
        disc(ctx, plot.x(Math.log10(p.q)), plot.y(Math.max(yMin, ly(p.scaled))), 4, INK.convergent);
      }
      label(ctx, 'closer than 1/q²', plot.left + 6, plot.y(0) + 11, INK.bound);
      const lastRec = records[records.length - 1];
      if (lastRec) {
        const x = plot.x(Math.log10(lastRec.q));
        const right = x > plot.left + plot.width * 0.6;
        label(ctx, `${short(lastRec.p)}/${short(lastRec.q)}`, x + (right ? -8 : 8), plot.y(Math.max(yMin, ly(lastRec.scaled))), INK.convergent, right ? 'right' : 'left');
      }
    },
    [pts, Q, records]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label={`q squared times the error of the nearest fraction, for every q up to ${Q}`} />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={Q.toLocaleString('en-US')} label="denominators tried" />
          <DemoStat value={records.length + 1} label="records (convergents)" />
          <DemoStat value={hits.toLocaleString('en-US')} label="q with q²·|α − p/q| < 1" tone="rose" />
          <DemoStat value={`${short(best.p)}/${short(best.q)}`} label="smallest q²·|α − p/q| so far" />
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="largest denominator Q (log scale)" min={0} max={LOG_MAX} step={0.01} value={t} displayValue={Q.toLocaleString('en-US')} onValueChange={setT} />
        <Legend>
          <Key colour={INK.muted}>nearest p/q for each q</Key>
          <Key colour={INK.convergent}>a new record: a convergent</Key>
          <Key colour={INK.bound}>the 1/q² line is at height 1</Key>
        </Legend>
        <SweepCallout id={id} Q={Q} bestScaled={best.scaled} bestP={best.p} bestQ={best.q} records={records.length + 1} latest={records[records.length - 1] ?? pts[0]} />
        <DemoNote>
          Height is q²·|α − p/q| = q·‖qα‖ on a log scale, where ‖x‖ is the distance to the nearest integer, computed from α to 60 certain digits in
          BigInt arithmetic. A typical fraction is about 1/(4q) away, so the grey cloud rises like q/4; the question is how far below the rose line the dips go.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SweepCallout({
  id,
  Q,
  bestScaled,
  bestP,
  bestQ,
  records,
  latest,
}: {
  id: NumberId;
  Q: number;
  bestScaled: number;
  bestP: bigint;
  bestQ: number;
  records: number;
  latest: { p: bigint; q: number; scaled: number };
}) {
  const name = NUMBERS[id].label;
  if (Q < 8) {
    return <DemoCallout>With only {Q} denominators there is little to see. Slide Q up: the grey cloud climbs with q, and a few teal dots stay below the rose line.</DemoCallout>;
  }
  if (id === 'pi' && Q >= 113) {
    return (
      <DemoCallout tone="teal">
        At q = 113 the dot for 355/113 falls to {(113 * 113 * Math.abs(Math.PI - 355 / 113)).toFixed(4)}, far below the rest. π’s next partial quotient is
        292, so no denominator brings qπ closer to a whole number until q = 33,102. {records} records so far, every one a convergent of π.
      </DemoCallout>
    );
  }
  if (id === 'phi' || id === 'sqrt2') {
    return (
      <DemoCallout tone="teal">
        The records for {name} level off instead of diving: the latest, {short(latest.p)}/{short(latest.q)}, sits at {latest.scaled.toFixed(4)}, and they settle on{' '}
        {id === 'phi' ? '1/√5 ≈ 0.4472' : '1/√8 ≈ 0.3536'}. The lowest, {bestScaled.toFixed(4)} at {short(bestP)}/{short(bestQ)}, came early and is never beaten.
        {id === 'phi' ? ' No number keeps its fractions further away; see The Golden Ratio Is Hardest.' : ''}
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="teal">
      The record low for {name} up to {Q.toLocaleString('en-US')} is {bestScaled.toFixed(5)}, at {short(bestP)}/{short(bestQ)}. Each teal record is a convergent of
      the continued fraction, and there are infinitely many, which is Dirichlet’s theorem in action.
    </DemoCallout>
  );
}
