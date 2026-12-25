'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { enclosures } from '@/lib/real-analysis/darboux';
import { derivativeOf, formula, tryFormula } from '@/lib/real-analysis/formula';
import { rangeOf } from '@/lib/real-analysis/interval';
import { INK, Key, Legend, MARGIN, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, disc, graphOf, line, makeFrame, plain, ring, spanOf, ticks, trace } from '../shared/kit';

const PRESETS: Record<string, [number, number]> = {
  'x sin(3x)': [0, 3],
  'x^3 - 3x': [-1.6, 1.7],
  '1/x': [0, 2],
  'x^2': [-1, 2],
  'x sin(1/x)': [0, 1],
  'x sign(1 - x)': [0, 2],
};
const show = (v: number) => plain(Number(v.toPrecision(6)));

/** Boxes that are certain to hold the graph close in on its highest and lowest point, if there are any. */
export function ExtremeValueTheorem() {
  const [source, setSource] = useState('x sin(3x)');
  const [[a, b], setEnds] = useState<[number, number]>([0, 3]);
  const [openA, setOpenA] = useState(false);
  const [openB, setOpenB] = useState(true);
  const [splits, setSplits] = useState(14);
  const f = useMemo(() => formula(source), [source]);
  const derivative = useMemo(() => derivativeOf(f), [f]);
  const cells = useMemo(() => enclosures(f.enclose, a, b, splits), [f, a, b, splits]);
  const r = useMemo(() => rangeOf(f.enclose, a, b, 1e-7, 900), [f, a, b]);
  const bounded = { top: !!r && Number.isFinite(r.maxHi) && !cells.some((c) => c.hi === Infinity && splits > 60), low: !!r && Number.isFinite(r.minLo) };
  const span = useMemo(() => spanOf(Array.from({ length: 500 }, (_, i) => f.f(a + ((b - a) * (i + 0.5)) / 500)).filter(Number.isFinite), 0.22, 6), [f, a, b]);
  /**
   * Is the extreme value taken somewhere that belongs to the interval? A continuous function on a closed
   * interval takes it. With an end left out, compare what the end promises with certain bounds inside.
   */
  const taken = (sign: 1 | -1): 'yes' | 'no' | 'unknown' => {
    if (!r?.cont) return 'unknown';
    if (!openA && !openB) return 'yes';
    // the best value certainly reached at a point that belongs to the interval, against the most the missing ends could offer
    let best = -Infinity;
    for (let i = openA ? 1 : 0; i <= 400 - (openB ? 1 : 0); i++) {
      const p = f.enclose.at(i === 400 ? b : a + ((b - a) * i) / 400);
      if (p) best = Math.max(best, sign > 0 ? p.lo : -p.hi);
    }
    const ends = [openA ? f.enclose.at(a) : null, openB ? f.enclose.at(b) : null].flatMap((p) => (p ? [sign > 0 ? p : { lo: -p.hi, hi: -p.lo }] : []));
    if (ends.every((p) => p.hi <= best)) return 'yes';
    // rising towards the missing end all the way from the last stretch, and lower than its value elsewhere
    for (const [end, x, y] of [[openA, a, a + (b - a) / 64], [openB, b - (b - a) / 64, b]] as const) {
      if (!end) continue;
      const slope = derivative?.enclose.on(x, y);
      const climbs = !!slope?.def && (x === a ? sign * (sign > 0 ? slope.hi : slope.lo) < 0 : sign * (sign > 0 ? slope.lo : slope.hi) > 0);
      const rest = x === a ? rangeOf(f.enclose, y, b, 1e-7, 300) : rangeOf(f.enclose, a, x, 1e-7, 300);
      const top = f.enclose.at(x === a ? a : b);
      if (climbs && rest && top && (sign > 0 ? rest.maxHi < top.lo : rest.minLo > top.hi)) return 'no';
    }
    return 'unknown';
  };
  const high = r && bounded.top ? taken(1) : null;
  const low = r && bounded.low ? taken(-1) : null;
  const room = (b - a) * 0.07;
  const missing = high === 'no' || low === 'no';
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.55, 310, 430)}
        label={`${source} from ${plain(a)} to ${plain(b)} held inside ${cells.length} boxes`}
        frame={(w, h) => makeFrame(w, h, [a - room, b + room], span, { ...MARGIN, left: 46, top: 26 })}
        deps={[f, a, b, openA, openB, cells]}
        handles={[
          { id: 'a', label: 'first end', axis: 'x', x: a, y: span[0], colour: INK.point, step: 0.02, set: (x) => setEnds([Math.round(clamp(x, -8, b - 0.1) * 100) / 100, b]) },
          { id: 'b', label: 'second end', axis: 'x', x: b, y: span[0], colour: INK.point, step: 0.02, set: (x) => setEnds([a, Math.round(clamp(x, a + 0.1, 8) * 100) / 100]) },
        ]}
        draw={(ctx, g) => {
          axes(ctx, g, ticks(g.x0, g.x1, 6), ticks(span[0], span[1], 5));
          const [ceil, floor] = [Math.max(...cells.map((c) => c.hi)), Math.min(...cells.map((c) => c.lo))];
          for (const c of cells) {
            const [t, d] = [clamp(g.y(c.hi), g.top, g.top + g.height), clamp(g.y(c.lo), g.top, g.top + g.height)];
            const key = c.hi === ceil || c.lo === floor;
            box(ctx, g.x(c.a), t, g.x(c.b) - g.x(c.a), Math.max(1, d - t), key ? 'rgba(167, 139, 250, 0.26)' : 'rgba(167, 139, 250, 0.10)', 'rgba(167, 139, 250, 0.45)');
          }
          for (const y of [ceil, floor]) if (y < span[1] && y > span[0]) line(ctx, g.left, g.y(y), g.left + g.width, g.y(y), INK.epsilon, 1.6, [6, 4]);
          trace(ctx, g, graphOf((x) => (x < a || x > b ? NaN : f.f(x)), g, 3), INK.curve, 2.8, [], 9);
          for (const [x, open] of [[a, openA], [b, openB]] as const) {
            const y = f.f(x);
            if (!Number.isFinite(y) || y > span[1] || y < span[0]) continue;
            if (open) ring(ctx, g.x(x), g.y(y), 5, INK.fail);
            else disc(ctx, g.x(x), g.y(y), 4.5, INK.curve);
          }
          for (const [at, state] of [[r?.maxAt, high], [r?.minAt, low]] as const) if (at !== undefined && state === 'yes') {
            disc(ctx, g.x(at), g.y(f.f(at)), 11, INK.pointSoft);
            disc(ctx, g.x(at), g.y(f.f(at)), 5.5, INK.point);
          }
          caption(ctx, 'f(x)', 8, 11);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.epsilon}>boxes that certainly hold the graph</Key>
          <Key colour={INK.point} dot>highest and lowest point</Key>
          <Key colour={INK.fail} dot>an end that is left out</Key>
        </Legend>
        <TypeBox label="f(x) =" aria-label="function" value={source} check={(s) => tryFormula(s).error} onChange={(s) => (setSource(s), PRESETS[s] && setEnds(PRESETS[s]))} presets={Object.keys(PRESETS)} />
        <LabeledSlider label="Boxes" value={cells.length} min={1} max={161} onValueChange={(v) => setSplits(v - 1)} tone="violet" />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={openA} onPressedChange={setOpenA}>Leave out the first end</ToggleButton>
          <ToggleButton pressed={openB} onPressedChange={setOpenB}>Leave out the second end</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={!bounded.top ? 'no ceiling found' : show(r!.maxHi)} label={high === 'yes' ? 'greatest value, which is taken' : high === 'no' ? 'lowest ceiling, which is never touched' : 'proved ceiling for all values'} tone="amber" alarming={high !== 'yes'} />
          <Stat value={!bounded.low ? 'no floor found' : show(r!.minLo)} label={low === 'yes' ? 'least value, which is taken' : low === 'no' ? 'highest floor, which is never touched' : 'proved floor for all values'} tone="amber" alarming={low !== 'yes'} />
        </div>
        <DemoCallout>
          {!bounded.top || !bounded.low
            ? 'No box could be found that holds all the values. The function runs away near a point where it has no value, or is not defined on the whole interval, and then the theorem does not apply.'
            : missing
              ? 'The values come as close as you like to a bound that they never reach, because the point that would reach it has been left out. Put the end back in and the extreme value exists.'
              : !r!.cont
                ? 'The function was not shown to be continuous here, so nothing guarantees a greatest or a least value.'
                : openA || openB
                  ? high === 'yes' && low === 'yes'
                    ? 'Both extreme values are taken here, though an end is missing. That is luck: without both ends the theorem does not promise it.'
                    : 'With an end left out the theorem promises nothing, and here it could not be decided whether the bounds are reached.'
                  : 'The function is continuous and both ends belong to the interval. So the ceiling and the floor on which the boxes close are both touched by the graph.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
