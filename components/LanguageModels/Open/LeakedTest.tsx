'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { HELD_OUT, TRAINED_ON } from '@/lib/language-models/data/contamination';
import { Axes, Board, Caption, Key, ModelGate, PixelSvg, linear, useSeen } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useLM } from '../shared/useLM';
import { question, type Person } from '@/lib/language-models/facts';
import { CHARS } from '../Training/charData';

type Method = 'mean' | 'hardest';
const PASSAGES = [...TRAINED_ON, ...HELD_OUT];
const bits = (n: number) => n / Math.LN2;

/** Average loss over all tokens, or over the hardest fifth of them (Shi and others' Min-K% Prob, 2023). */
function scoreOf(losses: ArrayLike<number>, method: Method): number {
  const xs = Array.from(losses).sort((a, b) => b - a);
  const m = method === 'mean' ? xs.length : Math.max(1, Math.round(xs.length * 0.2));
  return bits(xs.slice(0, m).reduce((a, b) => a + b, 0) / m);
}

/** What is being tested: story passages, or invented people whose trade the village model read an exact number of times. */
type Set = 'stories' | 'people';
const GROUP = 24;

/**
 * Was this in the training data? Score each item by how unsurprised the model is and flag the ones below a line: the
 * test used to check whether a benchmark leaked into a model's training text. The invented people make a fair trial,
 * since those it read about and those it did not are alike in every other way.
 */
