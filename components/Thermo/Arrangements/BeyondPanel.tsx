'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { AGE_OF_UNIVERSE, countText, durationText, largestSeen, logWait, oddsText, peakShape } from '@/lib/thermo/counting';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';

/** The same counting with too many particles to draw: the spread of the number on the left, and how long one would wait for all of them. */

const PRESETS: { value: number; label: string }[] = [
  { value: Math.log10(12), label: 'N = 12' },
  { value: 2, label: 'N = 100' },
  { value: 3, label: 'N = 1000' },
  { value: 22, label: 'N = 10²²' },
];
const CHART_N = 250;
const CHART_TOP = 75;

export function BeyondPanel() {
  const [power, setPower] = useState(2);
  const [logRate, setLogRate] = useState(9);
  const n = power < 15 ? 2 * Math.round(10 ** power / 2) : 10 ** power;
  const rate = 10 ** logRate;
  const logP = -n * Math.LOG10E * Math.LN2;
  const wait = logWait(n, rate);
  const limit = largestSeen(rate);
  const nText = n < 1e6 ? n.toLocaleString('en-US') : countText(power);

  const fullRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 1], [0, 1.15], { left: 24, right: 24, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [], { xLabel: 'fraction of the particles on the left', fmtX: (v) => `${100 * v}%` });
      const reach = Math.min(1, 6 / Math.sqrt(n));
      const points: [number, number][] = [[0, peakShape(n, -1)]];
      for (let i = 0; i <= 400; i++) {
        const delta = reach * (-1 + i / 200);
        points.push([0.5 * (1 + delta), peakShape(n, delta)]);
      }
      points.push([1, peakShape(n, 1)]);
      drawCurve(ctx, plot, points, INK.exact, 2);
      label(ctx, 'the whole range', w / 2, 13, INK.text, 'center');
    },
    [n],
  );

  const zoomRef = useCanvas(
    (ctx, w, h) => {
      const reach = 4;
      const plot = makePlot(w, h, [-reach, reach], [0, 1.15], { left: 24, right: 24, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [-4, -2, 0, 2, 4], [], { xLabel: 'distance from even, in parts of 1/√N', fmtX: (v) => fixed(v, 0) });
      const points: [number, number][] = [];
      for (let i = 0; i <= 400; i++) {
        const u = reach * (-1 + i / 200);
        points.push([u, peakShape(n, u / Math.sqrt(n))]);
      }
      drawCurve(ctx, plot, points, INK.exact, 2);
      label(ctx, `the middle, magnified ${countText(Math.log10(Math.max(1, Math.sqrt(n) / reach)))} times`, w / 2, 13, INK.text, 'center');
    },
    [n],
  );

  const waitRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, CHART_N], [-15, CHART_TOP], { left: 58, right: 22, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, CHART_N, 5), [0, 20, 40, 60], { xLabel: 'number of particles, N', yLabel: 'average wait, s', fmtY: (v) => (v === 0 ? '1' : `10^${v}`) });
      const marks: [string, number][] = [
        ['a second', 1],
        ['a year', 3.156e7],
        ['age of the universe', AGE_OF_UNIVERSE],
      ];
      for (const [name, seconds] of marks) {
        const y = plot.y(Math.log10(seconds));
        line(ctx, plot.left, y, plot.left + plot.width, y, INK.muted, 1, [4, 4]);
        label(ctx, name, plot.left + plot.width - 6, y - 9, INK.dim, 'right');
      }
      drawCurve(ctx, plot, [[0, logWait(0, rate)], [CHART_N, logWait(CHART_N, rate)]], INK.entropy, 2.5);
      if (n <= CHART_N) {
        disc(ctx, plot.x(n), clamp(plot.y(wait), plot.top, plot.top + plot.height), 6, INK.accent);
      } else {
        label(ctx, `N = ${nText}: far off this chart`, plot.left + 10, plot.top + 14, INK.accent, 'left');
      }
    },
    [n, rate],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <div className="grid sm:grid-cols-2">
          <canvas ref={fullRef} className="h-[220px] w-full" role="img" aria-label="Odds of each fraction on the left over the whole range: a peak at one half, narrower for larger N." />
          <canvas ref={zoomRef} className="h-[220px] w-full" role="img" aria-label="The middle of the same curve magnified: the same bell shape for every large N." />
        </div>
        <canvas ref={waitRef} className="h-[230px] w-full" role="img" aria-label="Average wait to find every particle on the left, against the number of particles, on a logarithmic scale." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <ActionButton key={preset.label} onClick={() => setPower(preset.value)} primary={Math.abs(power - preset.value) < 1e-9}>
              {preset.label}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider label="Number of particles, N" value={power} displayValue={nText} min={0.5} max={24} step={0.1} onValueChange={setPower} />
        <LabeledSlider
          label="Fresh arrangements a second (assumed)"
          value={logRate}
          displayValue={countText(logRate)}
          min={0}
          max={15}
          step={1}
          onValueChange={setLogRate}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={countText(-logP)} label="arrangements in all, 2^N" tone="violet" />
          <DemoStat value={oddsText(logP)} label="odds of finding all on the left" tone="teal" />
          <DemoStat value={durationText(wait)} label="average wait to find them so" />
          <DemoStat value={limit} label="most particles ever likely to be found so, in the age of the universe" />
        </div>
        <DemoCallout>
          {wait < Math.log10(AGE_OF_UNIVERSE) ? (
            <>It is only a matter of waiting. With a few particles the gas really does gather itself up, again and again.</>
          ) : (
            <>
              That is <MathText>{countText(wait - Math.log10(AGE_OF_UNIVERSE))}</MathText> times the age of the universe. Nothing
              forbids it. The air in your room is not kept spread out by any law: gathering in one half is one arrangement among the{' '}
              <MathText>{countText(-logP)}</MathText> that it may be in.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>odds of each split, as a share of the odds of an even one</Key>
          <Key colour={INK.entropy}>average wait for all on the left</Key>
        </Legend>
        <DemoNote>
          Up to 1000 particles the exact counts are used, and beyond that the formula they approach. The wait assumes that so many quite fresh arrangements come
          up every second; a real gas needs time to shuffle itself, and the figure is a guess, but one second or a million-millionth of one
          makes hardly any difference to an exponent like these.
        </DemoNote>
      </DemoControls>
    </>
  );
}
