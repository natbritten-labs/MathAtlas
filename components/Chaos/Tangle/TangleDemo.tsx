'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { crossings, inwardOf, outwardCurve, saddleGrowth } from '@/lib/chaos/tangle';
import { Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, SMALL, Stage } from '../shared/kit';

const TURN = 2 * Math.PI;
const VIEWS = [
  { name: 'Whole picture', x: Math.PI, y: 1.1, wide: 8.2 },
  { name: 'Near the second rest', x: TURN - 0.5, y: 0.55, wide: 2.6 },
  { name: 'Closer', x: TURN - 0.12, y: 0.16, wide: 0.7 },
];
/** The two curves of an unstable rest state, which meet once and can then never stop meeting. */
export function TangleDemo() {
  const [K, setK] = useState(1.4);
  const [folds, setFolds] = useState(4);
  const [back, setBack] = useState(true);
  const [view, setView] = useState(0);
  const out = useMemo(() => outwardCurve(K, folds, 0.03), [K, folds]);
  const into = useMemo(() => inwardOf(out, K), [out, K]);
  const meet = useMemo(() => crossings(out.points, into.points), [out, into]);
  const v = VIEWS[view];
  return (
    <DemoFrame>
      <Stage
        label="The curve out of an unstable rest state and the curve into it, crossing again and again"
        height={(w) => clamp(w * 0.6, 280, 520)}
        draw={(ctx, w, h) => {
          const s = w / v.wide;
          const X = (q: number) => w / 2 + (q - v.x) * s;
          const Y = (p: number) => h / 2 - (p - v.y) * s;
          line(ctx, 0, Y(0), w, Y(0), INK.axis);
          const draw = (pts: readonly (readonly [number, number])[], colour: string, width: number) => {
            ctx.strokeStyle = colour;
            ctx.lineWidth = width;
            ctx.beginPath();
            pts.forEach(([q, p]) => ctx.lineTo(clamp(X(q), -9999, 9999), clamp(Y(p), -9999, 9999)));
            ctx.stroke();
          };
          if (back) draw(into.points, INK.crowd, 1.5);
          draw(out.points, INK.one, 1.7);
          if (back) for (const [q, p] of meet) disc(ctx, X(q), Y(p), 2.4, INK.two);
          for (const q of [0, TURN]) {
            disc(ctx, X(q), Y(0), 6, INK.theory);
          }
          if (!view) {
            label(ctx, 'balanced upside down', clamp(X(0) + 10, 8, w), Y(0) + 15, INK.text, 'left', SMALL);
            label(ctx, 'the same, one turn on', Math.min(w - 8, X(TURN)), Y(0) + 15, INK.text, 'right', SMALL);
          }
          label(ctx, 'speed ↑', 8, 12, INK.dim, 'left', SMALL);
          label(ctx, 'angle →', w - 8, 12, INK.dim, 'right', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>falling away from the rest state</Key>
          <Key colour={INK.crowd}>coming to rest there</Key>
          <Key colour={INK.two} dot>both at once</Key>
        </Legend>
        <LabeledSlider label="Follow the curves for … more kicks" value={folds} min={0} max={8} onValueChange={setFolds} />
        <LabeledSlider label="Strength of the kicks" value={K} min={0.4} max={2} step={0.05} displayValue={fmt(K)} onValueChange={setK} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={back} onPressedChange={setBack}>Blue curve</ToggleButton>
          {VIEWS.map((x, i) => (
            <ActionButton key={x.name} onClick={() => setView(i)} primary={i === view}>{x.name}</ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={meet.length >= 4000 ? 'over 4,000' : meet.length.toLocaleString('en-US')} label="crossings found so far" />
          <DemoStat value={fmt(out.length, 1)} label="length of the purple curve so far" />
        </div>
        <Callout>
          {folds === 0
            ? 'Purple leaves the upside-down state, blue arrives at it one turn later. They seem to be one and the same curve, as they are without kicks. Follow them a little further.'
            : out.cut
              ? 'The curve has become too long to follow further here. It never ends.'
              : K < 0.8
                ? 'With weak kicks the curves cross at so small an angle that the eye takes them for one. Zoom in, or kick harder. They do cross, and one crossing is enough.'
                : `A crossing lies on both curves, so all its later and earlier positions do as well. That gives infinitely many crossings, crowded near the rest state, where each kick stretches by ${fmt(saddleGrowth(K), 1)}. The areas between them must stay the same, so the loops grow long as they grow thin.`}
        </Callout>
        <DemoNote>A pendulum that swings freely and is kicked at regular intervals (the kicked rotor), seen once per kick. The curves are followed point by point, with new points put in where they stretch.{out.cut ? ' Cut off at 60,000 points.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
