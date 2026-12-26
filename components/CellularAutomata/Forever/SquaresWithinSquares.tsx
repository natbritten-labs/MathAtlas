'use client';

import React, { useMemo, useState } from 'react';
import { newBoard, stepBoard } from '@/lib/cellular-automata/board';
import { soup } from '@/lib/cellular-automata/census';
import { Hashlife, jump } from '@/lib/cellular-automata/hashlife';
import { GROWERS } from '@/lib/cellular-automata/patterns';
import { PARTS } from '@/lib/cellular-automata/parts';
import { readPattern } from '@/lib/cellular-automata/rle';
import { LIFE } from '@/lib/cellular-automata/rules';
import { CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, GROUND, INK, OptionGroup, Stats, count, rgb, share } from '../shared/Kit';

const N = 128;
const LIVE = rgb(INK.live);
const PATTERNS = {
  ten: { name: 'A trail of blocks', cells: () => readPattern(GROWERS[0].rle).cells, time: 1536 },
  gun: { name: 'A stream of gliders', cells: () => readPattern(PARTS.gosper.rle).cells, time: 480 },
  soup: { name: 'A random patch', cells: () => soup(N, 5), time: 0 },
};
type Id = keyof typeof PATTERNS;

/** The busiest part of the pattern at the chosen time. */
function boardOf(id: Id): Uint8Array {
  const p = PATTERNS[id];
  const life = new Hashlife(p.cells());
  jump(life, p.time);
  const cells = life.cells();
  // The window with the most cells in it, moved in steps of 32.
  const crowd = new Map<string, number>();
  for (const [x, y] of cells) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const k = `${Math.floor(x / 32) - i},${Math.floor(y / 32) - j}`;
      crowd.set(k, (crowd.get(k) ?? 0) + 1);
    }
  }
  const [x0, y0] = [...crowd].sort((a, b) => b[1] - a[1])[0][0].split(',').map((v) => 32 * +v);
  const out = new Uint8Array(N * N);
  for (const [x, y] of cells) if (x >= x0 && y >= y0 && x < x0 + N && y < y0 + N) out[(y - y0) * N + x - x0] = 1;
  return out;
}

export function SquaresWithinSquares() {
  const [id, setId] = useState<Id>('ten');
  const [size, setSize] = useState(16);
  const [pick, setPick] = useState<[number, number]>([64, 64]);
  const cells = useMemo(() => boardOf(id), [id]);
  const per = N / size;
  const { names, kinds } = useMemo(() => {
    const known = new Map<string, number>();
    const names: string[] = [];
    for (let j = 0; j < per; j++) {
      for (let i = 0; i < per; i++) {
        let s = '';
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) s += cells[(j * size + y) * N + i * size + x];
        names.push(s);
        known.set(s, (known.get(s) ?? 0) + 1);
      }
    }
    return { names, kinds: known };
  }, [cells, size, per]);
  const [pi, pj] = [Math.min(per - 1, Math.floor(pick[0] / size)), Math.min(per - 1, Math.floor(pick[1] / size))];
  const chosen = names[pj * per + pi];
  const same = kinds.get(chosen)!;
  const empty = !chosen.includes('1');
  const future = useMemo(() => {
    const b = newBoard(size, size);
    b.cells = Uint8Array.from(chosen, Number);
    for (let t = 0; t < size / 4; t++) stepBoard(b, LIFE, false);
    return b.cells;
  }, [chosen, size]);
  const now = useMemo(() => Uint8Array.from(chosen, Number), [chosen]);
  const middle = (i: number) => {
    const [x, y] = [i % size, Math.floor(i / size)];
    return x >= size / 4 && y >= size / 4 && x < (3 * size) / 4 && y < (3 * size) / 4;
  };
  const paint = (v: number, data: Uint8ClampedArray, at: number, dim: boolean) => {
    const c = v ? LIVE : GROUND;
    for (let k = 0; k < 3; k++) data[at + k] = dim ? 30 : c[k];
  };
  return (
    <DemoFrame>
      <div className="mx-auto w-full max-w-[560px]">
        <CellBoard
          width={N}
          height={N}
          read={() => cells}
          colours={(v, data, at, i) => {
            const here = names[Math.floor(Math.floor(i / N) / size) * per + Math.floor((i % N) / size)];
            const lit = here === chosen;
            const c = v ? LIVE : lit ? [38, 52, 92] : GROUND;
            for (let k = 0; k < 3; k++) data[at + k] = c[k];
          }}
          redraw={[id, size, pi, pj].join()}
          label="A pattern cut into equal squares. Choose a square to mark all that match it."
          onPaint={(x, y) => setPick([x, y])}
          overlay={(ctx, cell, w) => {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let k = 1; k < per; k++) {
              ctx.moveTo(k * size * cell, 0);
              ctx.lineTo(k * size * cell, w);
              ctx.moveTo(0, k * size * cell);
              ctx.lineTo(w, k * size * cell);
            }
            ctx.stroke();
            names.forEach((s, k) => {
              if (s !== chosen) return;
              const mine = k === pj * per + pi;
              ctx.strokeStyle = mine ? '#ffffff' : INK.other;
              ctx.lineWidth = mine ? 3 : 1.5;
              ctx.strokeRect((k % per) * size * cell + 1, Math.floor(k / per) * size * cell + 1, size * cell - 2, size * cell - 2);
            });
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Pattern" value={id} onValueChange={(v) => { setId(v); setPick([64, 64]); }} options={(Object.keys(PATTERNS) as Id[]).map((k) => ({ value: k, label: PATTERNS[k].name }))} />
        <OptionGroup aria-label="Size of the squares" value={size} onValueChange={setSize} options={[4, 8, 16, 32].map((s) => ({ value: s, label: `${s} × ${s}` }))} />
        <Stats>
          <DemoStat value={count(per * per)} label="squares on the board" />
          <DemoStat value={count(kinds.size)} label="different ones" />
          <DemoStat value={share(1 - kinds.size / (per * per))} label="saved by storing each once" />
          <DemoStat value={count(same)} label={same === 1 ? 'square like the chosen one' : 'squares like the chosen one'} />
        </Stats>
        <div className="grid grid-cols-2 gap-3 sm:max-w-md">
          <div>
            <p className="mb-1 text-xs text-muted-foreground">The chosen square, now</p>
            <CellBoard width={size} height={size} read={() => now} colours={(v, d, at) => paint(v, d, at, false)} redraw={chosen} label="The chosen square now" />
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Its middle, {size / 4} {size === 4 ? 'generation' : 'generations'} on</p>
            <CellBoard width={size} height={size} read={() => future} colours={(v, d, at, i) => paint(v, d, at, !middle(i))} redraw={chosen} label={`The middle of that square ${size / 4} generations later`} />
          </div>
        </div>
        <DemoCallout>
          {empty ? 'You have chosen an empty square. All empty squares are stored as one. ' : same > 1 ? `The same square appears ${count(same)} times. Its future is worked out once and looked up for the others. ` : 'This square appears only once here, so there is nothing to look up yet. Its future will be remembered in case it comes back. '}
          The grey border of the second picture depends on cells outside the square, so it is left open.
        </DemoCallout>
        <DemoNote>Tap a square, or use the arrow keys and Space. In {size / 4} {size === 4 ? 'generation' : 'generations'} nothing from outside can reach the middle half of a {size} × {size} square.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
