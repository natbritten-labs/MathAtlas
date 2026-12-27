'use client';

import { useMemo, useRef, useState } from 'react';
import { kapitzaHertz, pivotHolds, pivotStep, type Pivot } from '@/lib/diff-equations/balance';
import { ActionButton, BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, Grip, INK, Key, label, LabeledSlider, layout, Legend, line, Pair, Panel, paste, picture, PlayButtons, Stage, Stats, ToggleButton, trace, useRunning, useSimLoop, type Axes } from '../shared/kit';

const [NX, NY] = [72, 48];
const [FAST, HIGH] = [40, 10];
const LOSS = 0.8;
const MAP: Axes = { x: [0, FAST], y: [0, HIGH], xTicks: [0, 10, 20, 30, 40], yTicks: [0, 2, 4, 6, 8, 10], xName: 'shakes per second', yName: 'height of the shaking, cm up and down', left: 30, bottom: 36 };
/** A pendulum that stands on its head because its pivot shakes. */
export function KapitzaDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [l, setL] = useState(20);
  const [a, setA] = useState(2);
  const [hertz, setHertz] = useState(24);
  const [slow, setSlow] = useState(false);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const state = useRef({ th: 0.5, w: 0, t: 0, trail: [] as [number, number][] });
  const p: Pivot = { l: l / 100, a: a / 100, hertz, loss: LOSS };
  const { holds } = pivotHolds(p);
  const needed = kapitzaHertz(p.l, p.a);
  // The slowest shaking on the map that holds at this height.
  const from = useMemo(() => {
    for (let f = 0.5; f <= FAST; f += 0.5) if (pivotHolds({ l: l / 100, a: a / 100, hertz: f, loss: LOSS }).holds) return f;
    return null;
  }, [l, a]);
  const map = useMemo(() => picture(NX, NY, (d) => {
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const ok = pivotHolds({ l: l / 100, a: (HIGH * (1 - (j + 0.5) / NY)) / 100, hertz: (FAST * (i + 0.5)) / NX, loss: LOSS }).holds;
        const o = 4 * (j * NX + i);
        [d[o], d[o + 1], d[o + 2], d[o + 3]] = ok ? [22, 101, 62, 255] : [58, 24, 40, 255];
      }
  }), [l]);
  useSimLoop((dt) => {
    const s = state.current;
    const time = Math.min(dt, 0.05) * (slow ? 0.06 : 1);
    const n = Math.max(2, Math.ceil(time * Math.max(400, hertz * 60)));
    for (let i = 0; i < n; i++) {
      [s.th, s.w] = pivotStep(p, s.th, s.w, s.t, time / n);
      s.t += time / n;
      if (i % Math.max(1, Math.floor(n / 6)) === 0) s.trail.push([s.th, p.a * Math.cos(2 * Math.PI * hertz * s.t)]);
    }
    s.trail = s.trail.slice(slow ? -200 : -90);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const lean = ((((state.current.th + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  const upright = Math.abs(lean) < 0.6;
  const stand = (th: number) => {
    state.current = { th, w: 0, t: state.current.t, trail: [] };
    tick((v) => v + 1);
  };
  const set = (x: number, y: number) => {
    setHertz(Math.round(clamp(x, 0, FAST) * 2) / 2);
    setA(Math.round(clamp(y, 0, HIGH) * 10) / 10);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The pendulum and its shaking pivot">
            <Stage
              label={`A pendulum leaning ${fmt((lean * 180) / Math.PI, 0)} degrees from upright`}
              height={(w) => clamp(w * 0.85, 280, 360)}
              draw={(ctx, w, h) => {
                const s = state.current;
                const R = Math.min(h * 0.38, w * 0.4);
                const u = R / p.l;
                const [cx, cy] = [w / 2, h * 0.52];
                line(ctx, cx, cy - p.a * u, cx, cy + p.a * u, 'rgba(148, 163, 184, 0.5)', 9);
                s.trail.forEach(([th, up], i) => disc(ctx, cx + R * Math.sin(th), cy - up * u - R * Math.cos(th), 3.2, `rgba(34, 211, 238, ${(0.42 * i) / s.trail.length})`));
                const y = cy - p.a * u * Math.cos(2 * Math.PI * hertz * s.t);
                line(ctx, cx - 16, y, cx + 16, y, INK.wall, 7);
                line(ctx, cx, y, cx + R * Math.sin(s.th), y - R * Math.cos(s.th), INK.exact, 3);
                disc(ctx, cx + R * Math.sin(s.th), y - R * Math.cos(s.th), 11, INK.path);
                label(ctx, upright ? 'upright' : 'down', 12, 16, upright ? INK.good : INK.dim, 'left', BOLD);
              }}
            />
          </Panel>
          <Panel title="Where standing on its head is stable">
            <Stage
              label="Map of shaking speed and height; green where the upright position holds"
              height={(w) => clamp(w * 0.85, 280, 360)}
              draw={(ctx, w, h) => {
                const f = layout(w, h, MAP);
                paste(ctx, map, f.left, f.top, f.right - f.left, f.bottom - f.top);
                const c = chart(ctx, w, h, MAP);
                c.curve(trace((x) => (100 * Math.sqrt(2 * 9.81 * p.l)) / (2 * Math.PI * x), 0.5, FAST, 200), INK.exact, 1.8, [6, 5]);
              }}
              overlay={(w, h) => {
                const f = layout(w, h, MAP);
                return <Grip x={f.X(hertz)} y={f.Y(a)} colour={INK.start} name="Shaking" value={`${hertz} per second, ${fmt(a, 1)} centimetres`} onMove={(x, y) => set(f.atX(x), f.atY(y))} onNudge={(x, y) => set(hertz + 0.5 * x, a + 0.2 * y)} />;
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#16a34a" dot>upright holds</Key>
          <Key colour="#7f3149" dot>upright gives way</Key>
          <Key colour={INK.exact} dashed>Kapitza’s condition</Key>
          <Key colour={INK.start} dot>your setting</Key>
        </Legend>
        <LabeledSlider label="Shakes per second" value={hertz} min={0} max={FAST} step={0.5} displayValue={fmt(hertz, 1)} onValueChange={setHertz} />
        <LabeledSlider label="Height of the shaking" value={a} min={0} max={HIGH} step={0.1} displayValue={`${fmt(a, 1)} cm`} onValueChange={setA} />
        <LabeledSlider label="Length of the pendulum" value={l} min={10} max={40} step={1} displayValue={`${l} cm`} onValueChange={(v) => { setL(v); stand(0.5); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => stand(0.5)}>Stand it up, leaning</ActionButton>
          <ToggleButton pressed={slow} onPressedChange={setSlow} aria-label="Slow motion">Slow motion</ToggleButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={a > 0 ? `${fmt(needed, 1)} per s` : '—'} label="shakes needed, by Kapitza’s condition" />
          <DemoStat value={holds ? 'holds' : 'gives way'} label="upright, for small leans" />
        </Stats>
        <Callout>
          {holds
            ? `At this setting the upright position is stable. Nobody watches the pendulum and nobody corrects it: the shaking is the same whatever it does. ${upright ? 'It has righted itself, or is on the way.' : 'It is hanging down just now, which is stable as well. Stand it up.'}`
            : from !== null && hertz > from
              ? 'Too much of a good thing. At this height slower shaking would hold, but this one throws the pendulum over in step with it. The green region has an upper edge too.'
              : `Too slow or too small. The upright pendulum falls${upright ? ', though it may take a moment to leave' : ''}. ${from !== null ? `At this height it takes about ${fmt(from, 0)} shakes a second.` : `At this height no speed on the map is enough.`}`}
        </Callout>
        <DemoNote>θ″ = (g − aω² cos ωt) sin θ / l − {LOSS} θ′. The map is worked out from the equation for small leans: over one shake both multipliers must be smaller than 1. At normal speed a screen shows too few pictures to catch every shake, hence the blur.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
