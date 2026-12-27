'use client';

import { useMemo, useRef, useState } from 'react';
import { freeMotion } from '@/lib/diff-equations/shake';
import { ActionButton, Callout, chart, clamp, dashpot, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, ground, INK, KeepPair, Key, label, layout, Legend, Pair, Panel, PlayButtons, polyline, Row, SMALL, spring, Stage, Stats, trace, useRunning, useSimLoop, type Axes } from '../shared/kit';

/** Either a pair re ± i·im, or two real roots. */
type Roots = { re: number; im: number } | { one: number; two: number };
const SPAN = 12;
const AXES: Axes = { x: [-5, 1], y: [-5, 5], xTicks: [-4, -2, 0], yTicks: [-4, -2, 0, 2, 4], xName: 'how fast it fades', yName: 'how fast it swings', left: 28, bottom: 36 };
const PRESETS: { name: string; r: Roots }[] = [
  { name: 'A plucked string', r: { re: -0.12, im: 4.5 } },
  { name: 'A car', r: { re: -1.2, im: 2.6 } },
  { name: 'A good door closer', r: { re: -1.6, im: 0 } },
  { name: 'Through honey', r: { one: -0.35, two: -4.5 } },
];
/** Drag the two roots of s² + 2as + b; the mass on the spring does the rest. */
export function SpringMassDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [roots, setRoots] = useState<Roots>({ re: -0.3, im: 3 });
  const [t, setT] = useState(2.2);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setT((v) => (v > SPAN + 1.2 ? 0 : v + dt)), running, box);
  const real = 'one' in roots || roots.im === 0;
  const [p, q] = 'one' in roots ? [[roots.one, 0], [roots.two, 0]] : [[roots.re, roots.im], [roots.re, -roots.im]];
  const a = -(p[0] + q[0]) / 2;
  const b = 'one' in roots ? roots.one * roots.two : roots.re ** 2 + roots.im ** 2;
  const y = useMemo(() => (s: number) => freeMotion(a, b, 1, 0, s)[0], [a, b]);
  const grows = Math.max(p[0], q[0]) > 1e-9;
  const flat = Math.abs(Math.max(p[0], q[0])) < 1e-9;
  const double = real && Math.abs(p[0] - q[0]) < 0.02;
  const now = clamp(y(Math.min(t, SPAN)), -1.6, 1.6);
  const drag = (which: 0 | 1, x: number, v: number) => {
    const re = clamp(x, -5, 0.6);
    if (Math.abs(v) > 0.18) return setRoots({ re, im: clamp(Math.abs(v), 0, 5) });
    // On the real line the two roots move apart from each other.
    const other = 'one' in roots ? (which ? roots.one : roots.two) : roots.im === 0 ? roots.re : re;
    setRoots(which ? { one: other, two: re } : { one: re, two: other });
  };
  const nudge = (which: 0 | 1, dx: number, dy: number) => {
    const at = which ? q : p;
    if (dy && real) return setRoots({ re: -a, im: 0.25 });
    drag(which, at[0] + 0.1 * dx, at[1] + 0.2 * dy);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Drag either root">
            <Stage
              label="The complex plane with the two roots that decide the motion"
              height={(w) => clamp(w * 0.9, 300, 390)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, AXES);
                c.inside(() => {
                  ctx.fillStyle = INK.warnSoft;
                  ctx.fillRect(c.X(0), c.top, c.right - c.X(0), c.bottom - c.top);
                });
                c.level(0, INK.axis, []);
                c.upright(0, INK.warn, [], 1.6);
                label(ctx, 'grows', c.X(0.5), c.top + 12, INK.warn, 'center', SMALL);
              }}
              overlay={(w, h) => {
                const l = layout(w, h, AXES);
                return [p, q].map((r, i) => <Grip key={i} x={l.X(r[0])} y={l.Y(r[1])} colour={INK.start} name={i ? 'Second root' : 'First root'} value={`${fmt(r[0], 2)} ${r[1] < 0 ? '−' : '+'} ${fmt(Math.abs(r[1]), 2)} i`} onMove={(x, v) => drag(i as 0 | 1, l.atX(x), l.atY(v))} onNudge={(x, v) => nudge(i as 0 | 1, x, v)} />);
              }}
            />
          </Panel>
          <Panel title="A mass on a spring, let go from the side">
            <Stage
              label="A mass between a spring and a damper"
              height={() => 110}
              draw={(ctx, w, h) => {
                const mid = h / 2 + 4;
                const x = w / 2 + 20 + now * Math.min(90, w * 0.2);
                ground(ctx, 10, w - 10, h - 14);
                spring(ctx, 14, mid - 12, x - 22, mid - 12, b < 0 ? INK.warn : INK.wall, 9, 6);
                dashpot(ctx, 14, mid + 14, x - 22, mid + 14, a < 0 ? INK.warn : INK.wall, 6);
                ctx.fillStyle = INK.path;
                ctx.fillRect(x - 22, mid - 26, 44, 52);
                polyline(ctx, [[w / 2 + 20, 8], [w / 2 + 20, h - 16]], 'rgba(248, 250, 252, 0.35)', 1, [4, 4]);
              }}
            />
            <Stage
              label="Position of the mass through time"
              height={(w) => clamp(w * 0.9, 300, 390) - 110}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, SPAN], y: [-1.3, 1.3], xTicks: [0, 3, 6, 9, 12], yTicks: [-1, 0, 1], xName: 'seconds', yName: 'position', left: 28, bottom: 34 });
                c.level(0, INK.axis, []);
                if (!real && a >= 0) for (const s of [-1, 1]) c.curve(trace((v) => (s * Math.sqrt(b) * Math.exp(-a * v)) / Math.max(0.01, p[1]), 0, SPAN, 200), 'rgba(248, 250, 252, 0.55)', 1.3, [5, 5]);
                c.curve(trace(y, 0, SPAN, 600), 'rgba(34, 211, 238, 0.4)', 2);
                c.curve(trace(y, 0, Math.min(t, SPAN), 600), INK.path, 2.8);
                if (t <= SPAN) c.dot(t, y(t), INK.path, 5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dot>the two roots</Key>
          <Key colour={INK.path}>the motion</Key>
          {!real && <Key colour={INK.exact} dashed>how it fades</Key>}
        </Legend>
        <Row>{PRESETS.map((r) => <ActionButton key={r.name} onClick={() => { setRoots(r.r); setT(0); }}>{r.name}</ActionButton>)}</Row>
        <KeepPair name="pair of roots" x={[-6, 6]} y={[-6, 16]} value={'one' in roots ? [roots.one, roots.two] : [roots.re, 10 + roots.im]} onRestore={([u, v]) => setRoots(v >= 10 ? { re: u, im: v - 10 } : { one: u, two: v })} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { setT(0); setRunning(true); }}>Let go again</ActionButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={`${fmt(2 * a, 2)} N·s/m`} label="damper, for 1 kg" />
          <DemoStat value={`${fmt(b, 2)} N/m`} label="spring, for 1 kg" />
          <DemoStat value={real ? 'none' : `${fmt((2 * Math.PI) / Math.abs(p[1]), 2)} s`} label="time for one swing" />
          <DemoStat value={flat ? 'never' : grows ? 'it grows' : `${fmt(Math.LN2 / -Math.max(p[0], q[0]), 2)} s`} label="to halve, in the long run" />
        </Stats>
        <Callout>
          {grows
            ? `A root has crossed the red line, so the motion grows. ${b < 0 ? 'Here the spring pushes away from the middle, like gravity on a broom that stands on its end.' : 'Here the damper feeds energy in, as wind can do to a wire.'}`
            : flat
              ? real ? 'One root is 0: there is a whole line of places where the mass can rest.' : 'Both roots sit on the line, and there is no damping at all. The swing keeps its size for ever.'
              : double
                ? 'The two roots have met on the axis. This is critical damping. For this strength of spring, no other damper brings the mass back faster in the long run, and it does not overshoot when let go from rest.'
                : real
                  ? `Two real roots, no swing. The nearer one, ${fmt(Math.max(p[0], q[0]), 2)}, decides how slowly it creeps home. A weaker damper would be quicker.`
                  : `The height of the roots, ${fmt(Math.abs(p[1]), 2)}, sets the pace of the swing. Their distance from the red line, ${fmt(a, 2)}, sets how fast it fades. Bring the two together on the axis.`}
        </Callout>
        <DemoNote>x″ + 2a x′ + b x = 0 for a mass of 1 kg, solved by formula. Both roots of s² + 2as + b = 0 are either real or mirror images, because a and b are real numbers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
