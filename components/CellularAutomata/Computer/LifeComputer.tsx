'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Hashlife, jump } from '@/lib/cellular-automata/hashlife';
import { buildMachine, GROUP, LARGEST, readGroup, SMALLEST, spiral110, type Part } from '@/lib/cellular-automata/machine';
import { bounds } from '@/lib/cellular-automata/rle';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, disc, GROUND, INK, LabeledSlider, PlayButtons, Stats, ToggleButton, count, label, rgb, useSimLoop, useStill, useTick, useWidth } from '../shared/Kit';
import { LifeView, cameraFor, type Camera } from '../shared/LifeView';

const ROWS = 24;
const COLOURS = [GROUND, rgb(INK.live), rgb('#334155')];
const WORK: Record<Part['kind'], string> = {
  gosper: 'A Gosper gun. Its stream is the memory: four gliders for each cell of the row, and a gap where the cell is 1.',
  simkin: 'A reader. It looks at the memory with one glider for each cell. The glider is lost if it meets another, and gets through where there is a gap.',
  snark: 'A Snark. It turns gliders by a right angle, so that each reader’s answer comes back to the memory at the right moment.',
  eater: 'An eater. It swallows the gliders that are no longer needed.',
  tape: 'The tape: one glider for each 1 in the first row, flying in to be read.',
};

