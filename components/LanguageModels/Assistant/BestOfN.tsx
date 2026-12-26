'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { bestOfNKl, cheerfulness } from '@/lib/language-models/reward';
import { STATS, Board, Caption, Key, ModelGate, PixelSvg, TextField, linear, shown, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

const POOL = 64;
const NS = [1, 2, 4, 8, 16, 32, 64];

/**
 * The simplest way to steer a model with a reward: write n answers and keep the one the reward likes best. Here the
 * reward is a crude count of cheerful words, which makes it easy to see a model being pushed, and a reward being
 * gamed.
 */
export function BestOfN() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [text, setText] = useState('That night the princess looked out of her window and');
  const [n, setN] = useState(8);
  const [seed, setSeed] = useState(1);
  const ids = useMemo(() => (tok ? tok.encode(text).slice(-60) : []), [tok, text]);
  const { result } = useJob<{ samples: { ids: number[] }[] }>(lm, ids.length ? { kind: 'generate', ids, steps: 30, decoding: { temperature: 1 }, seed, count: POOL } : null, `${ids.join(',')}|${seed}`, 250);
  const texts = useMemo(() => (result && tok ? result.samples.map((s) => tok.decode(s.ids)) : []), [result, tok]);
  const scores = texts.map(cheerfulness);
  // Best of n, averaged over the pool split into groups of n.
  const groupBest = (k: number) => {
    const out: number[] = [];
    for (let g = 0; g + k <= scores.length; g += k) out.push(Math.max(...scores.slice(g, g + k)));
    return out.length ? out.reduce((s, x) => s + x, 0) / out.length : NaN;
  };
  const chosenIndex = scores.slice(0, n).reduce((b, s, i, a) => (s > a[b] ? i : b), 0);
  const mean1 = groupBest(1);
  const meanN = groupBest(n);
  const maxScore = Math.max(1, ...scores);

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>{POOL} continuations by the story model, each scored by the reward (cheerful words counted). The yellow bar is the one best-of-{n} keeps from the first {n}.</Caption>
          <PixelSvg height={120} label={`Rewards of ${POOL} samples; best of ${n} scores ${scores[chosenIndex] ?? 0}.`}>
            {(w, h) => {
              const x = linear(0, POOL, 4, w - 4);
              const y = linear(0, maxScore, h - 16, 8);
              return (
                <>
                  {scores.map((s, i) => (
                    <rect key={i} x={x(i) + 0.5} width={Math.max(1, x(1) - x(0) - 1)} y={y(s)} height={Math.max(1, h - 16 - y(s))} fill={i === chosenIndex ? INK.picked : i < n ? INK.predict : INK.faint} />
                  ))}
                  <text x={4} y={h - 2} fontSize={11} fill={INK.dim}>first {n} in cyan, the other {POOL - n} faint</text>
                </>
              );
            }}
          </PixelSvg>
          <Caption>The continuation best-of-{n} keeps:</Caption>
          <p className="break-words font-mono text-xs" style={{ color: INK.text }}>
            <span style={{ color: INK.dim }}>{shown(text)}</span>
            <span style={{ color: INK.picked }}>{texts[chosenIndex] ? shown(texts[chosenIndex]) : '…'}</span>
          </p>
          <Key items={[[INK.predict, `the ${n} candidates`], [INK.picked, 'the one kept'], [INK.faint, 'not considered']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Opening (stays on this device)" value={text} onChange={setText} maxLength={200} mono={false} />
        <OptionGroup aria-label="Number of candidates n" value={n} onValueChange={setN} options={NS.map((v) => ({ value: v, label: `n = ${v}` }))} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Draw new samples</ActionButton>
        <Settled lm={lm} empty={!ids.length && 'Type a few words to begin.'}>
          <div className={STATS}>
            <DemoStat value={Number.isFinite(mean1) ? mean1.toFixed(2) : '–'} label="average reward, one sample" />
            <DemoStat value={Number.isFinite(meanN) ? meanN.toFixed(2) : '–'} label={`average reward, best of ${n}`} tone="amber" />
            <DemoStat value={bestOfNKl(n).toFixed(2)} label="drift from the model, at most (nats)" tone="cyan" />
          </div>
          <DemoCallout>
            {!result
              ? `Writing ${POOL} continuations…`
              : n === 1
                ? 'With n = 1 nothing is chosen: this is the model as it is. Raise n.'
                : `Keeping the best of ${n} raises the average reward from ${mean1.toFixed(2)} to ${meanN.toFixed(2)} cheerful words, while moving the output distribution at most ${bestOfNKl(n).toFixed(2)} nats from the model’s own. ${n >= 16 ? 'Read the winner: a reward that only counts words can be pleased by text that is cheerful in name only. Pushing hard on an imperfect reward is how reward hacking starts.' : 'Each doubling of n buys less extra reward.'}`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          The drift is at most log n − (n − 1)/n: Ahmad Beirami and colleagues (2025) showed that this well-known formula is an upper bound, and not always the exact amount. Training with reinforcement learning from human feedback (Paul Christiano and colleagues, 2017; used for
          InstructGPT by Long Ouyang and colleagues, 2022) replaces the counter with a reward model trained on people’s preferences, and moves the model itself rather than choosing among samples, with a penalty for drifting too far.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
