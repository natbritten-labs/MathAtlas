'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { plain } from '@/lib/galois/exact';
import { drawSeventeen, type Mark } from '@/lib/galois/seventeen';
import { Callout, clamp, disc, fade, fmt, INK, Key, LabeledSlider, Legend, makeView, PlayButtons, polyline, Row, Rows, Stage, tags, useGlide, useRunning, useSimLoop, type P2 } from '../shared/kit';

const ROOTS_SO_FAR = ['none', 'one', 'two', 'three', 'four'];
export function DrawSeventeen() {
  const { acts, third } = useMemo(() => drawSeventeen(), []);
  const [t, setT] = useState(acts.length);
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const live = useRef(acts.length);
  const set = (v: number) => { live.current = v; setT(v); };
  useSimLoop((dt) => { let v = live.current + dt / 3.2; if (v > acts.length + 1) v = 0; live.current = v; setT(v); }, running, box);
  const now = clamp(Math.ceil(t) - 1, 0, acts.length - 1);
  const part = clamp((t - now) * 1.6, 0, 1);
  const close = useGlide(now >= 3 && now <= 5 && t < acts.length ? 1 : 0, 4);
  const act = acts[now];
  const square = acts.slice(0, now + 1).reduce((s, a) => Math.max(s, a.roots ?? 0), 0);
  const paint = (ctx: CanvasRenderingContext2D, v: ReturnType<typeof makeView>, m: Mark, fresh: boolean, s: number, tag: ReturnType<typeof tags>, side: boolean) => {
    const base = side ? INK.good : fresh ? INK.two : INK.one;
    const dim = 'faint' in m && m.faint;
    const colour = fade(base, dim ? (fresh ? 0.75 : 0.25) : fresh ? 1 : 0.7);
    const width = dim ? 1.3 : fresh ? 2.6 : 1.9;
    if (m.kind === 'line') polyline(ctx, [[v.X(m.a[0]), v.Y(m.a[1])], [v.X(m.a[0] + (m.b[0] - m.a[0]) * s), v.Y(m.a[1] + (m.b[1] - m.a[1]) * s)]], colour, width);
    else if (m.kind === 'circle' || m.kind === 'arc') { const [a, b] = m.kind === 'arc' ? [m.from, m.to] : [0, 2 * Math.PI]; polyline(ctx, Array.from({ length: 97 }, (_, i): P2 => { const u = a + ((b - a) * s * i) / 96; return [v.X(m.o[0] + m.r * Math.cos(u)), v.Y(m.o[1] + m.r * Math.sin(u))]; }), colour, width); }
    else if (s > 0.5) { const [x, y] = [v.X(m.at[0]), v.Y(m.at[1])]; if (x < -20 || y < -20 || x > v.w + 20 || y > v.h + 20) return; disc(ctx, x, y, fresh ? 5 : 3.8, fresh ? INK.two : INK.exact); if (m.name) tag(plain(m.name), x + 9, y - 11, fresh ? INK.two : INK.exact); }
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage height={(w) => Math.min(580, w)} label={`Drawing a 17-gon, step ${now + 1} of ${acts.length}`} draw={(ctx, w, h) => {
          const v = makeView(w, h, 1.3 - 0.72 * close, 0.22 * close, 0.12 * close);
          const tag = tags(ctx, w);
          for (let i = now; i >= 0; i--) for (const m of acts[i].marks) paint(ctx, v, m, i === now && t < acts.length, i === now ? part : 1, tag, i === acts.length - 1 && m.kind === 'line');
        }} />
      </div>
      <Legend>
        <Key colour={INK.two}>this step</Key>
        <Key colour={INK.one}>drawn before</Key>
        <Key colour={INK.good}>the sides of the polygon</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Step" value={now + 1} displayValue={`${now + 1} of ${acts.length}`} min={1} max={acts.length} onValueChange={(v) => { setRunning(false); set(v); }} />
        <PlayButtons running={running} onToggle={() => { if (!running && live.current >= acts.length) set(0); setRunning(!running); }} />
        <Callout><strong>Step {now + 1}.</strong> {act.say}</Callout>
        <Rows>
          <Row name="Square roots inside">{ROOTS_SO_FAR[square]} so far. Four are needed, since 16 = 2 · 2 · 2 · 2</Row>
          {now >= 7 ? <Row name="Where N is" tone="good">{fmt(third[0], 10)} from the middle, and cos(3 · 360°/17) = {fmt(Math.cos((6 * Math.PI) / 17), 10)}</Row> : null}
        </Rows>
        <DemoNote>This way of drawing it is due to Herbert Richmond, 1893. Gauss proved in 1796 that it can be done, and gave the square roots. Only lines through two known points and circles about known points are used.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
