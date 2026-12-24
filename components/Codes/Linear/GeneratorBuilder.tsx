'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bitsOf, fromBits, minWeight, popcount, rank, span } from '@/lib/codes/linear';
import { Board, Cells, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const N = 7;
const read = (rows: readonly string[]) => rows.map((r) => fromBits(Array.from(r, Number)));
const PRESETS = [
  { name: 'Start over', rows: read(['1000000', '0100000', '0010000']) },
  { name: 'Say it twice', rows: read(['1001000', '0100100', '0010010']) },
  { name: 'Four apart', rows: read(['1000111', '0101011', '0011101']) },
  { name: 'Hamming', rows: read(['1000011', '0100101', '0010110', '0001111']) },
];

/** Rows of bits, and every sum of them. */
export function GeneratorBuilder() {
  const [rows, setRows] = useState<number[]>(PRESETS[1].rows);
  const [message, setMessage] = useState<number[]>([1, 1, 0, 0]);
  const k = rows.length;
  const words = span(rows);
  const mine = message.slice(0, k).reduce((w, b, i) => (b ? w ^ rows[i] : w), 0);
  const index = fromBits(message.slice(0, k));
  const real = rank(rows);
  const d = real < k ? 0 : minWeight(words);

  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs" style={{ color: INK.dim }}>Message bit, and the row it switches on. Press any bit to change it.</p>
            {rows.map((row, i) => (
              <div key={i} className="flex items-center gap-2">
                <Cells label={`Message bit ${i + 1}`} size={32} cells={[{ text: message[i], fill: message[i] ? INK.picked : undefined, colour: INK.picked, label: `Message bit ${i + 1} is ${message[i]}. Press to change.` }]} onPick={() => setMessage((m) => m.map((b, j) => (i === j ? b ^ 1 : b)))} />
                <Cells
                  label={`Row ${i + 1}`} size={32}
                  cells={bitsOf(row, N).map((b, c) => ({ text: b, colour: b ? INK.data : INK.dim, dim: !message[i], label: `Row ${i + 1}, place ${c + 1}: ${b}. Press to change.` }))}
                  onPick={(c) => setRows((rs) => rs.map((r, j) => (i === j ? r ^ (1 << c) : r)))}
                />
              </div>
            ))}
            <div className="flex items-center gap-2 border-t pt-2" style={{ borderColor: INK.faint }}>
              <span className="w-8 text-center text-xs" style={{ color: INK.dim }}>sum</span>
              <Cells label="The codeword" size={32} cells={bitsOf(mine, N).map((b, c) => ({ text: b, fill: b ? INK.data : undefined, colour: INK.data, label: `Codeword place ${c + 1}: ${b}` }))} />
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs" style={{ color: INK.dim }}>All {words.length} codewords, each with its number of ones</p>
            <div className="grid w-fit grid-cols-2 gap-x-6 font-mono text-sm">
              {words.map((w, i) => {
                const weight = popcount(w);
                const lightest = w !== 0 ? weight === d : i !== 0;
                return (
                  <span key={i} style={{ color: i === index ? INK.picked : INK.text }}>
                    {bitsOf(w, N).join('')} <span style={{ color: lightest ? INK.hit : INK.dim }}>{weight}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
        <Key items={[[INK.picked, 'your message and its codeword'], [INK.data, 'ones'], [INK.hit, 'the lightest codewords, which set the distance']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => <ActionButton key={p.name} onClick={() => setRows([...p.rows])}>{p.name}</ActionButton>)}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${k} of ${N}`} label="bits carry data" />
          <DemoStat value={real < k ? '0' : d} label="distance" tone={d >= 3 ? 'emerald' : 'amber'} />
          <DemoStat value={real < k ? 'none' : Math.floor((d - 1) / 2)} label="flips it can repair" />
        </div>
        <DemoCallout tone={d >= 3 ? 'emerald' : 'amber'}>
          {real < k
            ? 'Some row is a sum of the others, or empty, so different messages give the same word. Change a bit to set them apart.'
            : d >= 3
              ? `Every nonzero codeword has at least ${d} ones, so any two codewords differ in at least ${d} places. One flip can always be repaired${d >= 4 ? ', and two always noticed' : ''}.`
              : `Some codeword has only ${d === 1 ? 'one 1' : 'two ones'}, so it differs from 0000000 in ${d === 1 ? 'one place: a single flip can turn one valid word into another' : 'two places: a flip is noticed but cannot be repaired'}. Change the rows to lift the lightest word.`}
        </DemoCallout>
        <DemoNote>Adding rows is done place by place, and 1 + 1 = 0. The word for a message is the sum of the rows its ones switch on.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
