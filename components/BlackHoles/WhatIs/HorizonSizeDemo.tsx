'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { KNOWN_BLACK_HOLES } from '@/lib/black-holes/data/catalogue';
import { M_EARTH, M_SUN, formatDuration, formatLength, schwarzschildRadius, sci, timeUnit, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, decades, disc, drawAxes, label, line, makePlot, pow10, useCanvas } from '../shared/kit';

/**
 * The size of the horizon for any mass, r_s = 2GM/c², set against things of known size on one
 * logarithmic ruler. Presets are measured black holes from lib/black-holes/data/catalogue.ts.
 */

/** Reference sizes in metres (diameters, or for orbits the orbit's diameter). */
const RULER: readonly { name: string; size: number }[] = [
  { name: 'a proton', size: 1.7e-15 },
  { name: 'an atom', size: 1e-10 },
  { name: 'a hair’s width', size: 1e-4 },
  { name: 'a marble', size: 1.5e-2 },
  { name: 'a football pitch', size: 105 },
  { name: 'a city', size: 2e4 },
  { name: 'the Earth', size: 1.2742e7 },
  { name: 'the Sun', size: 1.3914e9 },
  { name: 'Earth’s orbit', size: 2.992e11 },
  { name: 'Neptune’s orbit', size: 9e12 },
];

const PRESETS = [
  { value: 'earth', label: 'Earth', mass: M_EARTH },
  { value: 'sun', label: 'Sun', mass: M_SUN },
  ...KNOWN_BLACK_HOLES.filter((b) => ['gaia-bh3', 'sgr-a', 'm87'].includes(b.id)).map((b) => ({ value: b.id, label: b.name, mass: b.mass * M_SUN })),
];

const LOG_MIN = 0; // 1 kg
const LOG_MAX = Math.log10(2e10 * M_SUN);

function nearest(size: number) {
  let best = RULER[0];
  for (const r of RULER) if (Math.abs(Math.log10(size / r.size)) < Math.abs(Math.log10(size / best.size))) best = r;
  return best;
}

export function HorizonSizeDemo() {
  const [logM, setLogM] = useState(Math.log10(M_SUN));
  const M = 10 ** logM;
  const rs = schwarzschildRadius(M);
  const diameter = 2 * rs;
  const near = nearest(diameter);
  const ratio = diameter / near.size;
  const preset = PRESETS.find((p) => Math.abs(Math.log10(p.mass) - logM) < 1e-6)?.value ?? '';

  const ref = useCanvas(
    (ctx, width, height) => {
      const lo = -16;
      const hi = 15;
      const plot = makePlot(width, height, [lo, hi], [0, 1], { left: 16, right: 16, top: 16, bottom: 36 });
      drawAxes(ctx, plot, decades(10 ** lo, 10 ** hi, 5), [], { xLabel: 'size in metres', fmtX: pow10 });
      // Place each name in the first row where it does not overlap the one before.
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      const rowEnds: number[] = [];
      RULER.forEach((r) => {
        const x = plot.x(Math.log10(r.size));
        const w = ctx.measureText(r.name).width;
        const x0 = Math.max(plot.left, Math.min(plot.left + plot.width - w, x - w / 2));
        let row = rowEnds.findIndex((end) => end + 8 < x0);
        if (row < 0) {
          row = rowEnds.length;
          rowEnds.push(0);
        }
        rowEnds[row] = x0 + w;
        const y = plot.top + 12 + row * 17;
        line(ctx, x, y + 7, x, plot.top + plot.height, INK.grid, 1);
        disc(ctx, x, plot.top + plot.height - 2, 2.5, INK.dim);
        label(ctx, r.name, x0, y, INK.dim, 'left');
      });
      const x = plot.x(Math.max(lo, Math.min(hi, Math.log10(diameter))));
      const yTop = plot.top + plot.height - 26;
      line(ctx, x, yTop + 8, x, plot.top + plot.height, INK.gr, 3);
      const text = `horizon ${formatLength(diameter)} across`;
      const tw = ctx.measureText(text).width;
      label(ctx, text, Math.max(plot.left, Math.min(plot.left + plot.width - tw, x - tw / 2)), yTop, INK.gr, 'left');
    },
    [logM],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[240px] w-full" role="img" aria-label={`A mass of ${sci(M)} kilograms has a horizon ${formatLength(diameter)} across, about the size of ${near.name}`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Mass" value={logM} displayValue={`${sci(M / M_SUN)} M☉ = ${sci(M)} kg`} min={LOG_MIN} max={LOG_MAX} step={0.01} onValueChange={setLogM} />
        <OptionGroup aria-label="Preset masses" options={PRESETS.map((p) => ({ value: p.value, label: p.label }))} value={preset} onValueChange={(v) => setLogM(Math.log10(PRESETS.find((p) => p.value === v)!.mass))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatLength(rs)} label="radius r_s = 2GM/c²" tone="teal" />
          <DemoStat value={formatLength(2 * Math.PI * rs)} label="round the horizon, 2πr_s" />
          <DemoStat value={formatDuration(timeUnit(M))} label="time unit GM/c³" tone="amber" />
          <DemoStat value={formatDuration(2 * rs / 299_792_458)} label="light crosses the diameter in" />
        </div>
        <DemoCallout>
          {M < 1e12 ? (
            <>
              Squeezed into a black hole, {trim(M)} kg would be {formatLength(diameter)} across, {ratio >= 1 ? `${trim(ratio)} times` : `${trim(1 / ratio)} times smaller than`}{' '}
              {ratio >= 1 ? `the size of ${near.name}` : near.name}. Nothing this light is known to exist as a black hole; it shows how strongly the size depends on the mass.
            </>
          ) : (
            <>
              The horizon is {formatLength(diameter)} across: {ratio >= 1 ? `about ${trim(ratio)} times the size of ${near.name}` : `about ${trim(1 / ratio)} times smaller than ${near.name}`}. Double the mass
              and the radius doubles. Every other length and time near the hole scales the same way, which is why the rest of this module measures them in units of GM/c² and GM/c³.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          r<sub>s</sub> = 2GM/c² with G = 6.674 3 × 10⁻¹¹ m³ kg⁻¹ s⁻² and c = 299,792,458 m/s. For the Sun it is 2.95 km. Reference sizes are rough diameters. Presets are measured masses: Gaia BH3,
          Sagittarius A* and M87*, with sources in the table below.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
