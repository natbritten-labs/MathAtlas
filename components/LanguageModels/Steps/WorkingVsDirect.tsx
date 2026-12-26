'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import type { SumQuestion } from '@/lib/language-models/sums';
import { Axes, Board, Caption, Key, ModelGate, Panels, PixelSvg, TextField, linear, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM, type LM } from '../shared/useLM';
import { EXAMPLE, STEPS, graded, prompt, questionSet, readQuestion, type Style } from './sumsKit';

const COUNTS = [2, 3, 4, 5, 6, 7];
const PER = 12;

function useAnswers(lm: LM, style: Style, qs: SumQuestion[] | null, key: string) {
  const job = qs ? { kind: 'many' as const, prompts: qs.map((q) => prompt(style, q)), steps: STEPS, decoding: { temperature: 0 }, seed: 1 } : null;
  return useJob<{ outputs: number[][] }>(lm, job, `${style}|${key}`, 100, true).result;
}

/**
 * Two models with identical shapes and training budgets: one trained to answer an addition at once, one trained to
 * write running totals first. Both answer the same questions, always taking their top token.
 */
export function WorkingVsDirect() {
  const direct = useLM('sums-direct');
  const working = useLM('sums-working');
  const [seed, setSeed] = useState(1);
  const qs = useMemo(() => questionSet(seed, PER, COUNTS), [seed]);
  const d = useAnswers(direct, 'direct', qs, `set${seed}`);
  const w = useAnswers(working, 'working', qs, `set${seed}`);
  const acc = (r: { outputs: number[][] } | null) =>
    r ? COUNTS.map((k, ci) => qs.slice(ci * PER, (ci + 1) * PER).filter((q, j) => graded(r.outputs[ci * PER + j], q).right).length / PER) : null;
  const aD = acc(d);
  const aW = acc(w);
  const [typed, setTyped] = useState('48 27 93 15');
  const mine = readQuestion(typed);
  const one = typeof mine === 'string' ? null : [mine];
  const dm = useAnswers(direct, 'direct', one, typed);
  const wm = useAnswers(working, 'working', one, typed);
  const gd = dm && one ? graded(dm.outputs[0], one[0]) : null;
  const gw = wm && one ? graded(wm.outputs[0], one[0]) : null;
  const mean = (a: number[] | null) => (a ? a.reduce((s, x) => s + x, 0) / a.length : NaN);

  return (
    <DemoFrame>
      <ModelGate lm={working} what="the two adding models">
        <Board>
          <Panels>
            <div className="space-y-2">
              <Caption>Share of {PER} questions answered exactly right, by how many numbers are added.</Caption>
              <PixelSvg height={220} label={aD && aW ? `Direct ${Math.round(100 * mean(aD))}% overall, with working ${Math.round(100 * mean(aW))}%.` : 'Answering…'}>
                {(wd, h) => {
                  const b = { left: 40, right: wd - 10, top: 24, bottom: h - 32 };
                  const x = linear(2, 7, b.left, b.right);
                  const y = linear(0, 1, b.bottom, b.top);
                  return (
                    <>
                      <Axes box={b} x={x} y={y} xTicks={COUNTS} yTicks={[0, 0.5, 1]} xLabel="numbers to add" yLabel="answers right" formatX={(v) => String(v)} formatY={(v) => `${Math.round(100 * v)}%`} />
                      {aD && <path d={pathThrough(aD.map((v, i) => [x(COUNTS[i]), y(v)]))} fill="none" stroke={INK.loss} strokeWidth={2.5} />}
                      {aW && <path d={pathThrough(aW.map((v, i) => [x(COUNTS[i]), y(v)]))} fill="none" stroke={INK.right} strokeWidth={2.5} />}
                      {aD?.map((v, i) => <circle key={`d${i}`} cx={x(COUNTS[i])} cy={y(v)} r={4} fill={INK.loss} />)}
                      {aW?.map((v, i) => <circle key={`w${i}`} cx={x(COUNTS[i])} cy={y(v)} r={4} fill={INK.right} />)}
                    </>
                  );
                }}
              </PixelSvg>
            </div>
            <div className="space-y-2 font-mono text-xs">
              <Caption>Your question, answered by both:</Caption>
              <div className="rounded-md p-2" style={{ background: INK.panel }}>
                <div style={{ color: INK.dim }}>answer at once</div>
                <pre className="whitespace-pre-wrap" style={{ color: gd?.right ? INK.right : INK.loss }}>{typeof mine === 'string' ? '' : `Q ${mine.terms.join(' ')}\n${gd?.text ?? '…'}`}</pre>
              </div>
              <div className="rounded-md p-2" style={{ background: INK.panel }}>
                <div style={{ color: INK.dim }}>write running totals first</div>
                <pre className="whitespace-pre-wrap" style={{ color: gw?.right ? INK.right : INK.loss }}>{typeof mine === 'string' ? '' : `Q ${mine.terms.join(' ')}\n${gw?.text ?? '…'}`}</pre>
              </div>
            </div>
          </Panels>
          <Key items={[[INK.loss, 'trained to answer at once'], [INK.right, 'trained to write running totals first']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Numbers to add, 1 to 99 (two to seven of them)" value={typed} onChange={setTyped} maxLength={40} error={typeof mine === 'string' ? mine : null} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New questions</ActionButton>
        <DemoCallout>
          {!aD || !aW
            ? 'Both models are answering…'
            : `Same size, same training time, same questions. Answering at once: ${Math.round(100 * mean(aD))}% right overall. Writing running totals first: ${Math.round(100 * mean(aW))}%. Each running total needs only one two-number addition, which a small network can learn; the whole sum at once needs carries through several numbers in a single pass of three layers.${one && one[0].answer ? ` Your sum is ${one[0].answer}.` : ''}`}
        </DemoCallout>
        <DemoNote>
          Each model sees one solved example first ({JSON.stringify(EXAMPLE.direct)} or {JSON.stringify(EXAMPLE.working)}) and always takes its top character. Both have 3 layers and about 160,000 numbers, and trained for 8,000 steps on
          250,000 made-up sums written in their own format. Showing a large model worked examples, or simply asking it to think step by step, has a similar effect on harder problems.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
