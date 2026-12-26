'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { majority, workingChecks } from '@/lib/language-models/sums';
import { Axes, Board, Caption, Key, ModelGate, Panels, PixelSvg, linear, pathThrough, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { STEPS, graded, prompt, questionSet } from './sumsKit';

const Q = 16;
const K = 16;
const KS = [1, 2, 4, 8, 16];

/**
 * Sixteen attempts at each of sixteen seven-number sums, sampled from the step-by-step model. Three ways to use
 * several attempts: take the commonest answer (majority vote), take the first attempt whose working checks out
 * (verification), or count a success if any attempt is right (an upper bound).
 */
export function VoteAndVerify() {
  const lm = useLM('sums-working');
  const [temperature, setTemperature] = useState(1);
  const [seed, setSeed] = useState(3);
  const qs = useMemo(() => questionSet(seed, Q, [7]), [seed]);
  const prompts = useMemo(() => qs.flatMap((q) => Array.from({ length: K }, () => prompt('working', q))), [qs]);
  const { result } = useJob<{ outputs: number[][] }>(lm, { kind: 'many', prompts, steps: STEPS, decoding: { temperature }, seed: seed * 1000 }, `${seed}|${temperature}`, 200, true);
  const replies = useMemo(() => (result ? qs.map((q, i) => result.outputs.slice(i * K, (i + 1) * K).map((o) => graded(o, q))) : null), [result, qs]);
  const curves = useMemo(() => {
    if (!replies) return null;
    const rate = (f: (rs: ReturnType<typeof graded>[], qi: number) => boolean) => replies.filter((rs, qi) => f(rs, qi)).length / Q;
    return {
      single: KS.map(() => rate((rs) => rs[0].right)),
      vote: KS.map((k) => rate((rs, qi) => majority(rs.slice(0, k).map((r) => r.answer)) === qs[qi].answer)),
      verify: KS.map((k) => rate((rs, qi) => rs.slice(0, k).find((r) => workingChecks(qs[qi], r))?.right ?? false)),
      any: KS.map((k) => rate((rs) => rs.slice(0, k).some((r) => r.right))),
    };
  }, [replies, qs]);
  const first = replies?.[0];
  const last = (a: number[]) => a[a.length - 1];

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Panels>
            <div className="space-y-2">
              <Caption>Share of {Q} seven-number sums solved, using the first k of {K} sampled attempts each.</Caption>
              <PixelSvg height={220} label={curves ? `With 16 attempts: majority vote ${Math.round(100 * last(curves.vote))}%, checked working ${Math.round(100 * last(curves.verify))}%.` : 'Sampling…'}>
                {(w, h) => {
                  const b = { left: 40, right: w - 10, top: 24, bottom: h - 32 };
                  const x = linear(0, 4, b.left, b.right);
                  const y = linear(0, 1, b.bottom, b.top);
                  const line = (v: number[], c: string, dash?: string) => <path d={pathThrough(v.map((p, i) => [x(i), y(p)]))} fill="none" stroke={c} strokeWidth={2.5} strokeDasharray={dash} />;
                  return (
                    <>
                      <Axes box={b} x={x} y={y} xTicks={[0, 1, 2, 3, 4]} yTicks={[0, 0.5, 1]} xLabel="attempts per question k" yLabel="sums solved" formatX={(v) => String(KS[v])} formatY={(v) => `${Math.round(100 * v)}%`} />
                      {curves && (
                        <>
                          {line(curves.any, INK.faint, '4 3')}
                          {line(curves.single, INK.loss)}
                          {line(curves.vote, INK.attention)}
                          {line(curves.verify, INK.right)}
                        </>
                      )}
                    </>
                  );
                }}
              </PixelSvg>
            </div>
            <div className="space-y-1 font-mono text-[11px]">
              <Caption>The first question’s {K} attempts ({qs[0].terms.join(' ')}, answer {qs[0].answer}); ✓ marks working that checks out.</Caption>
              <div className="grid grid-cols-2 gap-x-2">
                {first?.map((r, i) => (
                  <span key={i} className="truncate" style={{ color: r.right ? INK.right : INK.loss }}>
                    {workingChecks(qs[0], r) ? '✓' : '·'} {r.answer ?? '?'} <span style={{ color: INK.dim }}>{r.working?.join(' ')}</span>
                  </span>
                ))}
              </div>
            </div>
          </Panels>
          <Key items={[[INK.loss, 'one attempt'], [INK.attention, 'majority vote'], [INK.right, 'first attempt whose working checks'], [INK.faint, 'any attempt right (best possible)']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <LabeledSlider label="Sampling temperature" value={temperature} min={0.4} max={1.6} step={0.1} onValueChange={setTemperature} displayValue={temperature.toFixed(1)} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New questions</ActionButton>
        <Settled lm={lm}>
          <DemoCallout>
            {!curves
              ? 'Sampling 256 attempts…'
              : `One attempt solves ${Math.round(100 * curves.single[0])}% of these sums. With 16 attempts, majority vote solves ${Math.round(100 * last(curves.vote))}% and checking the working solves ${Math.round(100 * last(curves.verify))}%; some attempt was right for ${Math.round(100 * last(curves.any))}%. ${
                  last(curves.verify) > last(curves.vote) ? 'A checker beats voting because it can pick out a rare right answer that the majority got wrong.' : last(curves.vote) > last(curves.verify) ? 'Here voting does better than the checker.' : 'Here the two do equally well.'
                }${temperature < 0.7 ? ' At low temperature the attempts are nearly identical, so extra attempts add little.' : ''}`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Majority voting over sampled reasoning was named self-consistency by Xuezhi Wang and colleagues (2022). Checking each step is easy here because every step is an addition; for real problems the checker is often another trained
          model, and spending more computation at answer time in such ways is a large part of how reasoning models improved in 2024 and 2025.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
