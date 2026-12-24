'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { dividerDimension, meanLength, toSpace } from '@/lib/fractals/coast';
import { COAST_NAMES, coast } from '@/lib/fractals/data/coasts';
import { CanvasBox, DemoCallout, INK, PIECES, count, disc, drawAxes, line, makePlot, useCanvas } from '../shared/kit';

const STEPS = Array.from({ length: 13 }, (_, k) => Number((300 * 10 ** (-k / 6)).toPrecision(3)));

/** Measured length against the opening of the dividers for seven coasts and borders. Straight lines mean power laws. */
export function RichardsonPlot() {
  const [on, setOn] = useState<readonly string[]>(['great-britain', 'norway', 'south-africa']);
  const [fine, setFine] = useState(5);
  const [coarse, setCoarse] = useState(150);
  const [lo, hi] = [Math.min(fine, coarse / 3), coarse];

  const rows = useMemo(() => COAST_NAMES.map((c, i) => {
    const { points, closed } = coast(c.id);
    const space = toSpace(points);
    return { ...c, colour: PIECES[i], lengths: STEPS.map((s) => meanLength(space, s, closed)) };
  }), []);
  const fits = useMemo(() => rows.map((r) => {
    const used = STEPS.map((s, k) => [s, r.lengths[k]]).filter(([s, l]) => l > 0 && s >= lo * 0.999 && s <= hi * 1.001);
    return dividerDimension(used.map((u) => u[0]), used.map((u) => u[1]));
  }), [rows, lo, hi]);

  const ref = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [Math.log10(2.4), Math.log10(400)], [Math.log10(500), Math.log10(15000)], { left: 52, right: 12, top: 26, bottom: 38 });
    drawAxes(ctx, plot, [3, 10, 30, 100, 300].map(Math.log10), [500, 1000, 2000, 5000, 10000].map(Math.log10), { xLabel: 'opening of the dividers, km', fmtX: (v) => String(Math.round(10 ** v)), fmtY: (v) => count(Math.round(10 ** v)) });
    ctx.fillStyle = INK.text;
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('measured length, km', 8, 16);
    rows.forEach((r, i) => {
      if (!on.includes(r.id)) return;
      const f = fits[i];
      if (f) {
        const y = (s: number) => plot.y(f.fit.intercept + f.fit.slope * Math.log10(s));
        line(ctx, plot.x(Math.log10(lo)), y(lo), plot.x(Math.log10(hi)), y(hi), r.colour, 1.5, [6, 4]);
      }
      r.lengths.forEach((l, k) => {
        if (!(l > 0)) return;
        const s = STEPS[k];
        ctx.globalAlpha = s >= lo * 0.999 && s <= hi * 1.001 ? 1 : 0.35;
        disc(ctx, plot.x(Math.log10(s)), plot.y(Math.log10(l)), 3.5, r.colour);
      });
      ctx.globalAlpha = 1;
    });
  }, [rows, fits, on, lo, hi]);

  const chosen = rows.map((r, i) => ({ ...r, D: fits[i]?.dimension ?? 1, error: fits[i]?.error ?? 0 })).filter((r) => on.includes(r.id)).sort((a, b) => b.D - a.D);
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-80 w-full sm:h-96" role="img" aria-label="Length against opening of the dividers on logarithmic scales" />
      </CanvasBox>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {rows.map((r) => (
            <ToggleButton key={r.id} pressed={on.includes(r.id)} onPressedChange={(v) => setOn((old) => (v ? [...old, r.id] : old.filter((q) => q !== r.id)))} aria-label={r.name}>
              <span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full ring-1 ring-black/40" style={{ background: r.colour }} />
              {r.name}
            </ToggleButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <LabeledSlider label="Fit from" displayValue={`${Math.round(lo)} km`} value={fine} min={3} max={50} onValueChange={setFine} />
          <LabeledSlider label="to" displayValue={`${coarse} km`} value={coarse} min={30} max={300} step={10} onValueChange={setCoarse} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">Coast or border</th>
                <th className="py-1 pr-3 font-normal">Dimension</th>
                <th className="py-1 font-normal">Length at 3 km and 300 km</th>
              </tr>
            </thead>
            <tbody>
              {chosen.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="py-1 pr-3">{r.name}</td>
                  <td className="py-1 pr-3 font-mono">
                    {r.D.toFixed(2)} ± {Math.max(0.01, 2 * r.error).toFixed(2)}
                  </td>
                  <td className="py-1 font-mono">
                    {count(Math.round(r.lengths[12]))} · {r.lengths[0] > 0 ? count(Math.round(r.lengths[0])) : 'too small to walk'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {!chosen.length
            ? 'Choose at least one coast.'
            : chosen.length === 1
              ? `The steeper the line, the rougher the coast. This one has dimension about ${chosen[0].D.toFixed(2)}. Add another to compare.`
              : `${chosen[0].name} is the roughest of those shown at these scales, and ${chosen[chosen.length - 1].name} the smoothest${chosen[chosen.length - 1].D < 1.05 ? ', so nearly smooth that its length hardly changes' : ''}. Change the range of the fit and the numbers shift a little: real coasts are not perfect power laws.`}
        </DemoCallout>
        <DemoNote>Each point is the mean over five starting places for a closed coast. The ± is twice the standard error of the slope and covers only the scatter about the line.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
