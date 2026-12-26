'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { softmax } from '@/lib/language-models/model';
import { entropyBits, sample, topIndices } from '@/lib/language-models/sampling';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, ModelGate, ProbBars, TextField, TokenStrip, WhereNote, plain, probText, seedOf } from '../shared/Kit';
import { useJob, useLM } from '../shared/useLM';

const START = 'Once upon a time there was a';

/**
 * The whole idea of a language model in one loop: the model gives a probability for every token that could come
 * next; one is chosen and added; repeat. The reader can pick any of the top choices, or let the model draw one.
 */
export function NextWordMachine() {
  const lm = useLM('story');
  const [prompt, setPrompt] = useState(START);
  const [added, setAdded] = useState<number[]>([]);
  const [draws, setDraws] = useState(0);
  const tok = lm.tokenizer;
  const base = useMemo(() => (tok ? tok.encode(prompt) : []), [tok, prompt]);
  const ids = useMemo(() => [...base, ...added].slice(-128), [base, added]);
  const key = ids.join(',');
  const { result, busy } = useJob<{ logits: Float32Array }>(lm, ids.length ? { kind: 'next', ids } : null, key, 60);
  const p = useMemo(() => (result ? softmax(result.logits) : null), [result]);
  const top = useMemo(() => (p ? topIndices(p, 10) : []), [p]);
  const h = p ? entropyBits(p) : 0;
  const rows = tok && p ? top.map((id) => ({ id, text: tok.text(id), p: p[id] })) : [];
  const add = (id: number) => setAdded((a) => [...a, id]);
  const draw = () => {
    if (!p) return;
    add(sample(p, makeRandom(seedOf(key) + draws)));
    setDraws((d) => d + 1);
  };
  const lead = rows[0];

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the story model (1.5 MB)">
        <Board>
          <Caption>The text so far, cut into the tokens the model reads. Your prompt is in blue, the tokens added since in yellow.</Caption>
          {tok && (
            <TokenStrip
              tokens={ids.map((i) => tok.text(i))}
              fill={(i) => (i >= ids.length - added.length && added.length ? 'rgba(253, 224, 71, 0.28)' : undefined)}
              label="The text so far, as tokens"
            />
          )}
          <Caption>What the model thinks comes next: its ten most likely tokens out of {tok?.size.toLocaleString('en-US') ?? '1,024'}. Press one to add it.</Caption>
          <div style={{ opacity: busy ? 0.6 : 1 }}>
            <ProbBars rows={rows} onPick={add} label="The ten most likely next tokens" />
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Your prompt (stays on this device)" value={prompt} onChange={(t) => { setPrompt(t); setAdded([]); }} maxLength={300} mono={false} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={draw} disabled={!p}>Let the model draw one</ActionButton>
          <ActionButton onClick={() => lead && add(lead.id)} disabled={!lead}>Add the most likely</ActionButton>
          <ActionButton onClick={() => setAdded((a) => a.slice(0, -1))} disabled={!added.length}>Undo</ActionButton>
          <ActionButton onClick={() => setAdded([])} disabled={!added.length}>Clear what was added</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ids.length} label="tokens in the context (128 at most)" />
          <DemoStat value={lead ? probText(lead.p) : '–'} label="chance of the top choice" tone="cyan" />
          <DemoStat value={p ? `${h.toFixed(1)} bits` : '–'} label="uncertainty (entropy)" />
        </div>
        <DemoCallout>
          {!p || !lead || !tok
            ? 'Working out the probabilities…'
            : h < 1.5
              ? `The model is nearly sure: “${plain(lead.text)}” at ${probText(lead.p)}. Text this predictable carries little information, about ${h.toFixed(1)} bits for this token.`
              : h > 6
                ? `The model is very unsure here: ${h.toFixed(1)} bits, as if choosing evenly among about ${Math.round(2 ** h).toLocaleString('en-US')} tokens. Many continuations fit.`
                : `The top choice is “${plain(lead.text)}” at ${probText(lead.p)}, but the rest share ${probText(1 - lead.p)}. Every token you add changes every probability for the next one.`}
        </DemoCallout>
        <DemoNote>
          A small transformer (1.4 million parameters) we trained for this module on about a hundred public-domain children’s books. It writes plausible old-fashioned prose and knows nothing else; large models work the same way at a vastly
          larger scale. <WhereNote lm={lm} />
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
