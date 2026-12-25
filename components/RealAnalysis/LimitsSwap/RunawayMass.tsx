'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { RUNAWAYS } from '@/lib/real-analysis/limits';
import { INK, Key, Legend, PlayButtons, Stage, Stat, DemoCallout, axes, caption, clamp, disc, line, makeFrame, plain, ticks, trace, useSimLoop } from '../shared/kit';

type Id = (typeof RUNAWAYS)[number]['id'];
const MOST = 40;
/** The nth function. The spike is a triangle, the others are boxes; the area is 1 each time. */
function valueAt(id: Id, n: number, x: number): number {
  const r = RUNAWAYS.find((s) => s.id === id)!;
  const [a, b] = r.at(n);
  if (x < a || x > b) return 0;
  return id === 'spike' ? r.height(n) * (1 - Math.abs((2 * (x - a)) / (b - a) - 1)) : r.height(n);
}
const START: Record<Id, number> = { spike: 0.12, spread: 3, slide: 6.5 };
const TEXT: Record<Id, string> = {
  spike: 'The area is squeezed into a needle at 0. At 0 itself the value is always 0, and any other x is soon behind the needle.',
  spread: 'The area is spread so thin that nothing is left anywhere. The heights even tend to 0 uniformly. That saves the swap on an interval of fixed length, but this one gets longer and longer.',
  slide: 'The box walks off to infinity. It passes every x once and never comes back.',
};

/** One unit of area disappears, although not a bit of it is ever lost. */
export function RunawayMass() {
  const root = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<Id>('spike');
  const [n, setN] = useState(4);
  const [x, setX] = useState(START.spike);
  const [cap, setCap] = useState(false);
  const [play, setPlay] = useState(false);
  const r = RUNAWAYS.find((s) => s.id === id)!;
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.22) return;
    clock.current = 0;
    if (n >= MOST) setPlay(false);
    else setN(n + 1);
  }, play, root);
  const right = Math.max(r.home[1], r.at(n)[1] * 1.08);
  const top = Math.max(id === 'spike' ? 9 : 1.2, r.height(n) * 1.1);
  const envelope = useMemo(() => (t: number) => {
    let most = 0;
    for (let k = 1; k <= 400; k++) most = Math.max(most, valueAt(id, k, t));
    return most;
  }, [id]);
  const values = Array.from({ length: MOST }, (_, k) => valueAt(id, k + 1, x));
  const lastSeen = id === 'spread' ? null : values.reduce((s, v, k) => (v > 0 ? k + 1 : s), 0);
  const outline = (k: number): [number, number][] => {
    const [a, b] = r.at(k);
    const h = r.height(k);
    return id === 'spike' ? [[0, 0], [(a + b) / 2, h], [b, 0], [right, 0]] : [[0, 0], [a, 0], [a, h], [b, h], [b, 0], [right, 0]];
  };
  return (
    <DemoFrame>
      <div ref={root}>
        <Stage
          height={(w) => clamp(w * 0.72, 420, 540)}
          label={`Function number ${n}: height ${plain(r.height(n))}, area 1. At x = ${plain(x)} its value is ${plain(valueAt(id, n, x))}`}
          frame={(w, h) => makeFrame(w, h, [0, right], [0, top], { left: 44, right: 16, top: 26, bottom: h * 0.36 + 26 })}
          deps={[id, n, x, cap]}
          handles={[{ id: 'x', label: 'x', axis: 'x', x, y: 0, colour: INK.point, step: right / 200, set: (t) => setX(clamp(t, 0, r.home[1])) }]}
          draw={(ctx, f) => {
            axes(ctx, f, ticks(0, right, 6), ticks(0, top, 5));
            for (const k of [1, 2, 3, 5, 8, 13, 21]) if (k < n) trace(ctx, f, outline(k), 'rgba(52, 211, 153, 0.22)', 1.2);
            const pts = outline(n);
            ctx.fillStyle = INK.curveSoft;
            ctx.beginPath();
            pts.forEach(([a, b]) => ctx.lineTo(f.x(a), f.y(b)));
            ctx.fill();
            if (cap) trace(ctx, f, Array.from({ length: 501 }, (_, i): [number, number] => [(right * i) / 500, envelope((right * i) / 500)]), INK.fail, 2, [6, 4]);
            trace(ctx, f, pts, INK.curve, 2.8, [], 8);
            const v = valueAt(id, n, x);
            line(ctx, f.x(x), f.top, f.x(x), f.y(0), INK.point, 1.2, [4, 4]);
            disc(ctx, f.x(x), f.y(v), 5, INK.point);
            caption(ctx, 'value of function number n', 8, 11);
            const g = makeFrame(f.w, f.h, [0, MOST + 1], [0, Math.max(1.15, ...values) * 1.05], { left: 44, right: 16, top: f.h * 0.64 + 38, bottom: 26 });
            axes(ctx, g, [1, 10, 20, 30, 40], ticks(0, g.y1, 3));
            line(ctx, g.x(1), g.y(1), g.x(MOST), g.y(1), INK.curve, 2, [6, 4]);
            values.forEach((y, k) => {
              line(ctx, g.x(k + 1), g.y(0), g.x(k + 1), g.y(y), k + 1 === n ? INK.point : 'rgba(251, 191, 36, 0.45)', k + 1 === n ? 3 : 1.5);
              disc(ctx, g.x(k + 1), g.y(y), k + 1 === n ? 4.5 : 2.2, INK.point);
            });
            caption(ctx, 'value at your x, and the area (dashed), against n', 8, g.top - 13);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>function number n; its area is always 1</Key>
          <Key colour={INK.point}>the value at x</Key>
          {cap && <Key colour={INK.fail}>lowest curve above all of them (first 400)</Key>}
        </Legend>
        <OptionGroup aria-label="Way to vanish" options={RUNAWAYS.map((s) => ({ value: s.id as Id, label: s.name }))} value={id} onValueChange={(v) => {
          setId(v);
          setX(START[v]);
          setN(4);
        }} />
        <LabeledSlider label="n" value={n} min={1} max={MOST} onValueChange={(v) => {
          setPlay(false);
          setN(v);
        }} />
        <PlayButtons running={play} onToggle={() => {
          if (!play && n >= MOST) setN(1);
          setPlay(!play);
        }}>
          <ToggleButton pressed={cap} onPressedChange={setCap}>Show one roof over all</ToggleButton>
        </PlayButtons>
        <div className="grid grid-cols-3 gap-3">
          <Stat value="1" label="area under every one of them" />
          <Stat value="0" label="area under the limit function" alarming />
          <Stat value={lastSeen === null ? 'tends to 0' : `0 from n = ${lastSeen + 1}`} label="values at your x" tone="amber" />
        </div>
        <DemoCallout>
          {cap
            ? 'The roof itself has infinite area. That is no accident: if one roof of finite area covered them all, nothing could escape, and the limit of the areas would be the area of the limit.'
            : TEXT[id]}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
