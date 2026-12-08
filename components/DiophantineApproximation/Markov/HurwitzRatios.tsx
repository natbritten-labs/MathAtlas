'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { numberCF, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { convergents } from '@/lib/diophantine/cf';
import { hurwitzRatios } from '@/lib/diophantine/markov';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { Frac, NumberPicker } from '../shared/NumberPicker';

/**
 * qₙ²·|α − pₙ/qₙ| at each convergent, against the constants of Hurwitz (1/√5) and Markov (1/√8,
 * 5/√221). Bars below the chosen line are convergents that beat it.
 */

const OPTIONS: readonly NumberId[] = ['phi', 'sqrt2', 'sqrt3', 'e', 'pi', 'cbrt2'];

const BOUNDS = [
  { id: 'hurwitz', label: '1/√5', value: 1 / Math.sqrt(5), note: 'Hurwitz (1891)' },
  { id: 'eight', label: '1/√8', value: 1 / Math.sqrt(8), note: 'Markov: every α not equivalent to φ' },
  { id: '221', label: '5/√221', value: 5 / Math.sqrt(221), note: 'Markov: the third constant' },
] as const;
type BoundId = (typeof BOUNDS)[number]['id'];

/** Convergents before this index are ignored when counting: the theorems are about the long run. */
const SKIP = 4;

export function HurwitzRatios() {
  const [id, setId] = useState<NumberId>('phi');
  const [n, setN] = useState(24);
  const [boundId, setBoundId] = useState<BoundId>('hurwitz');
  const bound = BOUNDS.find((b) => b.id === boundId)!;

  const data = useMemo(() => {
    const terms = numberCF(id, 240);
    const ratios = hurwitzRatios(terms.map(Number));
    return { ratios, conv: convergents(terms) };
  }, [id]);
  const shown = data.ratios.slice(0, Math.min(n, data.ratios.length));
  const late = shown.filter((r) => r.n >= SKIP);
  const beats = late.filter((r) => r.ratio < bound.value);
  const minLate = late.length ? Math.min(...late.map((r) => r.ratio)) : Number.NaN;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.5, shown.length - 0.5], [0, 1], { left: 44, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [], [0, 0.25, 0.5, 0.75, 1], { xLabel: 'convergent n', fmtY: (v) => v.toFixed(2) });
      const w = plot.width / Math.max(1, shown.length);
      shown.forEach((r, i) => {
        const v = Math.min(1, r.ratio);
        const below = r.ratio < bound.value;
        const top = plot.y(v);
        ctx.fillStyle = r.n < SKIP ? INK.muted : below ? INK.convergent : INK.convergentSoft;
        ctx.fillRect(plot.x(i) - w * 0.4, top, Math.max(1, w * 0.8), plot.y(0) - top);
      });
      const step = Math.max(1, Math.ceil(shown.length / Math.max(4, Math.floor(plot.width / 32))));
      for (let i = 0; i < shown.length; i += step) label(ctx, String(shown[i].n), plot.x(i), plot.top + plot.height + 12, INK.dim, 'center');
      ctx.strokeStyle = INK.bound;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(bound.value));
      ctx.lineTo(plot.left + plot.width, plot.y(bound.value));
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `${bound.label} = ${bound.value.toFixed(4)}`, plot.left + plot.width - 4, plot.y(bound.value) - 10, INK.bound, 'right');
    },
    [shown, bound]
  );

  const last = shown[shown.length - 1];
  const lastConv = last ? data.conv[last.n] : undefined;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label="q squared times the error at each convergent" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`${beats.length} of ${late.length}`} label={`convergents from n = ${SKIP} below ${bound.label}`} />
          <DemoStat value={Number.isFinite(minLate) ? minLate.toFixed(5) : '—'} label={`smallest q²|α − p/q| from n = ${SKIP}`} />
          <DemoStat value={last ? last.ratio.toFixed(5) : '—'} label={`at n = ${last?.n ?? 0}`} />
          <div className="col-span-2 text-xs text-muted-foreground">
            p/q at n = {last?.n ?? 0}: {lastConv ? <Frac p={lastConv.p} q={lastConv.q} className="text-foreground" /> : '—'}
          </div>
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <OptionGroup aria-label="constant" value={boundId} onValueChange={setBoundId} options={BOUNDS.map((b) => ({ value: b.id, label: b.label }))} />
        <LabeledSlider label="convergents shown" min={8} max={60} value={n} onValueChange={setN} />
        <Legend>
          <Key colour={INK.convergent}>q²|α − p/q| below the line</Key>
          <Key colour={INK.convergentSoft}>above it</Key>
          <Key colour={INK.muted}>first {SKIP} convergents, not counted</Key>
          <Key colour={INK.bound} dashed>
            {bound.note}
          </Key>
        </Legend>
        <HurwitzCallout id={id} boundId={boundId} beats={beats.length} late={late.length} minLate={minLate} />
        <DemoNote>
          Each bar is computed exactly from the continued fraction: qₙ²·|α − pₙ/qₙ| = 1/(αₙ₊₁ + qₙ₋₁/qₙ), where αₙ₊₁ = [aₙ₊₁; aₙ₊₂, …] is the
          tail. Partial quotients come from {NUMBERS[id].label} computed to 240 certain digits in BigInt.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function HurwitzCallout({ id, boundId, beats, late, minLate }: { id: NumberId; boundId: BoundId; beats: number; late: number; minLate: number }) {
  if (id === 'phi' && boundId === 'hurwitz') {
    return (
      <DemoCallout>
        Every partial quotient of φ is 1, so the bars settle on 1/√5 itself, alternately just above and just below it ({beats} of {late} dip under).
        The lowest is {minLate.toFixed(6)}. Draw the line even slightly lower than 1/√5 and, after a few terms, no bar of φ would get under it: 1/√5
        is the best constant that works for every number.
      </DemoCallout>
    );
  }
  if (id === 'phi') {
    return (
      <DemoCallout>
        {boundId === 'eight'
          ? 'Against 1/√8, φ has no convergents below the line once it settles. Markov’s theorem says this is exactly the exception: φ and the numbers whose continued fractions end in 1s are the only ones that miss the second constant.'
          : 'Against 5/√221, φ has no convergents below the line once it settles. Markov’s theorem says the numbers that miss the third constant are exactly those equivalent to φ or to √2: continued fractions ending in all 1s or all 2s.'}
      </DemoCallout>
    );
  }
  if (id === 'sqrt2' && boundId !== 'hurwitz') {
    return (
      <DemoCallout>
        √2 = [1; 2, 2, 2, …], and its bars settle on 1/√8 = {(1 / Math.sqrt(8)).toFixed(5)}, alternating around it ({beats} of {late} below{' '}
        {boundId === 'eight' ? '1/√8' : '5/√221'}). √2 plays for the second constant the part φ plays for the first.
      </DemoCallout>
    );
  }
  if (id === 'e' || id === 'pi') {
    return (
      <DemoCallout tone="emerald">
        {id === 'e' ? 'e has partial quotients 1, 2k, 1 growing without bound' : 'π has occasional large partial quotients (292 at n = 4)'}, and every
        large aₙ₊₁ makes a short bar: {beats} of {late} bars fall below the line. Numbers with unbounded partial quotients beat every constant, so they
        are not badly approximable.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      {beats} of {late} convergents of {NUMBERS[id].label} beat the line, and the smallest bar from n = {SKIP} is {minLate.toFixed(5)}. Hurwitz’s
      theorem promises infinitely many bars under 1/√5 for every number; switch to φ to see the one case where the promise is only just kept.
    </DemoCallout>
  );
}
