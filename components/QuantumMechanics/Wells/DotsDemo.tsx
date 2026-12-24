'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { wavelengthColour } from '@/lib/waves/colour';
import { brusEnergy, CDSE, DOT_RANGE, measuredWavelength } from '@/lib/quantum-mechanics/dots';
import { RED_END, photonWavelength } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas } from '../shared/kit';

/** Cadmium selenide dots: colour from size, by a box model and by measurement. */

const [LO, HI] = [Math.ceil(DOT_RANGE[0] * 10) / 10, 7.5];
const colour = (nm: number) => wavelengthColour(Math.max(410, Math.min(RED_END, nm)));
const NAMES: [number, string][] = [[450, 'violet-blue'], [495, 'blue'], [570, 'green'], [590, 'yellow'], [620, 'orange'], [1000, 'red']];
const nameOf = (nm: number) => NAMES.find(([top]) => nm < top)![1];

export function DotsDemo() {
  const [d, setD] = useState(3.2);
  const [pull, setPull] = useState(true);
  const model = (x: number) => {
    const e = brusEnergy(x);
    return photonWavelength(pull ? e.total : e.total - e.attraction);
  };
  const seen = measuredWavelength(d);
  const e = brusEnergy(d);
  const bulk = photonWavelength(CDSE.gap);

  const ref = useCanvas(
    (ctx, width, height) => {
      const p = makePlot(width, height - 92, [1.5, 7.7], [200, 760], { left: 52, right: 14, top: 14, bottom: 42 });
      drawAxes(ctx, p, [2, 3, 4, 5, 6, 7], [200, 300, 400, 500, 600, 700], { xLabel: 'diameter (nm)', yLabel: 'light absorbed (nm)' });
      line(ctx, p.left, p.y(bulk), p.left + p.width, p.y(bulk), INK.muted, 1.2, [5, 4]);
      label(ctx, 'a large crystal', p.left + p.width - 6, p.y(bulk) - 10, INK.dim, 'right');
      const xs = Array.from({ length: 160 }, (_, i) => 1.5 + (i / 159) * 6.2);
      drawCurve(ctx, p, xs.map((x) => [x, model(x)]), INK.prob, 2.2);
      drawCurve(ctx, p, xs.filter((x) => x >= LO && x <= HI).map((x) => [x, measuredWavelength(x)]), INK.data, 2.2);
      line(ctx, p.x(d), p.top, p.x(d), p.top + p.height, INK.muted, 1, [3, 3]);
      disc(ctx, p.x(d), p.y(seen), 5.5, INK.data);
      const m = model(d);
      if (m > 200) disc(ctx, p.x(d), p.y(m), 5.5, INK.prob);
      // A row of dots drawn to one scale, the chosen one ringed.
      const sizes = [2, 2.6, 3.2, 4, 5, 6.2, 7.4];
      const gap = width / sizes.length;
      const cy = height - 50;
      sizes.forEach((s, i) => {
        const cx = (i + 0.5) * gap;
        const nm = measuredWavelength(s);
        disc(ctx, cx, cy, Math.min(gap * 0.42, 24) * (s / 7.4), colour(nm));
        label(ctx, `${s}`, cx, height - 14, INK.dim, 'center');
      });
    },
    [d, pull],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[430px] w-full" role="img" aria-label={`A cadmium selenide dot ${fmt(d, 1)} nanometres across first absorbs light of ${fmt(seen, 0)} nanometres`} />
      </CanvasBox>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-4">
          <LabeledSlider className="min-w-[220px] flex-1" label="Diameter of the dot" value={d} displayValue={`${fmt(d, 1)} nm`} min={LO} max={HI} step={0.1} onValueChange={setD} />
          <ToggleButton pressed={pull} onPressedChange={setPull} aria-label="Include the attraction between electron and hole">
            Electron–hole attraction
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={<span className="inline-flex items-center gap-2"><span aria-hidden className="inline-block h-4 w-4 rounded-full" style={{ background: colour(seen) }} />{fmt(seen, 0)} nm</span>} label={`measured, ${nameOf(seen)} light`} tone="rose" />
          <DemoStat value={`${fmt(model(d), 0)} nm`} label="the box model" />
          <DemoStat value={`+${fmt(e.confinement, 2)} eV`} label="energy added by confinement" />
          <DemoStat value={`${fmt(e.attraction, 2)} eV`} label="taken off by the attraction" />
        </div>
        <DemoCallout>
          {d < 3 ? (
            <>
              A dot this small needs {nameOf(seen)} light. The box model overshoots badly here: it calls for {fmt(model(d), 0)} nm. Real dots do not have walls of infinite height, so the waves leak out a little and the price of
              confinement is lower.
            </>
          ) : d > 5.5 ? (
            <>Nearly the colour of a large crystal of the same stuff, {fmt(bulk, 0)} nm. With more room, confinement costs next to nothing, and the box model comes within about a tenth of the measurements.</>
          ) : (
            <>Same crystal, same atoms, different size. Make the dot smaller and the light it needs moves towards the blue, because the electron is a wave in a tighter box. The simple box model has the trend right and the size of it wrong: it calls for {fmt(model(d), 0)} nm where {fmt(seen, 0)} nm is measured.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.data}>measured (fit to electron-microscope sizes)</Key>
          <Key colour={INK.prob}>box model</Key>
          <Key colour={INK.muted} dashed>large crystal, gap {CDSE.gap} eV</Key>
        </Legend>
        <DemoNote>
          Cadmium selenide. The measured curve is the sizing formula of Yu, Qu, Guo and Peng (Chemistry of Materials, 2003). The model is Louis Brus’s of 1984: a ball with hard walls, effective masses of 0.13 and 0.45 electron masses
          and a permittivity of 10. The dots below the chart are drawn to one scale in the colour of the light they absorb first; they glow at slightly longer wavelengths.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
