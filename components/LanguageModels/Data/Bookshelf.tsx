'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PUBLISHED } from '@/lib/language-models/costs';
import { Board, Caption, Key, ModelGate } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useLM } from '../shared/useLM';

interface Book {
  id: number;
  title: string;
  author: string;
  characters: number;
  part: 'train' | 'valid';
}

function hue(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

/**
 * Every book the story model learned from, as spines on a shelf with widths in proportion to their length, and the
 * three it never saw, kept back to measure it honestly.
 */
export function Bookshelf() {
  const lm = useLM('story');
  const meta = lm.info?.meta as { books?: Book[]; trainingTokens?: number; tokensSeen?: number; seconds?: number } | undefined;
  const books = useMemo(() => meta?.books ?? [], [meta]);
  const [order, setOrder] = useState<'size' | 'author'>('size');
  const [picked, setPicked] = useState<number | null>(null);
  const sorted = useMemo(
    () => [...books].sort((a, b) => (order === 'size' ? b.characters - a.characters : a.author.localeCompare(b.author) || a.title.localeCompare(b.title))),
    [books, order],
  );
  const train = books.filter((b) => b.part === 'train');
  const chars = train.reduce((s, b) => s + b.characters, 0);
  const max = Math.max(1, ...books.map((b) => b.characters));
  const sel = books.find((b) => b.id === picked) ?? sorted[0];
  const tokens = meta?.trainingTokens ?? NaN;
  const seen = meta?.tokensSeen ?? NaN;
  const llama = PUBLISHED.find((p) => p.id === 'llama3')!;
  const ratio = llama.trainingTokens / tokens;
  const authors = new Set(train.map((b) => b.author)).size;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the list of books">
        <Board>
          <Caption>The story model’s whole library, from Project Gutenberg. Each spine’s width is the book’s length; colour marks the author. Outlined in rose: the three books held back from training. Tap a spine.</Caption>
          <div className="flex flex-wrap items-end gap-[2px] rounded-md p-2" style={{ background: 'rgba(120, 80, 40, 0.18)' }} role="group" aria-label="Books, press one for details">
            {sorted.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setPicked(b.id)}
                aria-pressed={sel?.id === b.id}
                aria-label={`${b.title} by ${b.author}, ${b.characters.toLocaleString('en-US')} characters${b.part === 'valid' ? ', held back from training' : ''}`}
                className="rounded-sm focus-visible:outline-2 focus-visible:outline-yellow-300"
                style={{
                  width: Math.max(4, Math.round((b.characters / max) * 44)),
                  height: 40 + (b.id % 5) * 4,
                  background: `hsl(${hue(b.author)} 45% ${sel?.id === b.id ? 70 : 42}%)`,
                  outline: b.part === 'valid' ? `2px solid ${INK.loss}` : sel?.id === b.id ? `2px solid ${INK.picked}` : undefined,
                  outlineOffset: -1,
                }}
              />
            ))}
          </div>
          {sel && (
            <p className="text-sm" style={{ color: INK.text }}>
              <span style={{ color: INK.picked }}>{sel.title}</span> by {sel.author}: {sel.characters.toLocaleString('en-US')} characters,{' '}
              {sel.part === 'valid' ? 'held back: the model never trained on it, so its score there is an honest test.' : `${((100 * sel.characters) / chars).toFixed(2)}% of the training text.`}
            </p>
          )}
          <Key items={[[INK.loss, 'held back for testing'], [INK.picked, 'your choice']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <OptionGroup aria-label="Order" value={order} onValueChange={setOrder} options={[{ value: 'size', label: 'Longest first' }, { value: 'author', label: 'By author' }]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={train.length ? `${train.length} books` : '–'} label={`by ${authors} authors`} />
          <DemoStat value={Number.isFinite(tokens) ? `${(tokens / 1e6).toFixed(1)}M` : '–'} label="tokens of training text" tone="blue" />
          <DemoStat value={Number.isFinite(seen) ? `${(seen / tokens).toFixed(1)}×` : '–'} label="times it read the library over" />
        </div>
        <DemoCallout>
          {!books.length
            ? 'Opening the library…'
            : `${(chars / 1e6).toFixed(1)} million characters, ${(tokens / 1e6).toFixed(1)} million tokens. Meta reported training Llama 3 on ${(llama.trainingTokens / 1e12).toFixed(1)} trillion tokens, ${Math.round(ratio / 1e5) / 10} million times as much. If this library were a shelf one metre long, that would be a shelf ${Math.round(ratio / 1000).toLocaleString('en-US')} kilometres long.`}
        </DemoCallout>
        <DemoNote>
          The books were chosen for this module: fairy tales, myths and classic children’s stories, all in the public domain in the United States. Paragraphs containing any of a list of slurs were removed, but the books keep the
          attitudes of their time, and the model has learned those too.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
