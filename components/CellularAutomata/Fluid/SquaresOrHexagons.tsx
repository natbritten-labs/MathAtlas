'use client';

import React, { useMemo, useRef, useState } from 'react';
import { fillGas, newGas, rowDrift, stepGas, type Gas, type GasKind } from '@/lib/cellular-automata/gas';
import { mulberry } from '@/lib/cellular-automata/random';
import { Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, Key, Legend, PlayButtons, Stats, count, drawCells, rgb, share, useCanvas, useSimLoop, useTick } from '../shared/Kit';

const [W, H] = [320, 96];
const U = 0.25;
const LAST = 3000;
const [FAST, BACK] = [rgb(INK.live), rgb(INK.other)];
const inBand = (v: number) => v >= H / 3 && v < (2 * H) / 3;

export function SquaresOrHexagons() {
  const [again, setAgain] = useState(0);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = String(again);
  const make = () => {
    const start = (kind: GasKind) => {
      const g = newGas(kind, W, H);
      fillGas(g, 0.28, (_, y) => [inBand(y) ? U : -U / 2, 0], mulberry(3 + again));
      return { g, rows: rowDrift(g), seen: [] as [number, number][] };
    };
    return { tag, square: start('square'), hexagon: start('hexagon') };
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  const read = (s: { g: Gas; rows: Float64Array; seen: [number, number][] }) => {
    s.rows = rowDrift(s.g);
    let [a, b] = [0, 0];
    s.rows.forEach((v, y) => (inBand(y) ? (a += v / (H / 3)) : (b += v / ((2 * H) / 3))));
    const gap = a - b;
    s.seen.push([s.g.step, gap]);
  };
  const over = r.square.g.step >= LAST;
  useSimLoop(
    () => {
      const until = performance.now() + 10;
      while (performance.now() < until && r.square.g.step < LAST) {
        if (r.square.g.step % 20 === 0) {
          read(r.square);
          read(r.hexagon);
        }
        stepGas(r.square.g);
        stepGas(r.hexagon.g);
      }
      redraw();
    },
    running && !over,
    box,
  );
  const paint = (s: { rows: Float64Array }) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    drawCells(ctx, 1, H, (y, data, at) => {
      const v = Math.max(-1, Math.min(1, s.rows[y] / U));
      const c = v > 0 ? FAST : BACK;
      for (let i = 0; i < 3; i++) data[at + i] = 14 + (c[i] - 14) * Math.abs(v) * 0.8;
    }, { x: 0, y: 0, w, h });
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = 0; y < H; y++) ctx.lineTo(w / 2 + (s.rows[y] / U) * w * 0.4, ((y + 0.5) / H) * h);
    ctx.stroke();
  };
  const left = useCanvas(paint(r.square), [tick, tag]);
  const right = useCanvas(paint(r.hexagon), [tick, tag]);
  const kept = (s: { seen: [number, number][] }) => (s.seen.length ? s.seen[s.seen.length - 1][1] / s.seen[0][1] : 1);
  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-2 gap-3 p-3" style={{ background: INK.background }}>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">First picture: four directions, on squares</p>
          <canvas ref={left} role="img" aria-label="The stream in the square gas" className="block w-full" style={{ height: 190 }} />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Second picture: six directions, on triangles</p>
          <canvas ref={right} role="img" aria-label="The stream in the hexagonal gas" className="block w-full" style={{ height: 190 }} />
        </div>
      </div>
      <Chart label="How much faster the middle stream is than the rest" redraw={[tick, tag].join()} x={[0, LAST]} y={[0, 0.45]} height={220} xName="steps" yName="lead of the middle stream, cells per step" series={[{ points: r.square.seen, colour: INK.warn, width: 2.5, dash: [7, 4] }, { points: r.hexagon.seen, colour: INK.fourth, width: 2.5 }]} />
      <DemoControls>
        <Legend>
          <Key colour={INK.warn} dashed>four directions</Key>
          <Key colour={INK.fourth}>six directions</Key>
        </Legend>
        <PlayButtons running={running && !over} onToggle={() => { if (over) { setAgain(again + 1); setRunning(true); } else setRunning(!running); }} onReset={() => { setAgain(again + 1); setRunning(true); }} resetLabel="Start again" />
        <Stats>
          <DemoStat value={share(kept(r.square))} label="of the lead is left on squares" />
          <DemoStat value={share(kept(r.hexagon))} label="is left on triangles" />
          <DemoStat value={count(r.square.g.step)} label="steps" />
        </Stats>
        <DemoCallout>
          {r.square.g.step < 300
            ? 'Both gases start with a stream in the middle, and the gas around it drifting slowly the other way.'
            : 'On triangles the stream drags its surroundings along and slows down, as water would. On squares it keeps its speed for ever, row by row. No real fluid does that.'}
        </DemoCallout>
        <DemoNote>On squares the only collision turns a head-on pair by a right angle. The pair had no sideways motion in total, so each row keeps exactly the motion it started with. The white line shows the drift of each row.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
