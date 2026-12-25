'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { derivativeOf, formula, tryFormula } from '@/lib/real-analysis/formula';
import { divIv, iv, subIv } from '@/lib/real-analysis/interval';
import { INK, Key, Legend, MARGIN, Stage, Stat, TypeBox, DemoCallout, axes, caption, clamp, disc, graphOf, makeFrame, plain, spanOf, ticks, trace } from '../shared/kit';
import { crossings } from '../Continuity/IntermediateValueTheorem';

const PRESETS: Record<string, [number, number]> = {
  'x^3 - 2x': [-1.6, 1.9],
  'sin(3x) + x/2': [-2, 2.2],
  '1 - x^2': [-1, 1],
  'abs(x)': [-1, 2],
  'cbrt(x)': [-1, 1.5],
};

/** Slide the chord without turning it: where it leaves the curve, it touches it. */
export function MeanValueTheorem() {
  const [source, setSource] = useState('x^3 - 2x');
  const [[a, b], setEnds] = useState<[number, number]>([-1.6, 1.9]);
  const [slide, setSlide] = useState(0.55);
  const f = useMemo(() => formula(source), [source]);
  const df = useMemo(() => derivativeOf(f), [f]);
  const [fa, fb] = [f.f(a), f.f(b)];
  const slope = (fb - fa) / (b - a);
  const chord = (x: number) => fa + slope * (x - a);
  const found = useMemo(() => {
    const [p, q] = [f.enclose.at(a), f.enclose.at(b)];
    const exact = p && q && divIv(subIv(q, p), subIv(iv(b), iv(a)));
    return df && exact && Number.isFinite(slope) ? crossings(df, a, b, slope, exact) : [];
  }, [f, df, a, b, slope]);
  // the slope formula says nothing about a jump, so the curve itself has to be unbroken there too
  const sure = found.filter((c) => c.sure && c.x > a && c.x < b && f.enclose.on(c.x - 1e-9, c.x + 1e-9)?.cont);
  // how far the curve rises above and falls below its chord
  const { up, down } = useMemo(() => {
    let [up, down] = [0, 0];
    for (let i = 0; i <= 2000; i++) {
      const x = a + ((b - a) * i) / 2000;
      const g = f.f(x) - (fa + slope * (x - a));
      if (g > up) up = g;
      if (g < down) down = g;
    }
    return { up, down };
  }, [f, a, b, fa, slope]);
  const smooth = useMemo(() => {
    const e = df?.enclose;
    if (!e) return false;
    for (let i = 0; i < 64; i++) {
      const [l, r] = [a + ((b - a) * i) / 64, a + ((b - a) * (i + 1)) / 64];
      const p = e.on(l, r);
      if (!f.enclose.on(l, r)?.cont || !p?.cont || !Number.isFinite(p.lo + p.hi)) return false;
    }
    return true;
  }, [f, df, a, b]);
  const lift = slide >= 0 ? slide * up : -slide * down;
  const room = (b - a) * 0.08;
  const [low, high] = useMemo(() => spanOf(Array.from({ length: 300 }, (_, i) => f.f(a + ((b - a) * i) / 299)), 0.2, 50), [f, a, b]);
  const drag = (k: 0 | 1) => (x: number) => {
    const v = Math.round(x * 100) / 100;
    setEnds(k ? [a, clamp(v, a + 0.1, 5)] : [clamp(v, -5, b - 0.1), b]);
  };
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.55, 310, 430)}
        label={`${source} with its chord from ${plain(a)} to ${plain(b)} and ${sure.length} parallel tangents`}
        frame={(w, h) => makeFrame(w, h, [a - room, b + room], [low, high], { ...MARGIN, left: 46, top: 26 })}
        deps={[f, a, b, lift, found]}
        handles={[
          { id: 'a', label: 'first end of the chord', axis: 'x', x: a, y: fa, colour: INK.other, step: 0.02, set: drag(0) },
          { id: 'b', label: 'second end of the chord', axis: 'x', x: b, y: fb, colour: INK.other, step: 0.02, set: drag(1) },
        ]}
        draw={(ctx, g) => {
          axes(ctx, g, ticks(g.x0, g.x1, 6), ticks(low, high, 5));
          trace(ctx, g, [[g.x0, chord(g.x0)], [g.x1, chord(g.x1)]], INK.other, 2);
          if (lift) trace(ctx, g, [[g.x0, chord(g.x0) + lift], [g.x1, chord(g.x1) + lift]], INK.epsilon, 2.4, [], 8);
          trace(ctx, g, graphOf((x) => (x < a || x > b ? NaN : f.f(x)), g, 3), INK.curve, 2.8, [], 8);
          const reach = (b - a) * 0.13;
          for (const c of sure) {
            const y = f.f(c.x);
            trace(ctx, g, [[c.x - reach, y - reach * slope], [c.x + reach, y + reach * slope]], INK.point, 2.4);
            disc(ctx, g.x(c.x), g.y(y), 5, INK.point);
          }
          caption(ctx, 'f(x)', 8, 11);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.other}>chord; drag its ends</Key>
          <Key colour={INK.epsilon}>the chord, moved without turning</Key>
          <Key colour={INK.point}>places where the curve has the slope of the chord</Key>
        </Legend>
        <TypeBox label="f(x) =" aria-label="function" value={source} check={(s) => tryFormula(s).error} onChange={(s) => (setSource(s), setSlide(0.55), PRESETS[s] && setEnds(PRESETS[s]))} presets={Object.keys(PRESETS)} />
        <LabeledSlider label="Move the chord up or down" displayValue={plain(Number(lift.toPrecision(3)))} value={slide} min={-1} max={1} step={0.01} onValueChange={setSlide} tone="violet" />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={up < 1e-9} onClick={() => setSlide(1)}>Up until it leaves the curve</ActionButton>
          <ActionButton disabled={down > -1e-9} onClick={() => setSlide(-1)}>Down until it leaves</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={Number.isFinite(slope) ? plain(Number(slope.toPrecision(4))) : 'none'} label="slope of the chord: the mean slope from a to b" tone="blue" />
          <Stat value={up < 1e-9 && down > -1e-9 && smooth ? 'every x' : sure.length ? sure.slice(0, 4).map((c) => plain(Number(c.x.toPrecision(4)))).join(', ') + (sure.length > 4 ? ', …' : '') : 'none found'} label="x where the curve has exactly this slope" tone="amber" alarming={!sure.length && !(up < 1e-9 && down > -1e-9)} />
        </div>
        <DemoCallout>
          {!Number.isFinite(slope)
            ? 'The function has no value at one of the ends, so there is no chord.'
            : up < 1e-9 && down > -1e-9
              ? 'The curve and its chord cannot be told apart here. On a straight line every point has the mean slope.'
              : smooth
                ? 'Move the chord until it is about to leave the curve. At the last point of contact the two can only touch. If they crossed there, the chord could move a little further. So the curve has the slope of the chord at that point.'
                : 'This function was not shown to have a derivative everywhere between the ends. At a corner, a vertical tangent or a break the last contact need not be a tangent, and the theorem promises nothing.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
