'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { gdpThreeWays, spendingShares } from '@/lib/macroeconomics/accounts';
import { NIPA_YEARS } from '@/lib/macroeconomics/data/national-accounts';
import { SMALL_FONT, TINY_FONT, chartView, clearChart, dollarsFromBillions, drawAxes, drawKey, drawPath, drawVLine, fmt, shadeRecessions, useHover } from '../shared/chart';

/**
 * US GDP measured two of the three ways for any year since 1929. The top
 * bars split it by spending (consumption, investment, government, net
 * exports) and by income (wages and benefits, profits and other operating
 * surplus, and the rest: depreciation and taxes on production). The chart
 * below follows each spending share of GDP across the whole period; click
 * or drag on it to pick a year.
 */

const YEARS = Array.from({ length: NIPA_YEARS.last - NIPA_YEARS.first + 1 }, (_, i) => NIPA_YEARS.first + i);
const C_COLOR = '#38bdf8';
const I_COLOR = '#fb923c';
const G_COLOR = '#a78bfa';
const NX_COLOR = '#f472b6';
const W_COLOR = '#2dd4bf';
const P_COLOR = '#fbbf24';
const O_COLOR = '#94a3b8';

function remark(year: number, shares: ReturnType<typeof spendingShares>): string {
  if (year >= 1930 && year <= 1933) return `Investment collapsed in the Depression: just ${fmt(shares.investment, 1)}% of GDP in ${year}, against 16% in 1929.`;
  if (year >= 1942 && year <= 1945) return `The war: government purchases took ${fmt(shares.government, 0)}% of GDP, crowding consumption down to ${fmt(shares.consumption, 0)}%.`;
  if (shares.netExports < -3) return `Americans spent more than they produced: net exports were ${fmt(shares.netExports, 1)}% of GDP, financed by borrowing from abroad.`;
  if (year >= 2020 && year <= 2021) return 'In the pandemic, government spending held up while consumption of services fell, then both rebounded.';
  return `Consumption, mostly services, is ${fmt(shares.consumption, 0)}% of spending; wages and benefits are the largest share of income.`;
}

