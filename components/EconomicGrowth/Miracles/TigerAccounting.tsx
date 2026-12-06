'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { growthAccount, type GrowthAccount } from '@/lib/economic-growth/accounting';
import type { PwtYear } from '@/lib/economic-growth/pwt';
import { ECON, PART, SMALL_FONT, TINY_FONT, drawScreenText, frame, legend, pct } from '../shared/chart';

/**
 * Alwyn Young's "tyranny of numbers" (1995): split the growth of output per
 * worker in the East Asian economies into capital, schooling and TFP.
 */

const HEIGHT = 380;
const CODES = ['SGP', 'HKG', 'KOR', 'TWN', 'JPN', 'CHN', 'IND', 'BWA', 'USA'];
const PERIODS: { id: string; label: string; t0: PwtYear; t1: PwtYear }[] = [
  { id: '1970-1990', label: '1970–1990', t0: 1970, t1: 1990 },
  { id: '1960-1990', label: '1960–1990', t0: 1960, t1: 1990 },
  { id: '1990-2019', label: '1990–2019', t0: 1990, t1: 2019 },
  { id: '1970-2019', label: '1970–2019', t0: 1970, t1: 2019 },
];

export function TigerAccounting() {
  const [period, setPeriod] = useState('1970-1990');
  const [focus, setFocus] = useState('SGP');
  const per = PERIODS.find((p) => p.id === period)!;
  const rows = useMemo(() => CODES.map((c) => growthAccount(c, per.t0, per.t1)).filter((r): r is GrowthAccount => r != null), [per]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const lo = Math.min(-0.01, ...rows.map((r) => Math.min(r.tfp, 0)));
      const hi = Math.max(0.05, ...rows.map((r) => Math.max(r.fromCapital + r.fromHuman + Math.max(r.tfp, 0), r.output)));
      const f = frame(ctx, width, height, {
        xMin: lo, xMax: hi * 1.05, yMin: 0, yMax: rows.length, yTicks: [], xFormat: (v) => pct(v, 0),
        xLabel: 'contribution to growth of output per worker, per year', pad: [30, 14, 34, 96],
      });
      const rowH = (f.bottom - f.top) / Math.max(1, rows.length);
      rows.forEach((r, k) => {
        const y = f.top + rowH * k + rowH * 0.2;
        const h = rowH * 0.6;
        const sel = r.code === focus;
        drawScreenText(ctx, r.name, f.left - 6, y + h / 2, { color: sel ? ECON.text : ECON.muted, align: 'right', baseline: 'middle', font: sel ? SMALL_FONT : TINY_FONT });
        let pos = 0;
        let neg = 0;
        for (const [v, color] of [[r.fromCapital, PART.capital], [r.fromHuman, PART.human], [r.tfp, PART.tfp]] as const) {
          ctx.fillStyle = color;
          ctx.globalAlpha = sel ? 1 : 0.7;
          if (v >= 0) {
            ctx.fillRect(f.X(pos), y, f.X(pos + v) - f.X(pos), h);
            pos += v;
          } else {
            ctx.fillRect(f.X(neg + v), y, f.X(neg) - f.X(neg + v), h);
            neg += v;
          }
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = PART.output;
        ctx.fillRect(f.X(r.output) - 1.5, y - 3, 3, h + 6);
      });
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
      ctx.beginPath();
      ctx.moveTo(f.X(0), f.top);
      ctx.lineTo(f.X(0), f.bottom);
      ctx.stroke();
      legend(ctx, [
        { label: 'capital', color: PART.capital },
        { label: 'schooling', color: PART.human },
        { label: 'TFP', color: PART.tfp },
        { label: 'total growth (tick)', color: PART.output },
      ], f.left, 6, width - 10);
    },
    [rows, focus]
  );

  const r = rows.find((x) => x.code === focus);
  const share = r && r.output > 0 ? r.tfp / r.output : 0;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Growth accounting for East Asian economies, ${per.label}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={r ? pct(r.output, 1) : '—'} label={`${r?.name ?? focus}: output per worker, a year`} />
          <DemoStat value={r ? pct(r.fromCapital, 1) : '—'} label="from capital" tone="orange" />
          <DemoStat value={r ? pct(r.tfp, 1) : '—'} label="from TFP" tone="emerald" />
          <DemoStat value={r && r.output > 0 ? `${Math.round(share * 100)}%` : '—'} label="TFP share of growth" />
        </div>
        <DemoCallout>
          {!r ? (
            <>No Penn World Table data for this country and period.</>
          ) : r.output <= 0 ? (
            <>
              {r.name}’s output per worker did not grow over {per.label} ({pct(r.output, 1)} a year), so there is no growth to split: capital contributed{' '}
              {pct(r.fromCapital, 1)}, schooling {pct(r.fromHuman, 1)} and TFP {pct(r.tfp, 1)}.
            </>
          ) : r.tfp < 0 ? (
            <>
              {r.name}’s output per worker grew {pct(r.output, 1)} a year over {per.label}, and all of it, and more, came from capital ({pct(r.fromCapital, 1)}) and
              schooling ({pct(r.fromHuman, 1)}): measured TFP fell, by {pct(-r.tfp, 1)} a year. This is the extreme of Alwyn Young’s finding for Singapore:
              growth by perspiration, which Paul Krugman’s “The Myth of Asia’s Miracle” (1994) argued would slow as the returns to capital fell.
            </>
          ) : share < 0.25 ? (
            <>
              {r.name}’s output per worker grew {pct(r.output, 1)} a year over {per.label}, but only {pct(r.tfp, 1)} of that, {Math.round(share * 100)}%, was TFP.
              Most came from piling up capital ({pct(r.fromCapital, 1)}). This is Alwyn Young’s finding for Singapore: growth by perspiration, which
              Paul Krugman’s “The Myth of Asia’s Miracle” (1994) argued would slow as the returns to capital fell, as it did in the Soviet Union.
            </>
          ) : (
            <>
              In {r.name}, TFP accounts for {Math.round(share * 100)}% of growth in output per worker over {per.label} ({pct(r.tfp, 1)} of {pct(r.output, 1)} a year).
              Compare Singapore and Hong Kong over 1970–1990: similar growth, very different recipes, the contrast Young drew in “A Tale of Two Cities”
              (1992).
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Period" options={PERIODS.map((p) => ({ value: p.id, label: p.label }))} value={period} onValueChange={setPeriod} />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Focus
            <select className="rounded border bg-background px-2 py-1 text-foreground" value={focus} onChange={(e) => setFocus(e.target.value)}>
              {rows.map((x) => (
                <option key={x.code} value={x.code}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <DemoNote>
          Penn World Table 11.0, CC BY 4.0: output and capital per person engaged at constant national prices and the human capital index, with the
          capital share set to one minus each country’s average labour share. The same decomposition as the Growth Accounting lesson. Young used
          detailed national data and hours worked, so the numbers here differ from his, though the pattern is similar.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
