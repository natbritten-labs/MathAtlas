'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { UNEMPLOYMENT_M } from '@/lib/macroeconomics/data/labour';
import {
  averageTransitions,
  flowRange,
  monthsToSettle,
  participationRate,
  simulateFlows,
  steadyState,
  stocksAt,
  unemploymentRate,
  type Transitions,
} from '@/lib/macroeconomics/labour';
import { formatDate, valueAt } from '@/lib/macroeconomics/series';
import { BOLD_FONT, TINY_FONT, clearChart, fmt } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * The labour market as three pools, employed, unemployed and not in the
 * labour force, with millions of people moving between them every month.
 * Pick a year and the arrows show its real monthly flow rates from the BLS;
 * scale job finding or job loss and watch where the unemployment rate would
 * settle. Below, the steady-state rate implied by each year's flows tracks
 * the actual rate closely: the stock is just the flows in balance.
 */

const RANGE = flowRange();
const FIRST = Math.ceil(RANGE.first);
const LAST = Math.floor(RANGE.last - 11 / 12);
const E_COLOR = '#2dd4bf';
const U_COLOR = '#fbbf24';
const N_COLOR = '#94a3b8';

function scaled(p: Transitions, find: number, lose: number): Transitions {
  const cap = (x: number) => Math.min(0.95, Math.max(0, x));
  return { EU: cap(p.EU * lose), EN: p.EN, UE: cap(p.UE * find), UN: p.UN, NE: cap(p.NE * find), NU: p.NU };
}

