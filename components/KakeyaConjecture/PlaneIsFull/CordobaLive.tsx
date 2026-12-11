'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type Arrangement, logRate, overlapSums, tubeFamily } from '@/lib/kakeya/cordoba';
import { INK, makeView, tracePolygon, useCanvas } from '../shared/canvas';
import { fixed, percent } from '../shared/format';
import { useUnionArea } from '../Besicovitch/useUnionArea';

/**
 * Córdoba's argument, live. N tubes of width δ = 1/N, one in each of N evenly spaced directions.
 * Add up every pairwise overlap exactly, apply Cauchy–Schwarz, and get a lower bound for the area
 * of the union that no arrangement can beat. Then compute the union itself exactly.
 */

export function CordobaLive() {
  const [n, setN] = useState(32);
  const [kind, setKind] = useState<Arrangement>('compressed');
  const [seed, setSeed] = useState(3);

  const family = useMemo(() => tubeFamily(kind, n, undefined, seed), [kind, n, seed]);
  const sums = useMemo(() => overlapSums(family.tubes, family.directions, family.delta), [family]);
  const union = useUnionArea(family.tubes);
  const rate = logRate(family.delta);

  const ref = useCanvas(
    (ctx, w, h) => {
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const t of family.tubes)
        for (const [x, y] of t) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
      const view = makeView(w, h, [x0 - 0.05, x1 + 0.05], [y0 - 0.05, y1 + 0.05], 10);
      // Additive-looking translucency: where many tubes pile up the amber gets bright.
      const a = Math.max(0.06, Math.min(0.35, 4 / family.tubes.length));
      ctx.fillStyle = `rgba(251, 191, 36, ${a})`;
      for (const t of family.tubes) {
        tracePolygon(ctx, view, t);
        ctx.fill();
      }
    },
    [family]
  );

  const offDiagonal = sums.pairSum - sums.total;
  const universal = sums.anyPlacement;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[320px] w-full rounded"
          role="img"
          aria-label={`${family.tubes.length} amber tubes in evenly spaced directions, arranged ${kind === 'bush' ? 'through one point' : kind === 'random' ? 'at random' : 'along two Perron trees'}; brighter where they overlap`}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(sums.total, 4)} label="Σ|Tᵢ| (always N·δ = 1)" tone="amber" />
          <DemoStat value={fixed(offDiagonal, 4)} label="Σ over i ≠ j of |Tᵢ ∩ Tⱼ|" tone="rose" />
          <DemoStat value={fixed(sums.angleEstimate, 4)} label="angle estimate Σ min(δ, δ²/sin θᵢⱼ)" />
          <DemoStat value={fixed(sums.bound, 4)} label="lower bound (Σ|Tᵢ|)² / Σᵢⱼ|Tᵢ ∩ Tⱼ|" tone="emerald" />
          <DemoStat value={fixed(universal, 4)} label="bound for any positions, from the angle estimate" tone="emerald" />
          <DemoStat value={union.done ? fixed(union.area, 4) : `${percent(union.progress, 0)}…`} label="exact area of the union" tone="cyan" />
          <DemoStat value={fixed(rate, 4)} label="1/log(1/δ)" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Number of tubes N (width δ = 1/N)" min={4} max={128} step={4} value={n} onValueChange={setN} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Arrangement"
            value={kind}
            onValueChange={setKind}
            options={[
              { value: 'random', label: 'Random' },
              { value: 'bush', label: 'Bush' },
              { value: 'compressed', label: 'Compressed (Perron)' },
            ]}
          />
          {kind === 'random' && <ActionButton onClick={() => setSeed((s) => s + 1)}>New positions</ActionButton>}
        </div>
        <Legend>
          <Key colour={INK.tube}>δ-tubes (brighter where they overlap)</Key>
        </Legend>
        <CordobaCallout kind={kind} union={union.area} done={union.done} bound={sums.bound} universal={universal} rate={rate} n={family.tubes.length} />
        <DemoNote>
          The tubes are 1 long and δ wide. Every one of the N(N − 1)/2 pairwise overlaps is an exact convex intersection, and the union is the exact area of the union
          of the rectangles, computed in chunks (128 tubes take a second or so). The bound comes from Cauchy–Schwarz applied to f = Σ 1<sub>Tᵢ</sub>, which is zero
          off the union: (∫f)² ≤ |union| · ∫f², and ∫f² = Σᵢⱼ|Tᵢ ∩ Tⱼ|. Replacing each overlap by its angle estimate gives a bound that does not depend on where the
          tubes are. The compressed arrangement puts each tube around the unit segment in its direction inside two Perron trees of depth
          about log₂(N/2).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CordobaCallout({
  kind,
  union,
  done,
  bound,
  universal,
  rate,
  n,
}: {
  kind: Arrangement;
  union: number;
  done: boolean;
  bound: number;
  universal: number;
  rate: number;
  n: number;
}) {
  if (!done) return <DemoCallout>Computing the exact union of {n} tubes…</DemoCallout>;
  if (kind === 'random') {
    return (
      <DemoCallout>
        Scattered at random, the tubes hardly overlap: the union is {fixed(union, 3)} out of a possible 1. The bound, {fixed(bound, 3)}, holds as it must. Try the
        bush and the compressed arrangement, which overlap far more.
      </DemoCallout>
    );
  }
  if (kind === 'bush') {
    return (
      <DemoCallout>
        Through one point, every pair of tubes overlaps, but each overlap is small unless the directions are close. The union is {fixed(union, 3)}, above the
        bound {fixed(bound, 3)} from its own overlaps. The angle estimate alone says that no placement of tubes in these directions can cover less than{' '}
        {fixed(universal, 3)}.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Packed along Perron trees the union shrinks to {fixed(union, 3)}, yet stays above its Cauchy–Schwarz bound {fixed(bound, 3)} and the bound for any placement,{' '}
      {fixed(universal, 3)}, which is of the same size as 1/log(1/δ) = {fixed(rate, 3)}. Raise N: the bounds fall, but only like 1/log N, far slower than δ = 1/N
      itself. The overlaps cannot pile up any faster, because tubes in different directions share so little.
    </DemoCallout>
  );
}