export function LeakedTest() {
  const story = useLM('story');
  const village = useLM('facts');
  const [set, setSet] = useState<Set>('people');
  const [method, setMethod] = useState<Method>('mean');
  const people = useMemo(() => ((village.info?.meta as { people?: Person[] } | undefined)?.people ?? []), [village.info]);
  const counts = useMemo(() => [...new Set(people.map((p) => p.count))].filter((c) => c > 0).sort((a, b) => a - b), [people]);
  const [level, setLevel] = useState(2);
  const times = counts[Math.min(level, counts.length - 1)] ?? 0;
  const [thresholds, setThresholds] = useState<Record<string, number>>({ people: 2.5, mean: 4.4, hardest: 9.4 });
  const [frame, seen] = useSeen();
  const lm = set === 'people' ? village : story;

  // Every item as tokens, with the number of tokens at the start that are only the question.
  const items = useMemo(() => {
    if (set === 'stories') return story.tokenizer ? PASSAGES.map((p) => ({ ids: story.tokenizer!.encode(p), from: 0, seen: false })) : [];
    const pick = (c: number) => people.filter((p) => p.count === c).slice(0, GROUP);
    return [...pick(times), ...pick(0)].map((p) => {
      const q = CHARS.encode(`\n${question(p.name, 'trade')}`);
      return { ids: [...q, ...CHARS.encode(` ${p.trade}.`)], from: q.length - 1, seen: p.count > 0 };
    });
  }, [set, story.tokenizer, people, times]);
  const split = set === 'stories' ? TRAINED_ON.length : items.filter((x) => x.seen).length;
  const key = `${set}|${set === 'people' ? times : ''}`;
  const [out, setOut] = useState<{ key: string; losses: Float32Array[] } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const ready = lm.status === 'ready';
  const run = lm.run;
  useEffect(() => {
    if (!ready || !items.length || !seen) return;
    let live = true;
    Promise.all(items.map((x) => run<{ losses: Float32Array }>({ kind: 'losses', ids: x.ids }))).then(
      (rs) => live && setOut({ key, losses: rs.map((r) => r.losses) }),
      (e: Error) => live && setFailed(e.message),
    );
    return () => {
      live = false;
    };
  }, [ready, items, run, seen, key]);

  const which = set === 'people' ? 'people' : method;
  const threshold = thresholds[which];
  const all = out && out.key === key && out.losses.length === items.length ? out.losses : null;
  // For a person: the total surprise of the right trade, in bits. For a passage: bits per token.
  const scores = all ? all.map((l, i) => (set === 'people' ? bits(l.slice(items[i].from).reduce((a, b) => a + b, 0)) : scoreOf(l, method))) : null;
  const trained = scores ? scores.slice(0, split) : [];
  const held = scores ? scores.slice(split) : [];
  const caught = trained.filter((s) => s < threshold).length;
  const falseAlarms = held.filter((s) => s < threshold).length;
  let auc = 0;
  for (const a of trained) for (const b of held) auc += a < b ? 1 : a === b ? 0.5 : 0;
  auc /= Math.max(1, trained.length * held.length);
  const [lo, hi] = set === 'people' ? [0, 8] : method === 'mean' ? [3, 6] : [7, 12];
  const thing = set === 'people' ? 'people' : 'passages';
  const share = Math.round(100 * auc);

  return (
    <DemoFrame>
      <ModelGate lm={lm} what={set === 'people' ? 'the village model' : 'the story model'}>
        <Board boardRef={frame}>
          <Caption>
            {set === 'people'
              ? `${split} invented people whose trade the village model read about ${times} times in training, and ${items.length - split} it never read about. Each dot shows how surprised it is by the person’s true trade. People left of the line are flagged as “seen in training”.`
              : `${split} passages from the story model’s training text and ${items.length - split} from three books it never saw. Each dot is one passage’s score; lower means less surprising. Passages left of the line are flagged as “seen in training”.`}
          </Caption>
          {failed ? (
            <p style={{ color: INK.loss }}>Could not score them: {failed}</p>
          ) : !scores ? (
            <p className="flex min-h-[170px] items-center justify-center" style={{ color: INK.dim }} role="status">Scoring…</p>
          ) : (
            <PixelSvg height={170} label={`${caught} of ${trained.length} ${thing} from training and ${falseAlarms} of ${held.length} unseen fall below the line.`}>
              {(w, h) => {
                const bx = { left: 16, right: w - 16, top: 8, bottom: h - 34 };
                const x = linear(lo, hi, bx.left, bx.right);
                const at = (v: number) => x(Math.max(lo, Math.min(hi, v)));
                const mid = (bx.top + bx.bottom) / 2;
                const row = (i: number, top: boolean) => (top ? mid - 24 : bx.bottom - 16) + ((i % 3) - 1) * 7;
                return (
                  <>
                    <Axes box={bx} x={x} y={linear(0, 1, bx.bottom, bx.top)} xTicks={Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)} yTicks={[]} xLabel={set === 'people' ? 'surprise at the true trade (bits)' : 'bits per token'} />
                    <text x={bx.left} y={bx.top + 11} fontSize={11} fill={INK.mlp}>read in training</text>
                    <text x={bx.left} y={mid + 12} fontSize={11} fill={INK.attention}>never read</text>
                    {trained.map((s, i) => <circle key={`t${i}`} cx={at(s)} cy={row(i, true)} r={4} fill={INK.mlp} opacity={0.85} />)}
                    {held.map((s, i) => <circle key={`h${i}`} cx={at(s)} cy={row(i, false)} r={4} fill={INK.attention} opacity={0.85} />)}
                    <line x1={at(threshold)} x2={at(threshold)} y1={bx.top} y2={bx.bottom} stroke={INK.picked} strokeWidth={2} />
                  </>
                );
              }}
            </PixelSvg>
          )}
          <Key items={[[INK.mlp, 'read in training'], [INK.attention, 'never read'], [INK.picked, 'your line']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <OptionGroup aria-label="What to test" value={set} onValueChange={(v) => { setSet(v); setFailed(null); }} options={[{ value: 'people', label: 'Invented people' }, { value: 'stories', label: 'Story passages' }]} />
        {set === 'people' ? (
          <LabeledSlider label="Times each trade was read in training" value={Math.min(level, Math.max(0, counts.length - 1))} min={0} max={Math.max(1, counts.length - 1)} step={1} onValueChange={setLevel} displayValue={`about ${times}`} />
        ) : (
          <OptionGroup aria-label="Score" value={method} onValueChange={setMethod} options={[{ value: 'mean', label: 'Average surprise' }, { value: 'hardest', label: 'Surprise at the hardest 20% of tokens' }]} />
        )}
        <LabeledSlider label={set === 'people' ? 'Your line (bits)' : 'Your line (bits per token)'} value={threshold} min={lo} max={hi} step={0.05} onValueChange={(v) => setThresholds((t) => ({ ...t, [which]: v }))} displayValue={threshold.toFixed(2)} />
        <DemoCallout>
          {!scores
            ? 'Scoring…'
            : `Your line flags ${caught} of the ${trained.length} ${thing} from training and wrongly flags ${falseAlarms} of the ${held.length} others. Take one of each at random, and the one from training scores lower ${share}% of the time; 50% would be no better than a coin. ${
                set === 'people'
                  ? auc < 0.6
                    ? `After ${times} readings the test cannot tell. These facts were in the training text, and nothing shows.`
                    : auc < 0.95
                      ? `After ${times} readings there is a signal, but no line gets everyone right.`
                      : `After ${times} readings the model has plainly learned them, and the test works.`
                  : 'These passages come from different books, though, so the gap may be style and not memory. The invented people do not have that problem.'
              }`}
        </DemoCallout>
        <DemoNote>
          If a benchmark’s questions appear in the training text, a model can score well by recall. The second score for passages was proposed by Weijia Shi and colleagues (2023). Michael Duan and colleagues (2024) found such tests barely better
          than chance on large models when the two sets are drawn alike, which is what the invented people show for things read only a few times. Labs report checks of this kind, but outsiders usually cannot see the training data to
          confirm them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
