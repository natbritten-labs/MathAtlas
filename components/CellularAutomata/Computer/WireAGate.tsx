'use client';

import React, { useMemo, useRef, useState } from 'react';
import { crossbarCells, crossbarPaths, CROSSBAR_SETTLES, GATES, outputTable, readLamps, wiringFor, type Crossbar, type Feed } from '@/lib/cellular-automata/circuits';
import { Tiles } from '@/lib/cellular-automata/tiles';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, LabeledSlider, OptionGroup, PlayButtons, label, useSimLoop, useStepper, useStill, useTick, useWidth } from '../shared/Kit';
import { LifeView, type Camera } from '../shared/LifeView';

const FEEDS: readonly { value: Feed; label: string }[] = [{ value: 'off', label: 'nothing' }, { value: 'on', label: 'always on' }, { value: 'A', label: 'A' }, { value: 'B', label: 'B' }];
const NAMES = { falling: ['1', '2', '3'], rising: ['4', '5', '6'] };
type Out = { side: 'falling' | 'rising'; lane: number };
const INPUTS = [0, 1, 2, 3];

export function WireAGate() {
  const [goal, setGoal] = useState('or');
  const [bar, setBar] = useState<Crossbar>({ falling: ['off', 'B', 'A'], rising: ['on', 'off', 'off'] });
  const [out, setOut] = useState<Out>({ side: 'rising', lane: 0 });
  const [input, setInput] = useState(1);
  const [a, b] = [input >> 1, input & 1];
  /** All four inputs run in the background as soon as the wiring changes. */
  const fresh = (of: Crossbar) => ({ of, lives: INPUTS.map((k) => new Tiles(crossbarCells(of, k >> 1, k & 1))), lamps: [] as ReturnType<typeof readLamps>[] });
  const start = useMemo(() => fresh(bar), []); // eslint-disable-line react-hooks/exhaustive-deps
  const runs = useRef(start);
  if (runs.current.of !== bar) runs.current = fresh(bar);
  const all = runs.current;
  const cells = useMemo(() => crossbarCells(bar, a, b), [bar, a, b]);
  const held = useRef<{ of: typeof cells; l: Tiles } | null>(null);
  if (held.current?.of !== cells) held.current = { of: cells, l: new Tiles(cells) };
  const l = held.current.l;
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(120);
  const [tick, redraw] = useTick();
  const [box, width] = useWidth<HTMLDivElement>(700);
  const [camera, setCamera] = useState<Camera | null>(null);
  useStepper(speed, running, box, () => l.step(1), redraw, 12);
  const gate = GATES.find((g) => g.id === goal)!;
  const lamps = readLamps(bar, l.cells(), l.generation);
  useSimLoop(
    () => {
      const until = performance.now() + 8;
      while (all.lamps.length < 4 && performance.now() < until) {
        const run = all.lives[all.lamps.length];
        run.step(Math.min(20, CROSSBAR_SETTLES - run.generation));
        if (run.generation >= CROSSBAR_SETTLES) all.lamps.push(readLamps(bar, run.cells(), run.generation));
      }
      redraw();
    },
    all.lamps.length < 4,
    box,
  );
  const measured = all.lamps.length === 4;
  const table = measured ? all.lamps.map((m) => m[out.side][out.lane]).join('') : null;
  const right = table === gate.table;
  const paths = crossbarPaths(bar);
  const set = (side: Out['side'], i: number, f: Feed) => setBar({ ...bar, [side]: bar[side].map((v, k) => (k === i ? f : v)) });
  // The nearest thing the wiring can do, for a hint that does not need a run.
  const could = (['falling', 'rising'] as const).flatMap((side) => bar[side].map((_, lane) => ({ side, lane, table: outputTable(bar, side, lane) }))).find((x) => x.table === gate.table);
  return (
    <DemoFrame>
      <LifeView
        read={() => l}
        camera={camera ?? { x: 0, y: 4, zoom: Math.min(width / 400, 440 / 350) }}
        onCamera={setCamera}
        redraw={[tick, input, bar, out.side, out.lane].join()}
        boxRef={box}
        height={440}
        label="Six glider lanes that cross one another"
        overlay={(ctx, at) => {
          const mark = (side: Out['side'], i: number, lane: number) => {
            const w = 172;
            const [x, y] = side === 'falling' ? at((w + lane) / 2 + 14, (w - lane) / 2 + 14) : at((lane - w) / 2 - 14, (lane + w) / 2 + 14);
            const on = lamps[side][i];
            ctx.beginPath();
            ctx.arc(x, y, 10, 0, 2 * Math.PI);
            ctx.fillStyle = on ? INK.live : '#1e293b';
            ctx.fill();
            ctx.lineWidth = out.side === side && out.lane === i ? 3 : 1;
            ctx.strokeStyle = out.side === side && out.lane === i ? '#fff' : INK.wall;
            ctx.stroke();
            label(ctx, NAMES[side][i], x, y, on ? '#1c1917' : '#fff', 'center', '700 11px ui-sans-serif, system-ui');
          };
          paths.down.forEach((p, i) => mark('falling', i, p.lane));
          paths.left.forEach((p, i) => mark('rising', i, p.lane));
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Gate to build" value={goal} onValueChange={setGoal} options={GATES.map((g) => ({ value: g.id, label: g.name }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          {(['falling', 'rising'] as const).map((side) => (
            <fieldset key={side} className="space-y-2">
              <legend className="mb-1 text-xs text-muted-foreground">{side === 'falling' ? 'Lanes going down to the right' : 'Lanes going down to the left'}</legend>
              {bar[side].map((f, i) => (
                <label key={i} className="flex items-center gap-2 text-sm">
                  <span className="w-14">Lane {NAMES[side][i]}</span>
                  <select value={f} onChange={(e) => set(side, i, e.target.value as Feed)} className="rounded-md border bg-background px-2 py-1 text-base sm:text-sm">
                    {FEEDS.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
                  </select>
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        <OptionGroup aria-label="Lamp to read" value={`${out.side}${out.lane}`} onValueChange={(v) => setOut({ side: v.startsWith('falling') ? 'falling' : 'rising', lane: +v.slice(-1) })} options={(['falling', 'rising'] as const).flatMap((side) => [0, 1, 2].map((i) => ({ value: `${side}${i}`, label: `Lamp ${NAMES[side][i]}` })))} />
        <OptionGroup aria-label="Input on show" value={input} onValueChange={setInput} options={INPUTS.map((k) => ({ value: k, label: `A = ${k >> 1}, B = ${k & 1}` }))} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => {
            const w = wiringFor(gate.table);
            if (!w) return;
            setBar(w.bar);
            setOut({ side: w.side, lane: w.lane });
          }} disabled={goal === 'xor'}>Show a wiring</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Generations a second" min={20} max={600} step={20} value={speed} onValueChange={setSpeed} />
        <table className="w-full max-w-md text-center font-mono text-sm">
          <thead className="text-xs text-muted-foreground"><tr><th>A</th><th>B</th><th>{gate.name}</th><th>lamp {NAMES[out.side][out.lane]}</th></tr></thead>
          <tbody>
            {INPUTS.map((k) => {
              const got = all.lamps[k]?.[out.side][out.lane];
              const ok = got === undefined ? null : String(got) === gate.table[k];
              return <tr key={k} className="border-t border-white/10"><td>{k >> 1}</td><td>{k & 1}</td><td>{gate.table[k]}</td><td className={ok === null ? 'text-muted-foreground' : ok ? 'text-emerald-400' : 'text-rose-400'}>{got === undefined ? 'running' : `${got} ${ok ? '✓' : '✗'}`}</td></tr>;
            })}
          </tbody>
        </table>
        <DemoCallout>
          <strong>{gate.name}</strong> is {gate.says}.{' '}
          {right ? 'This wiring does it: all four runs of Life agree with the table. Choose another gate and wire that one.' : measured ? `Lamp ${NAMES[out.side][out.lane]} does something else${could ? `, but lamp ${NAMES[could.side][could.lane]} is worth a look` : ''}. Change what feeds the lanes, or read another lamp.` : 'The four inputs are being run.'}
          {goal === 'xor' && !right && ' This one cannot be done on a board of three by three lanes: the page has tried every wiring. The two halves of the answer come out on different lanes, and joining lanes takes another part.'}
        </DemoCallout>
        <DemoNote>Whenever you change the wiring, the page builds the guns and eaters for all four inputs and runs each for {CROSSBAR_SETTLES.toLocaleString('en-US')} generations of Life. Nothing else decides the answers in the table.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
