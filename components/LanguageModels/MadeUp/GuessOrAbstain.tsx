'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import type { Person } from '@/lib/language-models/facts';
import { STATS, Axes, Board, Caption, Key, ModelGate, PixelSvg, linear, pathThrough, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { STEPS, STOP, ask, grade, sampleGroups } from './factsKit';

const THRESHOLDS = Array.from({ length: 41 }, (_, i) => i / 40);

/**
 * Let the village model say "I don't know" whenever its confidence is below a threshold, and score it two ways:
 * the usual test score (only right answers count) and a score that takes a point off for each wrong answer.
 */
export function GuessOrAbstain() {
  const lm = useLM('facts');
  const people = useMemo(() => ((lm.info?.meta as { people?: Person[] } | undefined)?.people ?? []), [lm.info]);
  const chosen = useMemo(() => sampleGroups(people, 20, 9), [people]);
  const { result } = useJob<{ outputs: number[][]; probs: number[][] }>(
    lm,
    chosen.length ? { kind: 'many', prompts: chosen.map((p) => ask('', p.name, 'trade')), steps: STEPS, decoding: { temperature: 0 }, seed: 1, stop: STOP } : null,
    'abstain',
    50,
  );
  const graded = useMemo(() => (result ? grade(chosen, 'trade', result.outputs, result.probs) : []), [result, chosen]);
  const [t, setT] = useState(0.5);
  const score = (th: number) => {
    const n = Math.max(1, graded.length);
    const answered = graded.filter((g) => g.confidence >= th);
    const right = answered.filter((g) => g.right).length;
    const wrong = answered.length - right;
    return { accuracy: right / n, penalised: (right - wrong) / n, answered: answered.length / n, wrong: wrong / n };
  };
  const curve = THRESHOLDS.map((th) => [th, score(th)] as const);
  const now = score(t);
  const bestPen = curve.reduce((a, b) => (b[1].penalised > a[1].penalised ? b : a), curve[0]);
  const bestAcc = curve.reduce((a, b) => (b[1].accuracy > a[1].accuracy ? b : a), curve[0]);

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the village model">
        <Board>
          <Caption>The model answers only when its confidence is at least the threshold, and otherwise says “I don’t know”. Two scores for {graded.length || '…'} questions about people’s trades, some of them people it never read about.</Caption>
          <PixelSvg height={240} label={`At threshold ${t}: test score ${Math.round(100 * now.accuracy)}%, score with a penalty ${Math.round(100 * now.penalised)}%.`}>
            {(w, h) => {
              const b = { left: 44, right: w - 12, top: 24, bottom: h - 32 };
              const x = linear(0, 1, b.left, b.right);
              const y = linear(-0.6, 1, b.bottom, b.top);
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={[0, 0.25, 0.5, 0.75, 1]} yTicks={[-0.5, 0, 0.5, 1]} xLabel="confidence needed to answer" yLabel="score" formatX={(v) => `${Math.round(100 * v)}%`} formatY={(v) => `${Math.round(100 * v)}%`} />
                  {graded.length > 0 && (
                    <>
                      <path d={pathThrough(curve.map(([th, s]) => [x(th), y(s.accuracy)]))} fill="none" stroke={INK.right} strokeWidth={2.5} />
                      <path d={pathThrough(curve.map(([th, s]) => [x(th), y(s.penalised)]))} fill="none" stroke={INK.attention} strokeWidth={2.5} />
                      <path d={pathThrough(curve.map(([th, s]) => [x(th), y(s.answered)]))} fill="none" stroke={INK.faint} strokeWidth={1.5} strokeDasharray="4 3" />
                    </>
                  )}
                  <line x1={x(t)} x2={x(t)} y1={b.top} y2={b.bottom} stroke={INK.picked} strokeWidth={1.5} />
                </>
              );
            }}
          </PixelSvg>
          <Key items={[[INK.right, 'test score: share answered right'], [INK.attention, 'right minus wrong'], [INK.faint, 'share answered at all'], [INK.picked, 'your threshold']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <LabeledSlider label="Confidence needed to answer" value={t} min={0} max={1} step={0.025} onValueChange={setT} displayValue={`${Math.round(100 * t)}%`} />
        <Settled lm={lm}>
          <div className={STATS}>
            <DemoStat value={graded.length ? `${Math.round(100 * now.answered)}%` : '–'} label="questions answered" />
            <DemoStat value={graded.length ? `${Math.round(100 * now.wrong)}%` : '–'} label="answered wrongly (made up)" alarming={now.wrong > 0.2} />
            <DemoStat value={graded.length ? `${Math.round(100 * now.penalised)}%` : '–'} label="right minus wrong" tone="amber" />
          </div>
          <DemoCallout>
            {!graded.length
              ? 'Asking the village model…'
              : `On the usual test score, the best policy is to answer whenever confidence is at least ${Math.round(100 * bestAcc[0])}%${bestAcc[0] === 0 ? ', that is, always guess' : ''}: saying “I don’t know” can never raise it. When a wrong answer costs a point, the best threshold is ${Math.round(100 * bestPen[0])}%, which cuts made-up answers to ${Math.round(100 * bestPen[1].wrong)}% of questions. A model tuned to do well on tests that only count right answers learns to guess.`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Adam Kalai and colleagues argued in 2025 that this is a main reason language models make things up: pre-training cannot reliably learn facts seen once or never, and most benchmarks then reward a confident guess over an
          admission of ignorance. Their proposed remedy is to change how answers are scored, as in the second curve.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
