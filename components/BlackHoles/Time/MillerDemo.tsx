'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { horizons, iscoRadius, orbitClockRateKerr, spinDeficitForSlowdown } from '@/lib/black-holes/kerr';
import { M_SUN, formatDuration, sci, timeUnit, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, makePlot, fmt, useCanvas } from '../shared/kit';

/**
 * A planet on the innermost stable orbit of a spinning black hole. How fast must the hole spin for
 * one hour on the planet to be seven years far away, as for Miller's planet in the film
 * Interstellar? Spin is written a = 1 − 10^(−k); the slowdown at the ISCO is computed exactly.
 */

const TARGET = 7 * 365.25 * 24; // hours in seven years
const GARGANTUA = 1e8; // solar masses, as in Kip Thorne's The Science of Interstellar
const K_MAX = 15;

function slowdownAt(k: number) {
  const a = 1 - 10 ** -k;
  const r = iscoRadius(a, true);
  return { a, r, slow: 1 / orbitClockRateKerr(a, r) };
}

export function MillerDemo() {
  const [k, setK] = useState(4);
  const solved = useMemo(() => -Math.log10(spinDeficitForSlowdown(TARGET)), []);
  const { a, r, slow } = slowdownAt(k);
  const rPlus = horizons(a).outer;
  const unit = timeUnit(GARGANTUA * M_SUN);
  const period = 2 * Math.PI * (r ** 1.5 + a) * unit;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, K_MAX], [0, 6], { left: 56, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [0, 3, 6, 9, 12, 15], [0, 1, 2, 3, 4, 5, 6], {
        xLabel: 'k, where the spin is a = 1 − 10^{−k}',
        yLabel: 'slowdown at the ISCO',
        fmtY: (v) => (v === 0 ? '1' : v === 1 ? '10' : `10^{${v}}`),
      });
      const pts: [number, number][] = [];
      for (let x = 0.05; x <= K_MAX; x += 0.05) pts.push([x, Math.log10(slowdownAt(x).slow)]);
      drawCurve(ctx, plot, pts, INK.gr, 2.4);
      drawCurve(ctx, plot, [[0, Math.log10(TARGET)], [K_MAX, Math.log10(TARGET)]], INK.exact, 1.3, [6, 4]);
      disc(ctx, plot.x(k), plot.y(Math.log10(slow)), 6, INK.gr);
    },
    [k],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[280px] w-full" role="img" aria-label={`With spin 1 minus 10 to the minus ${fmt(k, 1)}, a clock on the innermost stable orbit runs ${trim(slow)} times slow`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Spin: k in a = 1 − 10⁻ᵏ" aria-label="Spin, as k in a equals 1 minus 10 to the minus k" value={k} displayValue={`a = 1 − ${sci(10 ** -k, 2)}`} min={0.05} max={K_MAX} step={0.01} onValueChange={setK} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setK(solved)}>Spin for one hour = seven years</ActionButton>
          <ActionButton onClick={() => setK(-Math.log10(1 - 0.998))}>a = 0.998, Thorne’s limit for real holes</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${trim(slow)}×`} label="planet clock slowdown" tone="teal" />
          <DemoStat value={formatDuration(3600 * slow)} label="far away, per planet hour" tone="fuchsia" />
          <DemoStat value={`${fmt(r, 4)} M`} label="innermost stable orbit" />
          <DemoStat value={`${fmt(rPlus, 4)} M`} label="horizon" />
        </div>
        <DemoCallout>
          {slow < 100 ? (
            <>
              Even at this spin the innermost stable orbit is only {trim(slow)} times slow: one hour there is {formatDuration(3600 * slow)} far away. A real planet would need the hole to spin far closer to
              the maximum.
            </>
          ) : slow < TARGET * 0.98 ? (
            <>One hour on the planet is {formatDuration(3600 * slow)} far away. Each step of k, a spin ten times closer to the maximum, multiplies the slowdown by about 2.2.</>
          ) : (
            <>
              With 1 − a ≈ {sci(10 ** -k, 2)} the slowdown reaches {trim(slow)}: one hour on the planet is {formatDuration(3600 * slow)} on Earth. The film’s request needed the spin within about one part
              in a hundred trillion of the maximum. Around a hole of 10⁸ solar masses, the mass Kip Thorne gave Gargantua, the planet would circle it in {formatDuration(period)} of far-away time.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>slowdown of a clock on the innermost stable prograde orbit</Key>
          <Key colour={INK.exact} dashed>
            1 hour = 7 years, a factor of {TARGET.toLocaleString('en-US')}
          </Key>
        </Legend>
        <DemoNote>
          dt/dτ = (r^{3/2} + a)/(r^{3/4} √(r^{3/2} − 3r^{1/2} + 2a)) for a prograde circular orbit, with the ISCO radius of Bardeen, Press and Teukolsky (1972). Near a = 1 the answer is limited by
          the precision of 64-bit numbers, which hold 1 − a only to a few digits at 10⁻¹⁴.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
