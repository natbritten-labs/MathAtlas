'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ALICE } from '@/lib/machine-learning/data/alice';
import { bpeVocabulary, decodeBpe, encodeBpe, trainBpe } from '@/lib/machine-learning/bpe';
import { INK } from '../shared/palette';

/**
 * Byte-pair encoding learned from the first 8,000 characters of Alice in Wonderland. Each merge
 * glues the most frequent adjacent pair of tokens into one new token. The merges form a sequence,
 * so the tokeniser with k merges is the first k of them.
 */

const TRAIN = ALICE.slice(0, 8000);
const MAX_MERGES = 400;
const CHIP = ['rgba(56,189,248,0.22)', 'rgba(251,146,60,0.22)', 'rgba(52,211,153,0.22)', 'rgba(167,139,250,0.22)'];

export function BpeDemo() {
  const all = useMemo(() => trainBpe(TRAIN, MAX_MERGES), []);
  const [k, setK] = useState(60);
  const [text, setText] = useState('the white rabbit was hurrying to the duchess, but alice followed it.');
  const merges = all.slice(0, k);
  const tokens = encodeBpe(text, merges);
  const ok = decodeBpe(tokens) === text;
  const vocab = bpeVocabulary(TRAIN, merges).length;
  const sample = ALICE.slice(9000, 11000);
  const sampleTokens = useMemo(() => encodeBpe(sample, merges).length, [sample, merges]);
  const last = merges.slice(-6);
  const show = (t: string) => t.replace(/ /g, '·');

  let callout: React.ReactNode;
  if (!text.trim()) callout = <>Type something to tokenise.</>;
  else if (k === 0) callout = <>With no merges, every character is its own token: {tokens.length} tokens for {text.length} characters.</>;
  else
    callout = (
      <>
        {k} merges give a vocabulary of {vocab} tokens, and the text above becomes {tokens.length} tokens for {text.length} characters. On unseen Alice text the tokeniser averages{' '}
        {(sample.length / sampleTokens).toFixed(2)} characters per token. Common words such as &ldquo;the&rdquo; become single tokens early; rare words stay in pieces, yet
        nothing is ever unknown, because any character can fall back to itself. Decoding gives back the text exactly: {ok ? 'yes' : 'no'}.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="flex flex-wrap gap-y-1 font-mono text-sm leading-7" style={{ color: INK.text }} aria-label="The text split into tokens">
          {tokens.map((t, i) => (
            <span key={i} className="rounded-sm px-0.5" style={{ background: CHIP[i % CHIP.length] }}>
              {show(t)}
            </span>
          ))}
        </div>
        <div className="text-xs" style={{ color: INK.dim }}>
          Latest merges: {last.length ? last.map((m) => `${show(m.left)} + ${show(m.right)} → ${show(m.left + m.right)} (${m.count})`).join(';  ') : 'none'}
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Merges" value={k} displayValue={String(k)} min={0} max={MAX_MERGES} step={1} onValueChange={(v) => setK(Math.round(v))} />
        <label className="block text-xs text-muted-foreground">
          Text to tokenise
          <input
            type="text"
            value={text}
            maxLength={300}
            onChange={(e) => setText(e.target.value)}
            className="mt-1 w-full rounded border border-border bg-background px-2 py-1.5 text-base text-foreground sm:text-sm"
          />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={String(vocab)} label="tokens in the vocabulary" />
          <DemoStat value={String(tokens.length)} label="tokens in your text" />
          <DemoStat value={(sample.length / sampleTokens).toFixed(2)} label="characters per token, unseen text" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Trained on the first 8,000 characters of Alice&apos;s Adventures in Wonderland; · marks a space, and the number after each merge is how often the pair occurred. Words
          keep their leading space, as in GPT-2&apos;s tokeniser, and merges never cross a word boundary.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
