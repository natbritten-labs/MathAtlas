'use client';

import React, { useRef, useState } from 'react';
import { LIFE, next } from '@/lib/cellular-automata/rules';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, GROUND, INK, Legend, PlayButtons, Swatch, label, rgb, useStepper, useStill, useWide } from '../shared/Kit';

const COLOURS = [GROUND, rgb(INK.live)];
const START = ['...........', '...........', '....##.....', '...##......', '....#......', '...........', '...........'];

export function OneCellAtATime() {
  const wide = useWide();
  const W = wide ? 16 : 11;
  const H = 7;
  const begin = () => Uint8Array.from({ length: W * H }, (_, i) => (START[Math.floor(i / W)][(i % W) - (wide ? 2 : 0)] === '#' ? 1 : 0));
  const [now, setNow] = useState(begin);
  const [after, setAfter] = useState(() => new Uint8Array(W * H));
  const [at, setAt] = useState(3 * W + 3);
  const [generation, setGeneration] = useState(0);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const box = useRef<HTMLDivElement>(null);
  const cells = now.length === W * H ? now : begin();
  const count = (i: number) => {
    let n = 0;
    const [x, y] = [i % W, Math.floor(i / W)];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < H) n += cells[(y + dy) * W + x + dx];
    return n;
  };
  const n = count(at);
  const alive = cells[at];
  const will = next(LIFE, alive, n);
  const visit = () => {
    const filled = after.length === W * H ? after.slice() : new Uint8Array(W * H);
    filled[at] = will;
    if (at < W * H - 1) {
      setAfter(filled);
      setAt(at + 1);
      return;
    }
    setNow(filled);
    setAfter(new Uint8Array(W * H));
    setAt(0);
    setGeneration(generation + 1);
  };
  useStepper(7, running, box, visit, () => {}, 1);
  const finish = () => {
    setNow(cells.map((v, i) => next(LIFE, v, count(i))));
    setAfter(new Uint8Array(W * H));
    setAt(0);
    setGeneration(generation + 1);
  };
  const why = alive ? (n < 2 ? 'too few, so it dies' : n > 3 ? 'too many, so it dies' : 'so it stays alive') : n === 3 ? 'exactly three, so a cell is born' : 'not three, so it stays empty';
  const [x, y] = [at % W, Math.floor(at / W)];
  return (
    <DemoFrame>
      <div ref={box} className="space-y-2" style={{ background: INK.background }}>
        <p className="px-3 pt-3 text-xs text-slate-300">Now (generation {generation}). Tap a cell to switch it.</p>
        <CellBoard
          width={W}
          height={H}
          read={() => cells}
          colours={COLOURS}
          redraw={[cells, at].join()}
          label="The board now, with a frame round the cell that is being worked out and its eight neighbours"
          onPaint={(px, py) => {
            const c = cells.slice();
            c[py * W + px] = c[py * W + px] ? 0 : 1;
            setNow(c);
            setAfter(new Uint8Array(W * H));
            setAt(0);
          }}
          overlay={(ctx, cell) => {
            ctx.strokeStyle = INK.other;
            ctx.lineWidth = 2;
            ctx.strokeRect((x - 1) * cell, (y - 1) * cell, 3 * cell, 3 * cell);
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 3;
            ctx.strokeRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
            label(ctx, String(n), (x + 0.5) * cell, (y + 0.5) * cell, '#fff', 'center', '700 15px ui-sans-serif, system-ui');
          }}
        />
        <p className="px-3 text-xs text-slate-300">Next, filled in one cell at a time</p>
        <CellBoard width={W} height={H} read={() => (after.length === W * H ? after : new Uint8Array(W * H))} colours={COLOURS} redraw={[after, at].join()} label="The next generation as far as it has been worked out" overlay={(ctx, cell, w, h) => {
          ctx.fillStyle = 'rgba(100, 116, 139, 0.35)';
          ctx.fillRect(x * cell, y * cell, w - x * cell, cell);
          ctx.fillRect(0, (y + 1) * cell, w, h - (y + 1) * cell);
        }} />
      </div>
      <DemoControls>
        <Legend>
          <Swatch colour={INK.live}>alive</Swatch>
          <Swatch colour={INK.other}>the nine cells that matter</Swatch>
          <Swatch colour="#64748b">not worked out yet</Swatch>
        </Legend>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { setNow(begin()); setAfter(new Uint8Array(W * H)); setAt(3 * W + 3); setGeneration(0); }}>
          <ActionButton onClick={visit}>Next cell</ActionButton>
          <ActionButton onClick={finish}>Whole generation</ActionButton>
        </PlayButtons>
        <DemoCallout>
          This cell is {alive ? 'alive' : 'empty'} and has <strong>{n}</strong> live {n === 1 ? 'neighbour' : 'neighbours'}: {why}. {will !== alive ? 'It changes.' : 'Nothing changes here.'} The answer goes on the second board, so that cells worked out later still see the first.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
