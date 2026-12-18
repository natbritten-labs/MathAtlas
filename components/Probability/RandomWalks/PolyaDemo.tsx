'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { POLYA_3D, returnByStep, simulateReturns } from '@/lib/probability/random-walk';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Pólya's theorem. A walker on a line or a grid comes back to where it started with probability
 * 1; a walker in three-dimensional space escapes for ever with probability about 66%. The curves
 * are exact (from the renewal equation), the dots are simulated walkers.
 */

type Dim = 1 | 2 | 3;
const MAX_N = 300;
const WALKERS = 2000;
const COLOURS: Record<Dim, string> = { 1: INK.event, 2: INK.alt, 3: INK.exact };
const EVER: Record<Dim, number> = { 1: 1, 2: 1, 3: POLYA_3D };

/** A short 2D picture of one walk: its path projected onto the first two axes. */
function walkPicture(seed: number, d: Dim, steps: number) {
  const rng = mulberry32(seed);
  const pts: [number, number][] = [[0, 0]];
  const pos = [0, 0, 0];
  let returned = -1;
  for (let s = 1; s <= steps; s++) {
    const axis = Math.floor(rng() * d);
    pos[axis] += rng() < 0.5 ? 1 : -1;
    pts.push([pos[0], d === 1 ? 0 : pos[1]]);
    if (returned < 0 && pos.every((c) => c === 0)) returned = s;
  }
  return { pts, returned };
}

export function PolyaDemo() {
  const [d, setD] = useState<Dim>(3);
  const [seed, setSeed] = useState(1);
  const exact = useMemo(() => ({ 1: returnByStep(1, MAX_N), 2: returnByStep(2, MAX_N), 3: returnByStep(3, MAX_N) }) as Record<Dim, number[]>, []);
  const sim = useMemo(() => simulateReturns(mulberry32(seed * 1921 + d), d, WALKERS, MAX_N), [seed, d]);
  const pic = useMemo(() => walkPicture(seed * 77 + d, d, 2 * MAX_N), [seed, d]);

  const at = exact[d][MAX_N];
  const simAt = sim[MAX_N];
  let callout = `Of ${int(WALKERS)} simulated walkers in ${d === 1 ? 'one dimension' : `${d} dimensions`}, ${pct(simAt, 1)} were back at the start at least once within ${2 * MAX_N} steps; the exact chance is ${pct(at, 1)}.`;
  if (d === 1) callout += ' On a line, return is certain, and most walkers manage it quickly: half are back within 2 steps.';
  else if (d === 2)
    callout += ' On a grid, return is still certain, but very slow: the chance of not yet having returned shrinks only like 1/log n. A drunk man will find his way home.';
  else
    callout += ` In space, the chance of ever returning is only ${pct(POLYA_3D, 2)}, and most of that happens in the first few dozen steps. The rest of the walkers escape for good. A drunk bird may get lost for ever.`;
  if (pic.returned > 0) callout += ` The walker pictured returned at step ${pic.returned}.`;
  else callout += ` The walker pictured did not return within ${2 * MAX_N} steps.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={([1, 2, 3] as Dim[]).map((k) => ({
            points: exact[k].slice(1).map((v, i) => [2 * (i + 1), v] as [number, number]),
            colour: COLOURS[k],
            width: k === d ? 2.6 : 1.4,
            opacity: k === d ? 1 : 0.5,
          }))}
          xDomain={[2, 2 * MAX_N]}
          yDomain={[0, 1]}
          logX
          refs={[{ y: POLYA_3D, colour: INK.exact, label: '3D limit 0.3405', dash: '2 4' }]}
          xLabel="steps (log scale)"
          yLabel="P(returned by now)"
          formatY={(v) => `${Math.round(v * 100)}%`}
          label="Exact probability of having returned to the start, in one, two and three dimensions, with simulated walkers."
        >
          {({ x, y }) =>
            sim
              .map((v, i) => [2 * i, v] as [number, number])
              .filter(([s], i) => i > 0 && (i <= 10 || i % 10 === 0))
              .map(([s, v]) => <circle key={s} cx={x(s)} cy={y(v)} r={2.6} fill={INK.sim} />)
          }
        </LineChart>
        <PixelSvg height={150} label={`One walker's path in ${d} dimensions${d === 3 ? ', seen from above' : ''}.`}>
          {(w, h) => {
            const xs = pic.pts.map((p) => p[0]);
            const ys = pic.pts.map((p) => p[1]);
            const span = Math.max(4, ...xs.map(Math.abs), ...ys.map(Math.abs));
            const sc = Math.min((w - 20) / (2 * span), (h - 20) / (2 * span));
            const X = (v: number) => w / 2 + v * sc;
            const Y = (v: number) => h / 2 - v * sc;
            return (
              <>
                <polyline points={pic.pts.map(([a, b]) => `${X(a)},${Y(b)}`).join(' ')} fill="none" stroke={COLOURS[d]} strokeOpacity={0.7} strokeWidth={1.2} />
                <circle cx={X(0)} cy={Y(0)} r={4} fill={INK.pick} />
                <circle cx={X(pic.pts[pic.pts.length - 1][0])} cy={Y(pic.pts[pic.pts.length - 1][1])} r={3} fill={INK.fail} />
              </>
            );
          }}
        </PixelSvg>
        <Legend
          items={[
            { colour: INK.event, label: '1D exact' },
            { colour: INK.alt, label: '2D exact' },
            { colour: INK.exact, label: '3D exact' },
            { colour: INK.sim, label: 'simulated' },
            { colour: INK.pick, label: 'start' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup
          aria-label="Dimension"
          options={[
            { value: 1, label: 'Line' },
            { value: 2, label: 'Grid' },
            { value: 3, label: 'Space' },
          ]}
          value={d}
          onValueChange={setD}
        />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New walkers</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(at, 1)} label={`exact, within ${2 * MAX_N} steps`} tone="cyan" />
          <DemoStat value={pct(simAt, 1)} label="simulated" />
          <DemoStat value={pct(EVER[d], 2)} label="ever returns" tone="emerald" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each step moves one unit along a randomly chosen axis. A 1D walk is drawn along a line, a 3D walk as its shadow on the floor. The exact curves solve the
          renewal equation linking the chance of being at the start after 2n steps to the chance of first returning then.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
