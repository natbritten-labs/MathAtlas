'use client';

import React, { useMemo, useRef, useState } from 'react';
import { BOARD, CHANNELS, difference, stepTissue } from '@/lib/cellular-automata/nca';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, Legend, OptionGroup, PlayButtons, Swatch, count, rgb, share, useStepper, useStill, useTick } from '../shared/Kit';
import { drawingOf, likeness, paintTissue, seedling, weightsOf } from './tissue';

type Shape = 'heal' | 'tree';
const NAMES = ['red', 'green', 'blue', 'opacity'];
const name = (c: number) => NAMES[c] ?? `hidden ${c - 3}`;
const [MORE, LESS] = [rgb(INK.live), rgb(INK.other)];

export function InsideACell() {
  const [shape, setShape] = useState<Shape>('heal');
  const [muted, setMuted] = useState<readonly number[]>([]);
  const [cell, setCell] = useState<[number, number]>([17, 18]);
  const [again, setAgain] = useState(0);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = [shape, again].join();
  const make = () => {
    const r = { tag, t: seedling(), random: mulberry(again + 8) };
    for (let k = 0; k < 110; k++) stepTissue(r.t, weightsOf(shape), r.random);
    return r;
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  useStepper(16, running, box, () => {
    stepTissue(r.t, weightsOf(shape), r.random);
    for (const c of muted) for (let i = c; i < r.t.cells.length; i += CHANNELS) r.t.cells[i] = 0;
  }, redraw, 4);
  const picture = drawingOf(shape);
  const like = likeness(difference(r.t, picture), picture);
  const at = (cell[1] * BOARD + cell[0]) * CHANNELS;
  const values = Array.from({ length: CHANNELS }, (_, c) => r.t.cells[at + c]);
  const alive = values[3] > 0.1;
  const toggle = (c: number) => setMuted((m) => (m.includes(c) ? m.filter((v) => v !== c) : [...m, c]));
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2" style={{ background: INK.background }}>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">What we see. Tap a cell to read its 16 numbers.</p>
          <CellBoard width={BOARD} height={BOARD} read={() => r.t.cells} colours={paintTissue(r.t)} redraw={[tick, tag, cell].join()} label="The picture. Choose a cell." boxRef={box} onPaint={(x, y) => setCell([x, y])} overlay={(ctx, s) => {
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.strokeRect(cell[0] * s - 2, cell[1] * s - 2, s + 4, s + 4);
          }} />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">What the cells tell one another. Tap a number to silence it.</p>
          <div className="grid grid-cols-4 gap-1.5">
            {values.map((v, c) => (
              <button key={c} type="button" aria-pressed={muted.includes(c)} aria-label={`${name(c)}: ${v.toFixed(2)}. ${muted.includes(c) ? 'Let it speak again.' : 'Silence it.'}`} onClick={() => toggle(c)} className={`rounded border p-0.5 text-left ${muted.includes(c) ? 'border-rose-400 opacity-60' : 'border-transparent'}`}>
                <CellBoard width={BOARD} height={BOARD} read={() => r.t.cells} colours={(_, data, k, i) => {
                  const x = Math.max(-1, Math.min(1, r.t.cells[i * CHANNELS + c]));
                  const ink = x > 0 ? MORE : LESS;
                  for (let q = 0; q < 3; q++) data[k + q] = 14 + (ink[q] - 14) * Math.abs(x);
                }} redraw={[tick, tag].join()} label={name(c)} />
                <span className="block truncate text-[10px] text-muted-foreground">{muted.includes(c) ? 'silent' : name(c)}</span>
                <span className="block font-mono text-[11px]">{v.toFixed(2)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Swatch colour={INK.live}>above zero</Swatch>
          <Swatch colour={INK.other}>below zero</Swatch>
        </Legend>
        <OptionGroup aria-label="Picture" value={shape} onValueChange={(v) => { setShape(v); setMuted([]); }} options={[{ value: 'heal', label: 'Butterfly' }, { value: 'tree', label: 'Tree' }]} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { setMuted([]); setAgain(again + 1); }} resetLabel="Grow a new one">
          <ActionButton onClick={() => setMuted([])} disabled={!muted.length}>Let all speak</ActionButton>
        </PlayButtons>
        <DemoCallout>
          {muted.length
            ? `Silenced: ${muted.map(name).join(', ')}. The picture is now ${share(like)} of the way to the drawing. ${like < 0.6 ? 'Without that message the cells lose track of what they are part of.' : 'So far the others make up for it. Give it some time.'}`
            : alive
              ? `The cell in column ${count(cell[0] + 1)}, row ${count(cell[1] + 1)} holds these 16 numbers and sees only its eight neighbours. The first four are the colour. The other twelve have no meaning that we gave them. Training found a use for each.`
              : 'This place is empty: no cell lives here. Tap inside the picture.'}
        </DemoCallout>
        <DemoNote>The small pictures show one number for every cell. Some change along the body, others mark an outline or one side. Silencing sets that number to zero in all cells after every step.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
