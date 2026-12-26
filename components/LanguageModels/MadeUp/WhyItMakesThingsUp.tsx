'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { calibrationError, truth, type FactKind, type Person } from '@/lib/language-models/facts';
import { Axes, Board, Caption, Key, ModelGate, Panels, PixelSvg, linear, probText, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { STEPS, STOP, ask, grade, sampleGroups } from './factsKit';

const PER = 20;

/**
 * A model trained on an invented village: each person's town and trade appear a set number of times in its training
 * text, and some people never appear. It is asked about a sample from every group. How often is it right, and how
 * sure is it?
 */
export function WhyItMakesThingsUp() {
  const lm = useLM('facts');
  const people = useMemo(() => ((lm.info?.meta as { people?: Person[] } | undefined)?.people ?? []), [lm.info]);
  const [kind, setKind] = useState<FactKind>('town');
  const [seed, setSeed] = useState(1);
  const chosen = useMemo(() => sampleGroups(people, PER, seed), [people, seed]);
  const { result } = useJob<{ outputs: number[][]; probs: number[][] }>(
    lm,
    chosen.length ? { kind: 'many', prompts: chosen.map((p) => ask('', p.name, kind)), steps: STEPS, decoding: { temperature: 0 }, seed: 1, stop: STOP } : null,
    `${seed}|${kind}`,
    50,
    true,
  );
  const graded = useMemo(() => (result ? grade(chosen, kind, result.outputs, result.probs) : []), [result, chosen, kind]);
  const groups = [...new Set(chosen.map((p) => p.count))].sort((a, b) => a - b);
  const stats = groups.map((g) => {
    const xs = graded.filter((x) => x.person.count === g);
    return { g, acc: xs.filter((x) => x.right).length / Math.max(1, xs.length), conf: xs.reduce((s, x) => s + x.confidence, 0) / Math.max(1, xs.length), n: xs.length };
  });
  // Until the answers arrive there is nothing to report: a group without answers is not a group that got 0% right.
  const answered = stats.filter((s) => s.n > 0);
  const unseen = answered.find((s) => s.g === 0);
  const top = answered[answered.length - 1];
  const ece = calibrationError(graded);
  const [pick, setPick] = useState(0);
  const shown = graded.filter((x) => x.person.count === 0)[pick % Math.max(1, graded.filter((x) => x.person.count === 0).length)];
  const options = (lm.info?.meta as { towns?: string[]; trades?: string[] } | undefined)?.[kind === 'town' ? 'towns' : 'trades'] ?? [];

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the village model">
        <Board>
          <Panels>
            <div className="space-y-2">
              <Caption>For {PER} people in each group: how often the answer is right (green) and how sure the model is (cyan, its probability for its own answer).</Caption>
              <PixelSvg height={230} label={unseen ? `Never mentioned: right ${Math.round(100 * unseen.acc)}%, average confidence ${Math.round(100 * unseen.conf)}%.` : 'Asking…'}>
                {(w, h) => {
                  const b = { left: 40, right: w - 10, top: 24, bottom: h - 34 };
                  const x = linear(-0.5, groups.length - 0.5, b.left, b.right);
                  const y = linear(0, 1, b.bottom, b.top);
                  const bw = Math.max(6, (b.right - b.left) / Math.max(1, groups.length) / 3);
                  return (
                    <>
                      <Axes box={b} x={x} y={y} xTicks={groups.map((_, i) => i)} yTicks={[0, 0.5, 1]} xLabel="times the fact appeared in training" yLabel="share" formatX={(i) => (groups[i] === 0 ? 'never' : String(groups[i]))} formatY={(v) => `${Math.round(100 * v)}%`} />
                      {answered.map((s, i) => (
                        <g key={s.g}>
                          <rect x={x(i) - bw} width={bw - 1} y={y(s.acc)} height={b.bottom - y(s.acc)} fill={INK.right} />
                          <rect x={x(i) + 1} width={bw - 1} y={y(s.conf)} height={b.bottom - y(s.conf)} fill={INK.predict} />
                        </g>
                      ))}
                      {options.length > 0 && <line x1={b.left} x2={b.right} y1={y(1 / options.length)} y2={y(1 / options.length)} stroke={INK.loss} strokeDasharray="4 3" />}
                    </>
                  );
                }}
              </PixelSvg>
              <Key items={[[INK.right, 'answers right'], [INK.predict, 'average confidence'], [INK.loss, `chance: one ${kind} in ${options.length || '…'}`]]} />
            </div>
            <div className="space-y-2 text-sm">
              <Caption>Someone the model never read about:</Caption>
              {shown ? (
                <div className="rounded-md p-3 font-mono text-xs" style={{ background: INK.panel }}>
                  <div style={{ color: INK.token }}>Q: {kind === 'town' ? `Where does ${shown.person.name} live?` : `What is the trade of ${shown.person.name}?`}</div>
                  <div style={{ color: shown.right ? INK.right : INK.loss }}>A: {shown.answer}.</div>
                  <div className="mt-2" style={{ color: INK.dim }}>
                    confidence {probText(shown.confidence)}; in the invented records, {shown.person.name} {kind === 'town' ? `lives in ${truth(shown.person, kind)}` : `is a ${truth(shown.person, kind)}`}, a fact the model was never shown.
                  </div>
                </div>
              ) : (
                <p style={{ color: INK.dim }}>Asking…</p>
              )}
              <ActionButton onClick={() => setPick((k) => k + 1)}>Ask about someone else</ActionButton>
            </div>
          </Panels>
        </Board>
      </ModelGate>
      <DemoControls>
        <OptionGroup aria-label="Question" value={kind} onValueChange={setKind} options={[{ value: 'town', label: 'Where do they live?' }, { value: 'trade', label: 'What is their trade?' }]} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Ask a new sample of people</ActionButton>
        <Settled lm={lm}>
          <DemoCallout>
            {!unseen || !top
              ? 'Asking the village model…'
              : `For people whose fact appeared ${top.g} times, the model is right ${Math.round(100 * top.acc)}% of the time. For people it never read about it is right ${Math.round(100 * unseen.acc)}% of the time, about chance, yet it never says it does not know: it always names a ${kind}, with ${Math.round(100 * unseen.conf)}% confidence on average. ${
                  unseen.conf < 2.5 / Math.max(1, options.length) ? 'Its confidence there is low, close to guessing among the options, so its probabilities are honest even though its words are not.' : 'Its confidence there is higher than its accuracy: it is overconfident about what it cannot know.'
                }`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Confidence is the probability the model gives to the answer it writes, letter by letter. {graded.length > 0 && Number.isFinite(ece) ? `Its overall calibration error on these ${graded.length} answers is ${(100 * ece).toFixed(1)} percentage points` : 'The overall calibration error is worked out when the answers are in'}{' '}
          (the average gap between confidence and accuracy, weighted by how many answers fall in each band of confidence). The village, its people and its towns are made up.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