export function ThreeWays() {
  const [year, setYear] = useState<number>(NIPA_YEARS.last);
  const t = gdpThreeWays(year);
  const shares = spendingShares(t);
  const viewRef = useRef<PlotView | null>(null);
  const hover = useHover(() => viewRef.current);

  const shareSeries = useMemo(() => {
    const rows = YEARS.map((y) => spendingShares(gdpThreeWays(y)));
    return {
      c: rows.map((r, i) => [YEARS[i], r.consumption] as [number, number]),
      i: rows.map((r, i) => [YEARS[i], r.investment] as [number, number]),
      g: rows.map((r, i) => [YEARS[i], r.government] as [number, number]),
      nx: rows.map((r, i) => [YEARS[i], r.netExports] as [number, number]),
    };
  }, []);

  const { canvasRef: barsRef } = useCanvas(
    (ctx, width, height) => {
      clearChart(ctx, width, height);
      const left = 80;
      const right = width - 16;
      const max = Math.max(t.gdp, t.gdi, t.gdp - t.spending.netExports) * 1.02;
      const neg = Math.max(0, -t.spending.netExports);
      const sx = (v: number) => left + ((v + neg) / (max + neg)) * (right - left);
      const bar = (y: number, label: string, parts: { v: number; c: string; name: string }[]) => {
        drawScreenText(ctx, label, 10, y + 15, { color: ECON.text, baseline: 'middle', font: SMALL_FONT });
        let x = 0;
        for (const p of parts) {
          const a = p.v >= 0 ? x : x + p.v;
          const b = p.v >= 0 ? x + p.v : x;
          if (p.v < 0) {
            // negative parts are drawn to the left of zero
            ctx.fillStyle = p.c;
            ctx.fillRect(sx(p.v), y, sx(0) - sx(p.v), 30);
          } else {
            ctx.fillStyle = p.c;
            ctx.fillRect(sx(a), y, Math.max(1, sx(b) - sx(a)), 30);
            x += p.v;
          }
          const mid = p.v < 0 ? (sx(p.v) + sx(0)) / 2 : (sx(a) + sx(b)) / 2;
          const w = Math.abs(sx(b) - sx(a));
          if (w > 44) drawScreenText(ctx, `${p.name} ${fmt((100 * p.v) / t.gdp, 0)}%`, mid, y + 15, { color: '#0a0a1a', align: 'center', baseline: 'middle', font: TINY_FONT });
        }
      };
      bar(16, 'Spending', [
        { v: t.spending.consumption, c: C_COLOR, name: 'C' },
        { v: t.spending.investment, c: I_COLOR, name: 'I' },
        { v: t.spending.government, c: G_COLOR, name: 'G' },
        { v: t.spending.netExports, c: NX_COLOR, name: 'NX' },
      ]);
      bar(62, 'Income', [
        { v: t.income.compensation, c: W_COLOR, name: 'wages' },
        { v: t.income.operatingSurplus, c: P_COLOR, name: 'surplus' },
        { v: t.income.other, c: O_COLOR, name: 'other' },
      ]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx(0), 10);
      ctx.lineTo(sx(0), 98);
      ctx.moveTo(sx(t.gdp), 10);
      ctx.lineTo(sx(t.gdp), 98);
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, `GDP ${dollarsFromBillions(t.gdp)}`, Math.min(sx(t.gdp), right - 2), 100, { color: ECON.text, align: 'right', font: TINY_FONT });
    },
    [year]
  );

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = chartView(width, height, { xMin: 1929, xMax: NIPA_YEARS.last + 1, yMin: -10, yMax: 80 }, { left: 40 });
      viewRef.current = view;
      clearChart(ctx, width, height);
      shadeRecessions(ctx, view);
      drawAxes(ctx, view, { yLabel: 'Share of GDP (%)', zeroLine: true, yStep: 10 });
      drawPath(ctx, view, shareSeries.c, { color: C_COLOR });
      drawPath(ctx, view, shareSeries.i, { color: I_COLOR });
      drawPath(ctx, view, shareSeries.g, { color: G_COLOR });
      drawPath(ctx, view, shareSeries.nx, { color: NX_COLOR });
      drawVLine(ctx, view, year + 0.5, ECON.counterfactual, String(year));
      if (hover.x !== null) drawVLine(ctx, view, hover.x, 'rgba(226,232,240,0.4)');
      drawKey(ctx, view, [
        { color: C_COLOR, label: 'consumption' },
        { color: I_COLOR, label: 'investment' },
        { color: G_COLOR, label: 'government' },
        { color: NX_COLOR, label: 'net exports' },
      ], 'right');
    },
    [year, hover.x, shareSeries]
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || (e.type === 'pointermove' && e.buttons === 0)) return;
    const r = e.currentTarget.getBoundingClientRect();
    const y = Math.floor(view.wx(e.clientX - r.left));
    setYear(Math.max(NIPA_YEARS.first, Math.min(NIPA_YEARS.last, y)));
  };

  return (
    <DemoFrame>
      <canvas ref={barsRef} className="block w-full" style={{ height: 118 }} role="img" aria-label={`US GDP in ${t.year} by spending and by income.`} />
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer border-t"
        style={{ height: 250, touchAction: 'pan-y' }}
        role="img"
        aria-label="Spending shares of US GDP since 1929, with recessions shaded."
        onPointerDown={pick}
        onPointerMove={(e) => {
          hover.handlers.onPointerMove(e);
          pick(e);
        }}
        onPointerLeave={hover.handlers.onPointerLeave}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dollarsFromBillions(t.gdp)} label={`GDP, ${t.year} (spending)`} tone="blue" />
          <DemoStat value={dollarsFromBillions(t.gdi)} label="GDI (income)" tone="teal" />
          <DemoStat value={dollarsFromBillions(t.discrepancy)} label={`statistical discrepancy (${fmt((100 * t.discrepancy) / t.gdp, 2)}%)`} />
          <DemoStat value={`$${Math.round(t.realGdpPerPerson).toLocaleString('en-US')}`} label="real GDP per person (2017 $)" tone="amber" />
        </div>
        <DemoCallout>{remark(t.year, shares)}</DemoCallout>
        <LabeledSlider label="Year" value={year} min={NIPA_YEARS.first} max={NIPA_YEARS.last} step={1} onValueChange={setYear} />
        <DemoNote>
          Source: US Bureau of Economic Analysis, NIPA Tables 1.1.5 and 1.10, via FRED. Income splits gross domestic income into
          compensation of employees, private net operating surplus (profits, interest, rent, proprietors’ income) and other
          items (mostly depreciation and taxes on production less subsidies). Grey bands are NBER recessions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
