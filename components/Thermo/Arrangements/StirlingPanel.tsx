'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { countText, logFactorial, stirling, stirlingError } from '@/lib/thermo/counting';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/** Stirling's approximation: ln N! as a staircase of logarithms, the smooth area under it, and how little the difference matters. */

const SHOWN = 40;
const P_MAX = 24;
const FORMS: { terms: 0 | 1 | 2; text: string; colour: string }[] = [
  { terms: 0, text: 'N ln N − N', colour: SERIES[5] },
  { terms: 1, text: '+ ½ ln 2πN', colour: SERIES[3] },
  { terms: 2, text: '+ 1/12N', colour: SERIES[0] },
];

const relativeError = (n: number, terms: 0 | 1 | 2) => Math.abs(stirlingError(n, terms)) / logFactorial(n);

export function StirlingPanel() {
  const [power, setPower] = useState(1.3);
  const n = Math.max(2, power < 15 ? Math.round(10 ** power) : 10 ** power);
  const exact = logFactorial(n);

  const areaRef = useCanvas(
    (ctx, w, h) => {
      const bars = Math.min(n, SHOWN);
      const plot = makePlot(w, h, [0, SHOWN + 1], [0, 4], { left: 46, right: 12, top: 22, bottom: 38 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40], [0, 1, 2, 3, 4], { xLabel: 'k', yLabel: 'ln k', fmtX: (v) => String(v) });
      ctx.fillStyle = INK.entropySoft;
      ctx.strokeStyle = INK.entropy;
      ctx.lineWidth = 1;
      for (let k = 1; k <= bars; k++) {
        const y = plot.y(Math.log(k));
        ctx.fillRect(plot.x(k - 0.5), y, plot.x(1) - plot.x(0) - 1, plot.top + plot.height - y);
        ctx.strokeRect(plot.x(k - 0.5), y, plot.x(1) - plot.x(0) - 1, plot.top + plot.height - y);
      }
      const curve: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const x = 1 + (i / 160) * SHOWN;
        curve.push([x, Math.log(x)]);
      }
      drawCurve(ctx, plot, curve, INK.exact, 2, [6, 4]);
      label(ctx, n > SHOWN ? `the first ${SHOWN} of the bars` : `${n} bars: their total area is ln ${n}!`, w / 2, 11, INK.text, 'center');
    },
    [n],
  );

  const errorRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, P_MAX], [-25, 1], { left: 58, right: 20, top: 22, bottom: 38 });
      drawAxes(ctx, plot, [0, 6, 12, 18, 24], [-24, -18, -12, -6, 0], {
        xLabel: 'N',
        yLabel: 'relative error',
        fmtX: (v) => `10^${v}`,
        fmtY: (v) => (v === 0 ? '1' : `10^{−${-v}}`),
      });
      for (const form of FORMS) {
        const points: [number, number][] = [];
        for (let i = 0; i <= 120; i++) {
          const p = Math.log10(2) + (i / 120) * (P_MAX - Math.log10(2));
          const size = p < 15 ? Math.max(2, Math.round(10 ** p)) : 10 ** p;
          points.push([Math.log10(size), Math.log10(relativeError(size, form.terms))]);
        }
        drawCurve(ctx, plot, points, form.colour, 2);
        const y = Math.log10(relativeError(n, form.terms));
        if (y > -25) disc(ctx, plot.x(Math.log10(n)), plot.y(y), 5, form.colour);
      }
      label(ctx, 'how far out each form is', w / 2, 11, INK.text, 'center');
    },
    [n],
  );

  const percent = (v: number) => (v > 1e-5 ? `${sig(100 * v, 3)}%` : `${sig(v, 3)} of it`);

  return (
    <>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={areaRef} className="h-[260px] w-full" role="img" aria-label="Bars of height ln k, whose total area is the logarithm of N factorial, beside the smooth curve ln x." />
        <canvas ref={errorRef} className="h-[260px] w-full" role="img" aria-label="Relative error of three forms of Stirling's approximation against N, on logarithmic scales." />
      </div>
      <DemoControls>
        <LabeledSlider
          label="N"
          value={power}
          displayValue={n < 1e6 ? n.toLocaleString('en-US') : countText(power)}
          min={0.3}
          max={P_MAX}
          step={0.1}
          onValueChange={setPower}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={countText(exact * Math.LOG10E)} label="N!, the ways to put N things in a row" tone="violet" />
          <DemoStat value={sig(exact, 5)} label="ln N!" tone="violet" />
          <DemoStat value={sig(stirling(n), 5)} label={`N ln N − N, out by ${percent(relativeError(n, 0))}`} tone="rose" />
          <DemoStat value={sig(stirling(n, 1), 5)} label={`with ½ ln 2πN, out by ${percent(relativeError(n, 1))}`} tone="amber" />
        </div>
        <DemoCallout>
          {n < 1000 ? (
            <>
              The logarithm of N! is a sum, ln 1 + ln 2 + … + ln N, and a sum of many bars is nearly the area under a curve: N ln N − N, with a
              correction that grows only like ln N. At N = {n.toLocaleString('en-US')} it amounts to {fixed(stirlingError(n, 0), 2)}.
            </>
          ) : (
            <>
              The correction has grown to {sig(stirlingError(n, 0), 3)}, but ln N! itself is now <MathText>{countText(Math.log10(exact))}</MathText>. A number such as N! could be
              wrong by a factor of a million and its logarithm would not notice. That is why entropies can be calculated at all.
            </>
          )}
        </DemoCallout>
        <Legend>
          {FORMS.map((form) => (
            <Key key={form.terms} colour={form.colour}>
              {form.text}
            </Key>
          ))}
          <Key colour={INK.exact} dashed>
            ln x
          </Key>
        </Legend>
        <DemoNote>
          ln is the natural logarithm. Errors too small for a computer’s sixteen digits are taken from the next terms of the series.
        </DemoNote>
      </DemoControls>
    </>
  );
}
