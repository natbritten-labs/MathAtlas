'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { arrow, Callout, INK, Key, label, Legend, Panel, Stage, useGlide } from '../shared/kit';

type P = [number, number];
/** Half the width of a block in the unit square, and of an interval on the line. */
const HALF = 0.14;
const WIDE = 0.13;
const wall = (v: number) => Math.max(HALF + 0.01, Math.min(1 - HALF - 0.01, v));
const apart = (a: P, b: P) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) >= 2 * HALF;
/** Moves one block towards a place as far as the other allows, sliding along its sides. */
function push(me: P, other: P, to: P): P {
  let p = me;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(to[0] - me[0]), Math.abs(to[1] - me[1])) / 0.01));
  for (let i = 1; i <= n; i++) {
    const goal: P = [wall(me[0] + ((to[0] - me[0]) * i) / n), wall(me[1] + ((to[1] - me[1]) * i) / n)];
    if (apart(goal, other)) p = goal;
    else if (apart([goal[0], p[1]], other)) p = [goal[0], p[1]];
    else if (apart([p[0], goal[1]], other)) p = [p[0], goal[1]];
  }
  return p;
}
const START: [P, P] = [[0.27, 0.5], [0.73, 0.5]];
/** In a square two blocks can walk round each other. On a line they cannot. That is why higher homotopy groups commute. */
export function SwapBlocksDemo() {
  const [at, setAt] = useState<[P, P]>(START);
  const [on, setOn] = useState<[number, number]>([0.3, 0.7]);
  const held = useRef<{ k: number; off: P }>({ k: 0, off: [0, 0] });
  const glide = useGlide(0, 3.2);
  const [show, setShow] = useState(false);
  // Half a turn about each other: both stay clear of the other all the way.
  const turn = Math.PI * (1 + glide.now);
  const r = 0.23 + 0.09 * Math.sin(Math.PI * glide.now);
  const now: [P, P] = show ? [[0.5 + r * Math.cos(turn), 0.5 + r * Math.sin(turn)], [0.5 - r * Math.cos(turn), 0.5 - r * Math.sin(turn)]] : at;
  const settle = () => {
    if (show) setAt([now[0].map(wall) as P, now[1].map(wall) as P]);
    setShow(false);
  };
  const left = now[0][0] < now[1][0];
  const over = Math.abs(now[0][0] - now[1][0]) < 2 * HALF;
  const stuck = on[1] - on[0] < 2 * WIDE + 0.004;
  const side = (w: number, h: number) => Math.min(h - 24, w - 28);
  const paint = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, k: number) => {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const q = 1 - i / n;
      ctx.fillStyle = k ? `hsl(${205 + 14 * i} 85% ${22 + 5 * i}%)` : `hsl(${350 + 9 * i} 85% ${22 + 5 * i}%)`;
      ctx.beginPath();
      ctx.roundRect(x - r * q, y - r * q, 2 * r * q, 2 * r * q, r * 0.28 * (1 + i * 0.3) * q);
      ctx.fill();
    }
    label(ctx, k ? 'g' : 'f', x, y, INK.law, 'center', '600 16px ui-sans-serif, system-ui');
  };
  return (
    <DemoFrame>
      <Panel title="Two dimensions. Drag the blocks round each other">
        <Stage
          label={`A square with two blocks, f ${left ? 'left' : 'right'} of g. Arrow keys move f; with shift they move g.`}
          height={(w) => Math.min(360, Math.max(290, w * 0.5))}
          draw={(ctx, w, h) => {
            const k = side(w, h);
            const [X, Y] = [(w - k) / 2, (h - k) / 2];
            ctx.fillStyle = '#2b2560';
            ctx.fillRect(X, Y, k, k);
            ctx.strokeStyle = INK.mute;
            ctx.strokeRect(X, Y, k, k);
            now.forEach((p, i) => paint(ctx, X + p[0] * k, Y + (1 - p[1]) * k, HALF * k, i));
          }}
          pointer={{
            start: (x, y, w, h) => {
              const k = side(w, h);
              const p: P = [(x - (w - k) / 2) / k, 1 - (y - (h - k) / 2) / k];
              const i = now.findIndex((b) => Math.max(Math.abs(b[0] - p[0]), Math.abs(b[1] - p[1])) < HALF * 1.15);
              if (i < 0) return null;
              if (show) settle();
              held.current = { k: i, off: [now[i][0] - p[0], now[i][1] - p[1]] };
              return i;
            },
            move: (_, x, y, w, h) => {
              const k = side(w, h);
              const { k: i, off } = held.current;
              const to: P = [(x - (w - k) / 2) / k + off[0], 1 - (y - (h - k) / 2) / k + off[1]];
              setAt((l) => (i === 0 ? [push(l[0], l[1], to), l[1]] : [l[0], push(l[1], l[0], to)]));
            },
          }}
          onKeyDown={(e) => {
            const d = { ArrowRight: [0.04, 0], ArrowLeft: [-0.04, 0], ArrowUp: [0, 0.04], ArrowDown: [0, -0.04] }[e.key];
            if (!d) return;
            e.preventDefault();
            const base = now;
            setShow(false);
            const i = e.shiftKey ? 1 : 0;
            const p = push(base[i], base[1 - i], [base[i][0] + d[0], base[i][1] + d[1]]);
            setAt(i ? [base[0], p] : [p, base[1]]);
          }}
        />
      </Panel>
      <Panel title="One dimension. Try the same">
        <Stage
          label="A line with two intervals that cannot pass. Arrow keys push f, with shift they push g."
          height={() => 96}
          draw={(ctx, w) => {
            const [x0, k] = [20, w - 40];
            ctx.fillStyle = '#2b2560';
            ctx.fillRect(x0, 34, k, 28);
            on.forEach((v, i) => {
              ctx.save();
              ctx.beginPath();
              ctx.rect(x0 + (v - WIDE) * k, 34, 2 * WIDE * k, 28);
              ctx.clip();
              for (let q = 0; q < 9; q++) {
                ctx.fillStyle = i ? `hsl(${205 + 14 * q} 85% ${22 + 5 * q}%)` : `hsl(${350 + 9 * q} 85% ${22 + 5 * q}%)`;
                const r = WIDE * k * (1 - q / 9);
                ctx.fillRect(x0 + v * k - r, 34, 2 * r, 28);
              }
              ctx.restore();
              label(ctx, i ? 'g' : 'f', x0 + v * k, 48, INK.law, 'center', '600 16px ui-sans-serif, system-ui');
            });
            arrow(ctx, x0, 78, x0 + k, 78, INK.mute, 1.5, 9);
            label(ctx, 'time along the loop', x0 + k / 2, 88, INK.dim, 'center');
          }}
          pointer={{
            start: (x, _, w) => {
              const v = (x - 20) / (w - 40);
              const i = on.findIndex((o) => Math.abs(o - v) < WIDE + 0.03);
              return i < 0 ? null : i;
            },
            move: (i, x, _, w) => {
              const v = (x - 20) / (w - 40);
              setOn(([a, b]) => (i === 0 ? [Math.max(WIDE, Math.min(b - 2 * WIDE, v)), b] : [a, Math.min(1 - WIDE, Math.max(a + 2 * WIDE, v))]));
            },
          }}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' ? 0.03 : e.key === 'ArrowLeft' ? -0.03 : 0;
            if (!d) return;
            e.preventDefault();
            const other = e.shiftKey;
            setOn(([a, b]) => (other ? [a, Math.min(1 - WIDE, Math.max(a + 2 * WIDE, b + d))] : [Math.max(WIDE, Math.min(b - 2 * WIDE, a + d)), b]));
          }}
        />
      </Panel>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={glide.moving} onClick={() => { setAt(START); setShow(true); glide.set(0); glide.go(1); }}>Show me</ActionButton>
          <ActionButton disabled={glide.moving} onClick={() => { setShow(false); setAt(START); setOn([0.3, 0.7]); }}>Back to the start</ActionButton>
        </div>
        <Legend><Key colour={INK.space}>inside this block the map f</Key><Key colour={INK.hollow}>inside this one the map g</Key><Key colour="#2b2560">everywhere else: the base point</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={over ? 'neither first' : left ? 'f, then g' : 'g, then f'} label={over ? 'in the square: one block is above the other' : 'the sum in the square, read along the bottom edge'} tone="amber" />
          <DemoStat value="f, then g" label={stuck ? 'on the line: they touch, and there is no way past' : 'on the line, whatever you do'} />
        </div>
        <Callout>{over ? 'Half way. The blocks lie above one another, so neither comes first, and this too is a map from the square.' : left ? 'Every position of the blocks is a map from the square, and moving them bends one map into the next. Take f round to the other side of g.' : 'f + g has been bent into g + f, without either map being changed inside its block. So in dimension two and above the order of adding does not matter.'} On the line there is no way round, and groups of loops need not commute.</Callout>
        <DemoNote>The rim of the square goes to the base point, so each square is a map from a sphere. Eduard Čech proposed these groups in 1932, and because they commute they were taken to be nothing new. Witold Hurewicz showed in 1935 how much they hold.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
