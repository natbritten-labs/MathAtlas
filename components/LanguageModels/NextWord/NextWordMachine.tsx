'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { softmax } from '@/lib/language-models/model';
import { entropyBits, sample, topIndices } from '@/lib/language-models/sampling';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { STATS, Board, Caption, ModelGate, ProbBars, TextField, TokenStrip, WhereNote, plain, probText, seedOf, Settled } from '../shared/Kit';
import { useJob, useLM } from '../shared/useLM';

const STARTS = ['The princess was so beautiful that the prince fell in', 'Once upon a', 'The wolf opened his mouth and said to the little'];
/** The most tokens written by one press of “Let it write”, which also stops at the end of a sentence. */
const RUN = 48;

/**
 * The whole idea of a language model in one loop: the model gives a probability for every token that could come
 * next; one is chosen and added; repeat. The reader can pick any of the top choices, or let the model draw one.
 */
export function NextWordMachine() {
  const lm = useLM('story');
  const [prompt, setPrompt] = useState(STARTS[0]);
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
  const [left, setLeft] = useState(0);
  // Write one token at a time. The timer is cancelled whenever a new answer is on its way, so each draw uses the
  // probabilities for the text on screen.
  useEffect(() => {
    if (left <= 0 || busy || !p) return;
    const timer = setTimeout(() => {
      draw();
      setLeft((n) => (tok && ids.length && /[.!?]/.test(tok.text(ids[ids.length - 1])) && added.length > 3 ? 0 : n - 1));
    }, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, busy, p]);
  const start = (t: string) => {
    setPrompt(t);
    setAdded([]);
    setLeft(0);
  };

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
        <TextField label="Your prompt (stays on this device)" value={prompt} onChange={start} maxLength={300} mono={false} />
        <div className="flex flex-wrap gap-2">
          {STARTS.map((s) => (
            <ActionButton key={s} onClick={() => start(s)} disabled={prompt === s && !added.length}>{s} …</ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setLeft(left > 0 ? 0 : RUN)} disabled={!p}>{left > 0 ? 'Stop' : 'Let it write'}</ActionButton>
          <ActionButton onClick={draw} disabled={!p || left > 0}>Draw one token</ActionButton>
          <ActionButton onClick={() => lead && add(lead.id)} disabled={!lead}>Add the most likely</ActionButton>
          <ActionButton onClick={() => setAdded((a) => a.slice(0, -1))} disabled={!added.length || left > 0}>Undo</ActionButton>
          <ActionButton onClick={() => start(prompt)} disabled={!added.length}>Clear what was added</ActionButton>
        </div>
        <Settled lm={lm}>
          <div className={STATS}>
            <DemoStat value={ids.length} label="tokens in the context (128 at most)" />
            <DemoStat value={lead ? probText(lead.p) : '–'} label="chance of the top choice" tone="cyan" />
            <DemoStat value={p ? `${h.toFixed(1)} bits` : '–'} label="uncertainty (entropy)" />
          </div>
          <DemoCallout>
            {tok && !ids.length
              ? prompt.trim()
                ? 'None of those characters are in this model’s alphabet, which is plain English letters, digits and punctuation.'
                : 'Type a few words, or press one of the openings.'
              : !p || !lead || !tok
              ? 'Working out the probabilities…'
              : h < 1.5
                ? `The model is nearly sure: “${plain(lead.text)}” at ${probText(lead.p)}. Text this predictable carries little information, about ${h.toFixed(1)} bits for this token.`
                : h > 6
                  ? `The model is very unsure here: ${h.toFixed(1)} bits, as if choosing evenly among about ${Math.round(2 ** h).toLocaleString('en-US')} tokens. Many continuations fit.`
                  : `The top choice is “${plain(lead.text)}” at ${probText(lead.p)}, but the rest share ${probText(1 - lead.p)}. Every token you add changes every probability for the next one.`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          A small transformer (1.4 million parameters) we trained for this module on about ninety public-domain children’s books. It writes plausible old-fashioned prose and knows nothing else; large models work the same way at a vastly
          larger scale. <WhereNote lm={lm} />
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
