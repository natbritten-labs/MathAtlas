'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { factor } from '@/lib/abc/factor';
import { grouped } from '@/lib/abc/bigint';
import { MAX_SPLIT_C, splitsOf } from '@/lib/abc/statement';
import { FactorChips } from '../shared/FactorChips';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';

/**
 * Fix c and try every coprime split a + b = c. For each, plot rad(abc)/c on a log scale: below
 * the line at 1 is a hit. Powers of small primes have a few; most c have none.
 */

const PRESETS = [
  { value: 9, label: '9 = 3²' },
  { value: 32, label: '32 = 2⁵' },
  { value: 2048, label: '2¹¹' },
  { value: 4375, label: '5⁴·7' },
  { value: 6561, label: '3⁸' },
  { value: 15625, label: '5⁶' },
  { value: 10007, label: '10007 (prime)' },
] as const;

const T_MIN = Math.log10(3);
const T_MAX = Math.log10(MAX_SPLIT_C);

export function EverySplit() {
  const [c, setC] = useState(4375);
  const splits = useMemo(() => splitsOf(c), [c]);
  const hits = useMemo(() => splits.filter((s) => s.ratio < 1), [splits]);
  const best = useMemo(() => splits.reduce((m, s) => (s.ratio < m.ratio ? s : m), splits[0]), [splits]);
  const fc = useMemo(() => factor(BigInt(c)).factors, [c]);
  const radC = fc.reduce((acc, f) => acc * Number(f.p), 1);

  const ref = useCanvas(
    (ctx, width, height) => {
      const minR = Math.min(...splits.map((s) => s.ratio), 0.5);
      const maxR = Math.max(...splits.map((s) => s.ratio), 2);
      const y0 = Math.floor(Math.log10(minR));
      const y1 = Math.ceil(Math.log10(maxR));
      const plot = makePlot(width, height, [0, c / 2], [y0, y1], { left: 52, right: 12, top: 14, bottom: 36 });
      const yTicks: number[] = [];
      for (let t = y0; t <= y1; t++) yTicks.push(t);
      const half = c / 2;
      const mag = 10 ** Math.floor(Math.log10(Math.max(1, half / 4)));
      const step = [1, 2, 5, 10].map((m) => m * mag).find((st) => half / st <= 5) ?? 10 * mag;
      const xTicks: number[] = [];
      for (let t = 0; t <= half * 0.97; t += step) xTicks.push(t);
      drawAxes(ctx, plot, xTicks, yTicks, { xLabel: 'a (b = c − a)', fmtY: (v) => `10^${v}`, fmtX: (v) => grouped(v) });
      // the line rad(abc) = c
      ctx.strokeStyle = INK.hit;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      ctx.setLineDash([]);
      const r = splits.length > 4000 ? 1 : splits.length > 500 ? 1.5 : 3;
      for (const s of splits) {
        const below = s.ratio < 1;
        ctx.fillStyle = below ? INK.hit : INK.rad;
        ctx.globalAlpha = below ? 1 : 0.55;
        const px = plot.x(s.a);
        const py = plot.y(Math.log10(s.ratio));
        ctx.beginPath();
        ctx.arc(px, py, below ? 4 : r, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      label(ctx, 'rad(abc) = c', plot.left + plot.width - 4, plot.y(0) - 9, INK.hit, 'right');
    },
    [splits, c]
  );

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="c" options={PRESETS.map((p) => ({ value: p.value, label: p.label }))} value={PRESETS.some((p) => p.value === c) ? c : -1} onValueChange={setC} />
        <LabeledSlider
          label="c (log scale)"
          min={T_MIN}
          max={T_MAX}
          step={0.001}
          value={Math.log10(c)}
          displayValue={grouped(c)}
          onValueChange={(t) => setC(Math.max(3, Math.min(MAX_SPLIT_C, Math.round(10 ** t))))}
        />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label={`rad(abc)/c for every coprime split of ${c}`} />
        <div className="space-y-3">
          <div className="space-y-1 text-sm">
            <span className="font-mono" style={{ color: INK.c }}>
              c = {grouped(c)}
            </span>
            <FactorChips factors={fc} size="sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={grouped(splits.length)} label="coprime splits a + b = c" />
            <DemoStat value={hits.length} label="of them hits" tone={hits.length ? 'emerald' : undefined} />
            <DemoStat value={grouped(radC)} label="rad(c)" tone="rose" />
            <DemoStat value={best ? best.ratio.toFixed(3) : '—'} label="smallest rad(abc)/c" />
          </div>
          {hits.length > 0 && (
            <ul className="max-h-40 space-y-0.5 overflow-y-auto font-mono text-xs">
              {hits.slice(0, 50).map((h) => (
                <li key={h.a}>
                  {grouped(h.a)} + {grouped(h.b)}: rad = {grouped(h.rad)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.rad}>a split with rad(abc) above c</Key>
          <Key colour={INK.hit}>a hit, below the line</Key>
        </Legend>
        <SplitCallout c={c} radC={radC} hits={hits.length} total={splits.length} best={best} />
        <DemoNote>
          rad(abc) = rad(a)·rad(b)·rad(c), since the three numbers share no prime. The vertical axis is logarithmic. Every split is computed from a
          radical sieve up to c.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SplitCallout({ c, radC, hits, total, best }: { c: number; radC: number; hits: number; total: number; best?: { a: number; b: number; ratio: number } }) {
  if (c / radC < 2) {
    return (
      <DemoCallout>
        rad(c) = {grouped(radC)} is {radC === c ? 'all of c: c is squarefree' : 'more than half of c'}. Then rad(abc) ≥ 2·rad(c) &gt; c for every split,
        since b ≥ 2 always brings in at least one prime. No hit is possible: hits need a c with a large repeated part.
      </DemoCallout>
    );
  }
  if (hits === 0) {
    return (
      <DemoCallout>
        c/rad(c) = {(c / radC).toFixed(1)}, so there is room for a hit: rad(a)·rad(b) would have to be below that. None of the {grouped(total)} splits
        manages it; the closest is {best ? `${grouped(best.a)} + ${grouped(best.b)}` : '—'} at {best?.ratio.toFixed(3)}.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      {hits} of {grouped(total)} splits are hits, all with a and b made of a few small primes; the best is {best ? `${grouped(best.a)} + ${grouped(best.b)}` : '—'},
      with rad(abc)/c = {best?.ratio.toFixed(3)}. Even for a c this favourable, nearly every split lies far above the line.
    </DemoCallout>
  );
}
