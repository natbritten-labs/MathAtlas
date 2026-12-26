'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { entropyBits, reshape, topIndices } from '@/lib/language-models/sampling';
import { softmax } from '@/lib/language-models/model';
import { STATS, Board, Caption, Key, ModelGate, Panels, ProbBars, TextField, shown, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

/**
 * Temperature divides the scores before the softmax: below 1 it sharpens the distribution, above 1 it flattens it.
 * Top-p then keeps only the likeliest tokens that together reach probability p. Both bars and samples update live.
 */
export function TemperatureLab() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [text, setText] = useState('In the middle of the forest there was a');
  const [temperature, setTemperature] = useState(0.6);
  const [topP, setTopP] = useState(1);
  const [seed, setSeed] = useState(1);
  const ids = useMemo(() => (tok ? tok.encode(text).slice(-100) : []), [tok, text]);
  const next = useJob<{ logits: Float32Array }>(lm, ids.length ? { kind: 'next', ids } : null, ids.join(','), 120).result;
  const decoding = { temperature, topP };
  const gen = useJob<{ samples: { ids: number[] }[] }>(lm, ids.length ? { kind: 'generate', ids, steps: 30, decoding, seed, count: 3 } : null, `${ids.join(',')}|${temperature}|${topP}|${seed}`, 250).result;
  const raw = useMemo(() => (next ? softmax(next.logits) : null), [next]);
  const shaped = useMemo(() => (next ? reshape(next.logits, decoding) : null), [next, temperature, topP]); // eslint-disable-line react-hooks/exhaustive-deps
  const order = raw ? topIndices(raw, 10) : [];
  const kept = shaped ? shaped.reduce((s, p) => s + (p > 0 ? 1 : 0), 0) : 0;
  const rows = (dist: Float64Array | null) => (dist && tok ? order.map((id) => ({ id, text: tok.text(id), p: dist[id] })) : []);
  const scale = raw && shaped ? Math.max(raw[order[0]], shaped[order[0]]) : 1;
  const hRaw = raw ? entropyBits(raw) : NaN;
  const hShaped = shaped ? entropyBits(shaped) : NaN;

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Panels>
            <div className="space-y-2">
              <Caption>The model’s own probabilities for the next token (the ten likeliest). Both lists share one scale.</Caption>
              <ProbBars rows={rows(raw)} label="The model’s probabilities" max={scale} />
            </div>
            <div className="space-y-2">
              <Caption>The probabilities actually sampled from, after temperature {temperature.toFixed(1)}{topP < 1 ? ` and top-p ${topP.toFixed(2)}` : ''}.</Caption>
              <ProbBars rows={rows(shaped)} colour={INK.attention} label="Probabilities after temperature and top-p" max={scale} />
            </div>
          </Panels>
          <Caption>Three continuations drawn with these settings:</Caption>
          <div className="space-y-1 font-mono text-xs">
            {gen?.samples.map((s, i) => (
              <p key={i} className="break-words" style={{ color: INK.text }}>
                <span style={{ color: INK.dim }}>{i + 1}. </span>
                <span style={{ color: INK.attention }}>{tok ? shown(tok.decode(s.ids)) : ''}</span>
              </p>
            ))}
          </div>
          <Key items={[[INK.predict, 'the model’s probabilities'], [INK.attention, 'what is sampled from']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Text so far (stays on this device)" value={text} onChange={setText} maxLength={400} />
        <LabeledSlider label="Temperature" value={temperature} min={0} max={2} step={0.1} onValueChange={setTemperature} displayValue={temperature === 0 ? '0 (greedy)' : temperature.toFixed(1)} />
        <LabeledSlider label="Top-p" value={topP} min={0.05} max={1} step={0.05} onValueChange={setTopP} displayValue={topP >= 1 ? '1 (off)' : topP.toFixed(2)} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Draw again</ActionButton>
        <Settled lm={lm} empty={!ids.length && 'Type a few words to begin.'}>
          <div className={STATS}>
            <DemoStat value={Number.isFinite(hRaw) ? hRaw.toFixed(2) : '–'} label="bits of uncertainty, model" tone="cyan" />
            <DemoStat value={Number.isFinite(hShaped) ? hShaped.toFixed(2) : '–'} label="bits of uncertainty, sampled" tone="amber" />
            <DemoStat value={kept.toLocaleString('en-US')} label="tokens that can be chosen" />
          </div>
          <DemoCallout>
            {!raw
              ? 'Reading the model…'
              : temperature === 0
                ? 'Temperature 0 always takes the top token: all three continuations are identical, and the uncertainty is 0 bits.'
                : temperature < 1
                  ? `Temperature ${temperature.toFixed(1)} sharpens the distribution, from ${hRaw.toFixed(2)} to ${hShaped.toFixed(2)} bits: ${topP < 1 ? `likely tokens get likelier, and top-p ${topP.toFixed(2)} leaves only ${kept === 1 ? 'one' : kept}` : 'likely tokens get likelier and the rare ones fade'}. Text stays safer and duller.`
                  : temperature > 1 && hShaped < hRaw
                  ? `Temperature ${temperature.toFixed(1)} would flatten the distribution, but top-p ${topP.toFixed(2)} then keeps only the ${kept} likeliest ${kept === 1 ? 'token' : 'tokens'}, so the uncertainty falls from ${hRaw.toFixed(2)} to ${hShaped.toFixed(2)} bits.`
                : temperature > 1
                    ? `Temperature ${temperature.toFixed(1)} flattens it, from ${hRaw.toFixed(2)} to ${hShaped.toFixed(2)} bits: rare tokens get a real chance${topP < 1 ? ', though top-p still cuts off the long tail' : temperature >= 1.5 ? ', and the long tail of odd tokens starts to turn the text to nonsense' : ''}.`
                    : topP < 1
                      ? `At temperature 1 the model’s own distribution is used, but top-p ${topP.toFixed(2)} keeps only the ${kept} likeliest tokens and shares their probability out among them.`
                      : `Temperature 1 with top-p off samples exactly from the model’s own distribution, ${hRaw.toFixed(2)} bits of uncertainty over ${kept.toLocaleString('en-US')} tokens.`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          With temperature T each probability becomes proportional to p<sup>1/T</sup>. Top-p, or nucleus sampling, was proposed by Ari Holtzman and colleagues in 2019 to cut off the unreliable tail while keeping variety. Chat
          products choose these settings for you, which is one reason the same question can get different answers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
