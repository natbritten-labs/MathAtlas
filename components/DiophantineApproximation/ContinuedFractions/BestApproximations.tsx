'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { bestApproximationsFirstKind, bruteBestFirstKind, MAX_SWEEP_Q, sweep } from '@/lib/diophantine/approx';
import { numberCF, numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { NumberPicker, short } from '../shared/NumberPicker';
import { INK, disc, drawAxes, makePlot, superscript, useCanvas } from '../shared/canvas';

/**
 * Two meanings of “best”. A best approximation of the first kind is closer to α than every fraction
 * with a smaller denominator; of the second kind, it makes |qα − p| smaller than every smaller q
 * does. The second kind are exactly the convergents (Lagrange); the first kind add some
 * semiconvergents. Both lists are found by brute force over every q ≤ Q and compared with the
 * continued fraction.
 */

const OPTIONS: readonly NumberId[] = ['pi', 'e', 'cbrt2', 'sqrt2', 'phi', 'log2'];
const LOG_MAX = Math.log10(MAX_SWEEP_Q);

export function BestApproximations() {
  const [id, setId] = useState<NumberId>('pi');
  const [t, setT] = useState(2.3);
  const Q = Math.max(1, Math.min(MAX_SWEEP_Q, Math.round(10 ** t)));
  const alpha = useMemo(() => numberValue(id, 80), [id]);
  const terms = useMemo(() => numberCF(id, 80), [id]);
  const pts = useMemo(() => sweep(alpha, Q), [alpha, Q]);
  const brute = useMemo(() => bruteBestFirstKind(alpha, Q), [alpha, Q]);
  const fast = useMemo(() => bestApproximationsFirstKind(alpha, terms, BigInt(Q)), [alpha, terms, Q]);
  const agree = brute.length === fast.length && brute.every((b, i) => b.p === fast[i].p && BigInt(b.q) === fast[i].q);
  const second = pts.filter((p) => p.record);
  const semis = fast.filter((f) => f.kind === 'semi');

  const ref = useCanvas(
    (ctx, width, height) => {
      const xMax = Math.max(1, Math.log10(Q));
      const errs = pts.map((p) => Math.log10(Math.max(p.scaled, 1e-300)) - 2 * Math.log10(p.q));
      const yMin = Math.min(-2, Math.floor(Math.min(...errs)));
      const plot = makePlot(width, height, [0, xMax], [yMin, 0], { left: 50, right: 12, top: 12, bottom: 38 });
      const fmt = (v: number) => (v === 0 ? '1' : `10${superscript(v)}`);
      const xt = Array.from({ length: Math.floor(xMax) + 1 }, (_, k) => k);
      const yStep = -yMin > 8 ? 2 : 1;
      const yt: number[] = [];
      for (let k = 0; k >= yMin; k -= yStep) yt.push(k);
      drawAxes(ctx, plot, xt, yt, { xLabel: 'denominator q (log scale)', fmtX: fmt, fmtY: fmt });
      const r = pts.length > 3000 ? 1 : 1.8;
      pts.forEach((p, i) => disc(ctx, plot.x(Math.log10(p.q)), plot.y(errs[i]), r, INK.muted));
      // staircase of the running best
      ctx.strokeStyle = INK.dim;
      ctx.lineWidth = 1;
      ctx.beginPath();
      fast.forEach((f, i) => {
        const x = plot.x(Math.log10(Number(f.q)));
        const y = plot.y(f.log10err);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        const next = fast[i + 1];
        ctx.lineTo(next ? plot.x(Math.log10(Number(next.q))) : plot.left + plot.width, y);
      });
      ctx.stroke();
      for (const f of fast) disc(ctx, plot.x(Math.log10(Number(f.q))), plot.y(f.log10err), 4.5, f.kind === 'semi' ? INK.semi : INK.convergent);
      ctx.strokeStyle = INK.target;
      ctx.lineWidth = 1.5;
      for (const s of second) {
        ctx.beginPath();
        ctx.arc(plot.x(Math.log10(s.q)), plot.y(Math.log10(Math.max(s.scaled, 1e-300)) - 2 * Math.log10(s.q)), 7.5, 0, 2 * Math.PI);
        ctx.stroke();
      }
    },
    [pts, fast, second, Q]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas ref={ref} className="h-[290px] w-full rounded" role="img" aria-label={`Errors of the nearest fraction for every denominator up to ${Q}, with the best approximations marked`} />
        <div className="flex flex-wrap gap-1 font-mono text-xs" aria-label="best approximations of the first kind">
          {fast.slice(-24).map((f) => (
            <span key={`${f.p}/${f.q}`} className={`rounded px-1.5 py-0.5 ${f.kind === 'semi' ? 'bg-amber-500/20 text-amber-700 dark:text-amber-200' : 'bg-teal-500/15 text-teal-700 dark:text-teal-200'}`}>
              {short(f.p)}/{short(f.q)}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fast.length} label="first kind: closer than any smaller q" />
          <DemoStat value={semis.length} label="of which semiconvergents" tone="amber" />
          <DemoStat value={second.length} label="second kind: records of |qα − p|" tone="teal" />
          <DemoStat value={agree ? 'agrees' : 'differs'} label={`brute force over ${Q.toLocaleString('en-US')} q vs continued fraction`} alarming={!agree} />
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="largest denominator Q (log scale)" min={0} max={LOG_MAX} step={0.01} value={t} displayValue={Q.toLocaleString('en-US')} onValueChange={setT} />
        <Legend>
          <Key colour={INK.muted}>|α − p/q| for the nearest p, every q</Key>
          <Key colour={INK.convergent}>convergent</Key>
          <Key colour={INK.semi}>semiconvergent</Key>
          <Key colour={INK.target}>ringed: best of the second kind</Key>
        </Legend>
        <BestCallout id={id} Q={Q} first={fast.length} semis={semis.map((s) => `${short(s.p)}/${short(s.q)}`)} second={second.length} />
        <DemoNote>
          The grey dots come from trying every q up to Q with α to 80 certain digits; the coloured ones from the continued fraction alone. The two lists
          of best approximations of the first kind are compared entry by entry.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function BestCallout({ id, Q, first, semis, second }: { id: NumberId; Q: number; first: number; semis: string[]; second: number }) {
  const name = NUMBERS[id].label;
  if (!semis.length) {
    return (
      <DemoCallout tone="teal">
        Up to q = {Q.toLocaleString('en-US')}, {name} has {first} best approximations of the first kind and {second} of the second, and they are the same
        fractions: the convergents. {id === 'phi' ? 'With every partial quotient equal to 1 there are no semiconvergents at all.' : 'Push Q further: a partial quotient of 2 or more brings in semiconvergents.'}
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="teal">
      Up to q = {Q.toLocaleString('en-US')}, {name} has {first} best approximations of the first kind, and {semis.length} of them are semiconvergents, in amber
      ({semis.slice(0, 4).join(', ')}
      {semis.length > 4 ? ', …' : ''}). They are closer to {name} than any earlier fraction, but they never set a record for |qα − p|: only the {second}{' '}
      ringed convergents do.
    </DemoCallout>
  );
}
