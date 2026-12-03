'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { meanZeroSpacing } from '@/lib/rh/zeta';
import {
  PROPORTION_TIMELINE,
  STRIP_LANDMARKS,
  advanceLineExperiment,
  firstYear,
  makeLineExperiment,
  readLineExperiment,
  type Status,
} from '@/lib/rh/state-of-play';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress } from '../Explicit/shared';
import { MACHINE, PanelTitle, Prose, SourceLinks, StatusChip } from './shared';

/**
 * Top: the proportion of zeros proved to lie on the critical line, stepped
 * through result by result from 1914 to 2026. Bottom: the oldest method at
 * work. On pieces of a window of the line the browser compares ∫Z with ∫|Z|;
 * where the first is smaller in size, Z changes sign and a zero is forced.
 */

interface Step {
  id: string;
  year: number;
  people: string;
  status: Status;
  /** The proved share of zeros on the line; null where the result gives none. */
  proportion: number | null;
  headline: string;
  method: string;
  text: string;
  sources: string[];
}

const FORMAL = STRIP_LANDMARKS.find((entry) => entry.id === 'formal-proof-2026')!;

/** The timeline of the library, followed by the formal proof of the full statement. */
const STEPS: Step[] = [
  ...PROPORTION_TIMELINE.map((r) => ({ ...r, year: firstYear(r) })),
  {
    id: FORMAL.id,
    year: firstYear(FORMAL),
    people: FORMAL.people,
    status: FORMAL.status,
    proportion: 1,
    headline: 'every zero, in a machine-checked proof',
    method: 'Not a counting method at all. See the third demo for the proof and for what happens next.',
    text: FORMAL.text,
    sources: FORMAL.sources,
  },
];

const YEAR_RANGE: [number, number] = [1908, 2032];
const TIMELINE_MARGIN = { left: 46, right: 14, top: 16, bottom: 36 };
const WINDOW_MARGIN = { left: 46, right: 14, top: 14, bottom: 36 };
const WINDOW_LENGTH = 40;
const PLAY_MS = 1600;

const HEIGHTS = [
  { value: 100, label: 'T = 100' },
  { value: 1000, label: 'T = 1,000' },
  { value: 10_000, label: 'T = 10,000' },
];

function stepColour(status: Status): string {
  return status === 'formally-verified' ? MACHINE : INK.proved;
}

