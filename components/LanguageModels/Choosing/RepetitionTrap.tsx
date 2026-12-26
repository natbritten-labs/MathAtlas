'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import type { Decoding } from '@/lib/language-models/sampling';
import { Board, Caption, ModelGate, TextField, TokenStrip, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

const STEPS = 120;
const METHODS: { value: string; label: string; decoding: Decoding }[] = [
  { value: 'greedy', label: 'Always the top token', decoding: { temperature: 0 } },
  { value: 'cool', label: 'Temperature 0.5', decoding: { temperature: 0.5 } },
  { value: 'nucleus', label: 'Top-p 0.9', decoding: { temperature: 1, topP: 0.9 } },
  { value: 'hot', label: 'Temperature 1.5', decoding: { temperature: 1.5 } },
];

/** For each token, whether it completes a four-token sequence that already appeared earlier in the text. */
function repeats(ids: readonly number[], n = 4): boolean[] {
  const seen = new Set<string>();
  return ids.map((_, i) => {
    if (i + 1 < n) return false;
    const k = ids.slice(i + 1 - n, i + 1).join(',');
    const hit = seen.has(k);
    seen.add(k);
    return hit;
  });
}

/**
 * Taking the likeliest token every time sounds safest but often traps a model in a loop: once a phrase repeats, the
 * repetition itself makes the phrase likelier. Tokens that repeat an earlier four-token run are marked in rose.
 */
export function RepetitionTrap() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [text, setText] = useState('The king said to his daughter,');
  const [method, setMethod] = useState('greedy');
  const m = METHODS.find((x) => x.value === method)!;
  const ids = useMemo(() => (tok ? tok.encode(text).slice(-60) : []), [tok, text]);
  const { result } = useJob<{ samples: { ids: number[]; probs: number[] }[] }>(lm, ids.length ? { kind: 'generate', ids, steps: STEPS, decoding: m.decoding, seed: 5 } : null, `${ids.join(',')}|${method}`, 200);
  const out = result ? result.samples[0].ids : [];
  const rep = repeats(out);
  const share = out.length ? rep.filter(Boolean).length / out.length : 0;
  const meanP = result && result.samples[0].probs.length ? result.samples[0].probs.reduce((s, p) => s + p, 0) / result.samples[0].probs.length : NaN;

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>{STEPS} tokens written after your text. Tokens shaded rose complete a four-token run that already appeared earlier in what the model wrote.</Caption>
          {tok && <TokenStrip tokens={out.map((i) => tok.text(i))} size="sm" label="The model’s continuation; repeated runs shaded" fill={(i) => (rep[i] ? 'rgba(251,113,133,0.55)' : undefined)} />}
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Opening (stays on this device)" value={text} onChange={setText} maxLength={300} />
        <OptionGroup aria-label="How to choose" value={method} onValueChange={setMethod} options={METHODS.map((x) => ({ value: x.value, label: x.label }))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={result ? `${Math.round(100 * share)}%` : '–'} label="tokens repeating an earlier run" alarming={share > 0.3} />
          <DemoStat value={Number.isFinite(meanP) ? `${Math.round(100 * meanP)}%` : '–'} label="average probability of each chosen token" tone="cyan" />
        </div>
        <Settled lm={lm} empty={!ids.length && 'Type a few words to begin.'}>
          <DemoCallout>
            {!result
              ? 'Writing…'
              : share > 0.3
                ? `${Math.round(100 * share)}% of these tokens repeat an earlier run: the text has fallen into a loop. Each chosen token was, on average, ${Math.round(100 * meanP)}% likely, so the model is confident while going round in circles.`
                : share > 0.05
                  ? `${Math.round(100 * share)}% of these tokens repeat an earlier run: some phrases recur but the text keeps moving.`
                  : `Almost nothing repeats (${Math.round(100 * share)}%). ${method === 'hot' ? 'At this temperature the price is coherence: the chosen tokens averaged only ' + Math.round(100 * meanP) + '% probability.' : method === 'greedy' ? 'With this opening, even always taking the top token avoided a loop; try another opening.' : 'Sampling, rather than always taking the top token, keeps the text from settling into a loop.'}`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Holtzman and colleagues (2019) found that text from always taking the likeliest token is far more repetitive than human writing, and that human text often uses tokens the model rates unlikely. Real systems also add explicit
          penalties for repeating tokens.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
