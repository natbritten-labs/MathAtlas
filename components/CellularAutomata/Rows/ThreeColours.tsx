'use client';

import React, { useMemo, useRef, useState } from 'react';
import { stepTotalistic, TOTALISTIC, totalisticCode, totalisticTable, type Row } from '@/lib/cellular-automata/elementary';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, LabeledSlider, OptionGroup, PlayButtons, ToggleButton, count, rgb, share, useStepper, useStill, useTick, useWide } from '../shared/Kit';

const RING = 801;
const COLOURS = [GROUND, rgb(INK.other), rgb(INK.live)];
const NAMES = ['dark', 'blue', 'amber'];
const PICKS = [
  { code: 777, says: 'It draws a regular triangle, the same at every scale.' },
  { code: 912, says: 'Order at the edges and disorder in the middle.' },
  { code: 1635, says: 'Pieces of regular pattern with streaks running between them.' },
  { code: 1599, says: 'From a single blue cell this one looks undecided for a very long time. Only after 8,281 steps does it settle down to a pattern that repeats.' },
];

export function ThreeColours() {
  const [code, setCode] = useState(1599);
  const [start, setStart] = useState<'one' | 'random'>('one');
  const [again, setAgain] = useState(0);
  const [whole, setWhole] = useState(false);
  const wide = useWide();
  const width = whole ? RING : wide ? 241 : 121;
  const rows = whole ? (wide ? 400 : 800) : wide ? 130 : 121;
  const still = useStill();
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(60);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = [code, start, again, rows].join();
  const make = () => {
    const random = mulberry(code + again * 9973);
    const first: Row = new Uint8Array(RING);
    if (start === 'one') first[RING >> 1] = 1;
    else for (let i = 0; i < RING; i++) first[i] = Math.floor(random() * 3);
    const all = [first];
    while (all.length < rows) all.push(stepTotalistic(code, all[all.length - 1]));
    return { tag, all, top: 0 };
  };
  const initial = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(initial);
  if (held.current.tag !== tag) held.current = make();
  const h = held.current;
  const step = () => {
    const spare = h.all.shift()!;
    h.all.push(stepTotalistic(code, h.all[h.all.length - 1], spare));
    h.top++;
  };
  useStepper(speed, running, box, step, redraw, 60);
  const table = totalisticTable(code);
  const last = h.all[h.all.length - 1];
  const shares = [0, 1, 2].map((c) => last.reduce((n, v) => n + (v === c ? 1 : 0), 0) / RING);
  const pick = PICKS.find((p) => p.code === code);
  const flat = last.every((v) => v === last[0]);
  const from = (RING - width) >> 1;
  const skip = (n: number) => {
    for (let k = 0; k < n; k++) step();
    redraw();
  };
  return (
    <DemoFrame>
      <CellBoard width={width} height={rows} read={() => { const out = new Uint8Array(width * rows); h.all.slice(0, rows).forEach((r, j) => out.set(r.subarray(from, from + width), j * width)); return out; }} colours={COLOURS} redraw={[tick, tag, width].join()} label={`Rows of code ${code}, one under another`} boxRef={box} />
      <DemoControls>
        <LabeledSlider label="Code" min={0} max={TOTALISTIC - 1} value={code} onValueChange={setCode} />
        <OptionGroup aria-label="Codes worth a look" value={pick ? code : -1} onValueChange={setCode} options={PICKS.map((p) => ({ value: p.code, label: `Code ${p.code}` }))} />
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Add up a cell and its two neighbours, counting dark 0, blue 1 and amber 2. The sum decides. Tap an answer to change it.</p>
          <div className="grid max-w-md grid-cols-7 gap-1 text-center text-xs">
            {table.map((v, s) => (
              <button key={s} type="button" aria-label={`Sum ${s} gives ${NAMES[v]}. Change it.`} onClick={() => setCode(totalisticCode(table.map((t, i) => (i === s ? (t + 1) % 3 : t))))} className="rounded-md border p-1 focus-visible:ring-2 focus-visible:ring-primary">
                <span className="block font-mono">{s}</span>
                <span aria-hidden className="mx-auto mt-1 flex h-6 w-6 items-center justify-center rounded-sm border border-white/20 font-mono" style={{ background: `rgb(${COLOURS[v].join()})`, color: v ? '#0a0a1a' : '#e2e8f0' }}>{v}</span>
              </button>
            ))}
          </div>
        </div>
        <OptionGroup aria-label="First row" value={start} onValueChange={setStart} options={[{ value: 'one', label: 'One blue cell' }, { value: 'random', label: 'Random row' }]} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { setAgain(again + 1); setRunning(false); }} resetLabel={start === 'random' ? 'Another row' : 'From the top'}>
          <ActionButton onClick={() => skip(1000)}>Skip 1,000 rows</ActionButton>
          <ToggleButton pressed={whole} onPressedChange={setWhole}>Whole width</ToggleButton>
        </PlayButtons>
        {!still && <LabeledSlider label="Rows a second" min={5} max={600} step={5} value={speed} onValueChange={setSpeed} />}
        <DemoCallout>
          <strong>Code {code}.</strong> {pick && start === 'one' ? `${pick.says} ` : ''}
          {flat ? `By row ${count(h.top + rows - 1)} the whole row has one colour.` : `Row ${count(h.top + rows - 1)} is ${share(shares[0])} dark, ${share(shares[1])} blue and ${share(shares[2])} amber.`}
        </DemoCallout>
        <DemoNote>The row has {RING} cells and its ends are joined. {whole ? 'All of it is shown.' : `The middle ${width} are shown.`} Stephen Wolfram numbered these rules in 1983 and later catalogued many of the {count(TOTALISTIC)} with three colours.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
