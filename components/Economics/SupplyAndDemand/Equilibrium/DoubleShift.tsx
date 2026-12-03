'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { drawArrow, drawPoint, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  equilibrium,
  shiftDemand,
  shiftSupply,
  type LinearDemand,
  type LinearSupply,
} from '@/lib/economics/supply-and-demand/curves';
import {
  approach,
  clearChart,
  drawDemandCurve,
  drawGuides,
  drawMarketAxes,
  drawSupplyCurve,
  marketView,
  money,
  num,
} from '../shared/marketChart';

/**
 * Comparative statics: shift demand, supply or both, and compare the new
 * equilibrium with the old. One shift alone always pins down the direction
 * of both price and quantity; two shifts at once pin down only one of them,
 * and which one depends on whether the curves move the same way.
 */

const HEIGHT = 400;
const Q_MAX = 22;
const P_MAX = 9;
const D0: LinearDemand = { a: 8, b: 0.5 };
const S0: LinearSupply = { c: 1, d: 0.2 };
const EQ0 = equilibrium(D0, S0);

const PRESETS = [
  { label: 'Incomes rise', d: 4, s: 0 },
  { label: 'Frost in Brazil', d: 0, s: -4 },
  { label: 'Incomes rise and a frost', d: 3, s: -3 },
  { label: 'Health scare and better machines', d: -3, s: 4 },
  { label: 'A boom in demand and in cafés', d: 4, s: 3 },
];

const sign = (v: number) => (Math.abs(v) < 0.25 ? 0 : Math.sign(v));
const ARROW = { 1: '↑', 0: '–', [-1]: '↓' } as Record<number, string>;

/** Direction of price and quantity for shifts with these signs; '?' when the theory cannot say. */
function prediction(sd: number, ss: number): { p: string; q: string } {
  const p = sd !== 0 && ss !== 0 && sd === ss ? '?' : ARROW[Math.sign(sd - ss)];
  const q = sd !== 0 && ss !== 0 && sd === -ss ? '?' : ARROW[Math.sign(sd + ss)];
  return { p, q };
}

