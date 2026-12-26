'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, trace } from '../shared/kit';

const bell = (x: number, m: number, s: number) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
/** ⟨g, ψ⟩ for the fixed test function g, a packet of width 1 at 0 and at rest. */
const overlap = (a: number, p: number, s: number) => {
  const v = 1 + s * s;
  return Math.sqrt((2 * s) / v) * Math.exp(-(a * a) / (4 * v) - (p * p * s * s) / v);
};
export function PacketDemo() {
  const [a, setA] = useState(0.8);
  const [p, setP] = useState(3);
  const [k, setK] = useState(0);
  const s = 2 ** (-k / 2);
  const t = 1 / (2 * s);
  const top = (v: number) => Math.max(1, 1.12 * bell(0, 0, v));
  const drag = (set: (v: number) => void, reach: number) => ({ start: (x: number, _y: number, w: number) => { set(clamp((((x - 40) / (w - 54)) * 2 - 1) * reach, -reach, reach)); return 0; }, move: (x: number, _y: number, _s: number, w: number) => set(clamp((((x - 40) / (w - 54)) * 2 - 1) * reach, -reach, reach)) });
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Position: drag to move it" tone={INK.one}>
          <Stage<number>
            label={`Chance of each position, centred on ${fmt(a, 2)}`}
            height={(w) => clamp(w * 0.65, 210, 280)}
            pointer={drag(setA, 6)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-6, 6], y: [0, top(s)], xTicks: [-6, -3, 0, 3, 6], yTicks: [0, Math.floor(top(s))], yName: '|ψ|², with the real part of ψ inside', xName: 'position' });
              const f = (x: number) => bell(x, a, s);
              const pts = trace(f, -6, 6, 1600);
              c.inside(() => { ctx.fillStyle = INK.oneSoft; ctx.beginPath(); ctx.moveTo(c.X(-6), c.Y(0)); pts.forEach(([x, y]) => ctx.lineTo(c.X(x), c.Y(y))); ctx.lineTo(c.X(6), c.Y(0)); ctx.fill(); });
              c.curve(trace((x) => f(x) * Math.cos(p * x) ** 2, -6, 6, 1600), INK.crowd, 1.2);
              c.curve(pts, INK.one, 2.4);
            }}
          />
        </Panel>
        <Panel title="Momentum: drag to move it" tone={INK.two}>
          <Stage<number>
            label={`Chance of each momentum, centred on ${fmt(p, 2)}`}
            height={(w) => clamp(w * 0.65, 210, 280)}
            pointer={drag(setP, 12)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-12, 12], y: [0, top(t)], xTicks: [-12, -6, 0, 6, 12], yTicks: [0, Math.floor(top(t))], yName: 'chance of each momentum', xName: 'momentum' });
              c.curve(trace((x) => bell(x, p, t), -12, 12, 1600), INK.two, 2.4);
            }}
          />
        </Panel>
      </Pair>
      <Stage
        label="How far the packet misses being an eigenvector of each, and how much of it a fixed function still sees"
        height={(w) => clamp(w * 0.34, 190, 250)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [-8, 8], y: [0, 2.2], xTicks: [-8, -4, 0, 4, 8], xText: (v) => (v === 0 ? '1' : v > 0 ? `1/${2 ** (v / 2)}` : String(2 ** (-v / 2))), yTicks: [0, 0.5, 1, 2], yName: 'how far each miss is from 0', xName: 'width of the packet, getting narrower' });
          c.curve(trace((q) => 2 ** (-q / 2), -8, 8, 200), INK.one, 2.4);
          c.curve(trace((q) => 2 ** (q / 2) / 2, -8, 8, 200), INK.two, 2.4);
          c.curve(trace((q) => overlap(a, p, 2 ** (-q / 2)), -8, 8, 200), INK.out, 1.8, [5, 4]);
          c.upright(k, INK.exact);
          c.dot(k, s, INK.one, 5);
          c.dot(k, t, INK.two, 5);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>position</Key>
          <Key colour={INK.two}>momentum</Key>
          <Key colour={INK.crowd}>the wave inside</Key>
          <Key colour={INK.out} dashed>share seen by one fixed packet</Key>
        </Legend>
        <LabeledSlider label="Squeeze the packet" value={k} min={-8} max={8} step={0.25} onValueChange={setK} displayValue={`width ${fmt(s, 3)}`} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Position a" value={a} min={-6} max={6} step={0.1} onValueChange={setA} displayValue={fmt(a, 1)} />
          <LabeledSlider label="Momentum p" value={p} min={-12} max={12} step={0.1} onValueChange={setP} displayValue={fmt(p, 1)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(s, 3)} label="miss for position: length of (X − a)ψ" />
          <DemoStat value={fmt(t, 3)} label="miss for momentum: length of (P − p)ψ" />
          <DemoStat value={fmt(s * t, 2)} label="product: never below 0.5" />
        </div>
        <Callout>
          {s < 0.2
            ? <>ψ is very nearly an eigenvector of position: Xψ misses aψ by only {fmt(s, 3)}. Yet no function reaches a miss of 0. The packets still have length 1 while every fixed function sees less and less of them: they fade out weakly and leave no limit behind.</>
            : s > 2.5
              ? <>Now ψ is nearly an eigenvector of momentum, with a miss of {fmt(t, 3)}. The limit would be a wave of equal height for ever, and such a wave has infinite length, so it is not in the space.</>
              : <>Neither miss is 0. Squeeze the packet to bring the first close to 0, or spread it out to bring down the second. Position and momentum each have the whole line as spectrum and not a single eigenvector.</>}
        </Callout>
        <DemoNote>ψ is a bell-shaped packet of length 1, in units where ħ = 1, worked out exactly. Bell shapes give the smallest possible product, 1 ⁄ 2.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
