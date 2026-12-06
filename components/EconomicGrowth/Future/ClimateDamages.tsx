'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { climatePath, type ClimateParams } from '@/lib/economic-growth/future';
import { ECON, TINY_FONT, drawScreenText, frame, legend, line, num, pct } from '../shared/chart';

/**
 * Income per person from 2025 to 2100 with and without climate damages,
 * under the DICE-2016R level damage function or a growth-rate penalty.
 */

const HEIGHT = 340;
const NO = '#f8fafc';
const WITH = '#f43f5e';

export function ClimateDamages() {
  const [p, setP] = useState<ClimateParams>({ baseGrowth: 0.015, warming: 1.5, warming2025: 1.3, damage: 'level', growthHit: 0.3 });
  const rows = useMemo(() => climatePath(p), [p]);
  const last = rows[rows.length - 1];
  const loss = 1 - last.withDamage / last.noDamage;
  const growthWith = Math.pow(last.withDamage, 1 / (last.year - rows[0].year)) - 1;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(1.5, last.noDamage * 1.1);
      const f = frame(ctx, width, height, {
        xMin: 2025, xMax: 2100, yMin: 0, yMax: top, xFormat: (v) => String(Math.round(v)), yFormat: (v) => `${v.toFixed(1)}×`,
        yLabel: 'income per person, relative to 2025', pad: [40, 14, 30, 44],
      });
      ctx.fillStyle = 'rgba(244, 63, 94, 0.15)';
      ctx.beginPath();
      rows.forEach((r, i) => (i === 0 ? ctx.moveTo(f.X(r.year), f.Y(r.noDamage)) : ctx.lineTo(f.X(r.year), f.Y(r.noDamage))));
      for (let i = rows.length - 1; i >= 0; i--) ctx.lineTo(f.X(rows[i].year), f.Y(rows[i].withDamage));
      ctx.closePath();
      ctx.fill();
      line(ctx, f, rows.map((r) => [r.year, r.noDamage]), NO, { width: 2, dash: [6, 4] });
      line(ctx, f, rows.map((r) => [r.year, r.withDamage]), WITH, { width: 2.4 });
      for (const r of rows.filter((x) => (x.year - 2025) % 25 === 0)) {
        drawScreenText(ctx, `${num(r.temperature, 1)}°C`, f.X(r.year), f.bottom - 14, { color: ECON.muted, align: r.year === 2100 ? 'right' : r.year === 2025 ? 'left' : 'center', font: TINY_FONT });
      }
      legend(ctx, [{ label: 'no climate damage', color: NO }, { label: 'with damage', color: WITH }], f.left + 6, 4, width - 10);
    },
    [rows, last]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Income per person to 2100 with ${num(last.temperature, 1)} °C of warming: ${pct(loss, 1)} lower than without damage.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${num(last.temperature, 1)}°C`} label="warming in 2100, above pre-industrial" />
          <DemoStat value={`${num(last.noDamage, 2)}×`} label="income in 2100, no damage" />
          <DemoStat value={`${num(last.withDamage, 2)}×`} label="income in 2100, with damage" tone="rose" />
          <DemoStat value={pct(loss, 1)} label="lower than without damage" alarming={loss > 0.1} />
        </div>
        <DemoCallout>
          {p.damage === 'level' ? (
            <>
              With level damages from the DICE-2016R function, {num(last.temperature, 1)}°C of warming costs {pct(loss, 1)} of 2100 income, and people are
              {last.withDamage >= 1.05 ? <>still {num(last.withDamage, 1)} times richer than today</> : last.withDamage >= 0.995 ? <>only about as rich as today, because growth is so slow</> : <>poorer than today, at {num(last.withDamage, 2)} times today’s income, because the damages outweigh such slow growth</>}.{' '}
              {last.withDamage >= 1.05
                ? 'In this view climate change is costly but small next to growth, which is why Nordhaus’s models favoured gradual action.'
                : 'Without growth to outrun them, even level damages leave people poorer than they would otherwise be, year after year.'}{' '}
              Switch to growth damages to see the case for alarm.
            </>
          ) : loss < 0.0005 ? (
            <>
              With {p.warming === 0 ? 'no further warming' : 'no growth lost per degree'}, growth damages cost nothing: income in 2100 is the same as on the no-damage path. Raise
              {p.warming === 0 ? ' the warming' : ' the growth lost per °C'} to see the losses compound.
            </>
          ) : (
            <>
              If each degree of warming lowers the growth rate by {num(p.growthHit, 2)} percentage points, the losses compound: income in 2100 is {pct(loss, 0)} below the
              no-damage path and growth averages {pct(growthWith, 2)} a year instead of {pct(p.baseGrowth, 1)}. Whether damages hit levels or growth rates is
              one of the biggest open questions in climate economics, and it changes the answer by an order of magnitude.
            </>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="Kind of damage"
          options={[
            { value: 'level', label: 'Level damages (DICE-2016R)' },
            { value: 'growth', label: 'Growth-rate damages' },
          ]}
          value={p.damage}
          onValueChange={(d) => setP((q) => ({ ...q, damage: d as ClimateParams['damage'] }))}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Extra warming, 2025 to 2100" value={p.warming} min={0} max={4.5} step={0.1} displayValue={`${num(p.warming, 1)}°C`} onValueChange={(v) => setP((q) => ({ ...q, warming: v }))} />
          <LabeledSlider label="Growth without damage" value={p.baseGrowth} min={0} max={0.03} step={0.001} displayValue={pct(p.baseGrowth, 1)} onValueChange={(v) => setP((q) => ({ ...q, baseGrowth: v }))} />
          <LabeledSlider label="Growth lost per °C" value={p.growthHit} min={0} max={1} step={0.05} disabled={p.damage === 'level'} displayValue={`${num(p.growthHit, 2)} pts`} onValueChange={(v) => setP((q) => ({ ...q, growthHit: v }))} />
        </div>
        <DemoNote>
          Level damages: output ÷ (1 + 0.00236 T²), the DICE-2016R damage function (Nordhaus 2017), about 2.1% of output at 3°C, relative to the 1.3°C
          assumed for 2025. Growth damages: the growth rate falls by the chosen amount per °C above 2025, an illustrative stand-in for the growth effects
          estimated by Dell, Jones and Olken (2012) and Burke, Hsiang and Miguel (2015). Warming rises linearly; nothing here is a forecast.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
