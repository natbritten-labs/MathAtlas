'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { pour, stroke, type Dye, type Place } from '@/lib/chaos/mixing';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, disc, fmt, INK, Key, LabeledSlider, type Layer, Legend, pasteSpecks, Stage, useSimLoop } from '../shared/kit';

const SPECKS = 9000;
const PURPLE = [232, 121, 249] as const;
const BLUE = [56, 189, 248] as const;
type Move = readonly [Place, Place];
const HEART = (x: number, y: number) => {
  const [a, b] = [x / 0.42, (y + 0.02) / 0.42];
  return (a * a + b * b - 1) ** 3 - a * a * b ** 3 < 0;
};
const inside = ([x, y]: Place): Place => {
  const r = Math.hypot(x, y);
  return r > 0.93 ? [(0.93 * x) / r, (0.93 * y) / r] : [x, y];
};
const HABIT: Move[] = ([[-0.6, -0.5], [-0.2, 0.6], [0.3, -0.6], [0.6, 0.5], [-0.5, 0.2], [0.6, -0.3]] as Place[]).reduce<Move[]>((out, p, i, all) => (i ? [...out, [all[i - 1], p]] : out), []);
/** Stir with your own strokes, then take them back one by one. */
export function TakeItBackDemo() {
  const [wander, setWander] = useState(0);
  const [mode, setMode] = useState<'still' | 'forth' | 'back'>('still');
  const [, tick] = useState(0);
  const redraw = () => tick((v) => v + 1);
  const box = useRef<HTMLDivElement>(null);
  const layer = useRef<Layer>(null);
  const rng = useRef(makeRng(3));
  const make = () => pour(SPECKS, makeRng(6), HEART);
  const dye = useRef<Dye | null>(null);
  const home = useRef<Dye | null>(null);
  const done = useRef<Move[]>([]);
  const queue = useRef<Move[]>([]);
  const rod = useRef<Place>([-0.6, -0.5]);
  const push = (m: Move, keep: boolean) => {
    stroke(dye.current!, m[0], m[1], wander * 0.001, rng.current);
    rod.current = m[1];
    if (keep) done.current.push(m);
  };
  const cut = ([a, b]: Move): Move[] => {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.06));
    const at = (i: number): Place => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
    return Array.from({ length: n }, (_, i): Move => [at(i), at(i + 1)]);
  };
  if (!dye.current) {
    dye.current = make();
    home.current = make();
    for (const m of HABIT.slice(0, 3).flatMap(cut)) push(m, true);
  }
  useSimLoop(() => {
    if (mode === 'forth') {
      const m = queue.current.shift();
      if (m) push(m, true);
      else setMode('still');
    } else {
      for (let k = 0; k < 2; k++) {
        const m = done.current.pop();
        if (m) push([m[1], m[0]], false);
      }
      if (!done.current.length) setMode('still');
    }
    redraw();
  }, mode !== 'still', box);
  const d = dye.current;
  const h0 = home.current!;
  let off = 0;
  for (let i = 0; i < SPECKS; i++) off += Math.hypot(d.x[i] - h0.x[i], d.y[i] - h0.y[i]) / SPECKS;
  const travelled = done.current.reduce((s, [a, b]) => s + Math.hypot(a[0] - b[0], a[1] - b[1]), 0);
  const at = (x: number, y: number, w: number, h: number): Place => {
    const r = Math.min(w, h) / 2 - 8;
    return inside([(x - w / 2) / r, (h / 2 - y) / r]);
  };
  const drag = (to: Place) => {
    if (Math.hypot(to[0] - rod.current[0], to[1] - rod.current[1]) < 0.012) return;
    if (travelled < 40) push([rod.current, to], true);
    redraw();
  };
  const instead = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const back = () => {
    if (!instead()) return setMode('back');
    while (done.current.length) {
      const [a, b] = done.current.pop()!;
      push([b, a], false);
    }
    redraw();
  };
  const forth = () => {
    const from = rod.current;
    const path = ([[from, HABIT[0][0]], ...HABIT] as Move[]).flatMap(cut);
    if (instead()) {
      path.forEach((m) => push(m, true));
      return redraw();
    }
    queue.current = path;
    setMode('forth');
  };
  const reset = () => {
    dye.current = make();
    done.current = [];
    queue.current = [];
    setMode('still');
    redraw();
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A dish with a heart of dye. Drag to stir, or use the arrow keys."
          height={(w) => Math.min(w, 480)}
          pointer={{
            start: (x, y, w, h) => {
              if (mode !== 'still') return null;
              rod.current = at(x, y, w, h);
              redraw();
              return {};
            },
            move: (x, y, _s, w, h) => drag(at(x, y, w, h)),
          }}
          onKeyDown={(e) => {
            const v = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
            if (!v || mode !== 'still') return;
            e.preventDefault();
            drag(inside([rod.current[0] + 0.05 * v[0], rod.current[1] + 0.05 * v[1]]));
          }}
          draw={(ctx, w, h) => {
            const r = Math.min(w, h) / 2 - 8;
            pasteSpecks(ctx, layer, w, h, (put) => {
              for (let i = 0; i < SPECKS; i++) put(w / 2 + r * d.x[i], h / 2 - r * d.y[i], d.tint[i] ? PURPLE : BLUE, d.tint[i] ? 255 : 100, d.tint[i] ? 2.2 : 1.4);
            });
            ctx.strokeStyle = INK.axis;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, r, 0, 2 * Math.PI);
            ctx.stroke();
            disc(ctx, w / 2 + r * rod.current[0], h / 2 - r * rod.current[1], 10, INK.background);
            disc(ctx, w / 2 + r * rod.current[0], h / 2 - r * rod.current[1], 8, INK.two);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one} dot>dye</Key>
          <Key colour={INK.crowd} dot>clear fluid</Key>
          <Key colour={INK.two} dot>your rod</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={back} primary disabled={mode !== 'still' || !done.current.length}>Take every stroke back</ActionButton>
          <ActionButton onClick={forth} disabled={mode !== 'still' || travelled > 32}>Stir for me</ActionButton>
          <ActionButton onClick={reset}>New dish</ActionButton>
        </div>
        <LabeledSlider label="Wandering of the dye’s molecules" value={wander} min={0} max={5} step={0.5} displayValue={wander ? fmt(wander, 1) : 'none'} onValueChange={setWander} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(travelled, 1)} label="length of your strokes, in dish radii" />
          <DemoStat value={off < 0.0005 ? 'none' : fmt(off, 3)} label="average distance of a speck from home" />
        </div>
        <Callout>
          {travelled > 32
            ? 'That is as much stirring as this dish will take. Take it back.'
            : done.current.length
              ? 'It looks like a mess, but nothing is lost. Each speck knows its way home, if you make the same strokes backwards.'
              : off < 0.002
                ? 'There is the heart. In a thick fluid that is moved slowly, every push can be undone. Stir again, and let the molecules wander a little this time.'
                : `The strokes were taken back exactly, but the heart is ${off > 0.12 ? 'gone' : 'blurred'}. The molecules had wandered on their own, and no stroke can undo that. The more finely you had stirred, the more damage a little wandering does.`}
        </Callout>
        <DemoNote>A simplified slow flow, in which the fluid follows the rod and keeps its area. {SPECKS.toLocaleString('en-US')} specks.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
