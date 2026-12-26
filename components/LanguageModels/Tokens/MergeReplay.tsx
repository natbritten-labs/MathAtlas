'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { ALPHABET, Tokenizer, vocabularyFromMerges } from '@/lib/language-models/tokenizer';
import { STATS, Axes, Board, Caption, ModelGate, PixelSvg, TextField, TokenStrip, linear, pathThrough, shown, useLoop } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useLM } from '../shared/useLM';

/**
 * Byte-pair encoding replayed: the model's 949 merges, learned in order from its training books, applied to the
 * reader's text a number at a time. Using only the first k merges gives exactly the vocabulary that k merges of
 * training would have produced, because each merge is chosen greedily after the ones before it.
 */
export function MergeReplay() {
  const lm = useLM('story');
  const merges = lm.info?.merges;
  const full = lm.tokenizer;
  const [text, setText] = useState('The wicked witch of the west was waiting by the window.');
  const [k, setK] = useState(120);
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const n = merges?.length ?? 0;
  const partial = useMemo(() => (merges ? new Tokenizer(vocabularyFromMerges(merges.slice(0, k))) : null), [merges, k]);
  const ids = useMemo(() => (partial ? partial.encode(text) : []), [partial, text]);
  const curve = useMemo(() => {
    if (!merges) return [];
    const pts: [number, number][] = [];
    for (let m = 0; m <= n; m += Math.max(1, Math.round(n / 60))) pts.push([m, new Tokenizer(vocabularyFromMerges(merges.slice(0, m))).encode(text).length]);
    pts.push([n, full ? full.encode(text).length : 0]);
    return pts;
  }, [merges, n, text, full]);
  const acc = useRef(0);
  useLoop(box, playing, (dt) => {
    acc.current += dt * 40;
    const step = Math.floor(acc.current);
    if (!step) return;
    acc.current -= step;
    setK((x) => {
      if (x + step >= n) setPlaying(false);
      return Math.min(n, x + step);
    });
  });
  const recent = merges ? merges.slice(Math.max(0, k - 6), k).map((pair, i) => ({ rank: Math.max(0, k - 6) + i + 1, pair })).reverse() : [];
  const tokens = full?.vocab.tokens;

  return (
    <DemoFrame>
      <div ref={box}>
        <ModelGate lm={lm} what="the vocabulary">
          <Board>
            <Caption>Your text after the first {k} merges.</Caption>
            {partial && <TokenStrip tokens={ids.map((i) => partial.text(i))} label={`Your text after ${k} merges`} />}
            <Caption>Tokens needed for your text as merges are added. The yellow dot is where you are.</Caption>
            <PixelSvg height={170} label={`Your text needs ${ids.length} tokens after ${k} merges, from ${curve[0]?.[1] ?? 0} with none.`}>
              {(w, h) => {
                const b = { left: 44, right: w - 12, top: 26, bottom: h - 32 };
                const x = linear(0, Math.max(1, n), b.left, b.right);
                const top = Math.max(1, curve[0]?.[1] ?? 1);
                const y = linear(0, top, b.bottom, b.top);
                return (
                  <>
                    <Axes box={b} x={x} y={y} xTicks={[0, 200, 400, 600, 800]} yTicks={top > 1 ? [0, Math.round(top / 2), top] : [0, 1]} xLabel="merges learned" yLabel="tokens for your text" />
                    <path d={pathThrough(curve.map(([a, c]) => [x(a), y(c)]))} fill="none" stroke={INK.token} strokeWidth={2.5} />
                    <circle cx={x(k)} cy={y(ids.length)} r={5} fill={INK.picked} />
                  </>
                );
              }}
            </PixelSvg>
            <Caption>The latest merges, newest first:</Caption>
            <ul className="grid gap-x-4 gap-y-0.5 font-mono text-xs sm:grid-cols-2">
              {tokens &&
                recent.map(({ rank, pair: [a, b] }) => (
                  <li key={rank} style={{ color: INK.dim }}>
                    <span className="inline-block w-10 text-right">{rank}.</span> <span style={{ color: INK.text }}>{shown(tokens[a])}</span> + <span style={{ color: INK.text }}>{shown(tokens[b])}</span> →{' '}
                    <span style={{ color: INK.picked }}>{shown(tokens[ALPHABET.length + rank - 1])}</span>
                  </li>
                ))}
            </ul>
          </Board>
        </ModelGate>
      </div>
      <DemoControls>
        <TextField label="Your text (stays on this device)" value={text} onChange={setText} maxLength={300} mono={false} />
        <LabeledSlider label="Merges applied" value={k} min={0} max={Math.max(1, n)} onValueChange={(v) => { setPlaying(false); setK(v); }} />
        <ToggleButton pressed={playing} onPressedChange={(p) => { if (p && k >= n) setK(0); setPlaying(p); }}>{playing ? 'Pause' : 'Play the merges'}</ToggleButton>
        <div className={STATS}>
          <DemoStat value={ALPHABET.length + k} label="tokens in the vocabulary" tone="blue" />
          <DemoStat value={ids.length} label="tokens for your text" />
          <DemoStat value={ids.length ? (text.length / ids.length).toFixed(2) : '–'} label="characters per token" />
        </div>
        <DemoCallout>
          {!ids.length
            ? 'Type some text to see the merges at work on it.'
            : k === 0
            ? 'With no merges every character is its own token: the text is long, but any text at all can be written.'
            : k < 40
              ? `The first merges join the most frequent pairs in the training books: a space with a common letter, “th”, “he”, “in”. Already ${Math.round(100 * (1 - ids.length / Math.max(1, curve[0]?.[1] ?? 1)))}% fewer tokens.`
              : k >= n
                ? `All ${n} merges: common words are now one token each, and rare ones are built from frequent pieces. Each merge was the most frequent pair in the training text at the moment it was chosen.`
                : `After ${k} merges your text needs ${ids.length} ${ids.length === 1 ? 'token' : 'tokens'}. Most of the saving comes from the early merges; later ones join rarer pairs and save less each.`}
        </DemoCallout>
        <DemoNote>
          Byte-pair encoding began as a compression method (Philip Gage, 1994). Rico Sennrich, Barry Haddow and Alexandra Birch used it in 2016 to give translation models a fixed vocabulary that can still spell any word, and GPT-2 (2019) ran it on
          bytes so that any text in any script can be encoded.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
