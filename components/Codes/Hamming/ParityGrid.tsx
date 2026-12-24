'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { makeRng, sample } from '@/lib/codes/random';
import { Board, Cells, Key, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const SIDE = 6;
const DATA = SIDE - 1;
const TOTAL = SIDE * SIDE;
const PATTERN = [1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1];
const range = Array.from({ length: SIDE }, (_, i) => i);

/** The square with its last row and column filled so that every row and column has an even number of ones. */
function complete(data: readonly number[]): number[] {
  const g = new Array<number>(TOTAL).fill(0);
  data.forEach((b, i) => { g[Math.floor(i / DATA) * SIDE + (i % DATA)] = b; });
  for (let r = 0; r < DATA; r++) g[r * SIDE + DATA] = range.slice(0, DATA).reduce((s, c) => s ^ g[r * SIDE + c], 0);
  for (let c = 0; c < SIDE; c++) g[DATA * SIDE + c] = range.slice(0, DATA).reduce((s, r) => s ^ g[r * SIDE + c], 0);
  return g;
}
const SENT = complete(PATTERN);

/** Row and column checks pointing at a flipped bit. */
export function ParityGrid() {
  const [hits, setHits] = useState<ReadonlySet<number>>(new Set([14]));
  const [seed, setSeed] = useState(1);
  const got = SENT.map((b, i) => (hits.has(i) ? b ^ 1 : b));
  const badRows = range.filter((r) => range.reduce((s, c) => s ^ got[r * SIDE + c], 0));
  const badCols = range.filter((c) => range.reduce((s, r) => s ^ got[r * SIDE + c], 0));
  const suspect = badRows.length === 1 && badCols.length === 1 ? badRows[0] * SIDE + badCols[0] : null;
  const right = suspect !== null && hits.size === 1;
  const flipSome = (n: number) => {
    setHits(new Set(sample(TOTAL, n, makeRng(seed))));
    setSeed((s) => s + 1);
  };
  const rectangle = () => setHits(new Set([7, 10, 25, 28]));

  return (
    <DemoFrame>
      <Board>
        <div className="mx-auto w-fit space-y-1">
          <div className="flex gap-2">
            <Cells
              label="Six by six grid of bits. The last row and column are checks."
              size={38}
              columns={SIDE}
              cells={got.map((b, i) => {
                const check = i % SIDE === DATA || i >= DATA * SIDE;
                return {
                  text: b,
                  colour: i === suspect ? INK.picked : check ? INK.check : INK.data,
                  fill: i === suspect ? INK.picked : undefined,
                  label: `Row ${Math.floor(i / SIDE) + 1}, column ${(i % SIDE) + 1}: ${b}${i === suspect ? ', the suspect' : ''}. Press to flip.`,
                };
              })}
              onPick={(i) => setHits((old) => { const next = new Set(old); if (!next.delete(i)) next.add(i); return next; })}
            />
            <div className="flex flex-col gap-1" aria-hidden>
              {range.map((r) => <span key={r} className="flex h-[38px] items-center text-xs" style={{ color: badRows.includes(r) ? INK.hit : INK.fixed }}>{badRows.includes(r) ? 'odd' : 'even'}</span>)}
            </div>
          </div>
          <div className="grid w-fit gap-1" style={{ gridTemplateColumns: `repeat(${SIDE}, minmax(0, 38px))` }} aria-hidden>
            {range.map((c) => <span key={c} className="text-center text-xs" style={{ color: badCols.includes(c) ? INK.hit : INK.fixed }}>{badCols.includes(c) ? 'odd' : 'even'}</span>)}
          </div>
        </div>
        <Key items={[[INK.data, 'data'], [INK.check, 'check'], [INK.picked, 'where the failed checks cross'], [INK.hit, 'an odd count, which should not happen']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => flipSome(1)}>Flip one in secret</ActionButton>
          <ActionButton onClick={() => flipSome(2)}>Flip two in secret</ActionButton>
          <ActionButton onClick={rectangle}>Flip four corners</ActionButton>
          <ActionButton onClick={() => setHits(new Set())}>Undo all damage</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={badRows.length} label="rows failing" tone={badRows.length ? 'rose' : 'emerald'} />
          <DemoStat value={badCols.length} label="columns failing" tone={badCols.length ? 'rose' : 'emerald'} />
          <DemoStat value={hits.size} label="bits really flipped" />
        </div>
        <DemoCallout tone={hits.size === 0 || right ? 'emerald' : 'amber'}>
          {hits.size === 0
            ? 'Every row and every column holds an even number of ones. Press any square to flip it, checks included.'
            : badRows.length + badCols.length === 0
              ? `${plural(hits.size, 'bit')} flipped and every check still passes. The changes cancel in each row and each column, so this damage is invisible.`
              : right
                ? `One row and one column fail, and they cross at the flipped bit. Flip it back and the message is whole.${suspect! % SIDE === DATA || suspect! >= DATA * SIDE ? ' This time the damage was in a check, not in the data.' : ''}`
                : suspect !== null
                  ? `The checks point at one square, but ${hits.size} bits were flipped. A decoder that trusts them makes matters worse.`
                  : `The checks see that something is wrong, but the failures fit more than one explanation${badRows.length === 2 && badCols.length === 2 ? ': either pair of opposite corners would do it' : ''}. All this grid can do is ask for the message again.`}
        </DemoCallout>
        <DemoNote>25 bits of data and 11 checks, 36 bits in all. Each check in the last column makes its row even, and each check in the last row makes its column even.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
