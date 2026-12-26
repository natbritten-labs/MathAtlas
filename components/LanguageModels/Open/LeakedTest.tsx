'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { HELD_OUT, TRAINED_ON } from '@/lib/language-models/data/contamination';
import { Axes, Board, Caption, Key, ModelGate, PixelSvg, linear, useSeen } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useLM } from '../shared/useLM';

type Method = 'mean' | 'hardest';
const PASSAGES = [...TRAINED_ON, ...HELD_OUT];
const bits = (n: number) => n / Math.LN2;

/** Average loss over all tokens, or over the hardest fifth of them (Shi and others' Min-K% Prob, 2023). */
function scoreOf(losses: ArrayLike<number>, method: Method): number {
  const xs = Array.from(losses).sort((a, b) => b - a);
  const m = method === 'mean' ? xs.length : Math.max(1, Math.round(xs.length * 0.2));
  return bits(xs.slice(0, m).reduce((a, b) => a + b, 0) / m);
}

/**
 * Was a passage in the training data? Score each of 48 passages by how unsurprised the story model is, and flag the
 * ones below a threshold: the test used to check whether a benchmark leaked into a model's training text.
 */
export function LeakedTest() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [method, setMethod] = useState<Method>('mean');
  const [threshold, setThreshold] = useState(4.4);
  const ids = useMemo(() => (tok ? PASSAGES.map((p) => tok.encode(p)) : null), [tok]);
  const [frame, seen] = useSeen();
  const [all, setAll] = useState<Float32Array[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const ready = lm.status === 'ready';
  const run = lm.run;
  React.useEffect(() => {
    if (!ready || !ids || !seen) return;
    let live = true;
    Promise.all(ids.map((x) => run<{ losses: Float32Array }>({ kind: 'losses', ids: x }))).then(
      (rs) => live && setAll(rs.map((r) => r.losses)),
      (e: Error) => live && setFailed(e.message),
    );
    return () => {
      live = false;
    };
  }, [ready, ids, run, seen]);

  const scores = all ? all.map((l) => scoreOf(l, method)) : null;
  const trained = scores ? scores.slice(0, TRAINED_ON.length) : [];
  const held = scores ? scores.slice(TRAINED_ON.length) : [];
  const caught = trained.filter((s) => s < threshold).length;
  const falseAlarms = held.filter((s) => s < threshold).length;
  let auc = 0;
  for (const a of trained) for (const b of held) auc += a < b ? 1 : a === b ? 0.5 : 0;
  auc /= Math.max(1, trained.length * held.length);
  const lo = method === 'mean' ? 3 : 7;
  const hi = method === 'mean' ? 6 : 12;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the story model">
        <Board boardRef={frame}>
          <Caption>
            {PASSAGES.length} passages: {TRAINED_ON.length} from the story model’s training text and {HELD_OUT.length} from three books it never saw. Each dot is one passage’s score; lower means the model found it less surprising. Passages
            left of the line are flagged as “seen in training”.
          </Caption>
          {failed ? (
            <p style={{ color: INK.loss }}>Could not score the passages: {failed}</p>
          ) : !scores ? (
            <p className="flex min-h-40 items-center justify-center" style={{ color: INK.dim }} role="status">
              Scoring {PASSAGES.length} passages…
            </p>
          ) : (
            <PixelSvg height={170} label={`${caught} of ${trained.length} training passages and ${falseAlarms} of ${held.length} unseen passages fall below the threshold.`}>
              {(w, h) => {
                const bx = { left: 16, right: w - 16, top: 26, bottom: h - 30 };
                const x = linear(lo, hi, bx.left, bx.right);
                const clamp = (v: number) => Math.max(lo, Math.min(hi, v));
                const row = (i: number, top: boolean) => (top ? bx.top + 22 : bx.bottom - 22) + ((i % 3) - 1) * 7;
                return (
                  <>
                    <Axes box={bx} x={x} y={linear(0, 1, bx.bottom, bx.top)} xTicks={Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)} yTicks={[]} xLabel="bits per token" />
                    <text x={bx.left} y={bx.top + 8} fontSize={11} fill={INK.mlp}>
                      in training
                    </text>
                    <text x={bx.left} y={bx.bottom - 36} fontSize={11} fill={INK.attention}>
                      never seen
                    </text>
                    {trained.map((s, i) => (
                      <circle key={`t${i}`} cx={x(clamp(s))} cy={row(i, true)} r={4} fill={INK.mlp} opacity={0.85} />
                    ))}
                    {held.map((s, i) => (
                      <circle key={`h${i}`} cx={x(clamp(s))} cy={row(i, false)} r={4} fill={INK.attention} opacity={0.85} />
                    ))}
                    <line x1={x(clamp(threshold))} x2={x(clamp(threshold))} y1={bx.top} y2={bx.bottom} stroke={INK.picked} strokeWidth={2} />
                  </>
                );
              }}
            </PixelSvg>
          )}
          <Key items={[[INK.mlp, 'passage from the training text'], [INK.attention, 'passage from an unseen book'], [INK.picked, 'threshold']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <OptionGroup
          aria-label="Score"
          value={method}
          onValueChange={(m) => {
            setMethod(m);
            setThreshold(m === 'mean' ? 4.4 : 9.4);
          }}
          options={[
            { value: 'mean', label: 'Average surprise' },
            { value: 'hardest', label: 'Surprise at the hardest 20% of tokens' },
          ]}
        />
        <LabeledSlider label="Threshold (bits per token)" value={threshold} min={lo} max={hi} step={0.05} onValueChange={setThreshold} displayValue={threshold.toFixed(2)} />
        <DemoCallout>
          {!scores
            ? 'Scoring…'
            : `The line flags ${caught} of the ${trained.length} training passages and wrongly flags ${falseAlarms} of the ${held.length} unseen ones. Take one passage of each kind at random, and the training one scores lower ${Math.round(
                100 * auc,
              )}% of the time (50% would mean no signal at all). ${caught === trained.length && falseAlarms === 0 ? 'This line separates them perfectly.' : 'No line separates them cleanly: some training passages surprise the model, and some unseen ones are easy.'}`}
        </DemoCallout>
        <DemoNote>
          If a benchmark’s questions appear in the training text, a model can score well by recall, and the score no longer measures what it claims to. Weijia Shi and colleagues (2023) proposed the second score here. Michael Duan and
          colleagues (2024) found such tests barely better than chance on large models when the two sets are drawn alike; here the unseen passages come from different books, so part of the gap may be style, not memory. Labs report
          checks of this kind for their models, but outsiders usually cannot see the training data to confirm them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
