'use client';

import React, { useMemo, useRef, useState } from 'react';
import { burnOut } from '@/lib/cellular-automata/census';
import { mulberry } from '@/lib/cellular-automata/random';
import { bounds } from '@/lib/cellular-automata/rle';
import { Tiles } from '@/lib/cellular-automata/tiles';
import { ActionButton, Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, Key, LabeledSlider, Legend, PlayButtons, Stats, count, useSimLoop, useStepper, useStill, useTick } from '../shared/Kit';
import { LifeView, cameraFor, type Camera } from '../shared/LifeView';

type Cell = [number, number];
const SIZES = [3, 4, 5, 6, 7, 8, 9, 10];
const [W, H] = [7, 5];
const LIMIT = 40_000;
interface Best {
  life: number;
  cells: Cell[];
  open: boolean;
}

export function HowLong() {
  const [size, setSize] = useState(7);
  const still = useStill();
  const [hunting, setHunting] = useState(true);
  const [watch, setWatch] = useState(!still);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const [camera, setCamera] = useState<Camera | null>(null);
  const first = useMemo(() => ({ random: mulberry(6), tried: 0, best: new Map<number, Best>(), open: 0 }), []);
  const r = useRef(first).current;
  const [pick, setPick] = useState<Cell[]>([[1, 0], [3, 1], [0, 2], [1, 2], [4, 2], [5, 2], [6, 2]]);
  const life = useRef<{ of: Cell[]; t: Tiles } | null>(null);
  if (life.current?.of !== pick) life.current = { of: pick, t: new Tiles(pick) };
  const t = life.current.t;
  useSimLoop(
    () => {
      const until = performance.now() + 9;
      while (performance.now() < until) {
        const seen = new Set<number>();
        while (seen.size < size) seen.add(Math.floor(r.random() * W * H));
        const cells = [...seen].map((i): Cell => [i % W, Math.floor(i / W)]);
        const a = burnOut(cells, LIMIT);
        r.tried++;
        const best = r.best.get(size);
        const life = a.settled ?? LIMIT;
        if (a.settled === null) r.open++;
        if (!best || life > best.life) r.best.set(size, { life, cells, open: a.settled === null });
      }
      redraw();
    },
    hunting,
    box,
  );
  useStepper(60, watch, box, () => { if (t.generation < LIMIT) t.step(1); }, redraw, 4);
  const best = r.best.get(size);
  const b = bounds(t.cells(30000));
  const points = SIZES.flatMap((n): [number, number][] => (r.best.has(n) ? [[n, Math.max(1, r.best.get(n)!.life)]] : []));
  return (
    <DemoFrame>
      <LifeView read={() => t} camera={camera ?? cameraFor(b && { x0: Math.min(b.x0, -14), y0: Math.min(b.y0, -9), x1: Math.max(b.x1, 20), y1: Math.max(b.y1, 14) }, box.current?.clientWidth || 700, 300)} onCamera={setCamera} redraw={[tick, pick].join()} boxRef={box} height={300} label="A small pattern running" />
      <Chart label="Longest life found for each number of cells" redraw={tick} logY x={[2.5, 10.5]} y={[1, 5e4]} height={230} xName="cells at the start" yName="generations until it settles" series={[{ points: [[5, 1103], [7, 5206]], colour: INK.exact, dots: true, width: 4 }, { points, colour: INK.live, dots: true, width: 5.5 }]} mark={{ x: size }} />
      <DemoControls>
        <Legend>
          <Key colour={INK.live} dot>longest life found here so far</Key>
          <Key colour={INK.exact} dot>R-pentomino (1,103) and acorn (5,206)</Key>
        </Legend>
        <LabeledSlider label="Cells at the start" min={3} max={10} value={size} onValueChange={setSize} />
        <PlayButtons running={hunting} onToggle={() => setHunting(!hunting)}>
          <ActionButton onClick={() => { if (best) { setPick(best.cells); setCamera(null); setWatch(true); } }} disabled={!best}>Watch the longest so far</ActionButton>
          <ActionButton onClick={() => { setPick([[1, 0], [3, 1], [0, 2], [1, 2], [4, 2], [5, 2], [6, 2]]); setCamera(null); setWatch(true); }}>Watch the acorn</ActionButton>
          <ActionButton onClick={() => setWatch(!watch)}>{watch ? 'Stop the picture' : 'Run the picture'}</ActionButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={count(r.tried)} label="starts tried" />
          <DemoStat value={best ? count(best.life) : '–'} label={`generations, best with ${size} cells`} />
          <DemoStat value={count(t.generation)} label="generation in the picture" />
          <DemoStat value={count(t.population)} label="live cells in the picture" />
        </Stats>
        <DemoCallout>
          {!best
            ? 'The hunt has just begun.'
            : best.open
              ? `One start with ${size} cells had still not settled after ${count(LIMIT)} generations. Perhaps it never will. Running it for longer can only answer that if it settles.`
              : size <= 4 ? 'With three or four cells there is little to discover: everything settles within a few generations.' : `Nobody knows a formula that takes a start and says how long it will live. For small ones we can run them all. In general, and on an unlimited plane, no program can always give the right answer.`}
        </DemoCallout>
        <DemoNote>Cells are placed at random in a box of {W} × {H}. A pattern counts as settled when its population repeats, give or take ten generations; gliders may fly on for ever.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
