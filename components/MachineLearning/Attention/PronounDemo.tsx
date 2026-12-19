'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/rl/random';
import { matmul, pronounHead, softmaxRow, wordFeatures, wordKind } from '@/lib/machine-learning/attention';
import { MatrixGrid, sequentialColour } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * A single attention head with hand-set weights: singular pronouns query for singular nouns, plural
 * pronouns for plural nouns. The grid is the full attention matrix (row: the word looking, column:
 * the word looked at). Shuffling the words shows that without positional information the head
 * cannot tell order apart; a recency bias (as in ALiBi) adds position back.
 */

const PRESETS = [
  'the cat chased the mice because they were hungry',
  'the hens watched the fox because it was hungry',
  'the cat chased the dog because it was hungry',
];
const MAX_WORDS = 14;

export function PronounDemo() {
  const [text, setText] = useState(PRESETS[0]);
  const [preset, setPreset] = useState(0);
  const [strength, setStrength] = useState(4);
  const [recency, setRecency] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const base = (text.toLowerCase().match(/[a-z]+/g) ?? []).slice(0, MAX_WORDS);
  const order = base.map((_, i) => i);
  if (shuffleSeed > 0) {
    const rng = mulberry32(shuffleSeed);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  }
  const words = order.map((i) => base[i]);
  const X = words.map(wordFeatures);
  const { WQ, WK } = pronounHead(strength);
  const Q = X.length ? matmul(X, WQ) : [];
  const K = X.length ? matmul(X, WK) : [];
  const weights = Q.map((q, i) => softmaxRow(K.map((k, j) => q[0] * k[0] + q[1] * k[1] - recency * Math.abs(i - j))));
  const pron = words.findIndex((w) => wordKind(w) === 'sgPron' || wordKind(w) === 'plPron');
  const row = pron >= 0 ? weights[pron] : null;
  const best = row ? row.reduce((bi, v, i) => (v > row[bi] ? i : bi), 0) : -1;
  const nouns = words.map((w, i) => ({ w, i })).filter(({ w }) => wordKind(w) === (wordKind(words[pron] ?? '') === 'sgPron' ? 'sgNoun' : 'plNoun'));

  let callout: React.ReactNode;
  if (words.length < 2) callout = <>Type a sentence of at least two words.</>;
  else if (pron < 0) callout = <>No pronoun the head knows (it, he, she, they) in this sentence, so every row spreads its attention evenly. Try a preset.</>;
  else if (nouns.length === 0)
    callout = <>&ldquo;{words[pron]}&rdquo; has no {wordKind(words[pron]) === 'sgPron' ? 'singular' : 'plural'} noun to look for, so its attention spreads out.</>;
  else if (nouns.length > 1 && recency === 0)
    callout = (
      <>
        &ldquo;{words[pron]}&rdquo; splits its attention between {nouns.map((n) => `“${n.w}” (${row![n.i].toFixed(2)})`).join(' and ')}: this head only checks number, and both
        nouns match. Real models resolve such cases using meaning and position. Add a recency bias and see which wins.
      </>
    );
  else
    callout = (
      <>
        &ldquo;{words[pron]}&rdquo; puts {(100 * row![best]).toFixed(0)}% of its attention on &ldquo;{words[best]}&rdquo;.{' '}
        {shuffleSeed > 0 && recency === 0
          ? 'The words are shuffled, yet the pronoun picks out the same word with the same weight: without position information, attention is the same function of a set of words, whatever their order.'
          : recency > 0
            ? `With a recency penalty of ${recency.toFixed(1)} per word of distance, nearer words are favoured, so order now matters.`
            : 'Shuffle the words: with no position information, nothing changes but the order of the rows and columns.'}
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        {words.length >= 2 ? (
          <div className="mx-auto max-w-lg">
            <MatrixGrid
              values={weights}
              colour={(v) => sequentialColour(v)}
              label="Attention weights: each row is a word, each column a word it attends to"
              rowLabels={words}
              colLabels={words}
              highlightRow={pron}
              format={(v) => (v < 0.005 ? '' : v.toFixed(2).replace(/^0/, ''))}
            />
          </div>
        ) : (
          <p className="text-sm" style={{ color: INK.dim }}>
            Nothing to show yet.
          </p>
        )}
      </div>
      <DemoControls>
        <OptionGroup<number>
          aria-label="Example sentence"
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            setText(PRESETS[p]);
            setShuffleSeed(0);
          }}
          options={PRESETS.map((s, i) => ({ value: i, label: `Example ${i + 1}` }))}
        />
        <label className="block text-xs text-muted-foreground">
          Sentence (words outside the head&apos;s small lexicon count as &ldquo;other&rdquo;)
          <input
            type="text"
            value={text}
            maxLength={120}
            onChange={(e) => {
              setText(e.target.value);
              setPreset(-1);
              setShuffleSeed(0);
            }}
            className="mt-1 w-full rounded border border-border bg-background px-2 py-1.5 text-base text-foreground sm:text-sm"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Query strength" value={strength} displayValue={strength.toFixed(1)} min={0} max={8} step={0.1} onValueChange={setStrength} />
          <LabeledSlider label="Recency bias per word" value={recency} displayValue={recency.toFixed(1)} min={0} max={2} step={0.1} onValueChange={setRecency} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setShuffleSeed((s) => s + 1)} disabled={words.length < 2}>
            Shuffle the words
          </ActionButton>
          <ActionButton onClick={() => setShuffleSeed(0)} disabled={shuffleSeed === 0}>
            Original order
          </ActionButton>
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each word becomes a one-hot vector of its kind (singular or plural noun or pronoun, verb, other). The query and key matrices are set by hand, not learned: a singular
          pronoun&apos;s query matches singular nouns&apos; keys. Score = q·k − recency × distance; weights = softmax of each row.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
