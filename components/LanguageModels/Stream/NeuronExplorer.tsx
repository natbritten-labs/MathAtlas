'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Board, Caption, ModelGate, TextField, TokenStrip, plain, shown, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { useSample } from '../shared/useSample';

const WINDOWS = 32;
const KEEP = 8;

interface Top {
  value: Float32Array;
  text: Int32Array;
  pos: Int32Array;
  keep: number;
  hidden: number;
}

/** Evenly spaced passages of the sample text, each starting at a paragraph, as token windows of the full context. */
function passages(sample: string, encode: (s: string) => number[], context: number): number[][] {
  const out: number[][] = [];
  const step = Math.floor(sample.length / WINDOWS);
  for (let w = 0; w < WINDOWS; w++) {
    let start = sample.indexOf('\n', w * step);
    start = start < 0 ? w * step : start + 1;
    out.push(encode(sample.slice(start, start + context * 6)).slice(0, context));
  }
  return out;
}

const START = 'She put on her red shoes and danced and danced all through the night.';
/** The first view: one word and a neuron it sets off that fires for whose something is. */
const START_TOKEN = ' her';
const START_NEURON = 70;

/**
 * One MLP neuron at a time: tap a token of your text to list the neurons that fire most on it, then see the places in
 * 32 passages of the training text where the chosen neuron fires hardest.
 */
