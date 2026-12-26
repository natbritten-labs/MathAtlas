'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { UNSEEN } from '@/lib/language-models/data/unseen';
import { STATS, Board, Caption, Key, ModelGate, PixelSvg, TextField, TokenStrip, bits, linear, Settled } from '../shared/Kit';
import { INK, heat } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { useSample } from '../shared/useSample';

const PROMPT = 24;
const CONTINUE = 24;

/** Eight paragraphs of 300 to 700 characters, evenly spaced through the sample of training text. */
function trainingPassages(sample: string): string[] {
  const paras = sample.split('\n').filter((p) => p.length >= 300 && p.length <= 700);
  return Array.from({ length: 8 }, (_, i) => paras[Math.floor(((i + 0.5) * paras.length) / 8)]).filter(Boolean);
}

/**
 * Has the model memorised its books? Each passage is scored in bits per token, training passages against passages
 * from held-back books; then the model continues the first 24 tokens of the chosen passage, always taking its top
 * choice, to see whether it reproduces the original.
 */
export function MemorisationProbe() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const sample = useSample().text;
  const seen = useMemo(() => (sample ? trainingPassages(sample) : []), [sample]);
  const unseen = UNSEEN.map((u) => u.text);
  const [set, setSet] = useState<'seen' | 'unseen' | 'yours'>('seen');
  const [index, setIndex] = useState(0);
  const [own, setOwn] = useState('Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do');
  const all = useMemo(() => (tok ? [...seen, ...unseen].map((t) => tok.encode(t).slice(0, 128)) : null), [tok, seen, unseen]);
  const scores = useJob<{ totals: Float64Array }>(lm, all && seen.length ? { kind: 'scores', texts: all } : null, `mem${seen.length}`, 0).result;
  const perToken = scores && all ? Array.from(scores.totals, (t, i) => bits(t) / Math.max(1, all[i].length - 1)) : [];
  const seenScores = perToken.slice(0, seen.length);
  const unseenScores = perToken.slice(seen.length);
  const mean = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
  const text = set === 'yours' ? own : (set === 'seen' ? seen : unseen)[Math.min(index, (set === 'seen' ? seen : unseen).length - 1)] ?? '';
  const ids = useMemo(() => (tok ? tok.encode(text).slice(0, 128) : []), [tok, text]);
  const prompt = ids.slice(0, set === 'yours' ? ids.length : PROMPT);
  const truth = set === 'yours' ? [] : ids.slice(PROMPT, PROMPT + CONTINUE);
  const gen = useJob<{ samples: { ids: number[] }[] }>(lm, prompt.length ? { kind: 'generate', ids: prompt, steps: CONTINUE, decoding: { temperature: 0 }, seed: 1 } : null, `g${prompt.join(',')}`, 200).result;
  const cont = gen ? gen.samples[0].ids : [];
  let match = 0;
  while (match < truth.length && match < cont.length && truth[match] === cont[match]) match++;
  const same = truth.length ? cont.filter((c, i) => truth[i] === c).length : 0;
  const lossJob = useJob<{ losses: Float32Array }>(lm, ids.length > 1 && set !== 'yours' ? { kind: 'losses', ids } : null, `l${ids.join(',')}`, 150).result;
  const gap = mean(unseenScores) - mean(seenScores);

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>Bits per token on eight passages from the training books (sky) and eight from the held-back books (rose). The lines are the averages.</Caption>
          <PixelSvg height={86} label={`Average ${mean(seenScores).toFixed(2)} bits per token on training passages and ${mean(unseenScores).toFixed(2)} on held-back ones.`}>
            {(w, h) => {
              const all2 = [...seenScores, ...unseenScores];
              const lo = Math.floor(Math.min(3, ...all2));
              const hi = Math.ceil(Math.max(6, ...all2));
              const x = linear(lo, hi, 16, w - 16);
              return (
                <>
                  <line x1={16} x2={w - 16} y1={h - 22} y2={h - 22} stroke={INK.axis} />
                  {Array.from({ length: hi - lo + 1 }, (_, k) => lo + k).map((v) => (
                    <text key={v} x={x(v)} y={h - 6} fontSize={11} fill={INK.dim} textAnchor="middle">{v}</text>
                  ))}
                  {seenScores.map((v, i) => <circle key={`s${i}`} cx={x(v)} cy={20} r={5} fill={INK.token} opacity={0.8} />)}
                  {unseenScores.map((v, i) => <circle key={`u${i}`} cx={x(v)} cy={44} r={5} fill={INK.loss} opacity={0.8} />)}
                  {seenScores.length > 0 && <line x1={x(mean(seenScores))} x2={x(mean(seenScores))} y1={8} y2={32} stroke={INK.token} strokeWidth={2.5} />}
                  {unseenScores.length > 0 && <line x1={x(mean(unseenScores))} x2={x(mean(unseenScores))} y1={32} y2={56} stroke={INK.loss} strokeWidth={2.5} />}
                </>
              );
            }}
          </PixelSvg>
          <Key items={[[INK.token, 'passages it trained on'], [INK.loss, 'passages it never saw']]} />
          {set !== 'yours' && tok && (
            <>
              <Caption>The chosen passage, shaded by the model’s surprise at each token (bright is surprising). The first {PROMPT} tokens are the prompt.</Caption>
              <TokenStrip tokens={ids.slice(0, PROMPT + CONTINUE).map((i) => tok.text(i))} size="sm" label="The passage shaded by surprise" fill={(i) => (i === 0 || !lossJob ? undefined : heat(Math.min(1, bits(lossJob.losses[i - 1]) / 14), 350))} picked={PROMPT - 1} />
            </>
          )}
          <Caption>The model’s own continuation, always taking its top choice{set === 'yours' ? '' : '; tokens that match the original are green'}:</Caption>
          {tok && <TokenStrip tokens={cont.map((i) => tok.text(i))} size="sm" label="The model’s continuation" fill={(i) => (truth.length ? (truth[i] === cont[i] ? 'rgba(163,230,53,0.45)' : 'rgba(148,163,184,0.14)') : undefined)} />}
        </Board>
      </ModelGate>
      <DemoControls>
        <OptionGroup aria-label="Passages" value={set} onValueChange={(v) => { setSet(v); setIndex(0); }} options={[{ value: 'seen', label: 'From training books' }, { value: 'unseen', label: 'From held-back books' }, { value: 'yours', label: 'Your own opening' }]} />
        {set === 'yours' ? (
          <TextField label="An opening for the model to continue (stays on this device)" value={own} onChange={setOwn} maxLength={300} />
        ) : (
          <OptionGroup aria-label="Passage" value={index} onValueChange={setIndex} options={Array.from({ length: 8 }, (_, i) => ({ value: i, label: String(i + 1) }))} />
        )}
        <Settled lm={lm}>
          <div className={STATS}>
            <DemoStat value={Number.isFinite(mean(seenScores)) ? mean(seenScores).toFixed(2) : '–'} label="bits per token, trained on" tone="blue" />
            <DemoStat value={Number.isFinite(mean(unseenScores)) ? mean(unseenScores).toFixed(2) : '–'} label="bits per token, never seen" tone="rose" />
            <DemoStat value={truth.length ? `${same} of ${truth.length}` : '–'} label="continuation tokens matching the original" />
          </div>
          <DemoCallout>
            {!scores || !gen
              ? 'Scoring the passages…'
              : `${gap > 0 ? `The model is ${gap.toFixed(2)} bits per token less surprised by text it trained on than by text it never saw: a little familiarity, not recall.` : 'The model is no less surprised by its training text than by new text here.'} ${
                  set === 'yours'
                    ? 'If your opening is from a famous book in its library, compare its continuation with the real text.'
                    : match >= 8
                      ? `Its continuation repeats the original for ${match} tokens in a row: here it has memorised a stretch.`
                      : `Its continuation matches the original at ${same} of ${truth.length} places${match ? `, ${match} in a row at the start` : ''}, so it has not memorised this passage; it writes something plausible instead.`
                }`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          A model with 1.4 million numbers cannot store 28 million characters of books. Large models can store a lot: Nicholas Carlini and colleagues extracted verbatim passages from GPT-2 in 2021, and showed in 2022 that memorisation
          grows with model size, with how often a text is repeated in the training data, and with the length of the prompt. Memorisation matters for privacy and for copyright.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