export function HowManyOnTheLine() {
  const [index, setIndex] = useState(STEPS.length - 2);
  const [playing, setPlaying] = useState(false);
  const [height, setHeight] = useState(1000);
  const [pieceLength, setPieceLength] = useState(2);
  const [, setTick] = useState(0);

  const step = STEPS[index];

  useEffect(() => {
    if (!playing) return;
    if (index >= STEPS.length - 1) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setIndex((i) => Math.min(STEPS.length - 1, i + 1)), PLAY_MS);
    return () => window.clearTimeout(id);
  }, [playing, index]);

  const timelineRef = useCanvas(
    (ctx, width, heightPx) => {
      const plot = makePlot(width, heightPx, YEAR_RANGE, [0, 1.08], TIMELINE_MARGIN);
      drawAxes(ctx, plot, [1920, 1940, 1960, 1980, 2000, 2020], [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'year',
        yLabel: 'share proved on the line',
        fmtY: (v) => `${Math.round(100 * v)}%`,
      });
      drawCurve(ctx, plot, [[YEAR_RANGE[0], 1], [YEAR_RANGE[1], 1]], INK.open, 1.5, [5, 5]);
      label(ctx, 'every zero: proved in 2026', plot.left + 8, plot.y(1) - 10, INK.open);
      // The staircase of proved shares, up to the selected step.
      let level = 0;
      let previousYear = YEAR_RANGE[0];
      for (let i = 0; i <= index; i++) {
        const s = STEPS[i];
        const colour = stepColour(s.status);
        const x = s.year + (s.id === FORMAL.id ? 0.9 : 0);
        drawCurve(ctx, plot, [[previousYear, level], [x, level]], INK.proved, 2);
        if (s.proportion !== null) {
          drawCurve(ctx, plot, [[x, level], [x, s.proportion]], colour, 2);
          level = s.proportion;
        }
        previousYear = x;
        disc(ctx, plot.x(x), plot.y(level), i === index ? 5.5 : 3, i === index ? INK.accent : colour);
      }
      drawCurve(ctx, plot, [[previousYear, level], [YEAR_RANGE[1], level]], stepColour(step.status), 2, [2, 3]);
      // Steps not yet reached, as faint ticks on the axis.
      for (let i = index + 1; i < STEPS.length; i++) disc(ctx, plot.x(STEPS[i].year), plot.y(0), 2, INK.dim);
    },
    [index, step],
  );

  // The experiment: recomputed in slices whenever the window or the pieces change.
  const experiment = useMemo(() => makeLineExperiment(height, WINDOW_LENGTH, pieceLength), [height, pieceLength]);
  useChunkedLoop(
    (budgetMs) => {
      const done = advanceLineExperiment(experiment, budgetMs);
      setTick((t) => t + 1);
      return !done;
    },
    !experiment.done,
    { budgetMs: 10 },
  );
  const result = readLineExperiment(experiment);
  const spacing = meanZeroSpacing(height + WINDOW_LENGTH / 2);
  const certifiedShare = result.expected > 0 ? result.forcedCount / result.expected : 0;

  const windowRef = useCanvas(
    (ctx, width, heightPx) => {
      const { samples, computed, perPiece, from, length } = experiment;
      let top = 1;
      for (let k = 0; k < computed; k++) top = Math.max(top, Math.abs(samples[k]));
      const plot = makePlot(width, heightPx, [from, from + length], [-1.1 * top, 1.1 * top], WINDOW_MARGIN);
      // Pieces: emerald where a zero is forced, plain where the test is silent.
      const pieceWidth = perPiece * experiment.step;
      for (let piece = 0; piece < result.piecesDone; piece++) {
        const x0 = plot.x(from + piece * pieceWidth);
        const x1 = plot.x(from + (piece + 1) * pieceWidth);
        ctx.fillStyle = result.forced[piece] ? 'rgba(52, 211, 153, 0.20)' : 'rgba(148, 163, 184, 0.07)';
        ctx.fillRect(x0 + 0.5, plot.top, Math.max(0.5, x1 - x0 - 1), plot.height);
      }
      drawAxes(ctx, plot, niceTicks(from, from + length, 5), niceTicks(-top, top, 4), { xLabel: 't', yLabel: 'Z(t)' });
      drawCurve(ctx, plot, [[from, 0], [from + length, 0]], INK.axis, 1);
      const curve: [number, number][] = [];
      for (let k = 0; k < computed; k++) curve.push([from + k * experiment.step, samples[k]]);
      drawCurve(ctx, plot, curve, INK.computed, 1.75);
      // Zeros the fine grid can see: sign changes between neighbouring samples.
      for (let k = 0; k + 1 < computed; k++) {
        if (samples[k] * samples[k + 1] < 0) {
          const t = from + (k + samples[k] / (samples[k] - samples[k + 1])) * experiment.step;
          disc(ctx, plot.x(t), plot.y(0), 3, INK.zero);
        }
      }
    },
    [experiment, experiment.computed, result.piecesDone],
  );

  const shareText = step.proportion === null ? '0%' : step.proportion === 1 ? '100%' : `${fixed(100 * step.proportion, 2)}%`;

  return (
    <DemoFrame>
      <PanelTitle>The share of zeros proved to be on the line, 1914 to the proof of 2026</PanelTitle>
      <div style={{ background: INK.background }}>
        <canvas
          ref={timelineRef}
          className="h-[260px] w-full"
          role="img"
          aria-label={`Timeline of the proportion of zeros proved to lie on the critical line. Selected: ${step.year}, ${step.people}: ${step.headline}.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && index >= STEPS.length - 1) setIndex(0);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setIndex(Math.max(0, index - 1)); }} disabled={index === 0}>
            Previous
          </ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setIndex(Math.min(STEPS.length - 1, index + 1)); }} disabled={index === STEPS.length - 1}>
            Next
          </ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setIndex(0); }}>Reset</ActionButton>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            result {index + 1} of {STEPS.length}
          </span>
        </div>
        <div>
          <div
            className="relative h-7 overflow-hidden rounded-md border bg-muted"
            role="progressbar"
            aria-label="Share of zeros proved to be on the line"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(100 * (step.proportion ?? 0))}
          >
            <div
              className="h-full transition-[width] duration-500"
              style={{ width: `${100 * (step.proportion ?? 0)}%`, background: stepColour(step.status) }}
            />
            <span className="absolute inset-0 flex items-center justify-center font-mono text-xs font-bold tabular-nums text-foreground">
              {shareText}
            </span>
          </div>
        </div>
        <div className="space-y-1 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono tabular-nums">{step.year}</span>
            <span className="font-medium">{step.people}</span>
            <StatusChip status={step.status} />
          </div>
          <div className="font-medium">
            <Prose>{step.headline}</Prose>
          </div>
          <p className="text-muted-foreground">
            <Prose>{step.text}</Prose>
          </p>
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Method.</span> <Prose>{step.method}</Prose>
          </p>
          <SourceLinks sources={step.sources} />
        </div>
        <DemoCallout tone="rose">
          Even a proof that 100% of the zeros are on the line, in the sense of proportion, would not have been the
          Riemann hypothesis. A proportion ignores any set of zeros that thins out, so a single exception anywhere
          falsifies the hypothesis and leaves the proportion at 100%. None of the counting results above excludes
          infinitely many exceptions. The final step is of a different kind: the proof of the statement itself,
          machine-checked and released on 20 November 2026.
        </DemoCallout>
        <Legend>
          <Key colour={INK.proved}>proved and published</Key>
          <Key colour={MACHINE}>proved in 2026, machine-checked</Key>
          <Key colour={INK.accent}>the selected result</Key>
          <Key colour={INK.open} dashed>
            every zero on the line
          </Key>
        </Legend>
      </DemoControls>

      <PanelTitle>The oldest method at work: forcing sign changes</PanelTitle>
      <div style={{ background: INK.background }}>
        <canvas
          ref={windowRef}
          className="h-[280px] w-full"
          role="img"
          aria-label={`Hardy’s function Z of t from ${height} to ${height + WINDOW_LENGTH}, cut into ${experiment.pieces} pieces. ${result.forcedCount} pieces are forced to contain a zero; the window contains ${result.signChanges} sign changes.`}
        />
      </div>
      <DemoControls>
        {!experiment.done && (
          <Progress fraction={experiment.computed / experiment.samples.length} name="Computing Z on the window">
            {experiment.computed} of {experiment.samples.length} values of Z
          </Progress>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={HEIGHTS} value={height} onValueChange={setHeight} aria-label="Height of the window" />
        </div>
        <LabeledSlider
          label={`length of each piece (zeros are about ${fixed(spacing, 2)} apart at this height)`}
          value={pieceLength}
          displayValue={fixed(pieceLength, 2)}
          min={0.25}
          max={8}
          step={0.25}
          onValueChange={setPieceLength}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={fixed(result.signedTotal, 2)} label="∫ Z(t) dt over the window" tone="emerald" />
          <DemoStat value={fixed(result.absoluteTotal, 2)} label="∫ |Z(t)| dt over the window" tone="emerald" />
          <DemoStat value={`${result.forcedCount} of ${experiment.pieces}`} label="pieces forced to hold a zero: the certified count" tone="emerald" />
          <DemoStat value={String(result.signChanges)} label="zeros on the line that a fine grid finds" />
          <DemoStat
            value={`${fixed(100 * certifiedShare, 0)}%`}
            label={`certified share of the ${fixed(result.expected, 1)} zeros the counting formula expects`}
            alarming={experiment.done && certifiedShare < 0.9}
          />
        </div>
        <DemoCallout>
          On each piece the browser compares the two integrals. If |∫ Z| is smaller than ∫ |Z|, then Z takes both
          signs there, so ζ has a zero on the line inside the piece: one zero certified, however many the piece
          holds. Keep the pieces at length {fixed(pieceLength, 2)} and raise T: the zeros crowd together, the pieces
          do not, and the certified share falls. That is Hardy and Littlewood’s theorem of 1921, a constant times
          T zeros out of about T ln T. Selberg’s advance was to make pieces as short as the spacing work, which
          took a mollifier.
        </DemoCallout>
        <Legend>
          <Key colour={INK.computed}>Z(t), computed by your browser</Key>
          <Key colour={INK.line}>a piece forced to contain a zero</Key>
          <Key colour={INK.zero}>sign changes on a fine grid</Key>
        </Legend>
        <DemoNote>
          The window is [T, T + {WINDOW_LENGTH}]. The integrals use Simpson’s rule on at least twelve values of Z per
          mean zero spacing, in double precision, so here the test amounts to finding a change of sign among the
          samples. A proof cannot evaluate Z piece by piece at every height: it bounds the two integrals on average,
          and has to give away most of the zeros to do so. A rigorous computation needs interval arithmetic and an
          error bound for every value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
