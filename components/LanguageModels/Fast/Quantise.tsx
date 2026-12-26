'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { parameterShapes } from '@/lib/language-models/model';
import { UNSEEN } from '@/lib/language-models/data/unseen';
import { STATS, Board, Caption, ModelGate, bits as toBits, shown, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

const LEVELS = [32, 8, 6, 4, 3, 2];
const TEXT = UNSEEN.slice(0, 3).map((u) => u.text).join('\n');

/**
 * Store each weight in fewer bits: every row of every matrix is rounded to evenly spaced levels with its own scale.
 * The story model is scored on held-back text at each precision, and writes a sample.
 */
export function Quantise() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const cfg = lm.info?.config;
  const [b, setB] = useState(4);
  const ids = useMemo(() => (tok ? tok.encode(TEXT).slice(0, 384) : []), [tok]);
  const prompt = useMemo(() => (tok ? tok.encode('The king called his three sons and said,') : []), [tok]);
  const full = useJob<{ losses: Float32Array }>(lm, ids.length ? { kind: 'losses', ids } : null, 'q32', 0).result;
  const now = useJob<{ losses: Float32Array }>(lm, ids.length ? { kind: 'losses', ids, bits: b < 32 ? b : undefined } : null, `q${b}`, 100).result;
  const sample = useJob<{ samples: { ids: number[] }[] }>(lm, prompt.length ? { kind: 'generate', ids: prompt, steps: 30, decoding: { temperature: 0 }, seed: 1, bits: b < 32 ? b : undefined } : null, `s${b}`, 100).result;
  const mean = (r: { losses: Float32Array } | null) => (r ? toBits(r.losses.reduce((s, x) => s + x, 0) / r.losses.length) : NaN);
  const size = (bb: number) => {
    if (!cfg) return NaN;
    return parameterShapes(cfg).reduce((s, p) => {
      const n = p.shape.reduce((a, c) => a * c, 1);
      return s + (p.shape.length === 2 && bb < 32 ? Math.ceil((n * bb) / 8) + 4 * p.shape[0] : 4 * n);
    }, 0);
  };
  const plainSample = useJob<{ samples: { ids: number[] }[] }>(lm, prompt.length ? { kind: 'generate', ids: prompt, steps: 30, decoding: { temperature: 0 }, seed: 1 } : null, 'plain', 100).result;
  const wrote = sample?.samples[0].ids ?? [];
  const wouldWrite = plainSample?.samples[0].ids ?? [];
  const agree = wrote.findIndex((id, i) => id !== wouldWrite[i]);
  // A loop: the last six tokens have already been written earlier in the reply.
  const loops = (ids: number[]) => ids.length > 12 && ids.slice(0, -6).some((_, i) => ids.slice(i, i + 6).join() === ids.slice(-6).join());
  const looping = loops(wrote);
  const plainLoops = loops(plainSample?.samples[0].ids ?? []);
  const f = mean(full);
  const q = mean(now);

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>The story model with every weight rounded to {b === 32 ? 'the values it was downloaded with' : `${b} bits`}, continuing an opening and always taking its top choice:</Caption>
          <p className="break-words font-mono text-xs" style={{ color: INK.text }}>
            <span style={{ color: INK.dim }}>The king called his three sons and said,</span>
            <span style={{ color: b <= 3 ? INK.loss : INK.predict }}>{sample && tok ? shown(tok.decode(sample.samples[0].ids)) : '…'}</span>
          </p>
        </Board>
      </ModelGate>
      <DemoControls>
        <OptionGroup aria-label="Bits per weight" value={b} onValueChange={setB} options={LEVELS.map((v) => ({ value: v, label: v === 32 ? 'as downloaded' : `${v} bits` }))} />
        <Settled lm={lm}>
          <div className={STATS}>
            <DemoStat value={Number.isFinite(size(b)) ? `${(size(b) / 1e6).toFixed(2)} MB` : '–'} label="size of the weights" />
            <DemoStat value={Number.isFinite(q) ? q.toFixed(3) : '–'} label="bits per token on held-back text" tone="cyan" />
            <DemoStat value={Number.isFinite(q) && Number.isFinite(f) ? `+${(q - f).toFixed(3)}` : '–'} label="worse than as downloaded" alarming={q - f > 0.5} />
          </div>
          <DemoCallout>
            {!now || !full
              ? 'Scoring…'
              : b === 32
                ? `As downloaded, held as 32-bit numbers, the weights take ${(size(32) / 1e6).toFixed(2)} MB of memory and the model scores ${f.toFixed(3)} bits per token on text it never saw. Choose fewer bits.`
                : `At ${b} bits the weights shrink to ${(size(b) / 1e6).toFixed(2)} MB, ${(size(32) / size(b)).toFixed(1)} times smaller, and the score ${q - f < 0.0005 ? 'does not change to three decimal places' : `worsens by ${(q - f).toFixed(3)} bits per token`}. ${q - f < 0.05 ? 'Almost nothing is lost: the weights carry far more precision than the model needs.' : `The right next token now gets ${2 ** (f - q) < 0.005 ? 'less than a hundredth of the' : `about ${Math.round(100 * (1 - 2 ** (f - q)))}% less`} probability ${2 ** (f - q) < 0.005 ? 'it had before' : 'than before'}${q - f < 0.5 ? ', a cost you can see' : ': too few levels remain to tell useful weights apart'}.`} ${!sample || !plainSample ? '' : agree < 0 ? 'Its sample is word for word the same as at full precision.' : `Its sample ${agree === 0 ? 'differs from the full-precision one from the first token' : `leaves the full-precision one after ${agree} ${agree === 1 ? 'token' : 'tokens'}`}${looping ? (plainLoops ? '; both fall into loops' : ' and falls into a loop') : ''}.`}`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          This is the simplest method, rounding to nearest with one scale per row. Practical methods choose the rounding to protect the outputs, keep a few troublesome numbers at higher precision, and pack weights in small groups, which
          is how 4-bit versions of large open models run on laptops. The model in these demos is downloaded at 8 bits per weight.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
