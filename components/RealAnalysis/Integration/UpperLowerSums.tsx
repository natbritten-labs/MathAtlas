'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { bestCut, squeeze, type Cell } from '@/lib/real-analysis/darboux';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { INK, Key, Legend, MARGIN, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, graphOf, line, makeFrame, plain, sci, shorten, spanOf, ticks, trace } from '../shared/kit';

const PRESETS: Record<string, [number, number]> = {
  'x sin(x) + 1': [0, 6],
  'e^(-x^2)': [0, 2],
  'sqrt(x)': [0, 4],
  'sign(x-1)+2': [0, 3],
  'sin(1/x)': [0, 1],
  '1/x': [0, 1],
};
const MOST = 400;
const even = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => (i === n ? b : a + ((b - a) * i) / n));

/** The area is caught between boxes that are certainly too low and boxes that are certainly too high. */
export function UpperLowerSums() {
  const [source, setSource] = useState('x sin(x) + 1');
  const [[a, b], setEnds] = useState<[number, number]>([0, 6]);
  const [cuts, setCuts] = useState(() => even(0, 6, 6));
  const f = useMemo(() => formula(source), [source]);
  // boxes already worked out for this formula are kept
  const known = useMemo(() => ({ of: f, list: new Map<string, Cell | null>() }), [f]);
  const s = useMemo(() => squeeze(f.enclose, cuts, known.list), [f, cuts, known]);
  const finite = Number.isFinite(s.upper + s.lower) && !s.hole;
  const span = useMemo(() => {
    const [lo, hi] = spanOf(Array.from({ length: 400 }, (_, i) => f.f(a + ((b - a) * (i + 0.5)) / 400)).filter(Number.isFinite), 0.15, 6);
    return [Math.min(0, lo), Math.max(0.2, hi)] as [number, number];
  }, [f, a, b]);
  const n = cuts.length - 1;
  const cutAt = (x: number) => {
    if (n >= MOST || !(x > a && x < b) || cuts.some((c) => Math.abs(c - x) < (b - a) * 1e-4)) return;
    setCuts([...cuts, x].sort((p, q) => p - q));
  };
  const best = (k: number) => {
    let list = cuts;
    for (let i = 0; i < k && list.length <= MOST; i++) {
      const at = bestCut(squeeze(f.enclose, list, known.list));
      if (at === null) break;
      list = [...list, at].sort((p, q) => p - q);
    }
    setCuts(list);
  };
  const show = (str: string) => {
    const [p, q] = PRESETS[str] ?? [a, b];
    setSource(str);
    setEnds([p, q]);
    setCuts(even(p, q, 6));
  };
  const gap = s.upper - s.lower;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.52, 300, 420)}
        label={`Upper and lower boxes for ${source} from ${plain(a)} to ${plain(b)}, ${n} pieces`}
        frame={(w, h) => makeFrame(w, h, [a, b], span, { ...MARGIN, left: 44, top: 26 })}
        deps={[f, s]}
        scrub={(x, _, phase) => {
          if (phase === 'start') cutAt(x);
        }}
        draw={(ctx, g) => {
          axes(ctx, g, ticks(a, b, 6), ticks(span[0], span[1], 5));
          const y = (v: number) => clamp(g.y(v), g.top - 2, g.top + g.height + 2);
          const zero = y(0);
          for (const c of s.cells) {
            const [x, w] = [g.x(c.a), g.x(c.b) - g.x(c.a)];
            const [lo, hi] = [y(c.infLo), y(c.supHi)];
            const thin = w < 5;
            // the part both sums agree on, then the part in doubt
            if (c.infLo > 0) box(ctx, x, lo, w, zero - lo, 'rgba(52, 211, 153, 0.30)', thin ? undefined : 'rgba(52, 211, 153, 0.7)');
            if (c.supHi < 0) box(ctx, x, zero, w, hi - zero, 'rgba(52, 211, 153, 0.30)', thin ? undefined : 'rgba(52, 211, 153, 0.7)');
            box(ctx, x, hi, w, lo - hi, 'rgba(251, 113, 133, 0.30)', thin ? undefined : 'rgba(251, 113, 133, 0.75)');
          }
          trace(ctx, g, graphOf(f.f, g, 3), INK.exact, 2.2);
          for (const c of cuts) line(ctx, g.x(c), g.top + g.height, g.x(c), g.top + g.height + 5, INK.point, 1.5);
          caption(ctx, 'f(x)', 8, 11);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>certainly part of the area</Key>
          <Key colour={INK.fail}>still in doubt</Key>
          <Key colour={INK.point}>cuts: tap the picture to add one</Key>
        </Legend>
        <TypeBox label="f(x) =" aria-label="function" value={source} check={(t) => tryFormula(t).error} onChange={show} presets={Object.keys(PRESETS)} />
        <LabeledSlider label="Equal pieces" value={n} min={1} max={MOST} onValueChange={(v) => setCuts(even(a, b, v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={n >= MOST} onClick={() => best(1)}>Best next cut</ActionButton>
          <ActionButton disabled={n >= MOST} onClick={() => best(20)}>Twenty best cuts</ActionButton>
          <ActionButton onClick={() => setCuts([a, b])}>Remove all cuts</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat value={s.hole || s.lower === -Infinity ? 'none' : plain(shorten(s.lower, 'down'))} label="lower sum: the area is at least this" />
          <Stat value={s.hole || s.upper === Infinity ? 'none' : plain(shorten(s.upper, 'up'))} label="upper sum: the area is at most this" alarming={!finite} />
          <Stat value={finite ? sci(gap) : 'infinite'} label="in doubt" tone="amber" alarming={!finite} />
        </div>
        <DemoCallout>
          {s.hole
            ? 'On one of the pieces the function has no value at all, so there are no boxes to compare.'
            : !finite
              ? 'On one of the pieces the function is not bounded, and no box reaches high enough. Riemann’s integral is only defined for bounded functions.'
              : gap < 0.02 * Math.max(0.1, Math.abs(s.upper))
                ? 'The two sums almost agree. If the doubt can be made as small as anyone asks, the function is integrable, and the one number that is always between the sums is its integral.'
                : 'A cut can only help: it never raises an upper box and never lowers a lower one. “Best next cut” halves the piece with the most red in it.'}
          {finite && !s.def ? ' The formula was not shown to have a value at every point here. The boxes hold all the values it does have.' : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
