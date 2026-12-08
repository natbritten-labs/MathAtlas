'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { familyMember, firstKBeating } from '@/lib/abc/construction';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * Why the conjecture needs its ε. In the family 1 + (3^(2^k) − 1) = 3^(2^k), c/rad(abc) is at
 * least 2^(k+1)/3, which outgrows any constant K; but the quality falls towards 1.
 */

const K_MAX = 40;
const X = 3;
const MEMBERS = Array.from({ length: K_MAX }, (_, i) => familyMember(X, i + 1));

export function WhyEpsilon() {
  const [logK, setLogK] = useState(3);
  const K = 10 ** logK;
  const first = firstKBeating(X, K);
  const firstMember = familyMember(X, first);

  const ref = useCanvas(
    (ctx, width, height) => {
      const gap = 18;
      const h = (height - gap) / 2;
      // Top: quality lower bound.
      const top = makePlot(width, h, [0, K_MAX], [1, 1.32], { left: 52, right: 12, top: 12, bottom: 24 });
      drawAxes(ctx, top, [0, 10, 20, 30, 40], [1, 1.1, 1.2, 1.3], { fmtY: (v) => v.toFixed(1) });
      drawCurve(ctx, top, MEMBERS.map((m) => [m.k, m.qualityLowerBound]), INK.hit, 2);
      for (const m of MEMBERS) disc(ctx, top.x(m.k), top.y(m.qualityLowerBound), 2.5, INK.hit);
      label(ctx, 'quality, at least', top.left + top.width - 6, top.top + 10, INK.hit, 'right');
      // Bottom: log₂ of c/rad(abc) against log₂ K.
      ctx.save();
      ctx.translate(0, h + gap);
      const yMax = 45;
      const bottom = makePlot(width, h, [0, K_MAX], [0, yMax], { left: 52, right: 12, top: 6, bottom: 42 });
      drawAxes(ctx, bottom, [0, 10, 20, 30, 40], [0, 15, 30, 45], { xLabel: 'k, where c = 3^(2ᵏ)', fmtY: (v) => `2^${v}` });
      drawCurve(ctx, bottom, MEMBERS.map((m) => [m.k, m.lnRatioLowerBound / Math.LN2]), INK.c, 2);
      const lk = Math.log2(K);
      drawCurve(ctx, bottom, [[0, lk], [K_MAX, lk]], INK.conjecture, 1.5, [6, 4]);
      if (first <= K_MAX) disc(ctx, bottom.x(first), bottom.y(firstMember.lnRatioLowerBound / Math.LN2), 5, INK.rad);
      label(ctx, 'c / rad(abc), at least', bottom.left + 8, bottom.top + 10, INK.c);
      label(ctx, 'K', bottom.left + bottom.width - 6, bottom.y(lk) - 9, INK.conjecture, 'right');
      ctx.restore();
    },
    [K, first]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <canvas ref={ref} className="h-[380px] w-full rounded" role="img" aria-label="Quality and c over rad(abc) for the family 3 to the 2 to the k" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`10^${logK.toFixed(1)}`} label="the constant K" />
          <DemoStat value={first} label="first k with c > K·rad(abc)" tone="rose" />
          <DemoStat value={grouped(firstMember.digitsC)} label="digits of that c" />
          <DemoStat value={firstMember.qualityLowerBound.toFixed(5)} label="its quality is at least" tone="emerald" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="K (log scale)" min={0} max={11} step={0.1} value={logK} displayValue={`10^${logK.toFixed(1)}`} onValueChange={setLogK} />
        <Legend>
          <Key colour={INK.hit}>guaranteed quality</Key>
          <Key colour={INK.c}>guaranteed c / rad(abc)</Key>
          <Key colour={INK.conjecture} dashed>
            your constant K
          </Key>
        </Legend>
        <DemoCallout tone="rose">
          {`Whatever K you choose, the family beats it: from k = ${first} on, c > ${K >= 1e4 ? `10^${logK.toFixed(1)}` : grouped(Math.round(K))}·rad(abc). So no inequality c < K·rad(abc) can hold for all triples, and the naive conjecture is false. Meanwhile the guaranteed quality falls to ${firstMember.qualityLowerBound.toFixed(5)} and on towards 1, so the family is no evidence against c < K_ε·rad(abc)^(1+ε) for a fixed ε > 0. That is why the conjecture has an ε.`}
        </DemoCallout>
        <DemoNote>
          c/rad(abc) ≥ (c/b)·2<sup>k+1</sup>/3 because 2<sup>k+2</sup> divides b. The quality is at least log c / log(3b/2<sup>k+1</sup>), which tends to 1. The exact qualities
          are higher when the odd part of b has repeated primes, and for large k nobody can factor b to find out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
