'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { bestCommonDelta, challengePairs, type Stretch } from '@/lib/real-analysis/duel';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { INK, Key, Legend, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, cross, graphOf, line, makeFrame, plain, sci, sciDown, spanOf, ticks, trace, type Frame } from '../shared/kit';

const PRESETS: { source: string; on: Stretch; eps: number; at: number }[] = [
  { source: '1/x', on: { lo: 0, hi: 1, openLo: true }, eps: 1, at: 0.22 },
  { source: 'sqrt(x)', on: { lo: 0, hi: 1 }, eps: 0.2, at: 0.3 },
  { source: 'sin(1/x)', on: { lo: 0, hi: 1, openLo: true }, eps: 0.5, at: 0.4 },
  { source: 'x^2', on: { lo: 0, hi: 3 }, eps: 1, at: 1 },
  { source: 'sin(x^2)', on: { lo: 0, hi: 8 }, eps: 0.6, at: 1 },
];
const SAMPLES = 1600;

/** At each place, how wide a box of height ε may be; and one width meant to serve them all. */
export function UniformContinuityDemo() {
  const [source, setSource] = useState('1/x');
  const [on, setOn] = useState<Stretch>(PRESETS[0].on);
  const [eps, setEps] = useState(1);
  const [d, setD] = useState(0.12);
  const [at, setAt] = useState(0.22);
  const f = useMemo(() => formula(source), [source]);
  const width = on.hi - on.lo;
  const best = useMemo(() => bestCommonDelta(f.enclose, on, eps, f.f), [f, on, eps]);
  const verdict = useMemo(() => challengePairs(f.enclose, on, eps, d, f.f), [f, on, eps, d]);
  const { profile, span } = useMemo(() => {
    // crowd the samples towards an open end, where the trouble is
    const x = Float64Array.from({ length: SAMPLES }, (_, i) => {
      const u = (i + (on.openLo ? 1 : 0)) / (SAMPLES - 1 + (on.openLo ? 1 : 0));
      return on.lo + width * (on.openLo ? u * u : u);
    });
    const y = x.map(f.f);
    const profile: [number, number][] = [];
    const [lows, highs]: [number[], number[]] = [[], []];
    let j = 0;
    for (let i = 0; i < SAMPLES; i++) {
      while (lows.length && lows[0] < i) lows.shift();
      while (highs.length && highs[0] < i) highs.shift();
      j = Math.max(j, i);
      for (; j < SAMPLES; j++) {
        const lo = Math.min(y[j], lows.length ? y[lows[0]] : y[j]);
        const hi = Math.max(y[j], highs.length ? y[highs[0]] : y[j]);
        if (hi - lo >= eps) break;
        while (lows.length && y[lows[lows.length - 1]] >= y[j]) lows.pop();
        while (highs.length && y[highs[highs.length - 1]] <= y[j]) highs.pop();
        lows.push(j);
        highs.push(j);
      }
      if (j >= SAMPLES) break;
      profile.push([x[i], x[j] - x[i]]);
    }
    return { profile, span: spanOf(y, 0.08, Math.max(6, 6 * eps)) };
  }, [f, on, eps, width]);
  const wall = Math.min(width, Math.max(d * 1.6, ...profile.map((p) => p[1])) * 1.1);
  const x0 = clamp(at, on.lo, on.hi);
  const shown = verdict.status === 'fails' ? verdict : null;
  const lower = (g: Frame) => makeFrame(g.w, g.h, [g.x0, g.x1], [0, wall], { left: g.left, right: g.w - g.left - g.width, top: g.top + g.height + 48, bottom: 26 });
  const upper = (w: number, h: number) => makeFrame(w, h, [on.lo, on.hi], span, { left: 50, right: 16, top: 26, bottom: h * 0.42 });
  // the reader's box: hung from the highest value above it, so the curve leaves below if it falls too far
  const heights = Array.from({ length: 60 }, (_, i) => f.f(Math.min(on.hi, x0 + (d * (i + (on.openLo ? 0.02 : 0))) / 59))).filter(Number.isFinite);
  const [boxTop, boxLow] = [Math.max(...heights), Math.min(...heights)];
  const here = boxTop - boxLow >= eps;
  const slack = here ? 0 : (eps - (boxTop - boxLow)) / 2;
  const left = x0;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.72, 420, 560)}
        label={`${source} with boxes of height ${eps} and width ${sci(d)}`}
        frame={upper}
        deps={[f, on, eps, d, at, verdict, profile]}
        scrub={(x) => Number.isFinite(x) && setAt(clamp(x, on.lo, on.hi))}
        draw={(ctx, g) => {
          axes(ctx, g, ticks(on.lo, on.hi, 5), ticks(span[0], span[1], 4));
          trace(ctx, g, graphOf(f.f, g, 4), INK.curve, 2.4, [], 7);
          // a box of the chosen size, hung on the curve
          const [bx, by] = [g.x(left), g.y(boxTop + slack)];
          const [bw, bh] = [Math.max(1.5, g.x(left + d) - g.x(left)), g.y(boxTop + slack - eps) - by];
          ctx.save();
          ctx.beginPath();
          ctx.rect(g.left - 2, g.top, g.width + 4, g.height);
          ctx.clip();
          box(ctx, bx, by, bw, bh, here ? INK.failSoft : INK.otherSoft, here ? INK.fail : INK.other);
          ctx.restore();
          if (shown) for (const x of [shown.x, shown.y]) cross(ctx, g.x(x), clamp(g.y(f.f(x)), g.top + 6, g.top + g.height - 6), 5);
          caption(ctx, 'f(x)', 8, 11);
          // the width allowed at each place
          const p = lower(g);
          axes(ctx, p, ticks(on.lo, on.hi, 5), ticks(0, wall, 3));
          ctx.fillStyle = 'rgba(167, 139, 250, 0.16)';
          ctx.beginPath();
          profile.forEach(([x, w]) => ctx.lineTo(p.x(x), p.y(Math.min(w, wall))));
          if (profile.length) {
            ctx.lineTo(p.x(profile[profile.length - 1][0]), p.y(0));
            ctx.lineTo(p.x(profile[0][0]), p.y(0));
          }
          ctx.fill();
          trace(ctx, p, profile, INK.epsilon, 2.2);
          line(ctx, p.left, p.y(d), p.left + p.width, p.y(d), shown ? INK.fail : INK.other, 2);
          line(ctx, p.x(left), p.top, p.x(left), p.top + p.height, INK.axis, 1, [3, 3]);
          caption(ctx, 'widest box that fits, by where it starts', 8, p.top - 13);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.epsilon}>δ that would do at each place</Key>
          <Key colour={INK.other}>your one δ for all places</Key>
          <Key colour={INK.fail} dot>two points closer than δ, with values ε or more apart</Key>
        </Legend>
        <TypeBox
          label="f(x) =" aria-label="function" value={source} check={(s) => tryFormula(s).error}
          onChange={(s) => {
            const p = PRESETS.find((q) => q.source === s);
            setSource(s);
            if (!p) return;
            setOn(p.on);
            setEps(p.eps);
            setAt(p.at);
          }}
          presets={PRESETS.map((p) => p.source)}
        />
        <LabeledSlider label="Your δ" displayValue={sci(d)} value={Math.log10(d)} min={-4} max={Math.log10(width)} step={0.01} onValueChange={(v) => setD(10 ** v)} tone="blue" />
        <LabeledSlider label="ε, the height of the box" displayValue={plain(eps)} value={eps} min={0.05} max={3} step={0.05} onValueChange={setEps} tone="violet" />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={`${on.openLo ? '0 < x' : `${plain(on.lo)} ≤ x`} ≤ ${plain(on.hi)}`} label="where the function lives" />
          <Stat value={best.works ? sciDown(best.works) : 'none found'} label="largest δ proved to serve every place" tone="blue" alarming={!best.works} />
        </div>
        <DemoCallout>
          {verdict.status === 'holds'
            ? `This one δ serves the whole interval${verdict.everywhere ? '' : ', at least where the formula has a value'}: wherever you put the box, the curve leaves it through the sides and never through the top or bottom. That is what uniform continuity asks, for this ε.`
            : verdict.status === 'empty'
              ? 'The formula has no value anywhere on this interval, so there is nothing to compare.'
            : verdict.status === 'fails'
              ? best.works
                ? 'Two points closer than δ, marked with crosses, have values at least ε apart. A smaller δ will do for the whole interval.'
                : `Two points closer than δ, marked with crosses, have values at least ε apart. ${on.openLo ? 'Make δ smaller and the trouble only moves closer to the missing end point 0. Every place has a δ of its own, but no single δ was found for all of them.' : 'No δ that serves the whole interval was found.'}`
              : 'No two points that break the rule were found, and no proof that there are none. The judge could not tell.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
