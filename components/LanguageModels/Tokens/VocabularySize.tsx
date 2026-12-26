'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ALPHABET, Tokenizer, vocabularyFromMerges } from '@/lib/language-models/tokenizer';
import { UNSEEN } from '@/lib/language-models/data/unseen';
import { vocabularyCost } from '@/lib/language-models/costs';
import { Axes, Board, Caption, Key, ModelGate, PixelSvg, linear, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useLM } from '../shared/useLM';

const TEXT = UNSEEN.map((u) => u.text).join('\n');

/**
 * A bigger vocabulary makes text shorter but every token dearer: the embedding table and the final layer both grow
 * with the number of tokens. For this model's own shape, the arithmetic per character of text is computed for every
 * vocabulary size from 75 to 1,024.
 */
export function VocabularySize() {
  const lm = useLM('story');
  const merges = lm.info?.merges;
  const cfg = lm.info?.config;
  const [size, setSize] = useState(1024);
  const rows = useMemo(() => {
    if (!merges || !cfg) return [];
    const out: { v: number; tokens: number; perChar: number; table: number }[] = [];
    for (let v = ALPHABET.length; v <= ALPHABET.length + merges.length; v += 25) {
      const t = new Tokenizer(vocabularyFromMerges(merges.slice(0, v - ALPHABET.length))).encode(TEXT).length;
      const c = vocabularyCost({ ...cfg, vocab: v }, TEXT.length / t);
      out.push({ v, tokens: t, perChar: c.perCharacter, table: c.table });
    }
    return out;
  }, [merges, cfg]);
  const at = rows.reduce((best, r) => (Math.abs(r.v - size) < Math.abs(best.v - size) ? r : best), rows[0] ?? { v: 0, tokens: 0, perChar: 0, table: 0 });
  const cheapest = rows.reduce((b, r) => (r.perChar < b.perChar ? r : b), rows[0] ?? at);
  const maxWork = Math.max(1, ...rows.map((r) => r.perChar));

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the vocabulary">
        <Board>
          <Caption>For this model’s shape, as the vocabulary grows: blue, characters per token on {TEXT.length.toLocaleString('en-US')} characters of unseen text; cyan, arithmetic per character of text (the work to read and predict it).</Caption>
          <PixelSvg height={220} label={`Vocabulary of ${at.v}: ${(TEXT.length / Math.max(1, at.tokens)).toFixed(2)} characters per token and ${Math.round(at.perChar).toLocaleString('en-US')} operations per character.`}>
            {(w, h) => {
              const b = { left: 46, right: w - 46, top: 26, bottom: h - 32 };
              const x = linear(ALPHABET.length, 1024, b.left, b.right);
              const yc = linear(1, 4, b.bottom, b.top);
              const yw = linear(0, maxWork, b.bottom, b.top);
              return (
                <>
                  <Axes box={b} x={x} y={yc} xTicks={[75, 250, 500, 750, 1000]} yTicks={[1, 2, 3, 4]} xLabel="tokens in the vocabulary" yLabel="characters per token" formatX={(v) => String(v)} />
                  {[0.25, 0.5, 0.75, 1].map((f) => (
                    <text key={f} x={b.right + 4} y={yw(f * maxWork) + 4} fontSize={11} fill={INK.predict}>{`${((f * maxWork) / 1e6).toFixed(1)}M`}</text>
                  ))}
                  <path d={pathThrough(rows.map((r) => [x(r.v), yc(TEXT.length / r.tokens)]))} fill="none" stroke={INK.token} strokeWidth={2.5} />
                  <path d={pathThrough(rows.map((r) => [x(r.v), yw(r.perChar)]))} fill="none" stroke={INK.predict} strokeWidth={2.5} strokeDasharray="6 3" />
                  <line x1={x(at.v)} x2={x(at.v)} y1={b.top} y2={b.bottom} stroke={INK.picked} strokeWidth={1.5} />
                </>
              );
            }}
          </PixelSvg>
          <Key items={[[INK.token, 'characters per token (left scale)'], [INK.predict, 'operations per character (right scale)'], [INK.picked, 'your choice']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <LabeledSlider label="Tokens in the vocabulary" value={size} min={ALPHABET.length} max={1024} step={1} onValueChange={setSize} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={at.tokens ? (TEXT.length / at.tokens).toFixed(2) : '–'} label="characters per token" tone="blue" />
          <DemoStat value={at.table ? at.table.toLocaleString('en-US') : '–'} label="numbers in the token table" />
          <DemoStat value={at.perChar ? `${(at.perChar / 1e6).toFixed(2)}M` : '–'} label="operations per character" tone="cyan" />
        </div>
        <DemoCallout>
          {!rows.length
            ? 'Measuring…'
            : at.v <= 100
              ? `With only single characters the text is longest, ${at.tokens.toLocaleString('en-US')} tokens, and the whole network runs once per character. That is the costliest way to read it.`
              : at.v === cheapest.v
                ? `Around ${cheapest.v} tokens is the cheapest vocabulary for a model of this shape: beyond it, the bigger table and final layer cost more than the shorter text saves.`
                : `With ${at.v} tokens the text takes ${at.tokens.toLocaleString('en-US')} tokens. For this small model the cheapest size is about ${cheapest.v}; a model with a wider, deeper body spends more per token on everything else, so a large vocabulary pays off sooner.`}
        </DemoCallout>
        <DemoNote>
          Operations per character counts multiply–adds in one forward pass, two per weight used, divided by characters per token. It leaves out attention over the context, which also shrinks when text takes fewer tokens. Each smaller
          vocabulary is the first merges of the model’s own, which is exactly what training with fewer merges would have produced.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
