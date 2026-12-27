'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { totient } from '@/lib/galois/periods';
import { gcd } from '@/lib/group-theory/perm';
import { bead, Callout, disc, fade, Grip, INK, Key, label, LabeledSlider, Legend, line, makeView, polyline, ring, ROOTS, Row, Rows, Stage, useSimLoop, type P2 } from '../shared/kit';

const isTwo = (v: number) => Number.isInteger(Math.log2(v));
/** The angle is 360°·a/N in lowest terms and its n-th part 360°·a′/M. The step from the N-th to the M-th roots of one has this degree. */
export function stepFor(deg: number, n: number): { N: number; M: number; step: number } {
  const g = gcd(deg, 360);
  const [a, N] = [deg / g, 360 / g];
  const M = (n / gcd(a, n)) * N;
  return { N, M, step: totient(M) / totient(N) };
}
const TURN = 2 * Math.PI;
export function CutTheAngle() {
  const [n, setN] = useState(3);
  // The angle is followed without a jump, so it can pass 360°.
  const [deg, setDeg] = useState(420);
  const [goal, setGoal] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const live = useRef(420);
  const put = (v: number) => { live.current = v; setDeg(v); };
  useSimLoop((dt) => {
    if (goal === null) return;
    const next = live.current + Math.sign(goal - live.current) * 130 * dt;
    if ((goal - next) * Math.sign(goal - live.current) <= 0) { put(goal); setGoal(null); } else put(next);
  }, goal !== null, box);
  const around = Math.floor(deg / 360);
  const plain = Math.round(deg - 360 * around);
  const shown = plain === 360 ? 0 : plain;
  const laps = ((around % n) + n) % n;
  const s = shown ? stepFor(shown, n) : null;
  const once = (way: number) => {
    const to = live.current + 360 * way;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) put(to); else setGoal(to);
  };
  const drag = (x: number, y: number) => {
    setGoal(null);
    if (Math.hypot(x, y) < 0.15) return;
    const now = (Math.atan2(y, x) * 180) / Math.PI;
    let step = (now - live.current) % 360;
    if (step > 180) step -= 360;
    if (step < -180) step += 360;
    put(Math.round(live.current + step));
  };
  const word = ['', '', 'halves', 'thirds', 'quarters', 'fifths', 'sixths', 'sevenths', 'eighths'][n];
  const at = (k: number) => ((deg / n + (360 * k) / n) * Math.PI) / 180;
  const free = isTwo(n);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage height={(w) => Math.min(500, w)} label={`An angle of ${shown} degrees and the ${n} angles that give it when taken ${n} times`} draw={(ctx, w, h) => {
          const v = makeView(w, h, 1.3);
          const P = (a: number, r = 1): P2 => [v.X(r * Math.cos(a)), v.Y(r * Math.sin(a))];
          ring(ctx, v.X(0), v.Y(0), v.unit, fade('#94a3b8', 0.6), 1.6);
          line(ctx, v.X(0), v.Y(0), ...P(0), INK.axis, 2);
          const t = (deg * Math.PI) / 180;
          const base = (((deg % 360) + 360) % 360) * (Math.PI / 180);
          // The path of the angle, as a spiral that shows how often it has gone round.
          const turns = Math.min(3, Math.abs(deg) / 360);
          polyline(ctx, Array.from({ length: 161 }, (_, i): P2 => { const u = (i / 160) * turns; return P(Math.sign(deg) * u * TURN + (Math.sign(deg) >= 0 ? base - turns * TURN : base + turns * TURN), 0.16 + 0.07 * u); }), INK.one, 2.4);
          line(ctx, v.X(0), v.Y(0), ...P(t), INK.one, 3);
          polyline(ctx, Array.from({ length: n + 1 }, (_, k) => P(at(k), 0.82)), fade(INK.exact, 0.4), 1.4);
          for (let k = 0; k < n; k++) { line(ctx, v.X(0), v.Y(0), ...P(at(k), 0.82), fade(ROOTS[k], 0.7), k === 0 ? 3 : 1.6); bead(ctx, ...P(at(k), 0.82), k, { r: 11 }); }
          // Where the parts stood at the start of the count.
          for (let k = 0; k < n; k++) ring(ctx, ...P((base + TURN * k) / n, 0.82), 16, fade(ROOTS[k], 0.9), 2);
          disc(ctx, ...P(t), 9, INK.one);
          label(ctx, `${shown}°`, ...P(t, 1.15), INK.one, 'center');
        }} overlay={(w, h) => { const v = makeView(w, h, 1.3); const t = (deg * Math.PI) / 180; return <Grip clear x={v.X(Math.cos(t))} y={v.Y(Math.sin(t))} colour={INK.one} name="Angle" value={`${shown} degrees, after ${around} rounds`} onMove={(x, y) => drag(v.x(x), v.y(y))} onNudge={(dx, dy) => { setGoal(null); put(live.current + dx + 5 * dy); }} />; }} />
      </div>
      <Legend>
        <Key colour={INK.one}>the angle that is given</Key>
        <Key dot colour={ROOTS[0]}>angles that make it when taken {n} times</Key>
        <Key colour={ROOTS[0]}>rings: where each of them stands before the angle has gone round</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Parts" value={n} min={2} max={8} onValueChange={setN} />
        <LabeledSlider label="Given angle" value={shown} displayValue={`${shown}°`} min={0} max={359} onValueChange={(v) => { setGoal(null); put(360 * around + v); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={goal !== null} onClick={() => once(1)}>Once round the circle</ActionButton>
          <ActionButton disabled={goal !== null} onClick={() => once(-1)}>Once round backwards</ActionButton>
          <ActionButton onClick={() => { setGoal(null); put(shown); }}>Start counting again</ActionButton>
        </div>
        <Callout>
          {goal !== null ? <><strong>On its way round.</strong> Watch the letters.</> : laps === 0 ? <><strong>All {n} {word} are in their rings.</strong> The given angle has gone round {around === 0 ? 'no times' : `${around} times`}. Take it round once more.</> : <><strong>The angle is the same as before, and its {word} are not.</strong> Each has moved {laps === 1 ? 'one place' : `${laps} places`} on. After {n} rounds they are home.</>}
        </Callout>
        <Rows>
          <Row name="For every angle at once" tone={free ? 'good' : 'bad'}>{free ? <>ruler and compasses can do it: {n} is a power of 2, so halve and halve again</> : <>no way with ruler and compasses. Each crossing of circles offers two choices, so going round can only make rings of 2, 4, 8, … steps. Here the ring has {n}</>}</Row>
          <Row name={`For ${shown}° alone`} tone={!s || isTwo(s.step) ? 'good' : 'bad'}>{!s ? 'nothing to cut' : isTwo(s.step) ? <>it can be done. {shown}° is a multiple of 360°/{s.N}, its part one of 360°/{s.M}, and the step between them has degree {s.step}</> : <>it cannot be done. {shown}° is a multiple of 360°/{s.N}, its part one of 360°/{s.M}, and the step between them has degree {s.step}, which is no power of 2</>}</Row>
        </Rows>
        <DemoNote>A single angle can be luckier than the general one: 90° can be cut into three, as 30° is easy to draw. Whole degrees only, so that the answer for one angle is exact.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
