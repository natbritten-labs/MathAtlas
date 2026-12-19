'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { mulberry32 } from '@/lib/rl/random';
import { entropyBits, generate, reshape } from '@/lib/machine-learning/charlm';
import { INK } from '../shared/palette';
import { ALPHABET, ngrams } from './aliceModels';

/**
 * Decoding: how the next-character distribution of a language model (here the order-5 n-gram model
 * of Alice) is reshaped before sampling. Temperature rescales the log-probabilities; top-k keeps the
 * k likeliest characters; top-p keeps the smallest set whose probability reaches p.
 */

const ORDER = 5;
const SHOW = 10;

/** True if the text ends in the same chunk repeated, a sign of a decoding loop. */
function looping(text: string): boolean {
  const tail = text.slice(-90);
  for (let len = 4; len <= 30; len++) {
    const unit = tail.slice(-len);
    if (tail.endsWith(unit.repeat(3)) && tail.length >= 3 * len) return true;
  }
  return false;
}

export function SamplingDemo() {
  const { models } = useMemo(ngrams, []);
  const model = models[ORDER - 1];
  const [prompt, setPrompt] = useState('the rabbit ');
  const [temperature, setTemperature] = useState(1);
  const [topK, setTopK] = useState(ALPHABET.length);
  const [topP, setTopP] = useState(1);
  const [seed, setSeed] = useState(1);
  const clean = Array.from(prompt.toLowerCase())
    .filter((c) => ALPHABET.includes(c))
    .join('');
  const settings = { temperature, topK, topP };
  const p = model.probs(clean.slice(-(ORDER - 1)));
  const q = reshape(p, settings);
  const order = Array.from(p, (_, i) => i)
    .sort((a, b) => p[b] - p[a])
    .slice(0, SHOW);
  const kept = Array.from(q).filter((v) => v > 0).length;
  const text = useMemo(() => generate(model, clean, 240, { temperature, topK, topP }, mulberry32(seed), ORDER).slice(clean.length), [model, clean, temperature, topK, topP, seed]);
  const show = (c: string) => (c === ' ' ? '␣' : c);

  let callout: React.ReactNode;
  if (temperature === 0)
    callout = (
      <>
        Temperature 0 always takes the single likeliest character (greedy decoding). {looping(clean + text) ? 'The text has fallen into a loop, repeating the same phrase: greedy decoding has no way out once a cycle starts.' : 'The output is the most predictable text possible, and the same every time.'}
      </>
    );
  else if (temperature > 1.4 && topK === ALPHABET.length && topP === 1)
    callout = (
      <>
        At temperature {temperature.toFixed(1)} the distribution is flattened to {entropyBits(q).toFixed(2)} bits of uncertainty (from {entropyBits(p).toFixed(2)}), and
        unlikely characters keep slipping in: the text dissolves into nonsense. Top-k or top-p cut off that tail; try top-p 0.9.
      </>
    );
  else
    callout = (
      <>
        {kept} of {ALPHABET.length} characters can be chosen next, with {entropyBits(q).toFixed(2)} bits of uncertainty (the model alone: {entropyBits(p).toFixed(2)}). Lower
        temperature or tighter truncation makes text safer and more repetitive; higher makes it more varied and more error-prone. Ari Holtzman and colleagues proposed top-p
        (nucleus) sampling in 2019 because it adapts the cut-off to how confident the model is.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <div>
          <div className="mb-1">
            Next character after &ldquo;{clean.slice(-(ORDER - 1)).replace(/ /g, '␣')}&rdquo;: the model (grey) and after reshaping (green), likeliest ten
          </div>
          <div className="flex items-end gap-1.5" role="img" aria-label="Probabilities of the ten likeliest next characters before and after reshaping">
            {order.map((i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-0.5">
                <div className="flex h-24 w-full items-end gap-0.5">
                  <div className="flex-1" style={{ height: `${100 * p[i]}%`, background: INK.dim }} />
                  <div className="flex-1" style={{ height: `${100 * q[i]}%`, background: INK.model }} />
                </div>
                <span className="font-mono" style={{ color: INK.text }}>
                  {show(ALPHABET[i])}
                </span>
              </div>
            ))}
          </div>
        </div>
        <p className="font-mono text-sm leading-relaxed" style={{ color: INK.text }}>
          <span style={{ color: INK.pick }}>{clean}</span>
          {text}
        </p>
      </div>
      <DemoControls>
        <label className="block text-xs text-muted-foreground">
          Prompt (letters, spaces and basic punctuation)
          <input
            type="text"
            value={prompt}
            maxLength={60}
            onChange={(e) => setPrompt(e.target.value)}
            className="mt-1 w-full rounded border border-border bg-background px-2 py-1.5 text-base text-foreground sm:text-sm"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Temperature" value={temperature} displayValue={temperature.toFixed(2)} min={0} max={2.5} step={0.05} onValueChange={setTemperature} />
          <LabeledSlider label="Top-k" value={topK} displayValue={String(topK)} min={1} max={ALPHABET.length} step={1} onValueChange={(v) => setTopK(Math.round(v))} />
          <LabeledSlider label="Top-p" value={topP} displayValue={topP.toFixed(2)} min={0.05} max={1} step={0.05} onValueChange={setTopP} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Sample again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={entropyBits(p).toFixed(2)} label="model's uncertainty (bits)" />
          <DemoStat value={entropyBits(q).toFixed(2)} label="after reshaping (bits)" />
          <DemoStat value={String(kept)} label="characters still possible" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Model: the order-5 character n-gram model of Alice from the demo above. Reshaping: divide log-probabilities by the temperature, then keep the top-k, then keep the
          smallest set reaching probability top-p, and renormalise. Characters outside the model&apos;s alphabet are dropped from the prompt.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
