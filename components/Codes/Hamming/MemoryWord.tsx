'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { addressOf, isPowerOfTwo, secDedDecode, secDedEncode, tripleFates } from '@/lib/codes/hamming';
import { makeRng, sample } from '@/lib/codes/random';
import { Board, Cells, Ink, Key, TextField, percent } from '../shared/Kit';
import { INK } from '../shared/palette';

const LETTERS = 8;
const SIZE = 72;
const toBits = (text: string) => Array.from(text.padEnd(LETTERS, ' '), (c) => c.charCodeAt(0)).flatMap((v) => Array.from({ length: 8 }, (_, j) => (v >> (7 - j)) & 1));
const dataOf = (word: readonly number[]) => word.slice(0, -1).filter((_, i) => !isPowerOfTwo(i + 1));
function toText(bits: readonly number[]) {
  return Array.from({ length: LETTERS }, (_, k) => {
    const v = bits.slice(8 * k, 8 * k + 8).reduce((s, b) => 2 * s + b, 0);
    return v >= 33 && v < 127 ? String.fromCharCode(v) : v === 32 ? '␣' : '▯';
  }).join('');
}

/** One 72-bit word of error-correcting memory: 64 data bits, seven address checks, one overall check. */
export function MemoryWord() {
  const [text, setText] = useState('Hamming!');
  const [hits, setHits] = useState<ReadonlySet<number>>(new Set([42]));
  const [seed, setSeed] = useState(1);
  const sent = useMemo(() => secDedEncode(toBits(text)), [text]);
  const got = sent.map((b, i) => (hits.has(i) ? b ^ 1 : b));
  const out = secDedDecode(got);
  const address = addressOf(got.slice(0, -1));
  const odd = got.reduce((a, b) => a ^ b, 0);
  const correct = out.word.every((b, i) => b === sent[i]);
  const triples = useMemo(() => tripleFates(SIZE), []);
  const strike = (n: number) => {
    setHits(new Set(sample(SIZE, n, makeRng(500 + seed))));
    setSeed((s) => s + 1);
  };

  return (
    <DemoFrame>
      <Board>
        <Cells
          label="72 bits of memory"
          size={34}
          columns={12}
          cells={got.map((b, i) => {
            const place = i === SIZE - 1 ? 'all' : String(i + 1);
            const check = i === SIZE - 1 || isPowerOfTwo(i + 1);
            const blamed = out.flipped === i;
            return {
              text: b, below: place, colour: check ? INK.check : INK.data,
              fill: hits.has(i) ? (blamed ? INK.fixed : INK.hit) : blamed ? INK.fooled : undefined,
              label: `Place ${place}: ${b}${hits.has(i) ? ', flipped' : ''}${blamed ? ', the decoder flips it back' : ''}. Press to flip.`,
            };
          })}
          onPick={(i) => setHits((old) => { const next = new Set(old); if (!next.delete(i)) next.add(i); return next; })}
        />
        <div className="font-mono text-sm">
          <p>
            failed checks: {[64, 32, 16, 8, 4, 2, 1].map((v) => <Ink key={v} c={address & v ? INK.hit : INK.dim}>{address & v ? 1 : 0}</Ink>)} = place {address || 'none'}
          </p>
          <p>overall count of ones: <Ink c={odd ? INK.hit : INK.fixed}>{odd ? 'odd' : 'even'}</Ink></p>
          <p>memory holds “{toText(dataOf(got))}”, program receives <Ink c={out.verdict.startsWith('two') ? INK.hit : correct ? INK.fixed : INK.fooled}>{out.verdict.startsWith('two') ? 'an alarm' : `“${toText(dataOf(out.word))}”`}</Ink></p>
        </div>
        <Key items={[[INK.data, 'data'], [INK.check, 'check'], [INK.fixed, 'flipped, and repaired'], [INK.hit, 'flipped'], [INK.fooled, 'innocent, but “repaired” by mistake']]} />
      </Board>
      <DemoControls>
        <TextField label="Eight letters to store" value={text} maxLength={LETTERS} onChange={(t) => setText(t.replace(/[^\x20-\x7e]/g, ''))} />
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3].map((n) => <ActionButton key={n} primary={n === 1} onClick={() => strike(n)}>Flip {['one', 'two', 'three'][n - 1]} at random</ActionButton>)}
          <ActionButton onClick={() => setHits(new Set())}>Undo all damage</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${SIZE} of ${SIZE}`} label="single flips repaired" tone="emerald" />
          <DemoStat value={((SIZE * (SIZE - 1)) / 2).toLocaleString('en-US')} label="double flips, all reported" />
          <DemoStat value={percent(triples.misrepaired / (triples.misrepaired + triples.reported))} label="of triple flips “repaired” wrongly" tone="rose" />
        </div>
        <DemoCallout tone={out.verdict === 'repaired' && !correct ? 'rose' : correct ? 'emerald' : 'amber'}>
          {hits.size === 0
            ? 'All checks pass. Press any bit, as a stray particle might.'
            : out.verdict.startsWith('two')
              ? odd
                ? `The failed checks spell ${address}, and there is no such place. The memory reports an error it cannot repair, and the computer stops rather than use bad data.`
                : 'The checks fail, yet the overall count is even. One flip cannot do that, so the memory reports an error it cannot repair, and the computer stops rather than use bad data.'
              : out.verdict === 'repaired' && correct
                ? `Read the failed checks as a binary number and you get ${address || '0: the overall check itself'}${address ? `, the address of the flipped bit` : ''}. The memory flips it back and the program never knows.`
                : out.verdict === 'repaired'
                  ? `${hits.size} flips add up to an odd count and point at place ${address || 'zero'}, ${out.flipped !== null && hits.has(out.flipped) ? 'which was only one of them. The memory repairs that one, passes on the rest, and believes all is well.' : 'an innocent bit. The memory “repairs” it, and now more bits are wrong.'} This is the limit of the code.`
                  : `${hits.size} flips have turned the word into another valid one. Every check passes and nobody is warned.`}
        </DemoCallout>
        <DemoNote>
          Places 1, 2, 4, 8, 16, 32 and 64 are checks. The check at 4, for example, covers every place whose binary number has a 4 in it. The last bit makes the whole word even. Server memory commonly stores 72 bits for every 64 of data;
          real chips use other arrangements of the same strength that need fewer gates. All 59,640 triple flips were tried for the last figure.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
