'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { KNOWN_BLACK_HOLES } from '@/lib/black-holes/data/catalogue';
import { staticClockRate } from '@/lib/black-holes/schwarzschild';
import { C, M_SUN, formatDuration, lengthUnit, sci, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, fmt, label, useCanvas } from '../shared/kit';

/**
 * A traveller hovers at radius r for a chosen time by their own clock, then returns. A twin who
 * stayed far away has aged by that time divided by √(1 − 2M/r). Hovering is not free: the rocket must
 * supply a proper acceleration M/(r²√(1 − 2M/r)), shown in g for the chosen mass.
 */

const G0 = 9.80665;
const HOLES = [
  { value: 'stellar', label: '10 M☉', mass: 10 },
  { value: 'sgr', label: 'Sagittarius A*', mass: KNOWN_BLACK_HOLES.find((b) => b.id === 'sgr-a')!.mass },
  { value: 'm87', label: 'M87*', mass: KNOWN_BLACK_HOLES.find((b) => b.id === 'm87')!.mass },
] as const;

/** Proper acceleration needed to hover at r (units of M), in m/s², for a hole of mass `kg`. */
function hoverAcceleration(r: number, kg: number): number {
  const geometric = 1 / (r * r * staticClockRate(r));
  return (geometric * C * C) / lengthUnit(kg);
}

export function TripDemo() {
  // Slider: log10(r/2M − 1), so the horizon can be approached closely.
  const [logGap, setLogGap] = useState(-1);
  const [hours, setHours] = useState(24);
  const [holeId, setHoleId] = useState<(typeof HOLES)[number]['value']>('sgr');
  const r = 2 * (1 + 10 ** logGap);
  const rate = staticClockRate(r);
  const away = (hours * 3600) / rate;
  const kg = HOLES.find((h) => h.value === holeId)!.mass * M_SUN;
  const thrust = hoverAcceleration(r, kg) / G0;

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 120;
      const right = width - 20;
      const maxV = Math.max(hours * 3600, away);
      const bar = (y: number, v: number, colour: string, name: string) => {
        // Leave room after the longest bar for its duration label.
        const w = Math.max(2, ((right - 130 - left) * Math.log10(1 + v)) / Math.log10(1 + maxV));
        ctx.fillStyle = colour;
        ctx.fillRect(left, y - 12, w, 24);
        label(ctx, name, left - 8, y, INK.text, 'right');
        label(ctx, formatDuration(v), left + w + 8, y, INK.text);
      };
      bar(height * 0.33, hours * 3600, INK.gr, 'traveller');
      bar(height * 0.7, away, INK.light, 'twin far away');
      label(ctx, 'bar lengths on a log scale', left, height - 10, INK.dim);
    },
    [hours, away],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[180px] w-full" role="img" aria-label={`Hovering at ${fmt(r, 4)} M for ${hours} hours, the traveller returns to find ${formatDuration(away)} passed far away`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="How close to the horizon" value={-logGap} displayValue={`r = ${r < 2.01 ? `2M × (1 + ${sci(10 ** logGap, 2)})` : `${fmt(r, 3)} M`}`} min={-1.3} max={8} step={0.01} onValueChange={(v) => setLogGap(-v)} />
        <LabeledSlider label="Time spent there, by the traveller’s clock" value={hours} displayValue={`${hours} h`} min={1} max={240} step={1} onValueChange={setHours} />
        <OptionGroup aria-label="Mass of the hole" options={HOLES.map((h) => ({ value: h.value, label: h.label }))} value={holeId} onValueChange={setHoleId} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(rate, rate > 0.01 ? 4 : 6)} label="clock rate √(1 − 2M/r)" tone="teal" />
          <DemoStat value={formatDuration(away)} label="passes far away" tone="amber" />
          <DemoStat value={`${trim(1 / rate)}×`} label="slowdown" />
          <DemoStat value={`${sci(thrust)} g`} label="thrust needed to hover" alarming={thrust > 10} />
        </div>
        <DemoCallout>
          {thrust > 1e3 ? (
            <>
              The traveller ages {hours} hours and returns to find {formatDuration(away)} gone. But hovering this close to this hole means a rocket pushing at {sci(thrust)} g, far beyond anything a
              body could survive. Near the horizon the thrust grows without limit; heavier holes ask for much less.
            </>
          ) : (
            <>
              The traveller ages {hours} hours; far away, {formatDuration(away)} pass, {trim(1 / rate)} times as much. Around this hole hovering costs {sci(thrust)} g of thrust: the bigger the hole, the
              gentler it is to sit close to its horizon.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Time on the way down and back is left out. The hovering acceleration a = GM/(r²√(1 − 2GM/(rc²))) grows without limit at the horizon; a fixed slowdown needs less thrust around a heavier
          hole, as 1/M.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
