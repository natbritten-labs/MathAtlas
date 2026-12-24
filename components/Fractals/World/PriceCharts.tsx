'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { STOCK_FUND_PRICES } from '@/lib/finance/data/stock-fund-daily';
import { largestMove, logReturns, normalLike, runningSum, shuffled, sizeMemory } from '@/lib/fractals/prices';
import { CanvasBox, DemoCallout, INK, line, polyline, useCanvas } from '../shared/kit';

const REAL = logReturns(STOCK_FUND_PRICES);
const SPANS = [
  { value: 5000, label: 'Twenty years' },
  { value: 500, label: 'Two years' },
  { value: 60, label: 'Three months' },
];

/** A real price chart, the same days in shuffled order, and coin tosses of the same average size. */
export function PriceCharts() {
  const [span, setSpan] = useState(5000);
  const [at, setAt] = useState(40);
  const [seed, setSeed] = useState(1);
  const [show, setShow] = useState<'price' | 'moves'>('price');
  const rows = useMemo(() => {
    const make = (name: string, colour: string, r: readonly number[]) => ({ name, colour, r, sum: runningSum(r), big: largestMove(r), memory: [1, 5, 20].map((lag) => sizeMemory(r, lag)) });
    return [make('Real prices', INK.shape, REAL), make('The same days, shuffled', INK.point, shuffled(REAL, seed)), make('Coin tosses', INK.other, normalLike(REAL, seed + 100))];
  }, [seed]);
  const n = Math.min(span, REAL.length);
  const from = Math.round(((REAL.length - n) * at) / 100);

  const ref = useCanvas((ctx, w, h) => {
    const band = h / 3;
    // One scale for all three, or the calm ones would look as wild as the rest.
    const top = Math.max(...rows.map(({ r }) => r.slice(from, from + n).reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
    rows.forEach(({ name, colour, r, sum }, k) => {
      const [y0, y1] = [k * band + 24, (k + 1) * band - 8];
      if (k) line(ctx, 0, k * band, w, k * band, INK.grid);
      const X = (i: number) => 10 + (i / n) * (w - 20);
      if (show === 'price') {
        const part = sum.slice(from, from + n + 1);
        const [lo, hi] = [part.reduce((a, b) => Math.min(a, b)), part.reduce((a, b) => Math.max(a, b))];
        polyline(ctx, part.map((v, i): [number, number] => [X(i), y1 - ((v - lo) / (hi - lo || 1)) * (y1 - y0)]), colour, n > 1000 ? 1 : 1.75);
      } else {
        const mid = (y0 + y1) / 2;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          ctx.moveTo(X(i + 0.5), mid);
          ctx.lineTo(X(i + 0.5), mid - (r[from + i] / top) * ((y1 - y0) / 2));
        }
        ctx.strokeStyle = colour;
        ctx.lineWidth = Math.max(0.7, (0.6 * w) / n);
        ctx.stroke();
      }
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = colour;
      ctx.textAlign = 'left';
      ctx.fillText(name, 10, k * band + 16);
    });
  }, [rows, from, n, show]);

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-[28rem] w-full" role="img" aria-label="Three charts one above the other: real prices, the same daily moves shuffled, and coin tosses" />
      </CanvasBox>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="What to draw" value={show} onValueChange={setShow} options={[{ value: 'price', label: 'Prices' }, { value: 'moves', label: 'Daily moves' }]} />
          <OptionGroup aria-label="Length of time" value={span} onValueChange={setSpan} options={SPANS} />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Shuffle and toss again</ActionButton>
        </div>
        {n < REAL.length && <LabeledSlider label="Where to look" displayValue={`day ${from.toLocaleString('en-US')} of ${REAL.length.toLocaleString('en-US')}`} value={at} min={0} max={100} onValueChange={setAt} />}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground">
              <tr><th className="py-1 pr-2 font-normal">over all twenty years</th><th className="py-1 pr-2 font-normal">largest daily move, in standard deviations</th><th className="py-1 font-normal">do big moves follow big moves? (after 1, 5, 20 days)</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-white/5">
                  <td className="py-1.5 pr-2" style={{ color: r.colour }}>{r.name}</td>
                  <td className="py-1.5 pr-2 font-mono">{r.big.toFixed(1)}</td>
                  <td className="py-1.5 font-mono">{r.memory.map((m) => (Math.abs(m) < 0.005 ? 0 : m).toFixed(2).replace('-', '−')).join('  ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {show === 'price'
            ? n > 1000
              ? 'With the axes left off, the three are hard to tell apart, and so is a chart of three months from one of twenty years. That likeness is what Mandelbrot pointed to. It takes no more than adding up random steps.'
              : 'A shorter stretch looks like the long one. So do the coin tosses. Look at the daily moves to see where they differ.'
            : 'Here the real prices give themselves away. Large moves come in storms. Shuffling keeps every single move and destroys the storms. Coin tosses do not even have the large moves.'}
        </DemoCallout>
        <DemoNote>Daily share prices of the C Fund of the US Thrift Savings Plan, which follows the S&amp;P 500, May 2003 to April 2023. Federal Retirement Thrift Investment Board, public domain. The third chart uses bell-curve numbers with the same average and spread, which is what many small coin tosses a day add up to. Each price chart is stretched to fill its strip.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
