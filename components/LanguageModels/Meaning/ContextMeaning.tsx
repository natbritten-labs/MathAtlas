'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { cosine } from '@/lib/language-models/vectors';
import { STATS, Axes, Board, Caption, Key, ModelGate, PixelSvg, TextField, linear, pathThrough, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

const START: [string, string, string] = [
  'The light of the lamp filled the little room.',
  'The bag was so light that a child could carry it.',
  'A bright light shone from the window of the castle.',
];

/** Index of the last token of the first whole-word occurrence of `word` in `text`, given the token boundaries. */
function wordPosition(encode: (t: string) => number[], text: string, word: string): number {
  const m = new RegExp(`\\b${word.replace(/[^A-Za-z']/g, '')}\\b`, 'i').exec(text);
  if (!m || !word.trim()) return -1;
  return encode(text.slice(0, m.index + m[0].length)).length - 1;
}

/**
 * The same word in three sentences: at the bottom of the model its vector is the token's own (plus its position);
 * each layer mixes in context. Cosine similarity between the three copies is measured at every layer.
 */
export function ContextMeaning() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const cfg = lm.info?.config;
  const [texts, setTexts] = useState<[string, string, string]>(START);
  const [word, setWord] = useState('light');
  const ids = useMemo(() => (tok ? texts.map((t) => tok.encode(t).slice(0, 128)) : []), [tok, texts]);
  const pos = useMemo(() => (tok ? texts.map((t) => wordPosition((x) => tok.encode(x), t, word)) : []), [tok, texts, word]);
  const ok = pos.length === 3 && pos.every((p, i) => p >= 0 && p < ids[i].length);
  const { result } = useJob<{ streams: Float32Array[] }>(lm, ok ? { kind: 'contextual', texts: ids } : null, ids.map((x) => x.join(',')).join('|'), 150);
  const curves = useMemo(() => {
    if (!result || !cfg || !ok) return null;
    const d = cfg.width;
    const L = cfg.layers;
    const vec = (s: number, l: number) => {
      const T = ids[s].length;
      return result.streams[s].subarray((l * T + pos[s]) * d, (l * T + pos[s] + 1) * d);
    };
    const pairs: [number, number][] = [[0, 1], [0, 2], [1, 2]];
    return pairs.map(([a, b]) => Array.from({ length: L + 1 }, (_, l) => cosine(vec(a, l), vec(b, l))));
  }, [result, cfg, ok, ids, pos]);
  const L = cfg?.layers ?? 4;
  const last = curves ? curves.map((c) => c[L]) : [];
  const colours = [INK.token, INK.stream, INK.attention];
  const names = ['first and second', 'first and third', 'second and third'];
  const closest = last.length ? last.indexOf(Math.max(...last)) : -1;

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>How alike the three copies of “{word}” are at each depth of the model: cosine similarity of their vectors in the residual stream.</Caption>
          <PixelSvg height={220} label={curves ? `At the last layer the similarities are ${last.map((v) => v.toFixed(2)).join(', ')}.` : 'Waiting for the model.'}>
            {(w, h) => {
              const b = { left: 44, right: w - 14, top: 26, bottom: h - 34 };
              const x = linear(0, L, b.left, b.right);
              const lo = curves ? Math.min(0, ...curves.flat()) : 0;
              const y = linear(lo, 1, b.bottom, b.top);
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={Array.from({ length: L + 1 }, (_, i) => i)} yTicks={[lo, (lo + 1) / 2, 1].map((v) => +v.toFixed(2))} xLabel="layer (0 is the token vector plus its position)" yLabel="cosine similarity" formatX={(v) => String(v)} />
                  {curves?.map((c, i) => (
                    <g key={i}>
                      <path d={pathThrough(c.map((v, l) => [x(l), y(v)]))} fill="none" stroke={colours[i]} strokeWidth={2.5} strokeDasharray={i === 1 ? '6 3' : i === 2 ? '2 3' : undefined} />
                      {c.map((v, l) => <circle key={l} cx={x(l)} cy={y(v)} r={3} fill={colours[i]} />)}
                    </g>
                  ))}
                </>
              );
            }}
          </PixelSvg>
          <Key items={names.map((n, i) => [colours[i], `sentences ${n}`] as const)} />
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="The shared word" value={word} onChange={setWord} maxLength={20} mono={false} />
        {texts.map((t, i) => (
          <TextField key={i} label={`Sentence ${i + 1}`} value={t} onChange={(v) => setTexts((s) => s.map((x, j) => (j === i ? v : x)) as [string, string, string])} maxLength={200} mono={false} />
        ))}
        <Settled lm={lm}>
          <div className={STATS}>
            {last.map((v, i) => <DemoStat key={i} value={v.toFixed(2)} label={`last layer, sentences ${names[i]}`} />)}
          </div>
          <DemoCallout>
            {!ok
              ? word.trim() ? `Each sentence must contain the word “${word.trim()}”.` : 'Type the word to compare across the three sentences.'
              : !curves
                ? 'Running the three sentences…'
                : `At layer 0 the copies are nearly identical (${curves[0][0].toFixed(2)}): the same token vector, differing only by position. By the last layer the ${names[closest]} sentences are the most alike (${last[closest].toFixed(2)}). ${closest === 1 ? 'Here both are about light you can see, while the second sentence means not heavy, and the model’s context has pulled the two alike sentences together.' : 'Try sentences where two uses share a meaning and one does not, and see whether the model groups them.'}`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Measured at the word’s last token. Each layer adds what attention and the feed-forward network computed to the word’s vector, so its direction comes to depend on the whole sentence before it, never on words after it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
