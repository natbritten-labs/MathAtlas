'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bscCapacity, estimate } from '@/lib/codes/channel';
import { randomBookTrial } from '@/lib/codes/limits';
import { makeRng } from '@/lib/codes/random';
import { Axes, Board, Key, PixelSvg, linear, percent } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useSimulation } from '../shared/simulation';

const LENGTHS = [4, 8, 12, 16, 20, 24];
const EACH = 4000;
type Rate = '1/4' | '1/2';
const VALUE: Record<Rate, number> = { '1/4': 1 / 4, '1/2': 1 / 2 };

/** Codebooks of words chosen by coin tosses, decoded by comparing with every word. */
export function RandomBooks() {
  const board = useRef<HTMLDivElement>(null);
  const [rate, setRate] = useState<Rate>('1/4');
  const [flip, setFlip] = useState(8);
  const p = flip / 100;
  const tally = useSimulation(
    board, `${rate}/${flip}`,
    () => ({ rng: makeRng(flip + 1), turn: 0, seen: LENGTHS.map(() => ({ trials: 0, errors: 0 })) }),
    (t) => {
      const i = t.turn++ % LENGTHS.length;
      const n = LENGTHS[i];
      const c = t.seen[i];
      if (c.trials >= EACH) return;
      c.trials++;
      if (!randomBookTrial(n, Math.round(n * VALUE[rate]), p, t.rng)) c.errors++;
    },
    (t) => t.seen.every((c) => c.trials >= EACH),
  );
  const rows = tally.seen.map((c) => estimate(c.errors, c.trials));
  const capacity = bscCapacity(p);
  const below = VALUE[rate] < capacity;
  const last = rows[rows.length - 1];

  return (
    <DemoFrame>
      <Board boardRef={board}>
        <PixelSvg height={280} label={`Chance of losing a word for random codebooks of growing length. At length 24 it is ${last.errors ? percent(last.rate) : `under ${percent(last.high)}`}.`}>
          {(w, h) => {
            const box = { left: 44, right: w - 12, top: 12, bottom: h - 36 };
            const x = linear(2, 26, box.left, box.right);
            const y = linear(0, 1, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={LENGTHS} yTicks={[0, 0.25, 0.5, 0.75, 1]} xLabel="length of the words" yLabel="words lost" formatX={(v) => String(v)} formatY={(v) => `${Math.round(100 * v)}%`} />
                {rows.map((r, i) => r.trials > 0 && (
                  <g key={i}>
                    <rect x={x(LENGTHS[i]) - 14} width={28} y={y(r.rate)} height={box.bottom - y(r.rate)} fill={below ? INK.fixed : INK.hit} opacity={0.75} />
                    <line x1={x(LENGTHS[i])} x2={x(LENGTHS[i])} y1={y(r.low)} y2={y(r.high)} stroke={INK.text} strokeWidth={2} />
                    <text x={x(LENGTHS[i])} y={y(r.high) - 6} fontSize={11} textAnchor="middle" fill={INK.text}>{r.errors ? percent(r.rate) : `under ${percent(r.high)}`}</text>
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[below ? INK.fixed : INK.hit, below ? 'slower than the limit' : 'faster than the limit'], [INK.text, '95% interval']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Share of the line that is data</p>
            <OptionGroup aria-label="Rate" value={rate} onValueChange={setRate} options={[{ value: '1/4', label: 'A quarter' }, { value: '1/2', label: 'A half' }]} />
          </div>
          <LabeledSlider label="Chance that each bit flips" value={flip} displayValue={`${flip}%`} min={1} max={35} onValueChange={setFlip} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(capacity)} label="the most that could be data" tone={below ? 'emerald' : 'rose'} />
          <DemoStat value={(2 ** (24 * VALUE[rate])).toLocaleString('en-US')} label="words to compare at length 24" />
          <DemoStat value={rate === '1/2' ? '10¹⁵⁰' : '10⁷⁵'} label="words to compare at length 1,000, roughly" tone="rose" />
        </div>
        <DemoCallout tone={below ? 'emerald' : 'rose'}>
          {below
            ? `Asking for ${percent(VALUE[rate])} when up to ${percent(capacity)} is possible. ${VALUE[rate] < capacity * 0.8 ? 'Words chosen by tossing coins, with no design at all, get better as they get longer.' : 'This close to the limit improvement is very slow, and lengths like these are too short to show it.'}`
            : `Asking for ${percent(VALUE[rate])} when only ${percent(capacity)} is possible. Longer words make matters worse, and no choice of code would help.`}
        </DemoCallout>
        <DemoNote>Every trial tosses a fresh codebook, sends one word and picks the nearest in the book; a tie counts as lost. There are {EACH.toLocaleString('en-US')} trials for each length. Here {tally.seen.reduce((n, c) => n + c.trials, 0).toLocaleString('en-US')} have been done.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
