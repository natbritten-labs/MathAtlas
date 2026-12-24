'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { GF256 } from '@/lib/codes/gf';
import { burstLoad, interleaveOrder } from '@/lib/codes/interleave';
import { rsDecode, rsEncode } from '@/lib/codes/reed-solomon';
import { Board, Cells, Key, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const TEXT = 'Damage comes in clumps, so spread it out thinly.';
const ROWS = 6;
const LETTERS = 8;
const CHECKS = 4;
const COLS = LETTERS + CHECKS;
const TOTAL = ROWS * COLS;
const WORDS = Array.from({ length: ROWS }, (_, r) => rsEncode(GF256, Array.from(TEXT.slice(LETTERS * r, LETTERS * (r + 1)), (c) => c.charCodeAt(0)), CHECKS));
const show = (v: number) => (v > 32 && v < 127 ? String.fromCharCode(v) : v === 32 ? '␣' : '▯');

/** Six short codewords, sent in order or shuffled, and one clump of damage. */
export function ShuffleGrid() {
  const [shuffled, setShuffled] = useState(false);
  const [from, setFrom] = useState(20);
  const [length, setLength] = useState(9);
  const start = Math.min(from, TOTAL - length);
  const order = useMemo(() => interleaveOrder(ROWS, COLS, shuffled), [shuffled]);
  const load = burstLoad(ROWS, COLS, shuffled, start, length);
  const damaged = new Set(order.slice(start, start + length).map(({ row, col }) => row * COLS + col));
  const results = WORDS.map((w, r) => {
    const got = w.map((v, c) => (damaged.has(r * COLS + c) ? v ^ (((r * 13 + c * 29) % 90) + 7) : v));
    const d = rsDecode(GF256, got, CHECKS);
    return { got, ok: d.ok, right: d.ok && d.word.every((v, i) => v === w[i]), word: d.word };
  });
  const lost = results.filter((r) => !r.right).length;
  const safe = Math.max(...Array.from({ length: TOTAL }, (_, i) => i + 1).filter((len) => Array.from({ length: TOTAL - len + 1 }, (_, s) => s).every((s) => burstLoad(ROWS, COLS, shuffled, s, len).every((n) => n <= CHECKS / 2))));

  return (
    <DemoFrame>
      <Board>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>On the track, in the order recorded. The clump of damage is filled in.</p>
          <Cells
            label="Symbols in track order" size={26} columns={12}
            cells={order.map(({ row, col }, i) => ({ text: col < LETTERS ? show(WORDS[row][col]) : '•', colour: col < LETTERS ? INK.data : INK.check, fill: i >= start && i < start + length ? INK.hit : undefined, label: `Track place ${i + 1}, codeword ${row + 1}${i >= start && i < start + length ? ', damaged' : ''}` }))}
          />
        </div>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>Dealt back into codewords, one to a line, and decoded</p>
          <div className="space-y-1">
            {results.map((r, i) => (
              <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Cells label={`Codeword ${i + 1}`} size={22} columns={12} cells={r.got.map((v, c) => ({ text: c < LETTERS ? (r.right ? show(r.word[c]) : show(v)) : '•', colour: c < LETTERS ? INK.data : INK.check, fill: damaged.has(i * COLS + c) ? (r.right ? INK.fixed : INK.hit) : undefined, label: `Symbol ${c + 1}` }))} />
                <span className="text-xs" style={{ color: r.right ? INK.fixed : INK.hit }}>{plural(load[i], 'hit')}: {r.right ? (load[i] ? 'repaired' : 'intact') : r.ok ? 'misread' : 'lost'}</span>
              </div>
            ))}
          </div>
        </div>
        <Key items={[[INK.data, 'letters'], [INK.check, 'checks'], [INK.hit, 'damaged'], [INK.fixed, 'damaged, then repaired']]} />
      </Board>
      <DemoControls>
        <ToggleButton pressed={shuffled} onPressedChange={setShuffled}>Shuffle before recording</ToggleButton>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Length of the damage" value={length} min={1} max={30} onValueChange={setLength} />
          <LabeledSlider label="Where it starts" value={start + 1} min={1} max={TOTAL - length + 1} onValueChange={(v) => setFrom(v - 1)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${Math.max(...load)}`} label={`most hits on one codeword (it can bear ${CHECKS / 2})`} tone={Math.max(...load) > CHECKS / 2 ? 'rose' : 'emerald'} />
          <DemoStat value={safe} label="longest clump always survived" />
        </div>
        <DemoCallout tone={lost ? 'rose' : 'emerald'}>
          {lost
            ? shuffled
              ? `Even shuffled, a clump of ${length} puts more than ${CHECKS / 2} hits on ${plural(lost, 'codeword')}. Shuffling shares damage out; it does not make it smaller.`
              : `${plural(lost, 'codeword')} took more than ${CHECKS / 2} hits and ${lost === 1 ? 'is' : 'are'} lost, while others were not touched at all. Now shuffle before recording.`
            : shuffled
              ? `The same ${length} damaged symbols now fall on ${load.filter(Boolean).length} different codewords, and each repairs its share.`
              : `This clump is small enough, or lucky enough in where it fell. Make it longer.`}
        </DemoCallout>
        <DemoNote>Each codeword is 8 letters and 4 check bytes, able to repair 2 wrong bytes. Shuffling costs no extra space. It costs time: the receiver has to wait for the whole batch before it can read the first letter.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
