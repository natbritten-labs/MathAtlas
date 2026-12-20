'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PAGE_TIME_FRACTION, islandModel } from '@/lib/black-holes/information';
import { MASS_EVAPORATING_NOW, entropyInKB, evaporationTime } from '@/lib/black-holes/hawking';
import { M_SUN, formatDuration, sci } from '@/lib/black-holes/units';
import { EHT_RINGS } from '@/lib/black-holes/data/eht-rings';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, makePlot, useCanvas, vmark } from '../shared/kit';

/**
 * Two candidate answers for the entropy of the radiation from a real, evaporating Schwarzschild
 * hole: Hawking's, with no island, and the saddle with an island, whose entropy is the hole's own.
 * The island rule takes the smaller, which turns Hawking's rising curve into a Page curve.
 */

type Rule = 'hawking' | 'island';
const SGR = EHT_RINGS.find((r) => r.name === 'Sgr A*')!;
const HOLES = [
  { name: 'Ending now', who: 'a hole ending now', kg: MASS_EVAPORATING_NOW },
  { name: 'The Sun’s mass', who: 'one solar mass', kg: M_SUN },
  { name: 'Sgr A*', who: 'Sgr A*', kg: SGR.mass * M_SUN },
] as const;

export function IslandDemo() {
  const [t, setT] = useState(0.3);
  const [rule, setRule] = useState<Rule>('island');
  const [holeIndex, setHoleIndex] = useState(1);
  const hole = HOLES[holeIndex];
  const m = islandModel(t);
  const rad = rule === 'island' ? m.radiation : m.hawking;
  const s0 = entropyInKB(hole.kg);
  const pageTime = PAGE_TIME_FRACTION * evaporationTime(hole.kg);
  const past = t > PAGE_TIME_FRACTION;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 1], [0, 1.4], { left: 46, right: 14, top: 16, bottom: 40 });
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1], {
        xLabel: 'time, as a fraction of the lifetime',
        yLabel: 'entropy, in units of S₀',
        fmtX: (v) => fmt(v, 2),
        fmtY: (v) => fmt(v, 1),
      });
      vmark(ctx, plot.x(PAGE_TIME_FRACTION), plot.top, plot.top + plot.height, INK.muted);
      label(ctx, 'Page time', plot.x(PAGE_TIME_FRACTION) + 5, plot.top + 12, INK.dim);
      const sample = (f: (u: number) => number) => {
        const pts: [number, number][] = [];
        for (let u = 0; u <= 1 + 1e-9; u += 0.004) pts.push([u, f(Math.min(1, u))]);
        return pts;
      };
      drawCurve(ctx, plot, sample((u) => islandModel(u).hole), INK.horizonEdge, 1.4, [4, 4]);
      drawCurve(ctx, plot, sample((u) => islandModel(u).hawking), INK.light, rule === 'hawking' ? 2.6 : 1.4, rule === 'hawking' ? [] : [6, 4]);
      if (rule === 'island') drawCurve(ctx, plot, sample((u) => islandModel(u).radiation), INK.gr, 2.8);
      disc(ctx, plot.x(t), plot.y(rad), 6.5, rule === 'island' ? INK.gr : INK.light);
    },
    [t, rule],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[280px] w-full sm:h-[320px]"
          role="img"
          aria-label={`At ${fmt(t * 100, 0)} percent of the lifetime, the radiation's entropy is ${fmt(rad, 2)} of the hole's initial entropy by ${rule === 'island' ? 'the island rule' : "Hawking's rule"}`}
        />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Rule for the radiation's entropy"
          value={rule}
          onValueChange={setRule}
          options={[
            { value: 'hawking', label: 'Hawking’s rule: no island', tone: 'amber' },
            { value: 'island', label: 'Island rule: the smaller saddle', tone: 'teal' },
          ]}
        />
        <LabeledSlider label="Time" value={t} displayValue={`${fmt(t * 100, 1)}% of the lifetime`} min={0} max={1} step={0.001} onValueChange={setT} />
        <div className="flex flex-wrap gap-2">
          {HOLES.map((h, i) => (
            <ActionButton key={h.name} onClick={() => setHoleIndex(i)} primary={i === holeIndex}>
              {h.name}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setT(PAGE_TIME_FRACTION)}>Go to the Page time</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sci(rad * s0, 3)} label={<>radiation entropy, k<sub>B</sub></>} tone={rule === 'island' ? 'teal' : 'amber'} />
          <DemoStat value={sci(m.hole * s0, 3)} label={<>hole entropy, k<sub>B</sub></>} />
          <DemoStat className="col-span-2 sm:col-span-1" value={formatDuration(pageTime)} label={`Page time, ${hole.who}`} tone="fuchsia" />
          <DemoStat className="col-span-2 sm:col-span-1" value={fmt(PAGE_TIME_FRACTION, 3)} label="Page time in this model, fraction of the lifetime" />
        </div>
        <DemoCallout>
          {rule === 'hawking' ? (
            past ? (
              <>
                By Hawking’s rule the radiation now carries {fmt(m.hawking / m.hole, 2)} times the entropy the hole has left, and at the end it carries 4/3 of the hole’s entropy at birth, with
                nothing left to be entangled with. A pure star would have become mixed radiation: information lost.
              </>
            ) : (
              <>Hawking’s rule: every bit of radiation is thermal, so its entropy only grows. Before the Page time nothing is wrong yet. Move past it.</>
            )
          ) : past ? (
            <>
              Past the Page time the island saddle is the smaller, and the radiation’s entropy follows the hole’s down to zero. The island, a region inside the horizon, now counts as part of the
              radiation.
            </>
          ) : (
            <>Before the Page time the saddle with no island is the smaller, and the island rule agrees with Hawking. The two rules part at the Page time, {fmt(PAGE_TIME_FRACTION * 100, 1)}% of the way through.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.light}>
            Hawking: (4/3)(S₀ − S<sub>hole</sub>), no island
          </Key>
          <Key colour={INK.horizonEdge} dashed>
            the hole’s entropy, S₀(1 − t/τ)²ᐟ³, with S₀ its entropy at birth: the island saddle
          </Key>
          <Key colour={INK.gr}>island rule: the smaller of the two</Key>
        </Legend>
        <DemoNote>
          A model, not the island computation itself. It takes blackbody radiation into empty space, which carries 4/3 of the entropy the hole loses, and ignores greybody factors and the small
          corrections the island saddle adds to the hole’s entropy. Counting the photons, gravitons and neutrinos a real hole emits, with greybody factors, Don Page found the
          Page time at about 54% of the lifetime (2013). The island calculations themselves were done in simplified models of gravity.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
