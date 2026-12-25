'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { closesOn, tailBounds } from '@/lib/real-analysis/sequences';
import { INK, Key, Legend, MARGIN, Stage, TypeBox, Stat, DemoCallout, axes, box, caption, clamp, count, disc, dots, line, makeFrame, plain, ring, sci, spanOf, ticks, useSimLoop } from '../shared/kit';

const EXAMPLES = ['1 + (-1)^n/n', 'cos(n)/n', '(-1)^n(1+2/n)', 'sin(n)', 'n sin(1/n)', 'sqrt(n)'];

/** Term n stands at 1 − 1/n, so infinity itself is a place at the edge of the picture. */
export function ConvergentSequenceExplorer() {
  const [source, setSource] = useState('1 + (-1)^n/n');
  const [z, setZ] = useState(0);
  const [goal, setGoal] = useState<number | null>(null);
  const box0 = useRef<HTMLDivElement>(null);
  const first = Math.max(1, Math.round(10 ** z));
  const { f, expr } = useMemo(() => formula(source, 'n'), [source]);
  useSimLoop((dt) => {
    if (goal === null) return;
    const next = z + Math.sign(goal - z) * dt * 0.8;
    const there = (goal - next) * (goal - z) <= 0;
    setZ(there ? goal : next);
    if (there) setGoal(null);
  }, goal !== null, box0);
  // the terms from `first` on that can be told apart, then groups of neighbours all the way to 10^12: single
  // terms picked far apart might all be even, and then one of the two branches would seem to have holes
  const terms = useMemo(() => {
    const list: { n: number; v: number }[] = [];
    let n = first;
    for (let k = 0; k < 3000 && n < 1e12; k++) {
      list.push({ n, v: f(n) });
      n = k % 4 < 3 ? n + 1 : Math.max(n + 1, Math.floor(1 / (1 / n - 1 / (first * 700))));
      if (!(n > 0)) break;
    }
    return list;
  }, [f, first]);
  const all = useMemo(() => tailBounds(expr, first), [expr, first]);
  const v = Float64Array.from(terms, (t) => t.v);
  const bounded = !!all && Number.isFinite(all.lo + all.hi);
  const seen = spanOf(v, 0.15, 30);
  const end = all && bounded && all.hi - all.lo < 1e-4 ? (all.lo + all.hi) / 2 : null;
  const limit = useMemo(() => closesOn(expr), [expr]);
  const place = (n: number) => 1 - first / n;
  const marks = [1, 2, 5, 10].map((k) => k * first);
  return (
    <DemoFrame>
      <div ref={box0}>
        <Stage
          height={(w) => clamp(w * 0.5, 290, 400)}
          label={`All terms of ${source} from number ${first} to infinity`}
          frame={(w, h) => makeFrame(w, h, [0, 1], seen, { ...MARGIN, left: 58, right: 34, top: 26 })}
          deps={[terms, all, limit]}
          draw={(ctx, g) => {
            for (let i = 0; i < 24; i++) box(ctx, g.x(1 - (i + 1) / 24), g.top, g.width / 24 + 1, g.height, `rgba(167, 139, 250, ${0.13 * (1 - i / 24) ** 2})`);
            axes(ctx, g, marks.map(place), ticks(seen[0], seen[1], 5), (x) => count(Math.round(first / (1 - x))), plain);
            if (bounded) {
              const [a, b] = [clamp(g.y(all!.hi), g.top, g.top + g.height), clamp(g.y(all!.lo), g.top, g.top + g.height)];
              line(ctx, g.left, a, g.left + g.width, a, INK.point, 1.2, [5, 4]);
              line(ctx, g.left, b, g.left + g.width, b, INK.point, 1.2, [5, 4]);
            }
            const at = new Map(terms.map((t, k) => [k + 1, t.n]));
            dots(ctx, g, v, (k) => place(at.get(k) ?? 1e13), () => INK.curve);
            const X = g.x(1);
            line(ctx, X, g.top, X, g.top + g.height, INK.epsilon, 2.5);
            if (limit !== null) {
              disc(ctx, X, g.y(limit), 13, INK.pointSoft);
              disc(ctx, X, g.y(limit), 6, INK.point);
            } else ring(ctx, X, clamp(g.y((seen[0] + seen[1]) / 2), 0, g.h), 5, INK.fail);
            ctx.fillStyle = INK.text;
            ctx.textAlign = 'center';
            ctx.font = '16px ui-sans-serif, system-ui';
            ctx.fillText('∞', X, g.top + g.height + 17);
            caption(ctx, 'value', 8, 11);
            caption(ctx, 'number of the term, squeezed', g.w - 12, 11, INK.dim, 'right');
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve} dot>terms</Key>
          <Key colour={INK.point}>certain bounds for all of them</Key>
          <Key colour={INK.epsilon}>infinity</Key>
        </Legend>
        <TypeBox label={<>a<sub>n</sub> =</>} aria-label="nth term" value={source} check={(s) => tryFormula(s, 'n').error} onChange={(s) => (setSource(s), setGoal(null), setZ(0))} presets={EXAMPLES} />
        <LabeledSlider label="First term shown" displayValue={count(first)} value={z} min={0} max={6} step={0.02} onValueChange={(x) => (setGoal(null), setZ(x))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setGoal(goal !== null ? null : z > 5.9 ? 0 : 6)}>{goal !== null ? 'Stop' : z > 5.9 ? 'Come back' : 'Travel towards infinity'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={bounded ? sci(Math.max(0, all!.hi - all!.lo)) : 'no bound found'} label={`all terms from number ${count(first)} on fit in a strip this wide`} tone="amber" alarming={!bounded} />
          <Stat value={limit !== null ? plain(Number(limit.toPrecision(6))) : 'none found'} label="value that fits at infinity" />
        </div>
        <DemoCallout>
          {limit !== null
            ? `Every term is in this picture. ${end !== null ? 'From here on they look like a flat line, because' : 'Travel towards infinity and'} the strip that holds them all closes on a single height. Put a point there and the picture has no break at its edge: that is what a limit is. The strips are proved. That they go on closing is read off from strips out to term 10^15.`
            : bounded
              ? 'The terms stay inside a strip, but no height was found for the point at infinity. Either there is none, or the strips close too slowly to tell.'
              : 'No strip was found that holds all the terms, so no point at infinity can be fitted.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
