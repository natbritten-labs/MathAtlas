'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { valueAddedChain } from '@/lib/macroeconomics/accounts';
import { SMALL_FONT, TINY_FONT, clearChart, fmt } from '../shared/chart';

/**
 * The production approach: GDP is the sum of value added. A loaf's journey
 * from field to café passes through four businesses, each buying the last
 * one's output. Adding up every sale counts the wheat four times; adding
 * each stage's value added counts it once and gives exactly the final sale.
 * Import the wheat, and the farm's value added belongs to another country.
 */

const STAGES = ['Farm (wheat)', 'Mill (flour)', 'Bakery (bread)', 'Café (sandwich)'];
const COLORS = ['#fbbf24', '#fb923c', '#f472b6', '#38bdf8'];

export function ValueAdded() {
  const [sales, setSales] = useState([0.4, 0.9, 2.5, 6]);
  const [imported, setImported] = useState(false);
  const r = valueAddedChain(STAGES, sales);
  const domestic = r.totalValueAdded - (imported ? r.stages[0].valueAdded : 0);
  const negative = r.stages.find((s) => s.valueAdded < 0);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clearChart(ctx, width, height);
      const left = 12;
      const right = width - 12;
      const maxSum = Math.max(r.totalSales, 0.01);
      const unit = (right - left - 10) / maxSum;
      // row 1: every sale stacked (double counting)
      drawScreenText(ctx, `Add up every sale: $${fmt(r.totalSales, 2)}`, left, 8, { color: ECON.text, font: SMALL_FONT });
      let x = left;
      r.stages.forEach((s, i) => {
        const w = Math.max(0, s.sale) * unit;
        ctx.fillStyle = COLORS[i];
        ctx.globalAlpha = 0.45;
        ctx.fillRect(x, 26, w, 26);
        ctx.globalAlpha = 1;
        if (w > 40) drawScreenText(ctx, `$${fmt(s.sale, 2)}`, x + w / 2, 39, { color: ECON.text, align: 'center', baseline: 'middle', font: TINY_FONT });
        x += w;
      });
      // row 2: value added stacked
      drawScreenText(ctx, `Add up value added: $${fmt(r.totalValueAdded, 2)} = the final sale`, left, 66, { color: ECON.text, font: SMALL_FONT });
      x = left;
      r.stages.forEach((s, i) => {
        const w = Math.max(0, s.valueAdded) * unit;
        ctx.fillStyle = COLORS[i];
        ctx.fillRect(x, 84, w, 26);
        if (imported && i === 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, 84, w, 26);
          ctx.clip();
          ctx.strokeStyle = '#0a0a1a';
          ctx.lineWidth = 2;
          for (let k = -26; k < w; k += 7) {
            ctx.beginPath();
            ctx.moveTo(x + k, 110);
            ctx.lineTo(x + k + 26, 84);
            ctx.stroke();
          }
          ctx.restore();
        }
        if (w > 40) drawScreenText(ctx, `$${fmt(s.valueAdded, 2)}`, x + w / 2, 97, { color: '#0a0a1a', align: 'center', baseline: 'middle', font: TINY_FONT });
        x += w;
      });
      // chain of stages
      const y = 140;
      const step = (right - left) / STAGES.length;
      r.stages.forEach((s, i) => {
        const cx = left + step * (i + 0.5);
        ctx.fillStyle = COLORS[i];
        ctx.beginPath();
        ctx.arc(cx, y, 7, 0, Math.PI * 2);
        ctx.fill();
        drawScreenText(ctx, STAGES[i].split(' ')[0], cx, y + 12, { color: ECON.text, align: 'center', font: TINY_FONT });
        drawScreenText(ctx, `adds $${fmt(s.valueAdded, 2)}`, cx, y + 26, { color: s.valueAdded < 0 ? ECON.shortage : ECON.muted, align: 'center', font: TINY_FONT });
        if (i < STAGES.length - 1) {
          ctx.strokeStyle = ECON.muted;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx + 12, y);
          ctx.lineTo(cx + step - 12, y);
          ctx.stroke();
        }
      });
    },
    [sales, imported]
  );

  const setSale = (i: number) => (v: number) => setSales((s) => s.map((x, k) => (k === i ? v : x)));

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 190 }} role="img" aria-label={`Value added along a supply chain sums to $${fmt(r.totalValueAdded, 2)}; total sales are $${fmt(r.totalSales, 2)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`$${fmt(r.totalSales, 2)}`} label="sum of all sales" alarming />
          <DemoStat value={`$${fmt(r.totalValueAdded, 2)}`} label="sum of value added" tone="blue" />
          <DemoStat value={`$${fmt(domestic, 2)}`} label="added to this country’s GDP" tone="teal" />
        </div>
        <DemoCallout>
          {negative ? (
            <>
              The {negative.name.split(' ')[0].toLowerCase()} sells for less than it paid, so it adds negative value:
              ${fmt(negative.valueAdded, 2)}. It destroys value, and GDP counts that too.
            </>
          ) : imported ? (
            <>
              With imported wheat, the farm’s ${fmt(r.stages[0].valueAdded, 2)} of value added is produced abroad, so this country’s
              GDP from the sandwich is ${fmt(domestic, 2)}. On the spending side this is why imports are subtracted: the sandwich
              counts in consumption, the wheat comes off as an import.
            </>
          ) : (
            <>
              Adding up sales counts the wheat four times: in the wheat, the flour, the bread and the sandwich. Adding only what
              each stage adds gives ${fmt(r.totalValueAdded, 2)}, exactly the price of the final sandwich. That is why GDP counts
              final goods, or equivalently value added, and never intermediate sales.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          {STAGES.map((s, i) => (
            <LabeledSlider key={s} label={`${s} sells for`} value={sales[i]} displayValue={`$${fmt(sales[i], 2)}`} min={0} max={8} step={0.05} onValueChange={setSale(i)} />
          ))}
        </div>
        <ToggleButton pressed={imported} onPressedChange={setImported}>
          The wheat is imported
        </ToggleButton>
        <DemoNote>
          Illustrative prices. Value added is each business’s sales minus what it paid other businesses for inputs, and it is
          paid out as wages, profits, interest and rent: the income side of the same total.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
