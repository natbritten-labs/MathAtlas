'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { note, question, type Person } from '@/lib/language-models/facts';
import { Axes, Board, Caption, Ink, Key, ModelGate, PixelSvg, linear, pathThrough, probText, useSeen, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { CHARS } from '../Training/charData';
import { STEPS, STOP, grade } from '../MadeUp/factsKit';

const PEOPLE = 24;
const GAPS = [0, 8, 16, 24, 32, 40, 48, 56, 64, 72];
const MOST = 144;

/**
 * A model reads a fixed number of tokens at once. A note about someone, then more and more other text, then the
 * question: once the note slides out of the window the model answers as if it had never been told.
 */
export function WindowForgets() {
  const lm = useLM('facts');
  const C = lm.info?.config.context ?? 96;
  const [ref, seen] = useSeen();
  const [gap, setGap] = useState(0);
  const [who, setWho] = useState(0);
  const unseen = useMemo(() => ((lm.info?.meta as { people?: Person[] } | undefined)?.people ?? []).filter((p) => p.count === 0), [lm.info]);
  // Other people's notes, cut to exactly `g` characters, between the note that matters and the question.
  const between = (i: number, g: number) => {
    let s = '';
    for (let j = 0; s.length < g; j++) s += note(unseen[(i + 7 + 11 * j) % unseen.length].name, 'town', unseen[(i + 7 + 11 * j) % unseen.length].town);
    return g ? `${s.slice(0, g - 1).trimEnd()}\n` : '';
  };
  const build = (i: number, g: number) => `\n${note(unseen[i].name, 'town', unseen[i].town)}${between(i, g)}${question(unseen[i].name, 'town')}`;
  const person = unseen.length ? unseen[who % unseen.length] : null;
  const text = person ? build(who % unseen.length, gap) : '';
  const answerJob = useJob<{ outputs: number[][]; probs: number[][] }>(lm, person ? { kind: 'many', prompts: [CHARS.encode(text)], steps: STEPS, decoding: { temperature: 0 }, seed: 1, stop: STOP } : null, text, 120);
  const one = answerJob.result && person ? grade([person], 'town', answerJob.result.outputs, answerJob.result.probs)[0] : null;
  const group = unseen.slice(0, PEOPLE);
  const all = useJob<{ outputs: number[][]; probs: number[][] }>(
    lm,
    seen && group.length ? { kind: 'many', prompts: GAPS.flatMap((g) => group.map((_, i) => CHARS.encode(build(i, g)))), steps: STEPS, decoding: { temperature: 0 }, seed: 1, stop: STOP } : null,
    'window',
    600,
    true,
  ).result;
  const rates = all ? GAPS.map((_, k) => grade(group, 'town', all.outputs.slice(k * PEOPLE, (k + 1) * PEOPLE), all.probs.slice(k * PEOPLE, (k + 1) * PEOPLE)).filter((x) => x.right).length / PEOPLE) : null;

  // As the answer begins, the model can see the last C characters.
  const cutAt = Math.max(0, text.length - C);
  const noteEnd = person ? 1 + note(person.name, 'town', person.town).length : 0;
  const lost = Math.max(0, cutAt - 1);
  const state = cutAt <= 1 ? 'whole' : cutAt >= noteEnd - 1 ? 'gone' : 'part';
  const pieces: [string, string, boolean][] = person
    ? [
        [text.slice(1, noteEnd), INK.attention, true],
        [text.slice(noteEnd, text.length - question(person.name, 'town').length), INK.text, true],
        [text.slice(text.length - question(person.name, 'town').length), INK.token, true],
      ]
    : [];
  let offset = 1;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the village model">
        <Board boardRef={ref}>
          <Caption>Everything written so far. The model sees only the last {C} characters, the <Ink c={INK.text}>bright</Ink> part; the crossed-out part is outside its window.</Caption>
          <p className="min-h-36 whitespace-pre-wrap break-words rounded-md p-3 font-mono text-sm leading-relaxed" style={{ background: INK.panel }}>
            {pieces.map(([s, colour], k) => {
              const start = offset;
              offset += s.length;
              const out = Math.max(0, Math.min(s.length, cutAt - start));
              return (
                <React.Fragment key={k}>
                  {out > 0 && <s style={{ color: colour, opacity: 0.3 }}>{s.slice(0, out)}</s>}
                  <span style={{ color: colour }}>{s.slice(out)}</span>
                </React.Fragment>
              );
            })}{' '}
            <strong style={{ color: one ? (one.right ? INK.right : INK.loss) : INK.dim }}>{one ? `${one.answer}.` : '…'}</strong>
          </p>
          <Key items={[[INK.attention, 'the note that matters'], [INK.text, 'other notes'], [INK.token, 'the question'], [INK.right, 'a right answer'], [INK.loss, 'a wrong one']]} />
          <PixelSvg height={190} label={rates ? `Share right: ${rates.map((r, k) => `${Math.round(100 * r)}% with ${GAPS[k]} characters between`).join(', ')}.` : 'Asking about other people.'}>
            {(w, h) => {
              const b = { left: 42, right: w - 14, top: 24, bottom: h - 34 };
              const x = linear(0, MOST, b.left, b.right);
              const y = linear(0, 1, b.bottom, b.top);
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={[0, 36, 72, 108, 144]} yTicks={[0, 0.5, 1]} yLabel={`right answers, for ${PEOPLE} people`} xLabel="characters between the note and the question" formatX={String} formatY={(v) => `${Math.round(100 * v)}%`} />
                  {rates && (
                    <>
                      <path d={pathThrough(rates.map((r, k) => [x(GAPS[k]), y(r)]))} fill="none" stroke={INK.right} strokeWidth={2.5} />
                      {rates.map((r, k) => <circle key={k} cx={x(GAPS[k])} cy={y(r)} r={3} fill={INK.right} />)}
                    </>
                  )}
                  <line x1={x(gap)} x2={x(gap)} y1={b.top} y2={b.bottom} stroke={INK.picked} strokeWidth={1.5} />
                </>
              );
            }}
          </PixelSvg>
        </Board>
      </ModelGate>
      <DemoControls>
        <LabeledSlider label="Characters of other notes before the question" value={gap} min={0} max={MOST} step={4} onValueChange={setGap} />
        <ActionButton onClick={() => setWho((k) => k + 1)}>Someone else</ActionButton>
        <Settled lm={lm}>
          <DemoCallout>
            {answerJob.error
              ? `The model could not run: ${answerJob.error}.`
              : !person || !one
                ? 'Asking the village model…'
                : state === 'whole'
                  ? `The note is inside the window, and the model ${one.right ? 'reads the answer off it' : `still gets it wrong: it says ${one.answer}`}. Now put more text between the note and the question.`
                  : state === 'part'
                    ? `The first ${lost} characters of the note have slid out of the window. ${one.right ? `What is left still gives ${person.town} away.` : `The model answers ${one.answer}, ${probText(one.confidence)} sure.`}`
                    : `The note is gone${one.right ? `, and the model says ${one.answer}, right only by luck` : `. The model was told that ${person.name} lives in ${person.town}, and says ${one.answer}`}. It does not say it has forgotten, because nothing in the window tells it there was anything to remember.`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Nothing in the model changes while it reads: its weights are fixed, and everything it knows about this conversation is in the window. Large models have windows of many thousands of tokens, some over a million, but the edge is just as
          sharp. Facts inside a long window can be missed too: Nelson Liu and colleagues (2023) found that several models used facts in the middle of a long text less well than facts at either end.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
