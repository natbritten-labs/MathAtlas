'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { finiteCover, lebesgueNumber, type Open } from '@/lib/real-analysis/covers';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { iv, rangeOf, subIv } from '@/lib/real-analysis/interval';
import { INK, Key, Legend, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, graphOf, line, makeFrame, plain, sci, sciDown, spanOf, ticks, trace } from '../shared/kit';

const EXAMPLES = ['sqrt(x)', 'sin(9x^2)/2', '1/(x+0.1)/5', 'abs(x-0.4)', 'x^3'];
const M = 1200;

const check = (s: string) => {
  const t = tryFormula(s);
  if (!t.value) return t.error;
  const e = t.value.enclose.on(0, 1);
  if (e?.cont && Number.isFinite(e.lo + e.hi)) return null;
  // one interval may be too crude: ask again on many short ones
  for (let i = 0; i < 400; i++) {
    const p = t.value.enclose.on(i / 400, (i + 1) / 400);
    if (!p?.cont || !Number.isFinite(p.lo + p.hi)) return 'It could not be shown that this is continuous from 0 to 1';
  }
  return null;
};

/** Each point has its own δ; finitely many tents cover the interval; their overlaps give one δ for all. */
export function OneDeltaForAll() {
  const [source, setSource] = useState('sqrt(x)');
  const [eps, setEps] = useState(0.25);
  const [at, setAt] = useState(0.35);
  const [ratio, setRatio] = useState(0.95);
  const f = useMemo(() => formula(source), [source]);
  const { cover, sure } = useMemo(() => {
    const y = Float64Array.from({ length: M + 1 }, (_, i) => f.f(i / M));
    // the largest r for which the sampled values within r of x stay within ε/2 of f(x)
    const r = y.map((v, i) => {
      let k = 1;
      while (k <= M && !(i - k >= 0 && Math.abs(y[i - k] - v) >= eps / 2) && !(i + k <= M && Math.abs(y[i + k] - v) >= eps / 2)) k++;
      return Math.max(0.5, k - 1) / M;
    });
    const centres = Array.from({ length: M + 1 }, (_, i) => i / M);
    /** Do certain bounds confirm that every value under the tent is less than ε/2 from the value at its centre? */
    const holds = (o: Open) => {
      const e = rangeOf(f.enclose, Math.max(0, o.c - o.r), Math.min(1, o.c + o.r), eps / 500, 300);
      const mid = f.enclose.at(o.c);
      return !!e?.cont && !!mid && subIv(iv(e.minLo, e.maxHi), mid).lo > -eps / 2 && subIv(iv(e.minLo, e.maxHi), mid).hi < eps / 2;
    };
    // samples can overlook a little: if a tent fails, make all of them a little smaller and try again
    let last = { cover: { chosen: [] as Open[], done: false }, sure: false };
    for (const share of [1, 0.98, 0.9, 0.75, 0.5]) {
      // cover with tents of half the width, then open them out: now neighbours overlap generously
      const small = finiteCover(centres, (x) => (share * r[Math.round(x * M)]) / 2, 0, 1);
      const chosen = small.chosen.map((o) => ({ c: o.c, r: 2 * o.r }));
      last = { cover: { chosen, done: small.done }, sure: small.done && chosen.every(holds) };
      if (last.sure || !small.done) break;
    }
    return last;
  }, [f, eps]);
  const common = useMemo(() => (cover.done ? lebesgueNumber(cover.chosen, 0, 1) * (1 - 1e-9) : 0), [cover]);
  const stick = Math.min(1, common * ratio);
  const left = clamp(at - stick / 2, 0, 1 - stick);
  const home = cover.chosen.findIndex((o) => o.c - o.r < left && left + stick < o.c + o.r);
  const tent = cover.chosen[home];
  const span = useMemo(() => spanOf(Array.from({ length: 300 }, (_, i) => f.f(i / 299)), 0.1, 20), [f]);
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.68, 400, 520)}
        label={`${source} covered by ${cover.chosen.length} tents, with one common delta ${sci(common)}`}
        frame={(w, h) => makeFrame(w, h, [0, 1], span, { left: 46, right: 16, top: 26, bottom: h * 0.4 })}
        deps={[f, cover, at, stick, home]}
        scrub={(x) => Number.isFinite(x) && setAt(clamp(x, 0, 1))}
        draw={(ctx, g) => {
          axes(ctx, g, [0, 0.25, 0.5, 0.75, 1], ticks(span[0], span[1], 4));
          if (tent) {
            const mid = f.f(tent.c);
            const [x0, x1] = [Math.max(g.left, g.x(tent.c - tent.r)), Math.min(g.left + g.width, g.x(tent.c + tent.r))];
            box(ctx, x0, g.y(mid + eps / 2), x1 - x0, g.y(mid - eps / 2) - g.y(mid + eps / 2), INK.epsilonSoft, INK.epsilon);
          }
          trace(ctx, g, graphOf(f.f, g, 3), INK.curve, 2.6, [], 8);
          const good = home >= 0;
          for (const x of [left, left + stick]) line(ctx, g.x(x), g.y(f.f(x)), g.x(x), g.h - 34, good ? INK.point : INK.fail, 1.2, [4, 4]);
          trace(ctx, g, Array.from({ length: 41 }, (_, i): [number, number] => [left + (stick * i) / 40, f.f(left + (stick * i) / 40)]), good ? INK.point : INK.fail, 5);
          // the tents, on ground of their own
          const ground = g.h - 34;
          const tall = g.h * 0.4 - 86;
          const top = Math.max(...cover.chosen.map((o) => o.r));
          cover.chosen.forEach((o, i) => {
            ctx.beginPath();
            ctx.moveTo(g.x(o.c - o.r), ground);
            ctx.lineTo(g.x(o.c), ground - tall * Math.sqrt(o.r / top));
            ctx.lineTo(g.x(o.c + o.r), ground);
            ctx.fillStyle = i === home ? 'rgba(167, 139, 250, 0.4)' : i % 2 ? 'rgba(56, 189, 248, 0.14)' : 'rgba(52, 211, 153, 0.14)';
            ctx.fill();
            ctx.strokeStyle = i === home ? INK.epsilon : i % 2 ? INK.other : INK.curve;
            ctx.lineWidth = i === home ? 2.5 : 1.2;
            ctx.stroke();
          });
          line(ctx, g.left, ground, g.left + g.width, ground, INK.exact, 2);
          line(ctx, g.x(left), ground + 9, g.x(left + stick), ground + 9, good ? INK.point : INK.fail, 6);
          caption(ctx, 'f(x)', 8, 11);
          caption(ctx, 'your stick; drag anywhere', g.left + g.width / 2, g.h - 10, INK.dim, 'center');
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.epsilon}>the tent the stick is in, and its box of height ε</Key>
          <Key colour={INK.point}>the stick, and the curve above it</Key>
        </Legend>
        <TypeBox label="f(x) =" aria-label="function on the interval from 0 to 1" value={source} check={check} onChange={setSource} presets={EXAMPLES} />
        <LabeledSlider label="ε" displayValue={plain(eps)} value={eps} min={0.05} max={0.8} step={0.01} onValueChange={setEps} tone="violet" />
        <LabeledSlider label="Length of the stick, compared with δ" displayValue={`${ratio.toFixed(2)} δ`} value={ratio} min={0.2} max={3} step={0.01} onValueChange={setRatio} />
        <div className="grid grid-cols-3 gap-3">
          <Stat value={cover.done ? cover.chosen.length : 'none found'} label="tents that cover everything" />
          <Stat value={cover.done ? sciDown(common) : 'none found'} label="δ: a length that always fits under one tent" tone="blue" />
          <Stat value={home >= 0 ? 'fits' : 'does not fit'} label="your stick, where it is now" tone="amber" alarming={home < 0} />
        </div>
        <DemoCallout>
          {!cover.done
            ? 'This function changes so fast somewhere that 400 tents were not enough. A finite cover still exists, but this search did not find one. Try a larger ε.'
            : ratio < 1
            ? sure
              ? 'The stick is shorter than δ, so wherever you slide it, it stays under one of the tents. Under one tent all values are proved to lie within ε/2 of the value at its centre, so any two of them are less than ε apart. That one δ works for the whole interval.'
              : 'The stick is shorter than δ, so wherever you slide it, it stays under one of the tents. But the tents were sized from 1,200 sample points, and a proof that the values under them stay in their boxes did not go through. So this δ is only a good guess.'
            : home >= 0
              ? 'The stick is no longer shorter than δ. It fits here, but nothing promises that it fits everywhere.'
              : 'The stick is not shorter than δ, and here no single tent has room for it.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
