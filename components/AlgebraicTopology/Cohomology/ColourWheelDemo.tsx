'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Callout, disc, INK, Key, label, LabeledSlider, Legend, plural, polyline, signed, Stage } from '../shared/kit';

type P = [number, number];
interface Hole { at: P; turns: number }
const WIDE = 1.7;
const START: Hole[] = [{ at: [0.42, 0.55], turns: 1 }, { at: [0.98, 0.3], turns: -1 }, { at: [1.3, 0.68], turns: 2 }];
const ring = (x: number, y: number, a: number, b: number): P[] => Array.from({ length: 73 }, (_, i) => [x + a * Math.cos((2 * Math.PI * i) / 72), y - b * Math.sin((2 * Math.PI * i) / 72)]);
/** The colour at a place, as a part of a full turn: the angles round the holes, taken so many times, and a ripple. */
const phase = (holes: readonly Hole[], ripple: number, [x, y]: readonly number[]) => holes.reduce((s, h) => s + (h.turns * Math.atan2(h.at[1] - y, x - h.at[0])) / (2 * Math.PI), 0) + ripple * 0.32 * Math.sin(5.1 * x + 1) * Math.sin(6.3 * y);
/** A colour for every point of a sheet with holes. Along any loop the colours run through the wheel a whole number of times. */
export function ColourWheelDemo() {
  const [holes, setHoles] = useState(START);
  const [ripple, setRipple] = useState(0.4);
  const [loop, setLoop] = useState<P[]>(() => ring(0.7, 0.44, 0.5, 0.3));
  const [live, setLive] = useState(false);
  const [pick, setPick] = useState(0);
  const pen = useRef<{ hole: number; path: P[] }>({ hole: -1, path: [] });
  const closed = loop.length > 2 ? [...loop, loop[0]] : loop;
  // Follow the colour in small steps, each taken the short way round the wheel.
  let turns = 0;
  let through = false;
  for (let i = 0; i + 1 < closed.length; i++) {
    const [a, b] = [closed[i], closed[i + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.006));
    let last = phase(holes, ripple, a);
    for (let k = 1; k <= n; k++) {
      const p: P = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      if (holes.some((h) => Math.hypot(h.at[0] - p[0], h.at[1] - p[1]) < 0.045)) through = true;
      const now = phase(holes, ripple, p);
      turns += now - last - Math.round(now - last);
      last = now;
    }
  }
  const total = Math.round(turns) + 0;
  const round = holes.map((h) => {
    let s = 0;
    for (let i = 0; i + 1 < closed.length; i++) {
      const [a, b] = [0, 1].map((k) => Math.atan2(h.at[1] - closed[i + k][1], closed[i + k][0] - h.at[0]));
      let d = b - a;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      s += d;
    }
    return Math.round(s / (2 * Math.PI)) + 0;
  });
  const unit = (w: number) => w / WIDE;
  return (
    <DemoFrame>
      <Stage
        label={`A coloured sheet with ${plural(holes.length, 'hole')}. The loop runs through the wheel ${total} times. Arrow keys move the chosen hole.`}
        height={(w) => w * (0.9 / WIDE)}
        draw={(ctx, w, h) => {
          const k = unit(w);
          const c = Math.max(3, w / 190);
          for (let x = 0; x < w; x += c) for (let y = 0; y < h; y += c) {
            const v = phase(holes, ripple, [(x + c / 2) / k, (y + c / 2) / k]);
            const f = v - Math.floor(v);
            ctx.fillStyle = `hsl(${360 * f} 78% 56%)`;
            ctx.fillRect(x, y, c + 0.6, c + 0.6);
          }
          polyline(ctx, (live ? loop : closed).map(([x, y]): P => [x * k, y * k]), '#0a0a1a', 8);
          polyline(ctx, (live ? loop : closed).map(([x, y]): P => [x * k, y * k]), INK.law, 4);
          if (loop.length) disc(ctx, loop[0][0] * k, loop[0][1] * k, 7, INK.law);
          holes.forEach((o, i) => {
            disc(ctx, o.at[0] * k, o.at[1] * k, i === pick ? 21 : 18, i === pick ? INK.law : '#334155');
            disc(ctx, o.at[0] * k, o.at[1] * k, 17, INK.background);
            label(ctx, signed(o.turns, true), o.at[0] * k, o.at[1] * k, INK.law, 'center');
          });
        }}
        pointer={{
          start: (x, y, w) => {
            const k = unit(w);
            const i = holes.findIndex((o) => Math.hypot(o.at[0] * k - x, o.at[1] * k - y) < 24);
            pen.current = { hole: i, path: [[x / k, y / k]] };
            if (i >= 0) setPick(i);
            else {
              setLive(true);
              setLoop(pen.current.path);
            }
            return 0;
          },
          move: (_, x, y, w) => {
            const k = unit(w);
            const p: P = [Math.max(0.03, Math.min(WIDE - 0.03, x / k)), Math.max(0.03, Math.min(0.87, y / k))];
            const g = pen.current;
            if (g.hole >= 0) return setHoles((l) => l.map((o, i) => (i === g.hole ? { ...o, at: p } : o)));
            const last = g.path[g.path.length - 1];
            if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.012 || g.path.length > 600) return;
            g.path = [...g.path, p];
            setLoop(g.path);
          },
          end: () => {
            setLive(false);
            if (pen.current.hole < 0 && pen.current.path.length < 5) setLoop(ring(0.7, 0.44, 0.5, 0.3));
          },
        }}
        onKeyDown={(e) => {
          const d = { ArrowRight: [0.03, 0], ArrowLeft: [-0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] }[e.key];
          if (!d || !holes.length) return;
          e.preventDefault();
          setHoles(holes.map((o, i) => (i === pick ? { ...o, at: [Math.max(0.05, Math.min(WIDE - 0.05, o.at[0] + d[0])), Math.max(0.05, Math.min(0.85, o.at[1] + d[1]))] } : o)));
        }}
      />
      <DemoControls>
        {holes.length > 0 && <div><p className="mb-2 text-xs text-muted-foreground">Turns round the chosen hole</p><OptionGroup aria-label="Turns round the chosen hole" value={holes[pick].turns} onValueChange={(v) => setHoles(holes.map((o, i) => (i === pick ? { ...o, turns: v } : o)))} options={[-2, -1, 0, 1, 2].map((v) => ({ value: v, label: `${signed(v, true)}` }))} /></div>}
        <LabeledSlider label="Ripple in the colours" value={ripple} min={0} max={1} step={0.02} onValueChange={setRipple} displayValue={`${Math.round(100 * ripple)}%`} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={holes.length > 4} onClick={() => { setPick(holes.length); setHoles([...holes, { at: [0.15 + 1.4 * Math.random(), 0.15 + 0.6 * Math.random()], turns: 1 }]); }}>Another hole</ActionButton>
          <ActionButton disabled={holes.length < 2} onClick={() => { setHoles(holes.filter((_, i) => i !== pick)); setPick(0); }}>Fill the chosen hole</ActionButton>
          <ActionButton onClick={() => setLoop(ring(0.85, 0.45, 0.78, 0.4))}>Loop round everything</ActionButton>
        </div>
        <Legend><Key colour={INK.law}>your loop: draw a new one anywhere</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={through ? 'undefined' : signed(total, true)} label="times the colours run through the wheel along the loop" tone="amber" />
          <DemoStat value={holes.map((h) => signed(h.turns)).join(', ') || 'none'} label="the class in H¹: one whole number for each hole" />
        </div>
        <Callout>{through ? 'The loop runs into a hole. There is no colour there, so nothing can be read off.' : `${round.map((r, i) => (r ? `${signed(r)} × ${holes[i].turns < 0 ? `(${signed(holes[i].turns)})` : holes[i].turns}` : null)).filter(Boolean).join(' + ') || 'The loop goes round no hole'}${round.some(Boolean) ? ` = ${signed(total)}` : ', so the colours run back as far as they ran forward'}. The ripple changes the colours everywhere and this number nowhere.`}</Callout>
        <DemoNote>A map to the circle can be drawn as a colour for each point. Two such maps can be bent into each other exactly when they have the same numbers round all holes. So the classes in H¹ are the maps to the circle, up to bending. Loops run with their own direction: against the clock counts +.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
