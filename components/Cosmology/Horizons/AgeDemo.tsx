'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { flatUniverse, hubbleGyr, timeline } from '@/lib/cosmology/universe';
import { Callout, chart, clamp, fmt, Grip, INK, Key, label, LabeledSlider, layout, Legend, SMALL, Stage, type Axes } from '../shared/kit';

const AXES: Axes = { x: [0.1, 1], y: [50, 90], xTicks: [0.2, 0.4, 0.6, 0.8, 1], yTicks: [50, 60, 70, 80, 90], xText: (v) => `${Math.round(100 * v)}%`, xName: 'matter; the rest is dark energy', yName: 'Hubble constant, km/s/Mpc', left: 32, right: 20 };
/** Age in units of 1/H0 for a flat universe. */
const share = (m: number) => {
  const T = timeline(flatUniverse(m))!;
  return T.t[T.now];
};
const MS = Array.from({ length: 46 }, (_, i) => 0.1 + (0.8999 * i) / 45);
const SHARES = MS.map(share);
const STARS = [
  { name: 'globular clusters', age: 13.32, error: 0.5, note: 'D. Valcin and colleagues, 2020' },
  { name: 'the star HD 140283', age: 12, error: 0.5, note: 'J. Tang and M. Joyce, 2021' },
] as const;
/** No star may be older than the universe. */
export function AgeDemo() {
  const [m, setM] = useState(0.999);
  const [h, setH] = useState(70);
  const [stars, setStars] = useState(true);
  const age = useMemo(() => share(m), [m]) * hubbleGyr(h);
  const oldest = STARS[0];
  const young = age < oldest.age - 2 * oldest.error;
  const contour = (gyr: number): [number, number][] => MS.map((x, i) => [x, (SHARES[i] * 977.792) / gyr]);
  return (
    <DemoFrame>
      <Stage
        label="Map of the age of the universe by matter and Hubble constant"
        height={(w) => clamp(w * 0.66, 310, 450)}
        overlay={(w, hh) => {
          const p = layout(w, hh, AXES);
          return <Grip x={p.X(m)} y={p.Y(h)} colour={INK.model} name="Your universe" value={`${fmt(100 * m, 0)}% matter, Hubble constant ${fmt(h, 0)}, age ${fmt(age, 1)} billion years`} onMove={(x, y) => { setM(clamp(p.atX(x), 0.1, 0.999)); setH(p.atY(y)); }} onNudge={(dx, dy) => { setM((v) => clamp(v + dx * 0.01, 0.1, 0.999)); setH((v) => clamp(v + dy, 50, 90)); }} />;
        }}
        draw={(ctx, w, hh) => {
          const c = chart(ctx, w, hh, AXES);
          if (stars) {
            c.inside(() => {
              ctx.fillStyle = 'rgba(251, 113, 133, 0.13)';
              ctx.beginPath();
              const line = contour(oldest.age - 2 * oldest.error);
              line.forEach(([x, y], i) => (i ? ctx.lineTo(c.X(x), c.Y(y)) : ctx.moveTo(c.X(x), c.Y(y))));
              ctx.lineTo(c.right, c.top);
              ctx.lineTo(c.left, c.top);
              ctx.fill();
            });
            label(ctx, 'younger than its oldest stars', c.X(0.985), c.Y(52.5), INK.data, 'right', SMALL);
          }
          for (const gyr of [8, 10, 12, 14, 16, 18, 20]) {
            const line = contour(gyr);
            c.curve(line, 'rgba(148, 163, 184, 0.55)', 1.2);
            const at = line.find(([x, y]) => y < 88 && y > 51.5 && x > 0.12);
            if (at) label(ctx, `${gyr} bn`, c.X(at[0]) + 4, c.Y(at[1]) - 1, INK.dim, 'left', SMALL);
          }
          c.inside(() => {
            ctx.fillStyle = INK.standardSoft;
            ctx.fillRect(c.X(0.315 - 0.015), c.Y(68.5), c.X(0.03) - c.X(0), c.Y(66.3) - c.Y(68.5));
          });
          c.dot(0.315, 67.4, INK.standard, 5);
          label(ctx, 'Planck', c.X(0.315) + 9, c.Y(67.4) + 12, INK.standard, 'left', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour="#94a3b8">lines of equal age</Key>
          <Key colour={INK.model}>your universe</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Matter" value={m} min={0.1} max={0.999} step={0.001} displayValue={`${fmt(100 * m, 1)}%`} onValueChange={setM} />
          <LabeledSlider label="Hubble constant" value={h} min={50} max={90} step={0.5} displayValue={fmt(h, 1)} onValueChange={setH} />
        </div>
        <ToggleButton pressed={stars} onPressedChange={setStars}>Compare with the oldest stars</ToggleButton>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(age, 1)} bn years`} label="age of your universe" alarming={stars && young} />
          {STARS.map((s) => <DemoStat key={s.name} value={`${fmt(s.age, 1)} ± ${fmt(s.error, 1)}`} label={`${s.name}: ${s.note}`} />)}
        </div>
        <Callout>
          {young ? <>Trouble: a universe {fmt(age, 1)} billion years old with stars of more than twelve. {m > 0.9 ? 'This was a real crisis in the early 1990s, when many cosmologists were sure that the universe was all matter and flat.' : 'Take away matter, or let space grow more slowly, and there is more time.'}</> : age > 16 ? <>There is plenty of time for the stars here. But supernovae and the microwave background ask for more matter than this.</> : m > 0.6 ? <>The stars fit in, but only because space grows so slowly here. Measured values of the Hubble constant lie between 67 and 74, and then this much matter leaves too little time.</> : <>The oldest stars fit in. With dark energy the expansion was slower in the past, so it has taken longer to get to the present size. That removed the crisis.</>}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