export function NeuronExplorer() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const L = lm.info?.config.layers ?? 4;
  const C = lm.info?.config.context ?? 128;
  const sample = useSample().text;
  const [layer, setLayer] = useState(0);
  const [text, setText] = useState(START);
  const ids = useMemo(() => (tok ? tok.encode(text).slice(0, 64) : []), [tok, text]);
  const [pick, setPick] = useState<number | null>(null);
  const [neuron, setNeuron] = useState<number | null>(null);
  useEffect(() => setPick(null), [text]);
  const corpus = useMemo(() => (tok && sample ? passages(sample, (s) => tok.encode(s), C) : null), [tok, sample, C]);
  const acts = useJob<{ acts: Float32Array; hidden: number }>(lm, ids.length ? { kind: 'neurons', ids, layer } : null, `${ids.join(',')}|${layer}`, 120).result;
  const top = useJob<Top>(lm, corpus ? { kind: 'neuronTop', corpus, layer, keep: KEEP } : null, `top${layer}|${corpus ? corpus.length : 0}`, 0);
  const N = acts?.hidden ?? 640;
  const T = ids.length;
  const ok = acts && acts.acts.length === T * N;
  // Default to the token with the single strongest neuron, so any new text starts on something sharp.
  const strongest = useMemo(() => {
    if (!ok) return { t: 0, n: 0 };
    let best = { t: 0, n: 0, a: -Infinity };
    for (let t = 1; t < T; t++) for (let n = 0; n < N; n++) if (acts.acts[t * N + n] > best.a) best = { t, n, a: acts.acts[t * N + n] };
    return best;
  }, [acts, ok, T, N]);
  const opening = tok && text === START && layer === 0 ? ids.findIndex((i) => tok.text(i) === START_TOKEN) : -1;
  const t = pick !== null && pick < T ? pick : opening >= 0 ? opening : strongest.t;
  const ranked = useMemo(() => {
    if (!ok) return [];
    return Array.from({ length: N }, (_, n) => ({ n, a: acts.acts[t * N + n] }))
      .sort((a, b) => b.a - a.a)
      .slice(0, 6);
  }, [acts, ok, t, N]);
  useEffect(() => setNeuron(null), [t, layer, text]);
  const n = neuron ?? (pick === null && opening >= 0 && ranked.some((x) => x.n === START_NEURON) ? START_NEURON : ranked[0]?.n) ?? 0;
  const r = top.result && top.result.hidden === N ? top.result : null;
  const contexts = useMemo(() => {
    if (!r || !corpus || !tok) return [];
    const out: { before: string[]; at: string; after: string[]; v: number; id: number }[] = [];
    for (let k = 0; k < r.keep; k++) {
      const w = r.text[n * r.keep + k];
      const p = r.pos[n * r.keep + k];
      if (w < 0) continue;
      const seq = corpus[w];
      out.push({ before: seq.slice(Math.max(0, p - 7), p).map((i) => tok.text(i)), at: tok.text(seq[p]), after: seq.slice(p + 1, p + 3).map((i) => tok.text(i)), v: r.value[n * r.keep + k], id: seq[p] });
    }
    return out;
  }, [r, corpus, tok, n]);
  const common = useMemo(() => {
    const c = new Map<string, number>();
    for (const x of contexts) {
      const k = x.at.trim().toLowerCase() || x.at;
      c.set(k, (c.get(k) ?? 0) + 1);
    }
    return [...c.entries()].sort((a, b) => b[1] - a[1])[0];
  }, [contexts]);
  const word = (s: string) => `“${plain(s).trim() || plain(s)}”`;

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>Tap a token (outlined yellow); green shading shows how strongly the chosen neuron fires on each token of your text.</Caption>
          {tok && <TokenStrip tokens={ids.map((i) => tok.text(i))} picked={t} onPick={setPick} label="Your text; press a token to see its neurons" size="sm" fill={(i) => (ok ? `rgba(52, 211, 153, ${Math.max(0, Math.min(0.85, acts.acts[i * N + n] / Math.max(0.5, ranked[0]?.a ?? 1)))})` : undefined)} />}
          <Caption>The neurons of layer {layer + 1} that fire most on {tok && ids[t] !== undefined ? word(tok.text(ids[t])) : '…'}. Press one to choose it.</Caption>
          <div className="flex flex-wrap gap-1.5">
            {ranked.map(({ n: k, a }) => (
              <button key={k} type="button" onClick={() => setNeuron(k)} aria-pressed={k === n} className="rounded px-2 py-1 font-mono text-xs focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: k === n ? 'rgba(52,211,153,0.45)' : INK.panel, color: INK.text }}>
                #{k} <span style={{ color: INK.dim }}>{a.toFixed(2)}</span>
              </button>
            ))}
          </div>
          <Caption>Where neuron #{n} fires hardest in {WINDOWS} passages of the training text (the firing token in green, its activation on the right).</Caption>
          <div className="space-y-1 font-mono text-xs">
            {!r && <p style={{ color: INK.dim }} role="status">Searching the passages…</p>}
            {contexts.map((x, k) => (
              <div key={k} className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate text-right" style={{ color: INK.dim, direction: 'rtl' }}>
                  <bdi>{shown(x.before.join(''))}</bdi>
                </span>
                <span className="shrink-0 rounded px-1" style={{ background: 'rgba(52,211,153,0.45)', color: INK.text }}>{shown(x.at)}</span>
                <span className="w-16 shrink-0 truncate sm:w-24" style={{ color: INK.dim }}>{shown(x.after.join(''))}</span>
                <span className="w-10 shrink-0 text-right tabular-nums" style={{ color: INK.mlp }}>{x.v.toFixed(1)}</span>
              </div>
            ))}
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Text (stays on this device)" value={text} onChange={setText} maxLength={300} />
        <OptionGroup aria-label="Layer" value={layer} onValueChange={setLayer} options={Array.from({ length: L }, (_, i) => ({ value: i, label: `Layer ${i + 1}` }))} />
        <Settled lm={lm}>
          <DemoCallout>
            {!contexts.length || !common
              ? 'Looking for where this neuron fires…'
              : common[1] >= Math.ceil(0.75 * contexts.length)
                ? `Neuron #${n} of layer ${layer + 1} looks like a detector: ${common[1]} of its ${contexts.length} strongest places are the token ${word(common[0])}. Check the text around them too; neurons often care about the context as well as the token.`
                : common[1] >= 3
                  ? `Neuron #${n} fires hardest on ${word(common[0])} (${common[1]} of ${contexts.length} places) but also on other tokens. A single label would be a guess; look for what the contexts share.`
                  : `Neuron #${n}’s strongest places are ${contexts.length} different-looking tokens. Many neurons respond to several unrelated things, which is one reason single neurons are a hard place to look for meaning.`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Each layer’s MLP has {N} neurons, and a token’s activation is the GELU of a weighted sum of its stream. Labels found this way are hypotheses: the strongest examples can hide what a neuron does at moderate activations, which is
          most of the time. Work in 2023 by Hoagy Cunningham and colleagues and by a team at Anthropic instead looked for directions that combine many neurons, and found them more often to be about one thing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