export function LifeComputer() {
  const [width, setWidth] = useState(20);
  const [first, setFirst] = useState<number[]>(() => Array.from({ length: 20 }, (_, i) => (i === 19 ? 1 : 0)));
  const machine = useMemo(() => buildMachine(first), [first]);
  const fresh = () => ({ of: machine, l: new Hashlife(machine.cells), read: [] as number[] });
  const held = useRef<ReturnType<typeof fresh> | null>(null);
  if (held.current?.of !== machine) held.current = fresh();
  const run = held.current;
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(5);
  const [names, setNames] = useState(true);
  const [tick, redraw] = useTick();
  const [box, boxWidth] = useWidth<HTMLDivElement>(700);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [part, setPart] = useState<number | null>(null);
  const want = useMemo(() => spiral110(first, ROWS).flat(), [first]);
  const done = run.read.length >= width * ROWS;
  useSimLoop(
    () => {
      const until = performance.now() + 10;
      let left = 2 ** speed;
      while (left > 0 && performance.now() < until && run.read.length < width * ROWS) {
        const next = machine.first + run.read.length * GROUP - run.l.generation;
        const n = Math.min(left, next);
        jump(run.l, n);
        left -= n;
        if (n === next) run.read.push(readGroup(run.l.cells(20000), run.l.generation, machine, run.read.length) ?? 0);
      }
      redraw();
    },
    running && !done,
    box,
  );
  const b = useMemo(() => bounds(machine.parts.filter((p) => p.kind !== 'tape').flatMap((p) => p.cells)), [machine]);
  const fit = cameraFor(b, boxWidth, 440, 1.02);
  const picture = new Uint8Array(width * ROWS).fill(2);
  run.read.forEach((v, i) => (picture[i] = v));
  const wrong = run.read.filter((v, i) => v !== want[i]).length;
  const change = (row: number[]) => {
    setFirst(row);
    setPart(null);
  };
  const parts = machine.parts;
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[2fr_1fr]" style={{ background: INK.background }}>
      <LifeView
        read={() => run.l}
        camera={camera ?? fit}
        onCamera={setCamera}
        redraw={[tick, names, part].join()}
        boxRef={box}
        height={440}
        label="A machine made of guns, reflectors, eaters and gliders that computes Rule 110"
        buttons={<ActionButton onClick={() => { setCamera(null); setPart(null); }}>All</ActionButton>}
        overlay={(ctx, at, zoom, w, h) => {
          if (!names) return;
          // The bits that have just been read, travelling down the stream towards the readers.
          const end = parts[1].x;
          for (let i = run.read.length - 1; i >= 0; i--) {
            const along = (run.l.generation - machine.first - GROUP * i - 45) / 4 + machine.probe;
            if (along > end) break;
            const [x, y] = at(along, along);
            const [dx, dy] = [16 * Math.max(0.8, Math.min(2, zoom)), -8];
            disc(ctx, x + dx, y + dy, 8, run.read[i] ? INK.live : '#334155');
            label(ctx, String(run.read[i]), x + dx, y + dy, run.read[i] ? '#1c1917' : '#ffffff', 'center', '700 11px ui-sans-serif, system-ui, sans-serif');
          }
          // Names that would run into one already drawn are left out until there is room for them.
          const taken: [number, number][] = [];
          const order = parts.map((_, i) => i).sort((p, q) => Number(q === part) - Number(p === part) || Number(parts[p].kind === 'eater') - Number(parts[q].kind === 'eater'));
          order.forEach((i) => {
            const p = parts[i];
            if (p.kind === 'tape' || (w < 480 && zoom < 1.2 && (p.kind === 'eater' || p.kind === 'snark') && i !== part)) return;
            const [x, y] = at(p.x, p.y);
            if (x < 0 || y < 0 || x > w || y > h) return;
            const tx = Math.max(4, Math.min(w - 90, x + 14 * Math.max(1, zoom)));
            if (taken.some(([a, b]) => Math.abs(a - tx) < 125 && Math.abs(b - y) < 14)) return;
            taken.push([tx, y]);
            label(ctx, p.label, tx, y, i === part ? '#fff' : INK.other, 'left', '11px ui-sans-serif, system-ui, sans-serif');
          });
        }}
      />
      <div className="p-3">
        <p className="mb-1 text-xs text-muted-foreground">What it has worked out, read from its gliders, one row under another</p>
        <div className="mx-auto max-w-[260px] sm:max-w-none">
          <CellBoard width={width} height={ROWS} read={() => picture} colours={COLOURS} redraw={[tick, first].join()} label="Rows computed by the machine" overlay={(ctx, cell) => {
            // The newest cell.
            const i = run.read.length - 1;
            if (i < 0) return;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.strokeRect((i % width) * cell, Math.floor(i / width) * cell, cell, cell);
          }} />
        </div>
      </div>
      </div>
      <DemoControls>
        <PlayButtons running={running && !done} onToggle={() => { if (done) { held.current = null; redraw(); } setRunning(done || !running); }} onReset={() => { held.current = null; redraw(); }} resetLabel="Start again">
          <ToggleButton pressed={names} onPressedChange={setNames}>Names</ToggleButton>
        </PlayButtons>
        <LabeledSlider label="Generations per frame" min={0} max={12} value={speed} displayValue={count(2 ** speed)} onValueChange={setSpeed} />
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-xs text-muted-foreground">Zoom in on a part</span>
          <select value={part ?? ''} onChange={(e) => {
            if (e.target.value === '') { setPart(null); setCamera(null); return; }
            const i = +e.target.value;
            setPart(i);
            setCamera({ x: parts[i].x, y: parts[i].y, zoom: 5 });
          }} className="rounded-md border bg-background px-2 py-1 text-base sm:text-sm">
            <option value="">the whole machine</option>
            {parts.map((p, i) => <option key={i} value={i}>{p.label}</option>)}
          </select>
        </label>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">First row. Tap to switch a cell. The first cell is always 0, because the machine writes over it while it starts.</p>
          <CellBoard width={width} height={1} read={() => first} colours={COLOURS} redraw={first} label="The first row" onPaint={(x) => { if (x > 0) change(first.map((v, i) => (i === x ? 1 - v : v))); }} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => { const r = mulberry(first.reduce((s, v, i) => s * 2 + v + i, 1)); change(first.map((_, i) => (i && r() < 0.5 ? 1 : 0))); }}>Random row</ActionButton>
          <ActionButton onClick={() => change(first.map((_, i) => (i === width - 1 ? 1 : 0)))}>A single 1</ActionButton>
        </div>
        <LabeledSlider label="Cells in a row" min={SMALLEST} max={LARGEST} value={width} onValueChange={(n) => { setWidth(n); change(Array.from({ length: n }, (_, i) => (i === n - 1 ? 1 : 0))); setCamera(null); }} />
        <Stats>
          <DemoStat value={count(run.l.generation)} label="generation of Life" />
          <DemoStat value={count(run.l.population)} label="live cells" />
          <DemoStat value={`${count(run.read.length)} of ${count(width * ROWS)}`} label="cells computed" />
          <DemoStat value={count(wrong)} label="that differ from the rule" alarming={wrong > 0} />
        </Stats>
        <DemoCallout>
          {part !== null ? WORK[parts[part].kind] : run.read.length === 0 ? 'The tape is on its way in. The first cells appear when its gliders have been read.' : `Each cell takes ${GROUP} generations, so one row takes ${count(GROUP * width)}. A 0 is four gliders in a row and a 1 is a gap: the numbers beside the stream show the newest ones on their way to the readers. The program is in the layout: the machine computes Rule 110, a rule on a single row of cells that can carry out any computation if the row has no end.`}
        </DemoCallout>
        <DemoNote>We designed this machine for this page. The end of each row is joined to the start of the next, as if the row were wound round a tube. With a row this short it can only do a small part of what an unlimited one could.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
