'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { BloomFilter, bloomFalsePositiveRate } from '@/lib/data-structures/sketches';
import { aliceFrequencies, wordsOf } from '@/lib/data-structures/trie';
import { Cells } from '../shared/Cells';
import { INK } from '../shared/palette';

const M = 64;
const MAX_WORDS = 40;
const START = ['alice', 'rabbit', 'watch', 'well', 'bottle', 'key'];

/** A 64-bit Bloom filter you fill with words and then question. */
export function BloomDemo() {
  const [k, setK] = useState(3);
  const [words, setWords] = useState<string[]>(START);
  const [text, setText] = useState('alice');
  const filter = useMemo(() => {
    const f = new BloomFilter(M, k);
    for (const w of words) f.add(w);
    return f;
  }, [words, k]);
  const query = text.trim().toLowerCase().slice(0, 30);
  const spots = useMemo(() => new Set(query ? filter.positions(query) : []), [filter, query]);
  const says = query ? filter.mightContain(query) : false;
  const truth = words.includes(query);
  const missing = [...spots].filter((i) => !filter.bits[i]);
  // A word of the chapter, not stored, that the filter wrongly reports.
  const impostor = useMemo(() => aliceFrequencies().find(({ word }) => !words.includes(word) && word !== query && filter.mightContain(word))?.word ?? null, [filter, words, query]);
  let callout: string;
  if (!query) callout = 'Type a word to test.';
  else if (!says) callout = `“${query}” is certainly not stored: ${missing.length === 1 ? `bit ${missing[0]} is` : `bits ${missing.join(', ')} are`} off, and storing it would have turned ${missing.length === 1 ? 'it' : 'them'} on.`;
  else if (truth) callout = `“${query}” was stored, so all its bits are on. The filter answers “probably”: it cannot tell this from a coincidence.`;
  else callout = `A false positive. “${query}” was never stored, but every bit it needs was turned on by other words. The filter says “probably” and is wrong.`;
  return (
    <DemoFrame>
      <Cells
        label={`A Bloom filter of ${M} bits with ${words.length} words stored`}
        cells={Array.from(filter.bits, (b, i) => ({ text: String(b), fill: spots.has(i) ? (b ? (says && !truth ? INK.wrong : INK.done) : INK.current) : b ? INK.item : INK.empty, ink: b || spots.has(i) ? undefined : INK.faint }))}
        minCell={20}
        maxCell={34}
        indexLabel={(i) => (i % 4 === 0 ? String(i) : '')}
      />
      <DemoControls>
        <TextField label="Word to test or store" value={text} onChange={setText} maxLength={30} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!query || truth || words.length >= MAX_WORDS} onClick={() => setWords((w) => [...w, query])}>
            Store it
          </ActionButton>
          <ActionButton disabled={!impostor} onClick={() => impostor && setText(impostor)}>
            Find a false positive
          </ActionButton>
          <ActionButton
            disabled={words.length >= MAX_WORDS}
            onClick={() => {
              const more = aliceFrequencies().map((f) => f.word).filter((w) => w.length > 4 && !words.includes(w));
              setWords((w) => [...w, ...more.slice(0, 5)].slice(0, MAX_WORDS));
            }}
          >
            Store 5 words from Alice
          </ActionButton>
          <ActionButton onClick={() => setWords([])}>Empty</ActionButton>
        </div>
        <LabeledSlider label="Hash functions, k" value={k} min={1} max={8} onValueChange={setK} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={words.length} label="words stored" />
          <DemoStat value={`${Math.round(filter.fill() * 100)}%`} label="bits on" />
          <DemoStat value={`${(bloomFalsePositiveRate(M, words.length, k) * 100).toFixed(1)}%`} label="predicted false positive rate" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Green: the tested word’s bits, all on because it was stored. Yellow: a bit it needs that is off. Rose: a false positive. Stored: {words.length ? wordsOf(words.join(' ')).join(', ') : 'nothing'}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
