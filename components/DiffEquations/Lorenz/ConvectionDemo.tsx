'use client';

import { useRef, useState } from 'react';
import { fluid, lorenzStep, R_HOPF, R_LOOP, rolls, WAVE, type V3 } from '@/lib/diff-equations/lorenz';
import { lottery } from '@/lib/diff-equations/solve';
import { ActionButton, Callout, chart, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, paste, picture, pieces, PlayButtons, polyline, Row, SMALL, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const H = 0.004;
/** One pair of rolls, in units of the depth. */
const WIDE = 2 / WAVE;
/** Lorenz counts time in units in which a depth H of fluid passes warmth on at the rate π²(1 + a²). */
const CLOCK = Math.PI ** 2 * (1 + WAVE * WAVE);
const DUST = 150;
interface Air {
  s: V3;
  trail: number[];
  dust: Float32Array;
  turns: number;
  /** How far the rolls have turned, for the moving dashes. */
  way: number;
}
function go(a: Air, r: number) {
  const before = a.s[0];
  a.s = lorenzStep(r, a.s, H);
  if (before > 0 !== a.s[0] > 0 && Math.abs(before) > 1e-9) a.turns++;
  a.way += a.s[0] * H;
  a.trail.push(a.s[0], a.s[1], a.s[2]);
  if (a.trail.length > 3 * 6000) a.trail.splice(0, 600);
  for (let i = 0; i < DUST; i++) {
    const [x, z] = [a.dust[2 * i], a.dust[2 * i + 1]];
    const k = H / CLOCK;
    const f = fluid(r, a.s, x, z);
    const g = fluid(r, a.s, x + (k / 2) * f.u, z + (k / 2) * f.w);
    a.dust[2 * i] = (x + k * g.u + WIDE) % WIDE;
    a.dust[2 * i + 1] = Math.min(0.995, Math.max(0.005, z + k * g.w));
  }
}
const fresh = (r: number): Air => {
  const random = lottery(5);
  const a: Air = { s: [1, 2, 20], trail: [], dust: Float32Array.from({ length: 2 * DUST }, (_, i) => (i % 2 ? random() : random() * WIDE)), turns: 0, way: 0 };
  for (let i = 0; i < 5000; i++) go(a, r);
  a.turns = 0;
  return a;
};
/** Air heated from below, reduced to three numbers: how fast it turns, and how the warmth is spread. */
export function ConvectionDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [r, setR] = useState(28);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const rest = useRef(0);
  const air = useRef<Air | null>(null);
  air.current ??= fresh(28);
  const a = air.current;
  useSimLoop((dt) => {
    pieces(rest, dt * 0.75, H, () => go(a, r), 20);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const [x, , z] = a.s;
  const top = Math.max(50, 1.75 * r);
  const across = Math.max(22, r * 0.8);
  const recent = a.trail.slice(-3 * 1500);
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = 0; i < recent.length; i += 3) [lo, hi] = [Math.min(lo, recent[i]), Math.max(hi, recent[i])];
  const settled = hi - lo < 0.15;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`A layer of air, warm below and cold above. The rolls turn ${x > 0 ? 'one way' : 'the other way'} with speed ${fmt(Math.abs(x), 1)}.`}
          height={(w) => Math.min(300, Math.max(180, (w - 24) / WIDE + 48))}
          draw={(ctx, w, h) => {
            const [top0, low] = [24, h - 24];
            const tall = low - top0;
            const n = [96, 34];
            const image = picture(n[0], n[1], (d) => {
              for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
                const T = fluid(r, a.s, ((i + 0.5) / n[0]) * WIDE, 1 - (j + 0.5) / n[1]).heat;
                const s = Math.max(0, Math.min(1, T));
                d.set([Math.round(30 + 210 * s), Math.round(50 + 60 * Math.sin(Math.PI * s)), Math.round(190 - 140 * s), 235], 4 * (j * n[0] + i));
              }
            });
            paste(ctx, image, 12, top0, w - 24, tall, true);
            // The paths of the air: lines of equal sin(πax)·sin(πz), dashed and moving the way the rolls turn.
            const strong = Math.min(1, Math.abs(x) / 9);
            const half = (w - 24) / 2;
            for (const roll of [0, 1]) for (const level of [0.12, 0.4, 0.72]) {
              const around: [number, number][] = [];
              for (let k = 0; k <= 72; k++) {
                // Out from the middle of the roll until the level is met.
                const [c, s] = [Math.cos((k * Math.PI) / 36), Math.sin((k * Math.PI) / 36)];
                let [lo, hi] = [0, 0.5 / Math.max(Math.abs(c), Math.abs(s))];
                for (let n = 0; n < 14; n++) {
                  const m = (lo + hi) / 2;
                  if (Math.cos(Math.PI * m * c) * Math.cos(Math.PI * m * s) > level) lo = m;
                  else hi = m;
                }
                around.push([12 + half * (roll + 0.5 + lo * c), low - tall * (0.5 + lo * s)]);
              }
              ctx.lineDashOffset = (roll ? -1 : 1) * a.way * tall * 0.12;
              polyline(ctx, around, `rgba(255, 255, 255, ${0.12 + 0.5 * strong})`, 1.2 + 1.6 * strong, [12, 9]);
              ctx.lineDashOffset = 0;
            }
            for (let i = 0; i < DUST; i++) disc(ctx, 12 + (a.dust[2 * i] / WIDE) * (w - 24), low - a.dust[2 * i + 1] * tall, 1.7, 'rgba(255, 255, 255, 0.85)');
            line(ctx, 12, top0, w - 12, top0, '#93c5fd', 3);
            line(ctx, 12, low, w - 12, low, '#fb7185', 3);
            label(ctx, 'cold plate', 14, 12, '#93c5fd', 'left', SMALL);
            label(ctx, 'hot plate', 14, h - 10, '#fb7185', 'left', SMALL);
            label(ctx, 'white: specks carried by the air', w - 14, h - 10, INK.dim, 'right', SMALL);
          }}
        />
        <Pair>
          <Panel title="The same air as one point">
            <Stage
              label="Lorenz’s path seen from the side: speed of turning against z"
              height={(w) => Math.min(340, Math.max(270, w * 0.75))}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-across, across], y: [0, top], xTicks: [-20, -10, 0, 10, 20], yTicks: [0, 20, 40, 60].filter((v) => v <= top), xName: 'x, speed of turning', yName: 'z', left: 30, bottom: 36 });
                const p: [number, number][] = [];
                for (let i = 0; i < a.trail.length; i += 6) p.push([a.trail[i], a.trail[i + 2]]);
                c.curve(p.slice(0, -300), 'rgba(34, 211, 238, 0.38)', 1);
                c.curve(p.slice(-301), INK.path, 2.2);
                for (const q of rolls(r)) c.dot(q[0], q[2], r < R_HOPF ? INK.good : INK.warn, 5);
                c.dot(0, 0, r < 1 ? INK.good : INK.warn, 5);
                c.dot(x, z, INK.start, 6.5);
              }}
            />
          </Panel>
          <Panel title="Which way it turns, through time">
            <Stage
              label="Speed of turning through time"
              height={(w) => Math.min(340, Math.max(270, w * 0.75))}
              draw={(ctx, w, h) => {
                const span = 20;
                const c = chart(ctx, w, h, { x: [-span, 0], y: [-across, across], xTicks: [-20, -15, -10, -5, 0], yTicks: [-20, -10, 0, 10, 20], xText: (v) => (v ? String(v).replace('-', '−') : 'now'), xName: 'time', yName: 'x, speed of turning', left: 30, bottom: 36 });
                c.level(0, INK.axis, []);
                const m = a.trail.length / 3;
                const p: [number, number][] = [];
                for (let i = Math.max(0, m - span / H); i < m; i += 5) p.push([(i - m) * H, a.trail[3 * i]]);
                c.curve(p, INK.path, 2);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dot>now</Key>
          <Key colour={INK.good} dot>a steady state that holds</Key>
          <Key colour={INK.warn} dot>one that gives way</Key>
        </Legend>
        <LabeledSlider label="Heating r" value={r} min={0} max={40} step={0.1} displayValue={fmt(r, 1)} onValueChange={setR} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Row>
          <ActionButton onClick={() => setR(0.5)}>Hardly warm</ActionButton>
          <ActionButton onClick={() => setR(10)}>Steady rolls</ActionButton>
          <ActionButton onClick={() => setR(28)}>Lorenz’s choice, 28</ActionButton>
          <ActionButton onClick={() => { a.s = [a.s[0] + 1e-3, a.s[1], a.s[2]]; a.turns = 0; tick((v) => v + 1); }}>A puff of wind</ActionButton>
        </Row>
        <Stats>
          <DemoStat value={fmt(Math.abs(x), 1)} label="speed of turning now" />
          <DemoStat value={a.turns} label="times the rolls have reversed since the last puff" />
        </Stats>
        <Callout>
          {r <= 1
            ? 'So little heat simply passes through still air. Any motion dies away. The state with no motion is the only point of rest.'
            : r < R_LOOP
              ? `The still air gives way, and rolls start to turn. There are two steady states, one for each sense of turning, with speed ${fmt(Math.sqrt((8 / 3) * (r - 1)), 1)}. ${settled ? 'The air has settled in one of them.' : 'The air is on its way to one of them.'}`
              : r < R_HOPF
                ? `Both steady rolls still hold, but the way to them can be long and full of reversals. ${settled ? 'The air has found one of them by now.' : 'Watch whether the air finds one of them.'}`
                : settled
                  ? 'The steady rolls no longer hold at this heating, although the air is still close to one. Any swing around it slowly grows.'
                  : 'The steady rolls no longer hold. The air turns one way for a few swings, then the other, and the numbers of swings follow no visible pattern. There is no chance in the three equations.'}
        </Callout>
        <DemoNote>x′ = 10(y − x), y′ = x(r − z) − y, z′ = xy − (8/3)z. The picture rebuilds the air from x, y and z. Three numbers describe real air well only for r close to 1. At 28 the equations are a world of their own.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
