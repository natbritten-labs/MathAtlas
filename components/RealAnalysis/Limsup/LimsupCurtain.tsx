'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { envelopes, tailBounds } from '@/lib/real-analysis/sequences';
import { INK, Key, Legend, MARGIN, Stage, TypeBox, Stat, DemoCallout, axes, box, caption, clamp, count, dots, line, makeFrame, plain, powerTick, spanOf, ticks, trace } from '../shared/kit';

const EXAMPLES = ['sin(n)(1+5/n)', '(-1)^n(1+3/n)', 'cos(n pi/3)+4/n', 'sin(n)', 'n^(sin(n))', '1/n'];
const LAST = 100000;

/** The highest and lowest value still to come, from term N on: two curtains that can only close. */
export function LimsupCurtain() {
  const [source, setSource] = useState('sin(n)(1+5/n)');
  const [at, setAt] = useState(0.7);
  const N = Math.round(10 ** at);
  const { env, span, expr } = useMemo(() => {
    const f = formula(source, 'n');
    const env = envelopes(f.f, LAST);
    return { env, expr: f.expr, span: spanOf(env.values, 0.1, 12) };
  }, [source]);
  const sure = useMemo(() => tailBounds(expr, N), [expr, N]);
  const end = useMemo(() => {
    const [a, b] = [env.sup[LAST / 10 - 1], env.sup[LAST / 2 - 1]];
    const [c, d] = [env.inf[LAST / 10 - 1], env.inf[LAST / 2 - 1]];
    return { sup: Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(b)) ? b : null, inf: Math.abs(c - d) < 1e-3 * Math.max(1, Math.abs(d)) ? d : null };
  }, [env]);
  const [top, low] = [env.sup[N - 1], env.inf[N - 1]];
  const empty = !(top >= low);
  const short = (v: number) => (empty ? 'none' : Number.isFinite(v) ? plain(Number(v.toPrecision(3))) : 'too large to compute');
  const curve = (list: Float64Array): [number, number][] => {
    const out: [number, number][] = [];
    for (let k = 1; k <= LAST; k = Math.max(k + 1, Math.floor(k * 1.004))) out.push([Math.log10(k), list[k - 1]]);
    return out;
  };
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.52, 300, 420)}
        label={`Highest and lowest terms of ${source} from number ${N} on`}
        frame={(w, h) => makeFrame(w, h, [0, 5], span, { ...MARGIN, left: 46, top: 26 })}
        deps={[env, at]}
        handles={[{ id: 'N', label: 'N, the first term that counts', axis: 'x', x: at, y: span[0], colour: INK.point, step: 0.03, text: `N = ${N}`, set: (x) => setAt(clamp(x, 0, 4)) }]}
        draw={(ctx, f) => {
          axes(ctx, f, [0, 1, 2, 3, 4, 5], ticks(span[0], span[1], 5), powerTick);
          const x = f.x(at);
          const right = f.left + f.width;
          const [t, b] = [clamp(f.y(top), f.top, f.top + f.height), clamp(f.y(low), f.top, f.top + f.height)];
          // the curtains: heights that no later term reaches
          box(ctx, x, f.top, right - x, t - f.top, 'rgba(56, 189, 248, 0.20)');
          box(ctx, x, b, right - x, f.top + f.height - b, 'rgba(167, 139, 250, 0.20)');
          ctx.save();
          for (let k = 0; k * 9 < right - x; k++) {
            line(ctx, x + k * 9, f.top, x + k * 9, t, 'rgba(56, 189, 248, 0.16)', 3);
            line(ctx, x + k * 9, b, x + k * 9, f.top + f.height, 'rgba(167, 139, 250, 0.16)', 3);
          }
          ctx.restore();
          dots(ctx, f, env.values, Math.log10, (n) => (n < N ? 'rgba(148, 163, 184, 0.45)' : INK.curve));
          trace(ctx, f, curve(env.sup), INK.other, 2.2, [], 8);
          trace(ctx, f, curve(env.inf), INK.epsilon, 2.2, [], 8);
          line(ctx, x, f.top, x, f.top + f.height, INK.point, 2);
          caption(ctx, 'value', 8, 11);
          caption(ctx, 'number of the term, n', f.w - 12, 11, INK.dim, 'right');
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.other}>highest value from here on</Key>
          <Key colour={INK.epsilon}>lowest value from here on</Key>
          <Key colour={INK.point}>N</Key>
        </Legend>
        <TypeBox label={<>a<sub>n</sub> =</>} aria-label="nth term" value={source} check={(s) => tryFormula(s, 'n').error} onChange={setSource} presets={EXAMPLES} />
        <LabeledSlider label="N" displayValue={count(N)} value={at} min={0} max={4} step={0.01} onValueChange={setAt} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat value={short(top)} label={`highest of terms ${count(N)} to ${count(LAST)}`} tone="blue" />
          <Stat value={short(low)} label={`lowest of terms ${count(N)} to ${count(LAST)}`} tone="purple" />
          <Stat value={end.sup === null ? 'not settled' : short(end.sup)} label="where the upper curtain comes to rest" tone="blue" />
          <Stat value={end.inf === null ? 'not settled' : short(end.inf)} label="where the lower curtain comes to rest" tone="purple" />
        </div>
        <DemoCallout>
          {empty
            ? `No term from number ${count(N)} on has a value that could be computed.`
            : end.sup === null || end.inf === null
            ? `At least one of the curtains is still moving after ${count(LAST / 2)} terms, so nothing can be read off yet. If a sequence has no upper bound, its lim sup is +∞.`
            : Math.abs(end.sup - end.inf) < 2e-3
              ? 'The two curtains close completely. That is the same as saying that the sequence converges: lim sup and lim inf are equal, and both are the limit.'
              : 'Moving N to a later term can only remove candidates, so the upper curtain never rises and the lower one never falls. They come to rest with a gap between them, and the sequence keeps crossing the gap for ever.'}
          {!empty && sure && Number.isFinite(sure.hi - sure.lo) ? ` Interval arithmetic vouches for the rest: no term from number ${count(N)} on, however late, is outside ${plain(Math.floor(sure.lo * 100) / 100)} to ${plain(Math.ceil(sure.hi * 100) / 100)}.` : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
