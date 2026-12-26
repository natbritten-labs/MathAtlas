'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { parameterCount, type ModelConfig } from '@/lib/language-models/model';
import { STATS, Axes, Board, Caption, Key, PixelSvg, TextArea, linear, pathThrough, shown, useInView } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useLiveRun, useSelfRunning } from '../shared/useLiveRun';
import { useSample } from '../shared/useSample';
import { CHARS, countingBaselines, splitText } from './charData';

export const SMALL: ModelConfig = { vocab: CHARS.size, context: 64, width: 48, layers: 2, heads: 4, hidden: 192 };
const MILESTONES = [0, 25, 100, 300, 1000, 3000];
const MAX_STEPS = 3000;
const PROMPT = 'The ';
/** The run that starts by itself waits here for the reader. */
const HOLD = 300;

/**
 * A transformer with about 60,000 numbers, trained from random numbers on this page: it reads characters (not BPE
 * tokens) so that its very first, letter-by-letter progress can be seen. Samples are kept at fixed steps so the
 * stages can be compared.
 */
export function TrainOne() {
  const sample = useSample().text;
  const [source, setSource] = useState<'stories' | 'yours'>('stories');
  const [own, setOwn] = useState('');
  const text = source === 'stories' ? sample : own;
  const data = useMemo(() => (text && text.length >= 2000 ? splitText(text) : null), [text]);
  const base = useMemo(() => (data ? countingBaselines(data.train, data.valid, CHARS.size) : null), [data]);
  const run = useLiveRun();
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const [gallery, setGallery] = useState<{ step: number; text: string }[]>([]);
  const last = run.reports[run.reports.length - 1];
  const step = last?.step ?? 0;
  const validPoints = useMemo(() => run.reports.filter((r) => r.valid !== undefined).map((r) => [r.step, r.valid! / Math.LN2] as const), [run.reports]);
  const trainPoints = useMemo(() => run.reports.map((r) => [r.step, r.loss / Math.LN2] as const), [run.reports]);
  const latestValid = validPoints.length ? validPoints[validPoints.length - 1][1] : run.initialValid !== undefined ? run.initialValid / Math.LN2 : NaN;

  const [trainedOn, setTrainedOn] = useState<string | null>(null);
  const start = () => {
    if (!data) return;
    setTrainedOn(text);
    setGallery([]);
    run.start({
      config: SMALL,
      stream: data.train,
      validStream: data.valid.slice(0, 16 * 65),
      batch: 8,
      seed: 1,
      settings: { learningRate: 6e-3, weightDecay: 0.01, clip: 1 },
      warmup: 20,
      prompt: CHARS.encode(PROMPT),
      sampleSteps: 60,
      sampleEvery: 25,
      validEvery: 25,
      maxSteps: MAX_STEPS,
    });
  };

  // Keep the sample from each milestone step, so the stages of learning can be compared.
  useEffect(() => {
    if (!last?.sample) return;
    const m = [...MILESTONES].reverse().find((s) => last.step >= s && s > 0) ?? 0;
    setGallery((g) => (g.some((x) => x.step === m) ? g : [...g, { step: m, text: CHARS.decode(last.sample!) }]));
  }, [last]);
  useSelfRunning([run], visible, data ? start : null, HOLD);
  // The text was changed since this run began, so what is on screen belongs to the old text.
  const stale = trainedOn !== null && data !== null && trainedOn !== text;

  const top = Math.log2(CHARS.size) + 0.3;
  const stage =
    !Number.isFinite(latestValid) || !base
      ? null
      : latestValid > base.unigram
        ? 'It has not yet beaten counting letter frequencies: the samples are close to random characters.'
        : latestValid > base.bigram
          ? 'It now beats counting how often each letter appears, but not counting which letter follows which. Expect common letters and spaces, few real words.'
          : latestValid > base.bigram - 0.5
            ? 'It has just passed counting letter pairs, the best you can do looking one character back. Short common words should start to appear.'
            : 'It is well past counting letter pairs, so it must be using several characters of context. Look for whole words, capital letters after full stops, and punctuation in sensible places.';

  return (
    <DemoFrame>
      <div ref={ref}>
        <Board>
          <Caption>Bits per character on text the model never trains on (cyan) and on its training batches (faint). Lower is better; the dashed lines are two counting methods to beat.</Caption>
          <PixelSvg height={220} label={`Step ${step}: ${Number.isFinite(latestValid) ? latestValid.toFixed(2) : '–'} bits per character on held-out text.`}>
            {(w, h) => {
              const b = { left: 40, right: w - 12, top: 24, bottom: h - 32 };
              const x = linear(0, Math.max(200, step), b.left, b.right);
              const y = linear(1, top, b.bottom, b.top);
              const clampY = (v: number) => y(Math.max(1, Math.min(top, v)));
              const ref = (v: number | undefined, c: string, label: string) =>
                v === undefined ? null : (
                  <g>
                    <line x1={b.left} x2={b.right} y1={clampY(v)} y2={clampY(v)} stroke={c} strokeDasharray="5 4" strokeWidth={1.5} />
                    <text x={b.right - 4} y={clampY(v) - 4} textAnchor="end" fontSize={11} fill={c}>{label}</text>
                  </g>
                );
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={[0, Math.round(Math.max(200, step) / 2), Math.max(200, step)]} yTicks={[1, 2, 3, 4, 5, 6]} xLabel="training steps" yLabel="bits per character" formatX={(v) => String(v)} />
                  {ref(Math.log2(CHARS.size), INK.loss, 'guessing uniformly')}
                  {ref(base?.unigram, INK.attention, 'letter counts')}
                  {ref(base?.bigram, INK.mlp, 'letter-pair counts')}
                  <path d={pathThrough(trainPoints.map(([s, v]) => [x(s), clampY(v)]))} fill="none" stroke={INK.predict} strokeOpacity={0.35} strokeWidth={1} />
                  <path d={pathThrough([[0, run.initialValid !== undefined ? run.initialValid / Math.LN2 : NaN] as const, ...validPoints].map(([s, v]) => [x(s), clampY(v)]))} fill="none" stroke={INK.predict} strokeWidth={2.5} />
                </>
              );
            }}
          </PixelSvg>
          <Key items={[[INK.predict, 'the model'], [INK.loss, 'uniform guess'], [INK.attention, 'letter frequencies'], [INK.mlp, 'letter pairs']]} />
          <Caption>What it writes after “{PROMPT.trim()}” at each stage (same random seed each time):</Caption>
          <div className="space-y-1 font-mono text-xs">
            {gallery.length === 0 && <p style={{ color: INK.dim }}>Starting…</p>}
            {gallery.map((g) => (
              <div key={g.step} className="flex gap-2">
                <span className="w-16 shrink-0 text-right" style={{ color: INK.dim }}>step {g.step}</span>
                <span className="min-w-0 break-all" style={{ color: INK.text }}>{shown(PROMPT)}<span style={{ color: INK.predict }}>{shown(g.text)}</span></span>
              </div>
            ))}
            {run.lastSample && step > 0 && !MILESTONES.includes(step) && (
              <div className="flex gap-2">
                <span className="w-16 shrink-0 text-right" style={{ color: INK.picked }}>now</span>
                <span className="min-w-0 break-all" style={{ color: INK.text }}>{shown(PROMPT)}<span style={{ color: INK.picked }}>{shown(CHARS.decode(run.lastSample))}</span></span>
              </div>
            )}
          </div>
        </Board>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Training text" value={source} onValueChange={setSource} options={[{ value: 'stories', label: 'Old stories' }, { value: 'yours', label: 'Your own text' }]} />
        {source === 'yours' && <TextArea label={`Paste at least 2,000 characters (${own.length.toLocaleString('en-US')} so far). It stays on this device.`} value={own} onChange={setOwn} rows={4} maxLength={200_000} />}
        <div className="flex flex-wrap gap-2">
          {stale ? (
            <ActionButton primary onClick={start}>Train on this text</ActionButton>
          ) : run.status === 'running' ? (
            <ActionButton primary onClick={run.pause}>Pause</ActionButton>
          ) : run.status === 'paused' ? (
            <ActionButton primary onClick={run.resume}>Keep training</ActionButton>
          ) : (
            <ActionButton primary onClick={start} disabled={!data}>{run.status === 'done' ? 'Train again' : 'Train'}</ActionButton>
          )}
          {!stale && (run.status === 'paused' || run.status === 'running') && <ActionButton onClick={start}>Start over</ActionButton>}
        </div>
        <div className={STATS}>
          <DemoStat value={step.toLocaleString('en-US')} label={`steps of ${MAX_STEPS.toLocaleString('en-US')}`} />
          <DemoStat value={Number.isFinite(latestValid) ? latestValid.toFixed(2) : '–'} label="bits per character, held out" tone="cyan" />
          <DemoStat value={parameterCount(SMALL).toLocaleString('en-US')} label="numbers in the model" />
        </div>
        <DemoCallout>
          {run.status === 'error'
            ? `Training stopped: ${run.error}.`
            : !data
              ? source === 'yours'
                ? 'Paste at least 2,000 characters of text to train on.'
                : 'Loading the stories…'
              : stale
                ? 'The curve and samples are from the last text. Press “Train on this text” to begin again from random numbers.'
              : run.status === 'idle' || run.status === 'starting' || !step
                ? `The model starts as ${parameterCount(SMALL).toLocaleString('en-US')} random numbers and guesses each of ${CHARS.size} characters about equally, ${Math.log2(CHARS.size).toFixed(2)} bits per character.`
                : `Step ${step}: ${latestValid.toFixed(2)} bits per character on held-out text. ${stage ?? ''}${run.status === 'done' ? ' The run is finished; a large model follows the same loop, with about a million times more numbers and text.' : run.status === 'paused' ? ' Press Keep training to watch it go on.' : ''}`}
        </DemoCallout>
        <DemoNote>
          Each step takes 8 random windows of 64 characters, measures how surprised the model is by every next character, works out how each of its numbers should change to be less surprised (backpropagation), and nudges them with
          the Adam optimiser. Training starts by itself, waits for you at step {HOLD}, and pauses while the demo is off screen. <WhereText where={run.where} />
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

export function WhereText({ where }: { where: 'worker' | 'page' }) {
  return <>{where === 'worker' ? 'It runs in a background thread of this page.' : 'Background threads are unavailable, so it runs on the page itself.'} Nothing leaves your device.</>;
}
