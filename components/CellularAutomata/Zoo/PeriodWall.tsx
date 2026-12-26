'use client';

import React, { useMemo, useRef, useState } from 'react';
import { OSCILLATORS } from '@/lib/cellular-automata/patterns';
import { bounds, readPattern } from '@/lib/cellular-automata/rle';
import { Tiles } from '@/lib/cellular-automata/tiles';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, LabeledSlider, PlayButtons, count, label, useCanvas, useStepper, useStill, useTick, useWidth } from '../shared/Kit';

const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : a);
/** Generations until all of them are back at the start together. */
const TOGETHER = OSCILLATORS.reduce((l, o) => (l * BigInt(o.period)) / gcd(l, BigInt(o.period)), BigInt(1));

interface Tile {
  life: Tiles;
  x: number;
  y: number;
  size: number;
}
const build = (): Tile[] =>
  OSCILLATORS.map((o) => {
    const cells = readPattern(o.rle).cells;
    // The box that holds every phase.
    const probe = new Tiles(cells);
    const b = { ...bounds(cells)! };
    for (let t = 0; t < o.period; t++) {
      probe.step(1);
      const c = bounds(probe.cells())!;
      b.x0 = Math.min(b.x0, c.x0);
      b.y0 = Math.min(b.y0, c.y0);
      b.x1 = Math.max(b.x1, c.x1);
      b.y1 = Math.max(b.y1, c.y1);
    }
    const size = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 3;
    return { life: new Tiles(cells), x: (b.x0 + b.x1 + 1 - size) / 2, y: (b.y0 + b.y1 + 1 - size) / 2, size };
  });

export function PeriodWall() {
  const first = useMemo(build, []);
  const tiles = useRef(first);
  const [box, width] = useWidth<HTMLDivElement>(800);
  const columns = width < 480 ? 5 : width < 760 ? 7 : 9;
  const rows = Math.ceil(43 / columns);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(10);
  const [pick, setPick] = useState(18);
  const [tick, redraw] = useTick();
  const t = tiles.current[0].life.generation;
  const step = () => tiles.current.forEach((x) => x.life.step(1));
  useStepper(speed, running, box, step, redraw, 2);
  const cell = width / columns;
  const ref = useCanvas(
    (ctx, w) => {
      const u = w / columns;
      tiles.current.forEach((o, i) => {
        const [x, y] = [(i % columns) * u, Math.floor(i / columns) * u];
        const home = t % OSCILLATORS[i].period === 0;
        ctx.fillStyle = home ? 'rgba(251, 191, 36, 0.16)' : 'rgba(30, 41, 59, 0.45)';
        ctx.fillRect(x + 1.5, y + 1.5, u - 3, u - 3);
        if (i === pick) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1.5, y + 1.5, u - 3, u - 3);
        }
        const s = (u - 8) / o.size;
        ctx.fillStyle = home ? INK.live : INK.other;
        for (const [a, b] of o.life.cells()) ctx.fillRect(x + 4 + (a - o.x) * s, y + 4 + (b - o.y) * s, Math.max(0.8, s * 0.92), Math.max(0.8, s * 0.92));
        label(ctx, String(OSCILLATORS[i].period), x + 6, y + 11, INK.exact, 'left', '600 11px ui-sans-serif, system-ui, sans-serif');
      });
    },
    [tick, columns, pick, width],
  );
  const home = OSCILLATORS.filter((o) => t % o.period === 0).length;
  const o = OSCILLATORS[pick];
  const move = (d: number) => setPick(Math.max(0, Math.min(42, pick + d)));
  return (
    <DemoFrame>
      <div ref={box} style={{ background: INK.background }}>
        <canvas
          ref={ref}
          role="application"
          tabIndex={0}
          aria-label="Forty-three oscillators, one for each period from 1 to 43. The arrow keys choose one."
          className="block w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          style={{ height: rows * cell }}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.floor((e.clientY - r.top) / cell) * columns + Math.floor((e.clientX - r.left) / cell);
            if (i >= 0 && i < 43) setPick(i);
          }}
          onKeyDown={(e) => {
            const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[e.key];
            if (d) {
              e.preventDefault();
              move(d);
            }
          }}
        />
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { tiles.current = OSCILLATORS.map((q, i) => ({ ...tiles.current[i], life: new Tiles(readPattern(q.rle).cells) })); redraw(); }} resetLabel="Back to the start">
          <ActionButton onClick={() => { step(); redraw(); }}>One step</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Generations a second" min={1} max={40} value={speed} onValueChange={setSpeed} />
        <DemoCallout>
          <strong>Period {o.period}{o.name ? `: ${o.name}` : ''}</strong>{o.who ? ` (${o.who})` : ''}. {o.period === 19 ? 'Period 19 was the second last to be found, in 2023.' : o.period === 41 ? 'Period 41 was the last period of all to be found, in 2023.' : o.period === 1 ? 'A still life counts as period 1.' : `It is ${t % o.period === 0 ? 'at its starting position now' : `${t % o.period} ${t % o.period === 1 ? 'generation' : 'generations'} into its cycle`}.`}{' '}
          At generation {count(t)}, <strong>{home}</strong> of the 43 {home === 1 ? 'is' : 'are'} back where {home === 1 ? 'it' : 'they'} began, shown in amber.
        </DemoCallout>
        <DemoNote>All 43 will next be home together after {TOGETHER.toLocaleString('en-US')} generations. Each picture is drawn at its own scale.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
