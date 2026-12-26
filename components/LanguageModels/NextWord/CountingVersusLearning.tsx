'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { NGramModel, bitsPerChar, generate as generateChars } from '@/lib/machine-learning/charlm';
import { ALPHABET } from '@/lib/language-models/tokenizer';
import { UNSEEN } from '@/lib/language-models/data/unseen';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { STATS, Axes, Board, Caption, Key, ModelGate, PixelSvg, linear, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { useSample } from '../shared/useSample';

const MAX_ORDER = 8;
const TRAIN_CHARS = 250_000;
const TEST = UNSEEN.map((u) => u.text).join('\n');

/**
 * Counting models in the line of Markov (1913) and Shannon (1948): predict the next character from how often each
 * character followed the last n − 1 in the training text. Scored, like the transformer, in bits per character on
 * text neither has seen.
 */
export function CountingVersusLearning() {
  const lm = useLM('story');
  const sample = useSample();
  const [order, setOrder] = useState(4);
  const [seed, setSeed] = useState(1);
  const [models, setModels] = useState<NGramModel[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  // Build the counting models one order at a time between frames, so the page stays responsive.
  useEffect(() => {
    if (!sample.text) return;
    const text = sample.text.slice(0, TRAIN_CHARS);
    let k = models.length;
    if (k >= MAX_ORDER) return;
    const timer = setTimeout(() => {
      const m = new NGramModel(text, k + 1, ALPHABET);
      const s = bitsPerChar(m, TEST, k, TEST.length);
      setModels((ms) => [...ms, m]);
      setScores((ss) => [...ss, s]);
      k++;
    }, 30);
    return () => clearTimeout(timer);
  }, [sample.text, models.length]);
  // The transformer's bits per character on the same passages.
  const tok = lm.tokenizer;
  const ids = useMemo(() => (tok ? tok.encode(TEST) : []), [tok]);
  const { result: lossRes } = useJob<{ losses: Float32Array }>(lm, ids.length ? { kind: 'losses', ids } : null, 'test', 0);
  const transformer = useMemo(() => {
    if (!tok || !lossRes) return NaN;
    let nats = 0;
    lossRes.losses.forEach((x) => (nats += x));
    return nats / Math.LN2 / (TEST.length - tok.text(ids[0]).length);
  }, [lossRes, tok, ids]);
  const prompt = 'Once upon a time';
  const { result: gen } = useJob<{ samples: { ids: number[] }[] }>(lm, tok ? { kind: 'generate', ids: tok.encode(prompt), steps: 50, decoding: { temperature: 1 }, seed } : null, `g${seed}`, 0);
  const counted = models[order - 1];
  const countedText = useMemo(() => (counted ? generateChars(counted, prompt, 160, { temperature: 1, topK: ALPHABET.length, topP: 1 }, makeRandom(seed), order - 1) : ''), [counted, order, seed]);
  const score = scores[order - 1];
  const best = scores.length ? Math.min(...scores) : NaN;
  const bestOrder = scores.indexOf(best) + 1;

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>Bits per character on passages from three held-out books: lower means better prediction. Bars: counting models that look at the last n − 1 characters. Line: the transformer.</Caption>
          <PixelSvg height={220} label={`Counting models score ${scores.map((s) => s.toFixed(2)).join(', ')} bits per character for orders 1 to ${scores.length}; the transformer scores ${transformer.toFixed(2)}.`}>
            {(w, h) => {
              const b = { left: 40, right: w - 10, top: 26, bottom: h - 32 };
              const x = linear(0.5, MAX_ORDER + 0.5, b.left, b.right);
              const y = linear(0, 5, b.bottom, b.top);
              const bw = Math.max(6, ((b.right - b.left) / MAX_ORDER) * 0.6);
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={Array.from({ length: MAX_ORDER }, (_, i) => i + 1)} yTicks={[0, 1, 2, 3, 4, 5]} xLabel="order n of the counting model" yLabel="bits per character" formatX={(v) => String(v)} />
                  {scores.map((s, i) => (
                    <rect key={i} x={x(i + 1) - bw / 2} y={y(Math.min(5, s))} width={bw} height={b.bottom - y(Math.min(5, s))} fill={i + 1 === order ? INK.picked : INK.attention} opacity={0.85} />
                  ))}
                  {Number.isFinite(transformer) && <line x1={b.left} x2={b.right} y1={y(transformer)} y2={y(transformer)} stroke={INK.predict} strokeWidth={2.5} strokeDasharray="6 3" />}
                </>
              );
            }}
          </PixelSvg>
          <Key items={[[INK.attention, 'counting model'], [INK.picked, 'the order you chose'], [INK.predict, 'the transformer']]} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Caption>Counting model of order {order}, continuing “{prompt}”:</Caption>
              <p className="mt-1 break-words font-mono text-xs leading-relaxed" style={{ color: INK.attention }}>{prompt}{countedText || '…'}</p>
            </div>
            <div>
              <Caption>The transformer, continuing the same words:</Caption>
              <p className="mt-1 break-words font-mono text-xs leading-relaxed" style={{ color: INK.predict }}>{prompt}{gen && tok ? tok.decode(gen.samples[0].ids) : '…'}</p>
            </div>
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <LabeledSlider label="Order n: characters of context, plus one" value={order} min={1} max={MAX_ORDER} onValueChange={setOrder} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Draw new samples</ActionButton>
        <Settled lm={lm}>
          <div className={STATS}>
            <DemoStat value={Number.isFinite(score) ? score.toFixed(2) : '…'} label={`counting, order ${order}`} tone="amber" />
            <DemoStat value={Number.isFinite(transformer) ? transformer.toFixed(2) : '…'} label="transformer" tone="cyan" />
            <DemoStat value={counted ? counted.size.toLocaleString('en-US') : '…'} label="contexts counted" />
          </div>
          <DemoCallout>
            {sample.error
              ? `The training sample could not be loaded: ${sample.error}.`
              : !Number.isFinite(score)
                ? 'Counting the training sample…'
                : order === 1
                  ? `Order 1 uses no context at all, only how common each character is: ${score.toFixed(2)} bits per character, and its text is a jumble of letters in English proportions.`
                  : order === bestOrder && scores.length === MAX_ORDER
                    ? `Order ${order} is the best counting model here, at ${score.toFixed(2)} bits per character. Longer contexts look better on the training text but have rarely been seen exactly, so on new text they do worse.`
                    : order > bestOrder && scores.length === MAX_ORDER
                      ? `Order ${order} scores ${score.toFixed(2)}, worse than order ${bestOrder}: most contexts of ${order - 1} characters in new text never occurred in training, so the counts have nothing to say. The samples copy training text in chunks.`
                      : `Order ${order} scores ${score.toFixed(2)} bits per character${Number.isFinite(transformer) ? `; the transformer, which shares what it learns between similar contexts, scores ${transformer.toFixed(2)}` : ''}.`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Counting models are built from about 250,000 characters of the training text with Witten–Bell smoothing; the transformer learned from all of it, about 28 million characters, over a hundred times as much. Part of the gap is that extra reading and not the method; more text would help the longer contexts most. Both are scored on the same{' '}
          {TEST.length.toLocaleString('en-US')} characters from the three books held out of training.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
