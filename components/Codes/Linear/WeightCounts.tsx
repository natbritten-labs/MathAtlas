'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { golayGenerators } from '@/lib/sphere-packing/golay';
import { dualRows, fromBits, macWilliams, span, undetectedChance, weightCounts } from '@/lib/codes/linear';
import { makeRng } from '@/lib/codes/random';
import { Board, Caption, Key, Panels, PixelSvg, percent, scientific } from '../shared/Kit';
import { RateChart } from '../shared/RateChart';
import { INK } from '../shared/palette';

const GUIDE = '#94a3b8';
const read = (rows: readonly string[]) => rows.map((r) => fromBits(Array.from(r, Number)));
const identity = (k: number, tail: (i: number) => number) => Array.from({ length: k }, (_, i) => (1 << i) | (tail(i) << k));

const randomRows = () => {
  const rng = makeRng(12);
  return identity(6, () => Math.floor(rng() * 64));
};

const CODES = [
  { id: 'parity', name: 'One parity bit', n: 8, rows: identity(7, () => 1) },
  { id: 'hamming', name: 'Hamming, 7 bits', n: 7, rows: read(['1000011', '0100101', '0010110', '0001111']) },
  { id: 'hamming15', name: 'Hamming, 15 bits', n: 15, rows: identity(11, (i) => [3, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15][i]) },
  { id: 'random', name: 'Random, 12 bits', n: 12, rows: randomRows() },
  { id: 'golay', name: 'Golay, 24 bits', n: 24, rows: golayGenerators() },
] as const;
type CodeId = (typeof CODES)[number]['id'];

function Bars({ counts, colour, label }: { counts: readonly number[]; colour: string; label: string }) {
  const top = Math.max(...counts);
  const n = counts.length - 1;
  return (
    <PixelSvg height={170} label={label}>
      {(w) => {
        const cell = w / (n + 1);
        return counts.map((c, i) => {
          // Square-root heights keep a single word visible beside thousands.
          const h = 110 * Math.sqrt(c / top);
          return (
            <g key={i}>
              <rect x={i * cell + 1} y={136 - h} width={Math.max(2, cell - 2)} height={h} fill={colour} />
              {c > 0 && <text x={(i + 0.5) * cell} y={130 - h} fontSize={11} textAnchor="middle" fill={INK.text}>{c}</text>}
              {(n < 13 || i % 4 === 0) && <text x={(i + 0.5) * cell} y={152} fontSize={11} textAnchor="middle" fill={INK.dim}>{i}</text>}
            </g>
          );
        });
      }}
    </PixelSvg>
  );
}

/** Counting codewords by weight predicts how often damage goes unnoticed. */
export function WeightCounts() {
  const [id, setId] = useState<CodeId>('hamming');
  const [noise, setNoise] = useState(5);
  const code = CODES.find((c) => c.id === id)!;
  const { n } = code;
  const k = code.rows.length;
  const counts = useMemo(() => weightCounts(span(code.rows), n), [code.rows, n]);
  const dual = useMemo(() => macWilliams(counts), [counts]);
  const listed = useMemo(() => weightCounts(span(dualRows(code.rows, n)), n), [code.rows, n]);
  const agree = dual.every((v, i) => v === listed[i]);
  const p = noise / 100;
  const missed = undetectedChance(counts, p);
  const d = counts.findIndex((c, i) => i > 0 && c > 0);
  const curve = useMemo(() => Array.from({ length: 60 }, (_, i) => 0.5 * ((i + 1) / 60)).map((x) => [x, undetectedChance(counts, x)] as const), [counts]);

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>First picture: how many codewords have each number of ones</Caption>
            <Bars counts={counts} colour={INK.data} label={`Codewords by number of ones: ${counts.map((c, i) => (c ? `${c} with ${i}` : '')).filter(Boolean).join(', ')}.`} />
          </div>
          <div>
            <Caption>Second picture: the same count for the words that check it</Caption>
            <Bars counts={dual} colour={INK.check} label={`Check words by number of ones: ${dual.map((c, i) => (c ? `${c} with ${i}` : '')).filter(Boolean).join(', ')}.`} />
          </div>
        </Panels>
        <Caption>Third picture: the chance that damage goes completely unnoticed</Caption>
        <RateChart
          height={240} decades={10} x={[0, 0.5]} xTicks={[0, 0.1, 0.2, 0.3, 0.4, 0.5]} xLabel="chance that each bit flips" yLabel="unnoticed" marker={p}
          series={[{ name: 'unnoticed', colour: INK.fooled, line: curve }, { name: 'random', colour: GUIDE, dashed: true, line: [[0, 2 ** (k - n)], [0.5, 2 ** (k - n)]] }]}
          label={`At ${noise}% flips, damage goes unnoticed with chance ${percent(missed)}.`}
        />
        <Key items={[[INK.data, 'codewords'], [INK.check, 'check words'], [INK.fooled, 'damage that no check notices'], [GUIDE, `one in ${(2 ** (n - k)).toLocaleString('en-US')}: chance that pure garbage passes`], [INK.picked, 'your noise']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Code" value={id} onValueChange={setId} options={CODES.map((c) => ({ value: c.id, label: c.name }))} />
        <LabeledSlider label="Chance that each bit flips" value={noise} displayValue={`${noise}%`} min={1} max={50} onValueChange={setNoise} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${k} of ${n}`} label="bits carry data" />
          <DemoStat value={d} label="distance" />
          <DemoStat value={percent(missed)} label="of words damaged unnoticed" tone="amber" />
          <DemoStat value={(2 ** (n - k)).toLocaleString('en-US')} label="check words" />
        </div>
        <DemoCallout>
          {`Damage slips past only if it turns one codeword into another, so it must look like a codeword itself. The lightest have ${d} ones and there are ${counts[d].toLocaleString('en-US')} of them, which is why the chance is about ${counts[d].toLocaleString('en-US')} times p to the power ${d} for small p. At ${noise}% that rough rule gives ${percent(Math.min(1, counts[d] * p ** d))}; the exact answer is ${percent(missed)}.`}
        </DemoCallout>
        <DemoNote>
          The second picture was worked out from the first by MacWilliams’ formula, without listing the check words. Listing all {(2 ** (n - k)).toLocaleString('en-US')} of them as well gives {agree ? 'the same counts' : 'different counts'}. Bar
          heights follow the square root of the count so that small ones stay visible. {missed < 1e-9 ? `The chance now is ${scientific(missed)}.` : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
