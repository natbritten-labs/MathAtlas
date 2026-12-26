'use client';

import React, { useMemo, useRef, useState } from 'react';
import { crossbarCells, crossbarLogic, readLamps, type Crossbar } from '@/lib/cellular-automata/circuits';
import { Tiles } from '@/lib/cellular-automata/tiles';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, INK, LabeledSlider, OptionGroup, PlayButtons, ToggleButton, label, useStepper, useStill, useTick } from '../shared/Kit';
import { LifeView, type Camera } from '../shared/LifeView';

const BENCHES = [
  { id: 'cross', name: 'Two streams cross', bar: { falling: ['A'], rising: ['B'] } as Crossbar, says: 'Where gliders of both streams meet, both vanish. So a stream gets through only when the other is off: “A and not B” at one end, “B and not A” at the other.' },
  { id: 'not', name: 'NOT', bar: { falling: ['A'], rising: ['on'] } as Crossbar, says: 'The second stream is always on, and A wipes it out. What arrives at its end is the opposite of A.' },
  { id: 'and', name: 'AND', bar: { falling: ['B', 'A'], rising: ['on'] } as Crossbar, says: 'The steady stream meets A first. If A is off, it goes on and wipes out B. If A is on, it is used up, and B gets through. So the lamp of B shows “A and B”.' },
] as const;

export function GateBench() {
  const [id, setId] = useState<(typeof BENCHES)[number]['id']>('cross');
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  const bench = BENCHES.find((x) => x.id === id)!;
  const cells = useMemo(() => crossbarCells(bench.bar, +a, +b), [bench, a, b]);
  const held = useRef<{ of: typeof cells; l: Tiles } | null>(null);
  if (held.current?.of !== cells) {
    const l = new Tiles(cells);
    // Let the streams get going, so that something happens at once.
    l.step(300);
    held.current = { of: cells, l };
  }
  const l = held.current.l;
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(60);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const [camera, setCamera] = useState<Camera | null>(null);
  useStepper(speed, running, box, () => l.step(1), redraw, 10);
  const width = box.current?.clientWidth || 700;
  const want = crossbarLogic(bench.bar, +a, +b);
  const settled = l.generation >= 1080;
  const lamps = readLamps(bench.bar, l.cells(), l.generation);
  const lamp = (ctx: CanvasRenderingContext2D, x: number, y: number, on: number, says: string, side: 1 | -1) => {
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, 2 * Math.PI);
    ctx.fillStyle = on ? INK.live : '#1e293b';
    ctx.fill();
    ctx.strokeStyle = INK.exact;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    label(ctx, on ? '1' : '0', x, y, on ? '#1c1917' : '#fff', 'center', '700 11px ui-sans-serif, system-ui');
    label(ctx, says, x + side * 15, y, INK.text, side > 0 ? 'left' : 'right', '11px ui-sans-serif, system-ui');
  };
  const names = { off: 'off', on: 'always on', A: 'A', B: 'B' };
  return (
    <DemoFrame>
      <LifeView
        read={() => l}
        camera={camera ?? { x: 0, y: 0, zoom: Math.min(width / 330, 430 / 290) }}
        onCamera={setCamera}
        redraw={[tick, id, a, b].join()}
        boxRef={box}
        height={430}
        label="Glider streams that cross, each from a gun at the top to an eater at the bottom"
        overlay={(ctx, at) => {
          const n = bench.bar.falling.length;
          bench.bar.falling.forEach((f, i) => {
            const lane = 46 * (i - (n - 1) / 2);
            const [x, y] = at((116 + lane) / 2 + 12, (116 - lane) / 2 + 12);
            if (f !== 'off') lamp(ctx, x, y + (i ? -10 : 14), lamps.falling[i], names[f], 1);
          });
          bench.bar.rising.forEach((f, j) => {
            const [x, y] = at(-72, 72);
            if (f !== 'off') lamp(ctx, x, y + 8, lamps.rising[j], names[f], -1);
          });
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Bench" value={id} onValueChange={(v) => { setId(v); setCamera(null); }} options={BENCHES.map((x) => ({ value: x.id, label: x.name }))} />
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={a} onPressedChange={setA}>{a ? 'A is on' : 'A is off'}</ToggleButton>
          {bench.id !== 'not' && <ToggleButton pressed={b} onPressedChange={setB}>{b ? 'B is on' : 'B is off'}</ToggleButton>}
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <LabeledSlider label="Generations a second" min={10} max={600} step={10} value={speed} onValueChange={setSpeed} />
        <DemoCallout>
          {bench.says}{' '}
          {settled
            ? <>Now the lamps show <strong>{[...lamps.falling.map((v, i) => `${names[bench.bar.falling[i]]}: ${v}`), ...lamps.rising.map((v, i) => `${names[bench.bar.rising[i]]}: ${v}`)].join(', ')}</strong>, {JSON.stringify(lamps) === JSON.stringify(want) ? 'as logic says they should.' : 'and the last gliders are still on their way.'}</>
            : 'The streams are still filling up, so wait a little before you read the lamps.'}
        </DemoCallout>
        <DemoNote>A stream of gliders is 1 and no stream is 0. A lamp lights when gliders pass on the last stretch of its lane. The guns are Michael Simkin’s of 2015, with one glider every 120 generations.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
