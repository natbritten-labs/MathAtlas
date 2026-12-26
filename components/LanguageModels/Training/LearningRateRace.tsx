'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, useInView } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useLiveRun, useSelfRunning } from '../shared/useLiveRun';
import { useSample } from '../shared/useSample';
import { CHARS, splitText } from './charData';
import { SMALL, WhereText } from './TrainOne';

const RATES = [0.0001, 0.0003, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3];
const STEPS = 600;
const COLOURS = [INK.token, INK.mlp, INK.loss];
const rateText = (r: number) => String(r);

/**
 * The same model, data and random start trained three times at once, differing only in the learning rate (how far
 * each step moves the numbers). Each run has its own background thread.
 */
export function LearningRateRace() {
  const sample = useSample().text;
  const data = useMemo(() => (sample ? splitText(sample, 120_000) : null), [sample]);
  const runs = [useLiveRun(), useLiveRun(), useLiveRun()];
  const [rates, setRates] = useState<[number, number, number]>([0.0003, 0.003, 0.1]);
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const going = runs.some((r) => r.status === 'running');
  const start = (now: readonly number[] = rates) => {
    if (!data) return;
    runs.forEach((r, i) =>
      r.start({ config: SMALL, stream: data.train, validStream: data.valid.slice(0, 8 * 65), batch: 8, seed: 1, settings: { learningRate: now[i], clip: 0 }, validEvery: 20, maxSteps: STEPS }),
    );
  };
  useSelfRunning(runs, visible, data ? () => start() : null);
  // A new rate starts the race again, so the curves always belong to the rates shown.
  const choose = (i: number, v: number) => {
    const next = rates.map((x, j) => (j === i ? v : x)) as [number, number, number];
    setRates(next);
    start(next);
  };
  const curves = runs.map((r) => [
    ...(r.initialValid !== undefined ? [[0, r.initialValid / Math.LN2] as const] : []),
    ...r.reports.filter((x) => x.valid !== undefined).map((x) => [x.step, x.valid! / Math.LN2] as const),
  ]);
  const latest = curves.map((c) => (c.length ? c[c.length - 1][1] : NaN));
  // Compare the runs only once each has been scored after some training.
  const started = curves.every((c) => c.length > 1);
  const minStep = Math.min(...runs.map((r) => r.reports[r.reports.length - 1]?.step ?? 0));
  const order = [0, 1, 2].filter((i) => Number.isFinite(latest[i])).sort((a, b) => latest[a] - latest[b]);
  const blown = [0, 1, 2].filter((i) => (curves[i].length > 1 && !Number.isFinite(latest[i])) || latest[i] > Math.log2(CHARS.size) + 0.5);

  return (
    <DemoFrame>
      <div ref={ref}>
        <Board>
          <Caption>Bits per character on held-out text for three runs that differ only in learning rate. Lower is better.</Caption>
          <PixelSvg height={230} label={started ? `Latest: ${latest.map((v, i) => `rate ${rates[i]}: ${Number.isFinite(v) ? v.toFixed(2) : 'failed'}`).join('; ')}.` : 'Not started.'}>
            {(w, h) => {
              const b = { left: 40, right: w - 12, top: 24, bottom: h - 32 };
              const x = linear(0, STEPS, b.left, b.right);
              const y = linear(1.5, 8, b.bottom, b.top);
              const cy = (v: number) => y(Math.max(1.5, Math.min(8, Number.isFinite(v) ? v : 8)));
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={[0, 200, 400, 600]} yTicks={[2, 4, 6, 8]} xLabel="training steps" yLabel="bits per character" formatX={(v) => String(v)} />
                  {curves.map((c, i) => (
                    <g key={i}>
                      <path d={pathThrough(c.map(([s, v]) => [x(s), cy(v)]))} fill="none" stroke={COLOURS[i]} strokeWidth={2.5} />
                      {c.length > 0 && <circle cx={x(c[c.length - 1][0])} cy={cy(c[c.length - 1][1])} r={4} fill={COLOURS[i]} />}
                    </g>
                  ))}
                </>
              );
            }}
          </PixelSvg>
          <Key items={rates.map((r, i) => [COLOURS[i], `learning rate ${rateText(r)}`] as const)} />
        </Board>
      </div>
      <DemoControls>
        {rates.map((r, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <span className="w-16 text-xs" style={{ color: COLOURS[i] }}>Run {i + 1}</span>
            <OptionGroup aria-label={`Learning rate of run ${i + 1}`} value={r} onValueChange={(v) => choose(i, v)} options={RATES.map((v) => ({ value: v, label: rateText(v) }))} />
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          {going ? (
            <ActionButton primary onClick={() => runs.forEach((r) => r.pause())}>Pause</ActionButton>
          ) : runs.some((r) => r.status === 'paused') ? (
            <ActionButton primary onClick={() => runs.forEach((r) => r.resume())}>Carry on</ActionButton>
          ) : (
            <ActionButton primary onClick={() => start()} disabled={!data}>Race again</ActionButton>
          )}
          {going && <ActionButton onClick={() => start()}>Start over</ActionButton>}
        </div>
        <DemoCallout>
          {!data
            ? 'Loading the stories…'
            : !started || order.length < 1
              ? 'All three runs start from exactly the same random numbers and see the same batches; only the size of each step differs.'
              : `After ${minStep} steps, the run with learning rate ${rateText(rates[order[0]])} leads (${latest[order[0]].toFixed(2)} bits per character).${
                  blown.length
                    ? ` ${blown.length > 1 ? 'The runs' : 'The run'} at ${blown.map((i) => rateText(rates[i])).join(' and ')} ${blown.length > 1 ? 'have' : 'has'} blown up: the steps overshoot so far that ${blown.length > 1 ? 'they now do' : 'it now does'} worse than guessing every character equally often.`
                    : order.length === 3 && latest[order[2]] - latest[order[0]] > 0.3
                      ? ` The run at ${rateText(rates[order[2]])} trails by ${(latest[order[2]] - latest[order[0]]).toFixed(2)} bits.${rates[order[2]] < rates[order[0]] ? ' Its steps are too small: it is heading the right way, just slowly.' : ' Its steps are too big: it keeps jumping past the bottom of the valley.'}`
                      : ' The runs are close so far.'
                }`}
        </DemoCallout>
        <DemoNote>
          These runs use no gradient clipping and no warm-up, the two usual safety nets, so a large rate can fail outright. Real training schedules start with a small rate, raise it, and lower it again towards the end. Finding a good rate
          for a model too big to try many times is one reason labs train families of small models first. <WhereText where={runs[0].where} />
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
