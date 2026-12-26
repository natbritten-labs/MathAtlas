'use client';

import React, { useMemo, useState } from 'react';
import { childOf, findParent, ORPHANS, targetOf, type Target } from '@/lib/cellular-automata/eden';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, Legend, OptionGroup, Swatch, count, rgb, type Rgb } from '../shared/Kit';

type Board = (0 | 1 | null)[][];
const COLOURS: Rgb[] = [GROUND, rgb(INK.live), [51, 65, 85]];
const OLD: Rgb[] = [GROUND, rgb(INK.other), [51, 65, 85]];
const WORD = ['#...#.###', '##..#.#..', '#.#.#.##.', '#..##.#..', '#...#.###'];
const MOVES = [
  { id: 'smile', name: 'A face', make: (): Board => targetOf(['..####..', '.#....#.', '#.#..#.#', '#......#', '#.#..#.#', '#..##..#', '.#....#.', '..####..']) as Board },
  { id: 'letters', name: 'Letters', make: (): Board => targetOf(WORD) as Board },
  { id: 'eleven', name: 'An orphan, 2015', make: (): Board => targetOf(ORPHANS.eleven) as Board },
  { id: 'twelve', name: 'An orphan, 2016', make: (): Board => targetOf(ORPHANS.twelve) as Board },
  { id: 'fewest', name: 'An orphan, 2017', make: (): Board => targetOf(ORPHANS.fewest) as Board },
];

export function FindThePast() {
  const [id, setId] = useState('smile');
  const [board, setBoard] = useState<Board>(MOVES[0].make);
  const [forward, setForward] = useState(false);
  const w = board[0].length;
  const h = board.length;
  const { result, ms } = useMemo(() => {
    const from = performance.now();
    const r = findParent(board as Target);
    return { result: r, ms: performance.now() - from };
  }, [board]);
  const found = 'found' in result ? result.found : null;
  const checks = useMemo(() => (found ? childOf(found).every((r, y) => r.every((v, x) => board[y][x] === null || board[y][x] === v)) : false), [found, board]);
  const flat = useMemo(() => Uint8Array.from(board.flat(), (v) => (v === null ? 2 : v)), [board]);
  const past = useMemo(() => (found ? Uint8Array.from(found.flat()) : new Uint8Array((w + 2) * (h + 2)).fill(2)), [found, w, h]);
  const next = useMemo(() => (found ? childOf(found).flatMap((r) => r) : null), [found]);
  const change = (b: Board, name = 'own') => {
    setBoard(b);
    setId(name);
    setForward(false);
  };
  const shuffle = () => {
    const random = mulberry(flat.reduce((s, v, i) => (s * 3 + v + i) | 0, 7));
    change(Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => (random() < 0.5 ? 1 : 0))));
  };
  const orphan = !found;
  return (
    <DemoFrame>
      <div className="grid grid-cols-2 gap-4 p-4" style={{ background: INK.background }}>
        <div className="flex flex-col justify-end">
          <p className="mb-1 text-xs text-muted-foreground">First picture: {forward && next ? 'one step after the past' : 'your pattern. Draw on it.'}</p>
          <CellBoard width={w} height={h} read={() => (forward && next ? next : flat)} colours={COLOURS} redraw={[flat, forward].join()} label={`The pattern, ${w} by ${h} cells`} onPaint={(x, y, first) => {
            const b = board.map((r) => r.slice());
            b[y][x] = first ? (b[y][x] === 1 ? 0 : 1) : 1;
            change(b);
          }} />
        </div>
        <div className="flex flex-col justify-end">
          <p className="mb-1 text-xs text-muted-foreground">Second picture: {orphan ? 'it has no past' : 'a past for it'}</p>
          {orphan ? (
            <div className="flex items-center justify-center rounded border border-dashed border-rose-400/70 p-3 text-center text-sm text-rose-300" style={{ aspectRatio: `${w + 2} / ${h + 2}` }}>No pattern leads here</div>
          ) : (
            <CellBoard width={w + 2} height={h + 2} read={() => past} colours={OLD} redraw={past} label="A pattern that turns into yours" overlay={(ctx, cell) => {
              ctx.strokeStyle = INK.live;
              ctx.lineWidth = 2;
              ctx.strokeRect(cell, cell, w * cell, h * cell);
            }} />
          )}
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Swatch colour={INK.live}>live now</Swatch>
          <Swatch colour={INK.other}>live one step earlier</Swatch>
          {board.flat().includes(null) && <Swatch colour="#334155">either will do</Swatch>}
        </Legend>
        <OptionGroup aria-label="Pattern" value={id} onValueChange={(v) => { const m = MOVES.find((p) => p.id === v); if (m) change(m.make(), v); }} options={[...MOVES.map((m) => ({ value: m.id, label: m.name })), ...(id === 'own' ? [{ value: 'own', label: 'Yours' }] : [])]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setForward(!forward)} disabled={orphan}>{forward ? 'Back to your pattern' : 'Run the past one step'}</ActionButton>
          <ActionButton onClick={shuffle}>Random 9 × 9</ActionButton>
          <ActionButton onClick={() => change(Array.from({ length: 9 }, () => new Array<0>(9).fill(0)))}>Empty 9 × 9</ActionButton>
        </div>
        <DemoCallout>
          {orphan
            ? `Every possible past has been ruled out, whatever surrounds the pattern. It can never appear in Life, unless somebody puts it there at the start. ${id === 'own' ? 'You have found one yourself.' : 'Change a single cell and look again.'}`
            : `Here is a pattern that turns into ${id === 'own' ? 'yours' : 'this one'}${checks ? ', checked by running it' : ''}. The gold frame marks where your pattern will be. There are usually a great many pasts; this is only one of them.`}
        </DemoCallout>
        <DemoNote>The search took {ms < 1 ? 'less than a millisecond' : `${count(Math.round(ms))} milliseconds`}. It goes through the pattern cell by cell and keeps all fillings of the last two rows that can still work, up to {count(2 ** (2 * (Math.min(w, h) + 2)))} of them. The orphans are by Steven Eker, as listed by Achim Flammenkamp.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
