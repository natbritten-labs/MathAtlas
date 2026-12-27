'use client';

import { useMemo, useState } from 'react';
import { curve1 } from '@/lib/diff-equations/one';
import { CurvePad, sample } from '@/components/PartialDifferentialEquations/shared/CurvePad';
import { strokes } from '../shared/flow';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, Legend, OptionGroup, polyline, Row, Stats, ToggleButton } from '../shared/kit';

const N = 121;
const [T, TOP] = [6, 3];
const LAWS = {
  decay: { name: 'y′ = −y', words: 'fall as fast as you are high', f: (_t: number, y: number) => -y },
  tide: { name: 'y′ = cos t', words: 'a slope that depends on time alone', f: (t: number, _y: number) => Math.cos(t) },
  ramp: { name: 'y′ = y − t', words: 'only one straight line obeys it', f: (t: number, y: number) => y - t },
  limit: { name: 'y′ = y(1 − y)', words: 'growth that levels off', f: (_t: number, y: number) => y * (1 - y) },
} as const;
type Name = keyof typeof LAWS;
const GOOD = 0.25;

/** The reader draws a curve; its colour tells where it obeys the law and where it breaks it. */
export function DrawASolutionDemo() {
  const [name, setName] = useState<Name>('decay');
  const [curve, setCurve] = useState(() => sample((x) => 2.4 - 2.6 * x + 0.5 * Math.sin(7 * x), N));
  const [show, setShow] = useState(false);
  const { f, words } = LAWS[name];
  const dt = T / (N - 1);
  // The slope of a hand-drawn line, taken over a short stretch so that a trembling hand is forgiven.
  const wrong = useMemo(() => Float64Array.from(curve, (y, i) => {
    const [a, b] = [Math.max(0, i - 3), Math.min(N - 1, i + 3)];
    return (curve[b] - curve[a]) / ((b - a) * dt) - f(i * dt, y);
  }), [curve, f, dt]);
  const right = wrong.reduce((s, e) => s + (Math.abs(e) < GOOD ? 1 : 0), 0) / N;
  let worst = 0;
  wrong.forEach((e, i) => { if (Math.abs(e) > Math.abs(wrong[worst])) worst = i; });
  const truth = useMemo(() => curve1(f, 0, curve[0], T, 40), [f, curve]);
  const at = (t: number) => {
    const i = truth.findIndex((p) => p[0] >= t);
    return i < 0 ? Infinity : truth[i][1];
  };
  const fromStart = Math.max(...Array.from(curve, (y, i) => Math.abs(y - at(i * dt))));
  const colour = (e: number) => (Math.abs(e) < GOOD ? INK.good : Math.abs(e) < 3 * GOOD ? INK.start : INK.warn);
  const box = { x0: 0, x1: T, y0: -TOP, y1: TOP };
  return (
    <DemoFrame>
      <CurvePad
        label="Your curve, to be drawn so that its slope obeys the law everywhere"
        values={curve}
        onChange={setCurve}
        colour="rgba(0, 0, 0, 0)"
        axes={{ x: [0, T], y: [-TOP, TOP], xTicks: [0, 1, 2, 3, 4, 5, 6], yTicks: [-3, -2, -1, 0, 1, 2, 3], xName: 'time t', yName: 'y', left: 30 }}
        height={(w) => clamp(w * 0.6, 300, 430)}
        extra={(c, ctx, w) => {
          strokes(ctx, c, (t, y) => [1, f(t, y)], box, w < 500 ? 25 : 31);
          if (show) c.curve(truth, INK.exact, 2, [7, 5]);
          c.inside(() => {
            for (let i = 1; i < N; i++) polyline(ctx, [[c.X((i - 1) * dt), c.Y(curve[i - 1])], [c.X(i * dt), c.Y(curve[i])]], colour(wrong[i]), 4);
          });
          c.dot(0, curve[0], INK.start, 6);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.good}>obeys the law</Key>
          <Key colour={INK.start}>nearly</Key>
          <Key colour={INK.warn}>breaks it</Key>
          {show && <Key colour={INK.exact} dashed>the solution from your first point</Key>}
        </Legend>
        <OptionGroup aria-label="Law to obey" options={(Object.keys(LAWS) as Name[]).map((k) => ({ value: k, label: LAWS[k].name }))} value={name} onValueChange={setName} />
        <Row>
          <ToggleButton pressed={show} onPressedChange={setShow} aria-label="Show the solution">Show the solution</ToggleButton>
          <ActionButton onClick={() => setCurve(sample((x) => clamp(at(x * T), -TOP, TOP), N))}>Draw it for me</ActionButton>
          <ActionButton onClick={() => setCurve(sample(() => curve[0], N))}>Flat line from here</ActionButton>
        </Row>
        <Stats>
          <DemoStat value={`${fmt(100 * right, 0)}%`} label="of your curve obeys the law" />
          <DemoStat value={`t = ${fmt(worst * dt, 1)}`} label={`worst place: slope off by ${fmt(Math.abs(wrong[worst]), 1)}`} />
        </Stats>
        <Callout>
          {right > 0.97
            ? `Your curve obeys the law along ${right > 0.999 ? 'its whole length' : 'nearly all of its length'}, within the tolerance allowed here${fromStart < 0.4 ? ', and it stays close to the exact solution from the same start' : fromStart < Infinity ? `. Even so it ends up as much as ${fmt(fromStart, 1)} away from the exact solution: small errors of slope can add up` : ''}.`
            : right > 0.6
              ? 'Most of the curve is green. Each red stretch is a place where the curve climbs or falls at a rate the law does not allow at that height and time.'
              : `The law here says: ${words}. The small strokes show the slope it asks for at every place. Follow them from your first point, and the curve turns green.`}
        </Callout>
        <DemoNote>A solution is a whole curve, not a number. It counts as one if its slope is right at every single point. Here a slope passes if it is off by less than {GOOD}, averaged over a short stretch.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
