'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { DEG, toDegrees } from '@/lib/geometry/core';
import { formatDegrees, sinDeg, smallAngleRow } from '@/lib/geometry/trig';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { dashedLine } from './draw';

/**
 * For small angles the sine is almost the angle itself, sin θ ≈ θ, but only
 * when θ is measured in radians. In degrees the same "approximation" is off
 * by a factor of about 57.
 */

const TABLE_ANGLES = [1, 5, 10, 20];
const Y_MAX = 1.6;
const ERROR_MAX = 60;

const percent = (v: number) => `${sig(v, 3)}%`;

export function SmallAnglePanel() {
  const [degrees, setDegrees] = useState(20);
  const [inDegrees, setInDegrees] = useState(false);
  const row = smallAngleRow(degrees);

  const ref = useCanvas(
    (ctx, width, height) => {
      const split = Math.round(height * 0.6);
      const top = makePlot(width, split, [0, 90], [0, Y_MAX], { left: 44, right: 14, top: 14, bottom: 30 });
      const xTicks = [0, 15, 30, 45, 60, 75, 90];
      drawAxes(ctx, top, width < 420 ? [0, 30, 60, 90] : xTicks, [0, 0.5, 1, 1.5], { fmtX: (v) => `${v}°`, fmtY: (v) => fixed(v, 1) });
      const pts = (f: (d: number) => number): [number, number][] => Array.from({ length: 361 }, (_, i) => [i / 4, f(i / 4)]);
      drawCurve(ctx, top, pts((d) => d * DEG), INK.exact, 2, [6, 4]);
      if (inDegrees) drawCurve(ctx, top, pts((d) => d), INK.tangent, 2);
      drawCurve(ctx, top, pts(sinDeg), INK.sine, 2.5);
      const x = top.x(degrees);
      dashedLine(ctx, x, top.top, x, top.top + top.height, INK.muted, 1);
      for (const [v, c] of [
        [row.sine, INK.sine],
        [row.radians, INK.exact],
      ] as [number, string][]) {
        if (v <= Y_MAX) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(x, top.y(v), 4, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
      label(ctx, 'θ in radians', top.x(80), top.y(80 * DEG) - 12, INK.exact, 'right');
      label(ctx, 'sin θ', top.x(80), top.y(sinDeg(80)) + 14, INK.sine, 'center');
      if (inDegrees) label(ctx, 'the number of degrees: off the chart from 1.6° on', top.x(3), top.top + 12, INK.tangent);

      // Below: how far off the approximation is, in per cent.
      const bottom = makePlot(width, height - split, [0, 90], [0, ERROR_MAX], { left: 44, right: 14, top: 16, bottom: 30 });
      ctx.save();
      ctx.translate(0, split);
      drawAxes(ctx, bottom, width < 420 ? [0, 30, 60, 90] : xTicks, [0, 20, 40, 60], { fmtX: (v) => `${v}°`, fmtY: (v) => `${v}%` });
      drawCurve(ctx, bottom, pts((d) => smallAngleRow(d).percentError), INK.measured, 2);
      const xb = bottom.x(degrees);
      dashedLine(ctx, xb, bottom.top, xb, bottom.top + bottom.height, INK.muted, 1);
      ctx.fillStyle = INK.measured;
      ctx.beginPath();
      ctx.arc(xb, bottom.y(row.percentError), 4, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, '(θ − sin θ) ÷ sin θ', bottom.left + 8, bottom.top + 10, INK.measured);
      ctx.restore();
    },
    [degrees, inDegrees],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[380px] w-full sm:h-[420px]"
          role="img"
          aria-label={`Graphs of sin θ and of θ in radians from 0° to 90°, with the percentage gap between them below. At ${formatDegrees(degrees, 1)} the gap is ${percent(row.percentError)}.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Angle"
          value={degrees}
          displayValue={formatDegrees(degrees, 1)}
          min={0}
          max={90}
          step={0.5}
          tone="violet"
          onValueChange={setDegrees}
        />
        <ToggleButton pressed={inDegrees} onPressedChange={setInDegrees}>
          Try it in degrees
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="θ in radians" value={fixed(row.radians, 4)} tone="teal" />
          <DemoStat label="sin θ" value={fixed(row.sine, 4)} tone="rose" />
          <DemoStat label="sin θ ≈ θ is off by" value={percent(row.percentError)} />
          {inDegrees && (
            <DemoStat label="in degrees, θ is too big by a factor of" value={degrees > 0 ? fixed(row.degreesRatio, 1) : '—'} tone="amber" />
          )}
        </div>
        <div className="relative overflow-x-auto rounded-md border">
          <table className="w-full min-w-[520px] text-left text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="px-2 py-1.5 font-medium">Angle</th>
                <th className="px-2 py-1.5 font-medium">θ in radians</th>
                <th className="px-2 py-1.5 font-medium">sin θ</th>
                <th className="px-2 py-1.5 font-medium">sin θ ≈ θ is off by</th>
                <th className="px-2 py-1.5 font-medium">“sin θ ≈ number of degrees”</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {TABLE_ANGLES.map((d) => {
                const r = smallAngleRow(d);
                return (
                  <tr key={d} className="border-b last:border-0">
                    <td className="px-2 py-1.5">{d}°</td>
                    <td className="px-2 py-1.5">{fixed(r.radians, 5)}</td>
                    <td className="px-2 py-1.5">{fixed(r.sine, 5)}</td>
                    <td className="px-2 py-1.5">{percent(r.percentError)}</td>
                    <td className="px-2 py-1.5">
                      {d}, {fixed(r.degreesRatio, 1)} times too big
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          A calculator left in radian mode gives sin 1 = {fixed(sinDeg(toDegrees(1)), 4)}: the sine of one radian, about
          57.3°. The sine of one degree is {fixed(sinDeg(1), 4)}, close to 1° in radians, π/180 = {fixed(DEG, 4)}.
        </DemoCallout>
        <Legend>
          <Key colour={INK.sine}>sin θ</Key>
          <Key colour={INK.exact} dashed>
            θ in radians, the approximation
          </Key>
          {inDegrees && <Key colour={INK.tangent}>θ as a number of degrees</Key>}
          <Key colour={INK.measured}>the gap, in per cent</Key>
        </Legend>
        <DemoNote>
          The angle axis is labelled in degrees so the angles are familiar, but the dashed line is the same angle written in
          radians. At 10° the two differ by only half a per cent. Measured in degrees, the same
          angle is a number 57.3 times bigger, and the approximation is useless.
        </DemoNote>
      </DemoControls>
    </>
  );
}