export function DoubleShift() {
  const [dd, setDd] = useState(0);
  const [ds, setDs] = useState(0);
  const [shown, setShown] = useState({ d: 0, s: 0 });
  const moving = shown.d !== dd || shown.s !== ds;

  useAnimationFrame((dt) => setShown((c) => ({ d: approach(c.d, dd, dt, 5), s: approach(c.s, ds, dt, 5) })), moving);

  const D1 = shiftDemand(D0, shown.d);
  const S1 = shiftSupply(S0, shown.s);
  const eq1 = equilibrium(D1, S1);
  const final = equilibrium(shiftDemand(D0, dd), shiftSupply(S0, ds));
  const sd = sign(dd);
  const ss = sign(ds);
  const pred = prediction(sd, ss);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Thousand cups per day', yLabel: 'Price per cup ($)' });
      const dShift = Math.abs(shown.d) > 1e-3;
      const sShift = Math.abs(shown.s) > 1e-3;
      if (dShift) drawDemandCurve(ctx, view, D0, { alpha: 0.3, dash: [6, 5], width: 2 });
      if (sShift) drawSupplyCurve(ctx, view, S0, { alpha: 0.3, dash: [6, 5], width: 2 });
      drawDemandCurve(ctx, view, D1, { label: dShift ? 'D₁' : 'D' });
      drawSupplyCurve(ctx, view, S1, { label: sShift ? 'S₁' : 'S' });
      drawGuides(ctx, view, EQ0.q, EQ0.p, 'rgba(226, 232, 240, 0.2)');
      drawGuides(ctx, view, eq1.q, eq1.p);
      if (dShift || sShift) {
        drawPoint(ctx, view, EQ0.q, EQ0.p, { color: ECON.muted, r: 5, hollow: true });
        drawArrow(ctx, view, EQ0.q, EQ0.p, eq1.q, eq1.p, { color: ECON.equilibrium, width: 2, head: 9 });
      }
      drawPoint(ctx, view, eq1.q, eq1.p, { color: ECON.equilibrium, r: 7 });
    },
    [shown]
  );

  const cells = [1, 0, -1].map((rowD) => [-1, 0, 1].map((colS) => ({ rowD, colS, ...prediction(rowD, colS) })));

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 lg:grid-cols-[3fr_1fr]">
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Coffee market. Demand shifted by ${num(dd, 1)} and supply by ${num(ds, 1)} thousand cups; equilibrium moves from ${money(EQ0.p)} and ${num(EQ0.q, 1)} thousand cups to ${money(final.p)} and ${num(final.q, 1)}.`}
        />
        <div className="border-t p-4 text-xs lg:border-l lg:border-t-0">
          <p className="mb-2 font-medium text-foreground">What theory predicts</p>
          <table className="w-full table-fixed border-collapse text-center">
            <thead>
              <tr className="text-muted-foreground">
                <th className="p-1 text-left font-normal">D \ S</th>
                <th className="p-1 font-normal">S ←</th>
                <th className="p-1 font-normal">S –</th>
                <th className="p-1 font-normal">S →</th>
              </tr>
            </thead>
            <tbody>
              {cells.map((row) => (
                <tr key={row[0].rowD}>
                  <th className="p-1 text-left font-normal text-muted-foreground">{['D ←', 'D –', 'D →'][row[0].rowD + 1]}</th>
                  {row.map((c) => (
                    <td
                      key={c.colS}
                      className={cn(
                        'rounded border p-1 font-mono leading-tight',
                        c.rowD === sd && c.colS === ss ? 'border-primary bg-primary/15 text-foreground' : 'border-transparent text-muted-foreground'
                      )}
                    >
                      P{c.p}
                      <br />Q{c.q}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-muted-foreground">→ shift right, ← shift left, ? depends on the sizes.</p>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(final.p)} label={`price (was ${money(EQ0.p)})`} tone="amber" />
          <DemoStat value={num(final.q, 1)} label={`thousand cups (was ${num(EQ0.q, 0)})`} />
          <DemoStat value={`${final.p >= EQ0.p ? '+' : '−'}${money(Math.abs(final.p - EQ0.p))}`} label="change in price" />
          <DemoStat value={`${final.q >= EQ0.q ? '+' : '−'}${num(Math.abs(final.q - EQ0.q), 1)}k`} label="change in quantity" />
        </div>
        <DemoCallout>
          {sd === 0 && ss === 0 ? (
            <>Shift a curve with the sliders or pick a story. The table on the right lights up the case you are in.</>
          ) : sd !== 0 && ss !== 0 ? (
            <>
              Both curves moved. Theory says price {pred.p === '?' ? 'could go either way' : pred.p === '↑' ? 'must rise' : 'must fall'} and
              quantity {pred.q === '?' ? 'could go either way' : pred.q === '↑' ? 'must rise' : 'must fall'}. The ambiguous one depends on
              which shift is bigger: try changing just one slider and watch it flip.
            </>
          ) : (
            <>
              One curve moved, so both directions are pinned down: price {pred.p === '↑' ? 'rises' : 'falls'} and quantity{' '}
              {pred.q === '↑' ? 'rises' : 'falls'}.{' '}
              {sd !== 0
                ? 'A demand shift moves price and quantity the same way.'
                : 'A supply shift moves price and quantity in opposite directions.'}
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Shift demand" value={dd} displayValue={`${dd > 0 ? '+' : ''}${num(dd, 1)}k cups`} min={-6} max={6} step={0.5} onValueChange={setDd} tone="cyan" />
          <LabeledSlider label="Shift supply" value={ds} displayValue={`${ds > 0 ? '+' : ''}${num(ds, 1)}k cups`} min={-6} max={6} step={0.5} onValueChange={setDs} tone="orange" />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              primary={dd === p.d && ds === p.s}
              onClick={() => {
                setDd(p.d);
                setDs(p.s);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
          <ActionButton onClick={() => { setDd(0); setDs(0); }} disabled={dd === 0 && ds === 0}>
            Reset
          </ActionButton>
        </div>
        <DemoNote>Shifts are sideways, in thousands of cups a day at every price. The faded curves and hollow dot are where the market started.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
