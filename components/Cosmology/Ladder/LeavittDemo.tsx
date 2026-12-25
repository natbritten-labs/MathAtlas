'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { absolute, absoluteError, fitLine, height, LEAVITT, lightYears, NEARBY } from '@/lib/cosmology/ladder';
import { Callout, chart, clamp, fmt, Grip, INK, Key, LabeledSlider, layout, Legend, Stage, type Axes } from '../shared/kit';

const SMC = LEAVITT.map(([p, w]) => [Math.log10(p), w] as const);
const LAW = fitLine(SMC.filter((s) => s[0] < Math.log10(60)));
const NEAR = NEARBY.map((s) => [Math.log10(s.period), absolute(s), absoluteError(s)] as const);
/** Height difference between the two rows of stars, for the slope of the far ones. */
const BEST = LAW.at0 - height(NEAR, LAW.slope);
const AXES: Axes = { x: [0, 2.2], y: [17, 8], xTicks: [0, 0.4771, 1, 1.4771, 2], xText: (v) => String(Math.round(10 ** v)), yTicks: [16, 14, 12, 10, 8], xName: 'days from one brightening to the next', yName: 'brightness in our sky, magnitudes (brighter ↑)', left: 34 };

/** Slide near stars of known distance onto Leavitt's far ones: the shift is the distance of a galaxy. */
export function LeavittDemo() {
  const [shift, setShift] = useState(16);
  const [line, setLine] = useState(true);
  const off = shift - BEST;
  const good = Math.abs(off) < 0.12;
  const d = lightYears(shift);
  return (
    <DemoFrame>
      <Stage<{ y: number; s: number }>
        label="Brightness against period for pulsating stars near us and in the Small Magellanic Cloud"
        height={(w) => clamp(w * 0.66, 320, 460)}
        pointer={{ start: (_x, y) => ({ y, s: shift }), move: (_x, y, s, w, h) => { const p = layout(w, h, AXES); setShift(clamp(s.s + ((y - s.y) / (p.bottom - p.top)) * 9, 11, 21)); } }}
        overlay={(w, h) => {
          const p = layout(w, h, AXES);
          return <Grip x={p.X(1.9)} y={clamp(p.Y(shift + LAW.slope * 1.9 + LAW.at0 - BEST), p.top, p.bottom)} colour={INK.gas} name="Near stars" value={`moved down by ${fmt(shift, 1)} magnitudes`} onMove={(_x, y) => setShift(clamp(p.atY(y) - LAW.slope * 1.9 - LAW.at0 + BEST, 11, 21))} onNudge={(dx, dy) => setShift((s) => clamp(s - (dx + dy) * 0.1, 11, 21))} />;
        }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, AXES);
          if (line) {
            const run = (at0: number): [number, number][] => [[0, at0], [2.2, at0 + 2.2 * LAW.slope]];
            c.curve(run(LAW.at0), INK.data, 1.4, [5, 4]);
            c.curve(run(LAW.at0 - BEST + shift), INK.gas, 1.4, [5, 4]);
          }
          SMC.forEach(([x, y]) => c.dot(x, y, INK.data, 4.5));
          NEAR.forEach(([x, y, e]) => c.dot(x, y + shift, INK.gas, 4.5, e));
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>25 stars in the Small Magellanic Cloud</Key>
          <Key colour={INK.gas} dot>10 near stars of the same kind, as if moved farther away</Key>
        </Legend>
        <LabeledSlider label="Make the near stars fainter" value={shift} min={11} max={21} step={0.05} displayValue={`by ${fmt(shift, 2)} magnitudes`} onValueChange={setShift} />
        <ToggleButton pressed={line} onPressedChange={setLine}>Show the lines</ToggleButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${Number(d.toPrecision(3)).toLocaleString('en-GB')} ly`} label="is where stars look this much fainter than at 32.6 light years" />
          <DemoStat value="203,700 ly" label="distance from eclipsing pairs of stars, 2020 (D. Graczyk and colleagues)" />
        </div>
        <Callout>
          {good ? <><strong>The rows match.</strong> You have measured the distance of another galaxy, {Number(d.toPrecision(2)).toLocaleString('en-GB')} light years, with two dozen flickering points on old photographs and ten parallaxes. The errors of the near stars leave some room, a few per cent either way.</> : off > 0 ? <>Too faint: you have put the near stars farther away than the Cloud. Move them up.</> : <>The near stars look much too bright. Drag them down, which is to say farther away, until both rows lie on one line.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Leavitt’s 25 stars and periods of 1912, with modern brightnesses in which dust is allowed for (OGLE); near stars with parallaxes from the Hubble Space Telescope (G. F. Benedict and colleagues, 2007).</p>
      </DemoControls>
    </DemoFrame>
  );
}
