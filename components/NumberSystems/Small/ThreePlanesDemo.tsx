'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { mulBy, turnOf, unitCurve, type Pt } from '@/lib/number-systems/planar';
import { BOLD, Callout, disc, fade, fillArea, INK, Key, LabeledSlider, Legend, line, makeView, PlayButtons, polyline, Row, Rows, sgn, SMALL, stamp, Stage, useSimLoop } from '../shared/kit';

const SIDES = [{ s: -1 as const, name: 'i² = −1', does: 'turns' }, { s: 0 as const, name: 'ε² = 0', does: 'slides' }, { s: 1 as const, name: 'j² = 1', does: 'squeezes' }];
const REACH = 2.6;
/** A house, so that every kind of motion shows. */
const HOUSE: Pt[] = [[0.5, -0.5], [1.4, -0.5], [1.4, 0.25], [0.95, 0.75], [0.5, 0.25]];
const num = (v: number) => sgn(String(Number(v.toFixed(2)) + 0));
export function ThreePlanesDemo() {
  const [t, setT] = useState(0.7);
  const [running, setRunning] = useState(false);
  const way = useRef(1);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => { let v = t + way.current * dt * 0.5; if (v > 1.3) { v = 1.3; way.current = -1; } if (v < -1.3) { v = -1.3; way.current = 1; } setT(v); }, running, box);
  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-px bg-white/10 sm:grid-cols-3">
        {SIDES.map(({ s, name, does }) => {
          const m = turnOf(s, t);
          const rule = { p: s, q: 0 };
          return (
            <Stage
              key={s}
              height={(w) => (w > 330 ? 250 : Math.min(290, w))}
              label={`${name}: multiplying by ${num(m[0])} and ${num(m[1])} ${does} the plane`}
              draw={(ctx, w, h) => {
                const v = makeView(w, h, REACH);
                const to = (p: Pt): [number, number] => { const q = mulBy(rule, m, p); return [v.X(q[0]), v.Y(q[1])]; };
                for (let k = -4; k <= 4; k++) { polyline(ctx, [to([k, -4]), to([k, 4])], k ? fade(INK.exact, 0.13) : fade(INK.exact, 0.35), 1); polyline(ctx, [to([-4, k]), to([4, k])], k ? fade(INK.exact, 0.13) : fade(INK.exact, 0.35), 1); }
                for (const piece of unitCurve(rule, 6)) polyline(ctx, piece.map(([a, b]) => [v.X(a), v.Y(b)]), INK.good, 2.4);
                if (s === 1) for (const d of [1, -1]) line(ctx, v.X(-5), v.Y(-5 * d), v.X(5), v.Y(5 * d), INK.bad, 1.6, [6, 5]);
                if (s === 0) line(ctx, v.X(0), 0, v.X(0), h, INK.bad, 1.6, [6, 5]);
                fillArea(ctx, HOUSE.map(([a, b]) => [v.X(a), v.Y(b)]), fade(INK.two, 0.2), fade(INK.two, 0.7), 1.2);
                fillArea(ctx, HOUSE.map(to), fade(INK.out, 0.45), INK.out, 2);
                disc(ctx, ...to([1, 0]), 6, INK.one);
                ctx.fillStyle = fade(INK.background, 0.75);
                ctx.fillRect(4, 4, 70, 22);
                stamp(ctx, name, 10, 15.5, INK.exact, BOLD, 'left');
                ctx.fillStyle = fade(INK.background, 0.75);
                ctx.fillRect(w - 66, h - 24, 62, 20);
                stamp(ctx, does, w - 10, h - 13.5, INK.out, SMALL, 'right');
              }}
            />
          );
        })}
      </div>
      <Legend>
        <Key colour={INK.one}>1, moved by the number of size 1</Key>
        <Key colour={INK.good}>all numbers of size 1</Key>
        <Key colour={INK.two}>a house</Key>
        <Key colour={INK.out}>the same house afterwards</Key>
        <Key colour={INK.bad}>numbers that you cannot divide by</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="How far" value={Math.round(t * 100)} min={-130} max={130} displayValue={num(t)} onValueChange={(v) => { setRunning(false); setT(v / 100); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { setRunning(false); setT(0); }} resetLabel="Back to 0" />
        <Rows>
          {SIDES.map(({ s, name, does }) => { const m = turnOf(s, t); return <Row key={s} name={name}>multiplying by {num(m[0])} {m[1] < 0 ? '−' : '+'} {num(Math.abs(m[1]))}{s < 0 ? 'i' : s ? 'j' : 'ε'} {does} the plane</Row>; })}
        </Rows>
        <Callout tone="emerald">One idea, three worlds. Each house keeps its area, and each green curve is carried along itself. {Math.abs(t) < 0.005 ? 'At 0 nothing has moved yet.' : 'The first motion is an ordinary turn. The second is what a change of speed does to space and time for Newton, and the third is what it does for Einstein.'}</Callout>
        <DemoNote>For the same t, the number is cos t + i sin t in the first plane, 1 + tε in the second, and cosh t + j sinh t in the third. Up is the direction of i, ε or j.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
