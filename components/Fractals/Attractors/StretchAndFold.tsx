'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { ATTRACTORS_2D } from '@/lib/fractals/attractors';
import { CanvasBox, DemoCallout, INK, PIECES, PlayButtons, fitBox, rgb, useCanvas, useSimLoop } from '../shared/kit';

const HENON = ATTRACTORS_2D[0];
const { a: A, b: B } = HENON.params;
const N = 260;
const ROUNDS = 7;
const PARTS = ['bend', 'squeeze', 'turn over'] as const;

/** One point after `t` moves; each round of the map is three moves: bend, squeeze, turn over. */
function after(x: number, y: number, t: number): [number, number] {
  const whole = Math.floor(t / 3 + 1e-9);
  for (let k = 0; k < whole; k++) [x, y] = HENON.iterate(x, y, HENON.params);
  const left = t - 3 * whole;
  const [p, q, s] = [Math.min(1, left), Math.min(1, Math.max(0, left - 1)), Math.max(0, left - 2)];
  y += p * (1 - A * x * x);
  x *= 1 - q * (1 - B);
  // The reflection in the diagonal, shown as a turn about it out of the page.
  const [u, v] = [(x + y) / 2, (x - y) / 2];
  const c = Math.cos(Math.PI * s);
  return [u + c * v, u - c * v];
}

/** A patch of the plane carried through Hénon's map, one move at a time. */
export function StretchAndFold() {
  const [t, setT] = useState(1);
  const [ghost, setGhost] = useState(true);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    setT((v) => Math.min(3 * ROUNDS, v + 0.7 * dt));
    if (t >= 3 * ROUNDS) setRunning(false);
  }, running, box);
  const attractor = useMemo(() => {
    const out: [number, number][] = [];
    let [x, y] = [0.1, 0.1];
    for (let k = -100; k < 9000; k++) {
      [x, y] = HENON.iterate(x, y, HENON.params);
      if (k >= 0) out.push([x, y]);
    }
    return out;
  }, []);

  const ref = useCanvas((ctx, w, h) => {
    const f = fitBox({ x0: -1.75, x1: 1.75, y0: -1.75, y1: 1.45 }, w, h, 10);
    if (ghost) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
      for (const [x, y] of attractor) ctx.fillRect(f.x(x), f.y(y), 1, 1);
    }
    // The patch is a grid of small squares; after many rounds single dots are enough.
    const round = Math.floor(t / 3 + 1e-9);
    const side = Math.max(1.3, (2 * f.unit * 1.1) / N + 0.4) * (round > 0 ? 0.8 : 1);
    const colours = [0, 1, 2, 3].map((k) => rgb(PIECES[k]));
    const buckets: number[][] = [[], [], [], []];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j += round > 1 ? 4 : 2) {
        const [x0, y0] = [-1.05 + (2.1 * i) / (N - 1), -0.28 + (0.56 * j) / (N - 1)];
        const [x, y] = after(x0, y0, t);
        if (Math.abs(x) < 3 && Math.abs(y) < 3) buckets[Math.min(3, Math.floor((4 * i) / N))].push(f.x(x), f.y(y));
      }
    }
    buckets.forEach((b, k) => {
      ctx.fillStyle = `rgba(${colours[k].join(',')}, 0.8)`;
      for (let q = 0; q < b.length; q += 2) ctx.fillRect(b[q] - side / 2, b[q + 1] - side / 2, side, side);
    });
  }, [t, ghost, attractor]);

  const round = Math.floor(t / 3 + 1e-9);
  const part = t - 3 * round;
  const now = part === 0 ? 2 : Math.ceil(part) - 1;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="block h-80 w-full sm:h-[26rem]" role="img" aria-label={`A patch of the plane after ${t.toFixed(1)} moves of Hénon’s map`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => (t >= 3 * ROUNDS && setT(0), setRunning(!running))}>
          <ActionButton onClick={() => (setRunning(false), setT(t >= 3 * ROUNDS ? 0 : Math.floor(t + 1e-9) + 1))}>Next move</ActionButton>
          <ToggleButton pressed={ghost} onPressedChange={setGhost}>Show the attractor (white)</ToggleButton>
        </PlayButtons>
        <LabeledSlider label="Moves" displayValue={`round ${Math.min(ROUNDS, t === 0 ? 0 : Math.ceil(t / 3))}${t === 0 ? '' : `, ${PARTS[now]}`}`} value={t} min={0} max={3 * ROUNDS} step={0.05} onValueChange={(v) => (setRunning(false), setT(v))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={round + (part >= 2 ? 1 : 0) === 0 ? '100%' : `${Number((100 * B ** (round + (part >= 2 ? 1 : 0))).toPrecision(2))}%`} label="of the patch’s area is left" tone="amber" />
          <DemoStat value={round} label="complete rounds" />
        </div>
        <DemoCallout>
          {t === 0
            ? 'A plain patch in four coloured strips. Press “Next move”.'
            : t <= 3
              ? ['Bend: every upright line slides up or down, the middle most of all. The patch becomes an arch and keeps its area.', 'Squeeze: the width shrinks to three tenths, and so does the area.', 'Turn over: height and width change places. The arch lies on its side, and that is one round of the map.'][now]
              : round < 3
                ? 'The arch is bent again, so there are arches within arches. Strips that started far apart now lie side by side.'
                : 'The patch is longer and thinner every round and is folded each time. It has nearly no area left, and it lies on the attractor: a line folded without end.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
