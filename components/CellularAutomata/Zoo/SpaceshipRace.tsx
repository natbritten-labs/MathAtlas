'use client';

import React, { useMemo, useRef, useState } from 'react';
import { SHIPS } from '@/lib/cellular-automata/patterns';
import { bounds, readPattern, turned, type Turn } from '@/lib/cellular-automata/rle';
import { Tiles } from '@/lib/cellular-automata/tiles';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, INK, LabeledSlider, PlayButtons, count, several, label, useCanvas, useStepper, useStill, useTick, useWidth } from '../shared/Kit';

/** Each ship turned so that it moves to the east, and to the south if it moves diagonally. */
const facing = SHIPS.map((s) => {
  const cells = readPattern(s.rle).cells;
  for (let t = 0; t < 8; t++) {
    const own = turned(cells, t as Turn);
    const life = new Tiles(own);
    const a = bounds(life.cells())!;
    life.step(s.period);
    const b = bounds(life.cells())!;
    if (b.x0 - a.x0 === s.along && b.y0 - a.y0 === s.across) return { cells: own, w: a.x1 - a.x0 + 1, h: a.y1 - a.y0 + 1 };
  }
  throw new Error(`${s.name} does not fly`);
});
const fraction = (s: (typeof SHIPS)[number]) => {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const d = g(s.along, s.period);
  const n = s.along / d;
  return `${n === 1 ? '' : n}c/${s.period / d}`;
};
const ORDER = SHIPS.map((s, i) => ({ s, i, v: s.along / s.period })).sort((a, b) => b.v - a.v || a.i - b.i);
const LANE = 62;
const HEAD_START = 126;

export function SpaceshipRace() {
  const fresh = () => facing.map((f) => new Tiles(f.cells));
  // The race is under way when the page opens, so that the field has already spread out.
  const first = useMemo(() => {
    const all = fresh();
    for (const l of all) l.step(HEAD_START);
    return all;
  }, []);
  const ships = useRef(first);
  const [box, width] = useWidth<HTMLDivElement>(800);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(24);
  const [pick, setPick] = useState(SHIPS.findIndex((s) => s.id === 'robin'));
  const [tick, redraw] = useTick();
  const t = ships.current[0].generation;
  const scale = width < 480 ? 1.6 : 2;
  const track = Math.floor((width - 50 * scale) / scale / 10) * 10;
  // The quickest reach the end, and then the race begins again.
  const over = t * ORDER[0].v >= track * 2;
  useStepper(speed, running && !over, box, () => ships.current.forEach((l) => l.step(1)), redraw, 4);
  const again = () => {
    ships.current = fresh();
    setRunning(true);
    redraw();
  };
  const ref = useCanvas(
    (ctx, w) => {
      ORDER.forEach(({ s, i, v }, row) => {
        const y = row * LANE;
        ctx.fillStyle = i === pick ? 'rgba(251, 191, 36, 0.12)' : row % 2 ? 'rgba(30, 41, 59, 0.35)' : 'rgba(30, 41, 59, 0.1)';
        ctx.fillRect(0, y, w, LANE);
        const far = t * v;
        const b = bounds(ships.current[i].cells())!;
        const x = 4 + Math.min(far, track + 60) * scale;
        // A trail from the start to the ship, so that lengths can be compared at a glance.
        const colour = i === pick ? INK.live : INK.other;
        const trail = ctx.createLinearGradient(4, 0, Math.max(5, x), 0);
        trail.addColorStop(0, 'rgba(0, 0, 0, 0)');
        trail.addColorStop(1, `${colour}55`);
        ctx.fillStyle = trail;
        ctx.fillRect(4, y + 22, Math.max(0, x - 6), LANE - 30);
        const own = Math.min(scale, (LANE - 24) / (b.y1 - b.y0 + 1));
        ctx.fillStyle = i === pick ? INK.live : INK.other;
        for (const [a, c] of ships.current[i].cells()) ctx.fillRect(x + (a - b.x0) * own, y + 18 + (c - b.y0) * own, Math.max(0.8, own * 0.9), Math.max(0.8, own * 0.9));
        if (x > 60) label(ctx, count(Math.floor(far)), x - 10, y + 22 + (LANE - 30) / 2, INK.text, 'right', '600 11px ui-sans-serif, system-ui, sans-serif');
        label(ctx, `${s.name}, ${fraction(s)}${s.across ? (s.across === s.along ? ' diagonally' : ' and half as fast sideways') : ''}`, 6, y + 9, INK.text, 'left', '11px ui-sans-serif, system-ui, sans-serif');
      });
    },
    [tick, pick, width],
  );
  const s = SHIPS[pick];
  return (
    <DemoFrame>
      <div ref={box} style={{ background: INK.background }}>
        <canvas ref={ref} role="img" aria-label="Ten spaceships in lanes, fastest at the top" className="block w-full cursor-pointer" style={{ height: ORDER.length * LANE }} onClick={(e) => setPick(ORDER[Math.max(0, Math.min(ORDER.length - 1, Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / LANE)))].i)} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Ship</span>
            <select value={pick} onChange={(e) => setPick(+e.target.value)} className="rounded-md border bg-background px-2 py-1 text-base sm:text-sm">
              {ORDER.map(({ s: q, i }) => <option key={q.id} value={i}>{q.name}</option>)}
            </select>
          </label>
        </div>
        <PlayButtons running={running && !over} onToggle={() => (over ? again() : setRunning(!running))} onReset={again} resetLabel="Start again" />
        <LabeledSlider label="Generations a second" min={4} max={120} value={speed} onValueChange={setSpeed} />
        <DemoCallout>
          <strong>{s.name}</strong> ({s.who}) has {count(facing[pick].cells.length)} cells in this position. Every {s.period} generations it is itself again, {s.along} {s.along === 1 ? 'cell' : 'cells'} further on{s.across ? ` and ${s.across} to the side` : ''}. After {several(t, 'generation')} it has gone {count(Math.floor(t / s.period) * s.along)} {Math.floor(t / s.period) * s.along === 1 ? 'cell' : 'cells'}.
        </DemoCallout>
        <DemoNote>The number in each lane counts the cells covered so far, on average over a period. c is one cell per generation, the most any influence can travel in Life. The race counts distance along the lane only. Large ships are drawn smaller to fit.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