export function LabourFlows() {
  const [year, setYear] = useState(2019);
  const [find, setFind] = useState(1);
  const [lose, setLose] = useState(1);

  const base = averageTransitions(year) ?? averageTransitions(2019)!;
  const p = scaled(base, find, lose);
  const ss = steadyState(p);
  const uStar = unemploymentRate(ss);
  const start = stocksAt(year) ?? { E: 150000, U: 6000, N: 100000 };
  const total = start.E + start.U + start.N;
  const startShares = { E: start.E / total, U: start.U / total, N: start.N / total };
  const actualU = unemploymentRate(start);
  const settle = monthsToSettle(startShares, p);

  const history = useMemo(() => {
    const steady: [number, number | null][] = [];
    for (let y = FIRST; y <= LAST; y += 1 / 12) {
      const tr = averageTransitions(y);
      steady.push([y + 0.5, tr ? unemploymentRate(steadyState(tr)) : null]);
    }
    const actual: [number, number | null][] = [];
    for (let y = FIRST; y <= RANGE.last; y += 1 / 12) actual.push([y, valueAt(UNEMPLOYMENT_M, y)]);
    return [
      { pts: actual, color: ECON.unemployment, label: 'actual unemployment rate' },
      { pts: steady, color: ECON.counterfactual, label: 'steady state of that year’s flows', dash: [5, 4] },
    ];
  }, []);

  const path = useMemo(() => simulateFlows(startShares, p, 36).map((s, k) => [k, unemploymentRate(s)] as [number, number]), [year, find, lose]); // eslint-disable-line react-hooks/exhaustive-deps

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clearChart(ctx, width, height);
      const pos = { E: [width * 0.2, height * 0.32], U: [width * 0.8, height * 0.32], N: [width * 0.5, height * 0.8] } as const;
      const names = { E: 'Employed', U: 'Unemployed', N: 'Not in labour force' } as const;
      ctx.font = BOLD_FONT;
      const halfW = {
        E: Math.max(44, ctx.measureText(names.E).width / 2 + 9),
        U: Math.max(44, ctx.measureText(names.U).width / 2 + 9),
        N: Math.max(44, ctx.measureText(names.N).width / 2 + 9),
      };
      // Distance from a box's centre to its edge along the unit vector (ux, uy), plus a gap.
      const edge = (k: keyof typeof pos, ux: number, uy: number) =>
        Math.min(halfW[k] / Math.max(1e-6, Math.abs(ux)), 24 / Math.max(1e-6, Math.abs(uy))) + 4;
      const flows: [keyof typeof pos, keyof typeof pos, number, number][] = [
        ['E', 'U', start.E * p.EU, 18],
        ['U', 'E', start.U * p.UE, 18],
        ['E', 'N', start.E * p.EN, 14],
        ['N', 'E', start.N * p.NE, 14],
        ['U', 'N', start.U * p.UN, 14],
        ['N', 'U', start.N * p.NU, 14],
      ];
      for (const [a, b, v, off] of flows) {
        const [x0, y0] = pos[a];
        const [x1, y1] = pos[b];
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy);
        const nx = -dy / len;
        const ny = dx / len;
        const ux = dx / len;
        const uy = dy / len;
        const d0 = edge(a, ux, uy);
        const d1 = edge(b, ux, uy) + 6;
        const sx = x0 + nx * off + ux * d0;
        const sy = y0 + ny * off + uy * d0;
        const ex = x1 + nx * off - ux * d1;
        const ey = y1 + ny * off - uy * d1;
        const w = Math.max(1.5, Math.min(12, v / 400));
        ctx.strokeStyle = b === 'E' ? E_COLOR : b === 'U' ? U_COLOR : N_COLOR;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        const ang = Math.atan2(ey - sy, ex - sx);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.moveTo(ex + Math.cos(ang) * 6, ey + Math.sin(ang) * 6);
        ctx.lineTo(ex + Math.cos(ang + 2.5) * (w + 6), ey + Math.sin(ang + 2.5) * (w + 6));
        ctx.lineTo(ex + Math.cos(ang - 2.5) * (w + 6), ey + Math.sin(ang - 2.5) * (w + 6));
        ctx.fill();
        ctx.globalAlpha = 1;
        drawScreenText(ctx, `${fmt(v / 1000, 1)}m`, (sx + ex) / 2 + nx * (w / 2 + 9), (sy + ey) / 2 + ny * (w / 2 + 9), { color: ECON.text, align: 'center', baseline: 'middle', font: TINY_FONT });
      }
      const box = (k: keyof typeof pos, label: string, n: number, color: string) => {
        const [x, y] = pos[k];
        ctx.fillStyle = '#141432';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x - halfW[k], y - 24, 2 * halfW[k], 48, 8);
        ctx.fill();
        ctx.stroke();
        drawScreenText(ctx, label, x, y - 8, { color, align: 'center', baseline: 'middle', font: BOLD_FONT });
        drawScreenText(ctx, `${fmt(n / 1000, 1)}m`, x, y + 9, { color: ECON.text, align: 'center', baseline: 'middle', font: TINY_FONT });
      };
      box('E', names.E, start.E, E_COLOR);
      box('U', names.U, start.U, U_COLOR);
      box('N', names.N, start.N, N_COLOR);
      drawScreenText(ctx, `People moving each month, ${year} average`, 8, 8, { color: ECON.muted, font: TINY_FONT });
    },
    [year, find, lose]
  );

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <canvas ref={canvasRef} className="block w-full" style={{ height: 260 }} role="img" aria-label={`Monthly labour-market flows in ${year}.`} />
        <div className="border-t md:border-l md:border-t-0">
          <TimeChart
            lines={[{ pts: path, color: ECON.unemployment, label: 'unemployment rate (%)' }]}
            xRange={[0, 36]}
            xLabel="Months ahead"
            recessions={false}
            hLines={[{ y: uStar, color: ECON.counterfactual, label: `steady state ${fmt(uStar, 1)}%` }]}
            hoverLabel={(x) => `month ${Math.round(x)}`}
            height={260}
            legend={false}
            ariaLabel={`Unemployment converging to its steady state of ${fmt(uStar, 1)}%.`}
          />
        </div>
      </div>
      <div className="border-t">
        <TimeChart
          lines={history}
          xRange={[FIRST, RANGE.last + 1 / 12]}
          yLabel="Percent"
          onPick={(x) => setYear(Math.max(FIRST, Math.min(LAST, Math.floor(x))))}
          vLines={[{ x: year + 0.5, color: 'rgba(226,232,240,0.6)', label: String(year) }]}
          hoverLabel={(x) => formatDate(x, 12)}
          height={210}
          ariaLabel="The actual unemployment rate and the steady state implied by each year's flows, 1990 onward."
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(100 * p.UE, 0)}%`} label="of the unemployed find a job each month" tone="teal" />
          <DemoStat value={`${fmt(100 * p.EU, 2)}%`} label="of the employed lose one each month" tone="amber" />
          <DemoStat value={`${fmt(uStar, 1)}%`} label={`steady-state rate (actual ${fmt(actualU, 1)}%)`} tone="amber" />
          <DemoStat value={`${fmt(participationRate(ss), 1)}%`} label="steady-state participation" />
        </div>
        <DemoCallout>
          {find === 1 && lose === 1 ? (
            <>
              In {year}, about {fmt(start.U * p.UE / 1000, 1)} million unemployed people found work every month, yet{' '}
              {fmt(start.E * p.EU / 1000, 1)} million workers lost theirs. The rate is a balance of huge flows: these rates
              settle at {fmt(uStar, 1)}%, close to the actual {fmt(actualU, 1)}%. {year >= 2008 && year <= 2011 ? 'In the Great Recession the job-finding rate fell by about a third, which did more than layoffs to push unemployment to 10%.' : ''}
            </>
          ) : (
            <>
              With job finding at {fmt(find * 100, 0)}% and job loss at {fmt(lose * 100, 0)}% of their {year} values, unemployment
              would settle at {fmt(uStar, 1)}% within about {settle} months. Recessions mostly work through the job-finding
              rate: when firms stop hiring, the unemployed stay unemployed for longer.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Year of flow rates" value={year} min={FIRST} max={LAST} step={1} onValueChange={setYear} />
          <LabeledSlider label="Job finding (× actual)" value={find} displayValue={`×${fmt(find, 2)}`} min={0.25} max={2} step={0.05} onValueChange={setFind} tone="teal" />
          <LabeledSlider label="Job loss (× actual)" value={lose} displayValue={`×${fmt(lose, 2)}`} min={0.25} max={3} step={0.05} onValueChange={setLose} tone="amber" />
        </div>
        <DemoNote>
          Source: BLS Current Population Survey labor force status flows (LNS17100000 and related series) and stocks, via FRED.
          Each year’s rates are twelve-month averages of flows divided by the previous month’s stock. Job finding scales moves
          into employment from both other pools.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
