'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { formatFormula, mulberry32 } from '@/lib/complexity/cnf';
import {
  classicalExpectedLooks,
  classicalFoundProbability,
  groverAngle,
  groverState,
  groverSuccess,
  markedProbability,
  meanAmplitude,
  optimalIterations,
  sampleIndex,
  searchInstance,
  singleMark,
} from '@/lib/pnp/quantum';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { bitString, grouped, percent } from './shared';

/**
 * Grover's search, simulated amplitude by amplitude. The top canvas shows the
 * N amplitudes and the two reflections of one iteration; below it are the
 * two-dimensional picture (the state as a rotating unit vector) and the
 * success probability against the number of iterations, with a classical
 * searcher opening one box per oracle call for comparison.
 */

type Mode = 'item' | 'sat';

const MODES = [
  { value: 'item' as const, label: 'One hidden item' },
  { value: 'sat' as const, label: 'A 3-SAT formula' },
];

const CAPS = [
  { value: 1, label: 'One solution' },
  { value: 4, label: 'Up to four solutions' },
];

const START_QUBITS = 5;

const ease = (t: number) => t * t * (3 - 2 * t);

function shuffled(size: number, seed: number): Int32Array {
  const rng = mulberry32(seed);
  const order = Int32Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = order[i];
    order[i] = order[j];
    order[j] = t;
  }
  return order;
}

export function GroverSearch() {
  const [qubits, setQubits] = useState(START_QUBITS);
  const [mode, setMode] = useState<Mode>('item');
  const [cap, setCap] = useState(1);
  const [seed, setSeed] = useState(4);
  const [half, setHalf] = useState(() => 2 * optimalIterations(2 ** START_QUBITS, 1));
  const [playing, setPlaying] = useState(false);
  const [measured, setMeasured] = useState<number | null>(null);
  const coins = useRef(mulberry32(97));

  const size = 2 ** qubits;
  const instance = useMemo(() => (mode === 'sat' ? searchInstance(qubits, cap, seed * 31 + qubits) : null), [mode, qubits, cap, seed]);
  const marked = useMemo(
    () => instance?.marked ?? singleMark(size, Math.floor(mulberry32(seed * 131 + qubits)() * size)),
    [instance, size, seed, qubits],
  );
  const markedCount = useMemo(() => marked.reduce((sum, m) => sum + m, 0), [marked]);
  const theta = groverAngle(size, markedCount);
  const best = optimalIterations(size, markedCount);
  const kMax = Math.max(6, 3 * best + 2);
  const maxHalf = 2 * kMax;
  const steps = Math.min(half, maxHalf);
  const iterations = Math.floor(steps / 2);
  const afterOracle = steps % 2 === 1;
  const oracleCalls = Math.ceil(steps / 2);

  const state = useMemo(() => groverState(qubits, marked, steps), [qubits, marked, steps]);
  const chance = markedProbability(state, marked);
  const order = useMemo(() => shuffled(size, seed * 17 + qubits), [size, seed, qubits]);
  const classicalNeeds = useMemo(() => 1 + order.findIndex((item) => marked[item] === 1), [order, marked]);
  const opened = Math.min(size, oracleCalls);
  const classicalChance = classicalFoundProbability(size, markedCount, opened);

  // The drawn amplitudes glide from the previous state to the current one.
  const display = useRef<Float64Array>(state);
  const tween = useRef<{ from: Float64Array; to: Float64Array; t: number } | null>(null);
  const [animating, setAnimating] = useState(false);
  const [frame, setFrame] = useState(0);
  const interval = Math.max(90, Math.min(600, 9000 / Math.max(1, maxHalf)));
  const glide = Math.min(0.42, (interval / 1000) * 0.8);

  useEffect(() => {
    if (display.current.length !== state.length) {
      display.current = state;
      tween.current = null;
      setFrame((f) => f + 1);
      return;
    }
    tween.current = { from: Float64Array.from(display.current), to: state, t: 0 };
    setAnimating(true);
  }, [state]);

  useAnimationLoop((dt) => {
    const current = tween.current;
    if (!current) {
      setAnimating(false);
      return;
    }
    current.t = Math.min(1, current.t + dt / glide);
    const e = ease(current.t);
    const out = new Float64Array(current.to.length);
    for (let i = 0; i < out.length; i++) out[i] = current.from[i] + (current.to[i] - current.from[i]) * e;
    display.current = out;
    if (current.t >= 1) {
      tween.current = null;
      setAnimating(false);
    }
    setFrame((f) => f + 1);
  }, animating);

  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const next = Math.min(maxHalf, stepsRef.current + 1);
      setHalf(next);
      setMeasured(null);
      if (next >= maxHalf) setPlaying(false);
    }, interval);
    return () => clearInterval(id);
  }, [playing, interval, maxHalf]);

  const restart = () => {
    setHalf(0);
    setPlaying(false);
    setMeasured(null);
  };

  const shown = display.current.length === size ? display.current : state;

  const barsRef = useCanvas(
    (ctx, width, height) => {
      const left = 34;
      const right = 10;
      const top = 20;
      const bottom = height - 44;
      const plotW = Math.max(1, width - left - right);
      const zero = (top + bottom) / 2;
      const scale = (bottom - top) / 2 / 1.05;
      const cols = Math.min(size, Math.floor(plotW));
      const cw = plotW / cols;
      const openedMask = new Uint8Array(size);
      for (let p = 0; p < opened; p++) openedMask[order[p]] = 1;

      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (const level of [1, -1]) {
        ctx.beginPath();
        ctx.moveTo(left, zero - level * scale);
        ctx.lineTo(left + plotW, zero - level * scale);
        ctx.stroke();
      }
      label(ctx, '+1', left - 6, zero - scale, INK.dim, 'right');
      label(ctx, '0', left - 6, zero, INK.dim, 'right');
      label(ctx, '−1', left - 6, zero + scale, INK.dim, 'right');

      const stripTop = height - 34;
      for (let c = 0; c < cols; c++) {
        const from = Math.floor((c * size) / cols);
        const to = Math.max(from + 1, Math.floor(((c + 1) * size) / cols));
        let pick = from;
        let anyOpened = false;
        let foundHere = false;
        for (let i = from; i < to; i++) {
          if (marked[i] && !marked[pick]) pick = i;
          if (openedMask[i]) {
            anyOpened = true;
            if (marked[i]) foundHere = true;
          }
        }
        const amplitude = shown[pick];
        const x = left + c * cw;
        const w = Math.max(1, cw - (cw > 4 ? 1 : 0));
        ctx.fillStyle = marked[pick] ? INK.witness : INK.accent;
        const y = zero - amplitude * scale;
        ctx.fillRect(x, Math.min(zero, y), w, Math.max(1, Math.abs(y - zero)));
        ctx.fillStyle = foundHere ? INK.witness : anyOpened ? INK.hard : INK.grid;
        ctx.fillRect(x, stripTop, w, 10);
        if (measured !== null && measured >= from && measured < to) {
          ctx.fillStyle = INK.coin;
          ctx.beginPath();
          ctx.moveTo(x + w / 2, top - 2);
          ctx.lineTo(x + w / 2 - 6, top - 14);
          ctx.lineTo(x + w / 2 + 6, top - 14);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(left, zero);
      ctx.lineTo(left + plotW, zero);
      ctx.stroke();

      const mean = meanAmplitude(shown);
      ctx.strokeStyle = INK.text;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(left, zero - mean * scale);
      ctx.lineTo(left + plotW, zero - mean * scale);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'mean', left + plotW - 4, zero - mean * scale - 9, INK.text, 'right');
      label(ctx, `amplitude of each of the ${grouped(size)} items`, left, 9, INK.dim);
      label(
        ctx,
        `classical searcher: ${grouped(opened)} of ${grouped(size)} boxes opened${opened >= classicalNeeds ? ', found' : ''}`,
        left,
        height - 12,
        opened >= classicalNeeds ? INK.witness : INK.hard,
      );
    },
    [frame, size, marked, order, opened, classicalNeeds, measured],
  );

  const circleRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 4;
      const radius = Math.max(20, Math.min(width, height) / 2 - 30);
      let x = 0;
      let y = 0;
      for (let i = 0; i < size; i++) {
        if (marked[i]) y += shown[i];
        else x += shown[i];
      }
      x /= Math.sqrt(Math.max(1, size - markedCount));
      y /= Math.sqrt(markedCount);

      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(cx - radius - 8, cy);
      ctx.lineTo(cx + radius + 8, cy);
      ctx.moveTo(cx, cy + radius + 8);
      ctx.lineTo(cx, cy - radius - 8);
      ctx.stroke();

      // The uniform state: the mirror of the second reflection.
      ctx.strokeStyle = INK.text;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(theta) * radius, cy + Math.sin(theta) * radius);
      ctx.lineTo(cx + Math.cos(theta) * (radius + 6), cy - Math.sin(theta) * (radius + 6));
      ctx.stroke();
      ctx.setLineDash([]);

      // The marked component, whose square is the chance of success.
      ctx.strokeStyle = INK.witness;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - y * radius);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy - y * radius);
      ctx.lineTo(cx + x * radius, cy - y * radius);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + x * radius, cy - y * radius);
      ctx.stroke();
      disc(ctx, cx + x * radius, cy - y * radius, 5, INK.accent);

      label(ctx, 'marked', cx + 6, cy - radius - 14, INK.witness);
      label(ctx, 'unmarked', cx + radius + 8, cy + 12, INK.dim, 'right');
      label(ctx, 'uniform', cx + Math.cos(theta) * radius - 4, cy - Math.sin(theta) * radius - 12, INK.text, 'right');
      label(ctx, `2θ = ${((2 * theta * 180) / Math.PI).toFixed(1)}° per iteration`, cx, height - 10, INK.dim, 'center');
    },
    [frame, size, marked, markedCount, theta],
  );

  const curves = useMemo(() => {
    const quantum: [number, number][] = [];
    const classical: [number, number][] = [];
    const samples = 240;
    for (let i = 0; i <= samples; i++) {
      const k = (kMax * i) / samples;
      quantum.push([k, Math.sin((2 * k + 1) * theta) ** 2]);
    }
    for (let k = 0; k <= kMax; k++) classical.push([k, classicalFoundProbability(size, markedCount, k)]);
    return { quantum, classical };
  }, [kMax, theta, size, markedCount]);

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, kMax], [0, 1.08], { left: 44, right: 12, top: 12, bottom: 40 });
      const stride = [1, 2, 5, 10, 20, 50].find((s) => kMax / s <= (width < 360 ? 5 : 8)) ?? 100;
      const xTicks: number[] = [];
      for (let k = 0; k <= kMax; k += stride) xTicks.push(k);
      drawAxes(ctx, plot, xTicks, [0, 0.5, 1], {
        fmtY: (v) => `${Math.round(v * 100)}%`,
        xLabel: 'oracle calls (iterations k)',
      });
      ctx.strokeStyle = INK.open;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(best), plot.top);
      ctx.lineTo(plot.x(best), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      drawCurve(ctx, plot, curves.classical, INK.hard, 2);
      drawCurve(ctx, plot, curves.quantum, INK.accent, 2.5);
      if (kMax <= 40) for (let k = 0; k <= kMax; k++) disc(ctx, plot.x(k), plot.y(groverSuccess(size, markedCount, k)), 2.5, INK.accent);
      const at = steps / 2;
      const now = markedProbability(shown, marked);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plot.x(at), plot.top);
      ctx.lineTo(plot.x(at), plot.top + plot.height);
      ctx.stroke();
      disc(ctx, plot.x(at), plot.y(now), 5.5, INK.witness);
      disc(ctx, plot.x(oracleCalls), plot.y(classicalChance), 4, INK.hard);
      const flip = plot.x(best) > plot.left + plot.width - 90;
      label(ctx, `best: k = ${best}`, plot.x(best) + (flip ? -6 : 6), plot.top + 9, INK.dim, flip ? 'right' : 'left');
      label(ctx, 'Grover', plot.left + plot.width - 6, plot.top + 26, INK.accent, 'right');
      label(ctx, 'classical', plot.left + plot.width - 6, plot.top + 42, INK.hard, 'right');
    },
    [frame, curves, kMax, best, steps, size, marked, markedCount, oracleCalls, classicalChance],
  );

  const itemName = (index: number) => (mode === 'sat' ? `assignment ${bitString(index, qubits)}` : `item ${grouped(index)}`);
  const things = mode === 'sat' ? 'satisfying assignments' : 'marked items';
  const approx = (Math.PI / 4) * Math.sqrt(size / markedCount);

  let story: React.ReactNode;
  if (steps === 0) {
    story = (
      <>
        Every amplitude is 1/√N, so a measurement now is a blind guess: it lands on a marked item with probability{' '}
        {percent(markedCount / size)}. Press Step. The oracle will flip the sign of the amber {markedCount === 1 ? 'bar' : 'bars'}.
      </>
    );
  } else if (afterOracle) {
    story = (
      <>
        The oracle has turned the amber {markedCount === 1 ? 'bar' : 'bars'} upside down. No probability has changed yet,
        because probabilities are squares. But the dashed mean has dropped slightly, and the next step reflects every
        bar about that mean, which lifts the marked amplitude and lowers the rest.
      </>
    );
  } else if (iterations < best) {
    story = (
      <>
        After {iterations} of {best} iterations a measurement finds a marked item with probability {percent(chance)}. A
        classical searcher who has opened {grouped(opened)} boxes has found one with probability {percent(classicalChance)}.
      </>
    );
  } else if (iterations === best) {
    story = (
      <>
        This is the moment to measure: after {best} oracle {best === 1 ? 'call' : 'calls'} the chance of success is{' '}
        {percent(chance)}, against {percent(classicalChance)} for a classical searcher with the same number of looks.
        Keep stepping to see what happens if you do not stop.
      </>
    );
  } else {
    story = (
      <>
        Overshot. The state has rotated past the marked direction and the chance of success has fallen to{' '}
        {percent(chance)}. Amplitudes are not a store of progress: the algorithm has to know roughly how many marked
        items there are in order to stop at the right moment.
      </>
    );
  }

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={barsRef}
          className="block w-full"
          style={{ height: 270 }}
          role="img"
          aria-label={`The ${size} amplitudes after ${steps} reflections. The marked ${markedCount === 1 ? 'item has' : 'items have'} probability ${percent(chance)} in total.`}
        />
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <canvas
            ref={circleRef}
            className="block w-full"
            style={{ height: 230 }}
            role="img"
            aria-label="The state as a unit vector in the plane spanned by the marked and unmarked directions. Each iteration rotates it by twice the angle theta."
          />
          <canvas
            ref={plotRef}
            className="block w-full"
            style={{ height: 230 }}
            role="img"
            aria-label={`Success probability against the number of oracle calls: Grover peaks at ${best} calls and then falls; a classical searcher rises in a straight line.`}
          />
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Qubits n (the search is over N = 2ⁿ items)"
            value={qubits}
            displayValue={`n = ${qubits}, N = ${grouped(size)}`}
            min={3}
            max={10}
            onValueChange={(value) => {
              setQubits(value);
              restart();
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <OptionGroup
              aria-label="What is being searched for"
              options={MODES}
              value={mode}
              onValueChange={(value) => {
                setMode(value);
                restart();
              }}
            />
            {mode === 'sat' && (
              <OptionGroup
                aria-label="How many solutions the formula may have"
                options={CAPS}
                value={cap}
                onValueChange={(value) => {
                  setCap(value);
                  restart();
                }}
              />
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={steps >= maxHalf}
            onClick={() => {
              setPlaying(false);
              setMeasured(null);
              setHalf(Math.min(maxHalf, steps + 1));
            }}
          >
            {afterOracle ? 'Step: reflect about the mean' : 'Step: apply the oracle'}
          </ActionButton>
          <ActionButton
            disabled={steps >= maxHalf}
            onClick={() => {
              setMeasured(null);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={restart}>Reset</ActionButton>
          <ActionButton
            tone="emerald"
            onClick={() => {
              setPlaying(false);
              const probabilities = Float64Array.from(state, (a) => a * a);
              setMeasured(sampleIndex(probabilities, coins.current()));
            }}
          >
            Measure
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              restart();
            }}
          >
            New instance
          </ActionButton>
        </div>
        {instance && (
          <div>
            <div className="mb-1 text-xs text-muted-foreground">
              The oracle answers one question, “does this assignment satisfy the formula?”, for a 3-CNF with{' '}
              {instance.formula.clauses.length} clauses on {qubits} variables. {markedCount} of {grouped(size)} assignments
              satisfy it.
            </div>
            <div className="max-h-24 overflow-auto rounded-md border bg-muted/30 p-2 font-mono text-xs leading-relaxed">
              {formatFormula(instance.formula)}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={percent(chance)} label={`chance that a measurement now finds one of the ${things}`} tone="amber" />
          <DemoStat value={grouped(oracleCalls)} label="oracle calls so far (one per iteration)" tone="indigo" />
          <DemoStat value={`${best} (≈ ${approx.toFixed(1)})`} label={markedCount === 1 ? 'best iteration count, about (π/4)√N' : 'best iteration count, about (π/4)√(N/M)'} tone="indigo" />
          <DemoStat value={classicalExpectedLooks(size, markedCount).toFixed(1)} label="boxes a classical searcher opens on average" tone="rose" />
        </div>
        <DemoCallout tone={iterations > best && !afterOracle ? 'rose' : 'indigo'}>
          {story}
          {measured !== null && (
            <>
              {' '}
              <strong>
                Measured: {itemName(measured)}, which is {marked[measured] ? '' : 'not '}
                {mode === 'sat' ? 'a satisfying assignment' : 'the marked item'}.
              </strong>{' '}
              A measurement returns one item and destroys the superposition, so a real run would start again from the
              beginning.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Indigo bars: the amplitude of each item, above or below zero; amber: the marked {markedCount === 1 ? 'item' : 'items'};
          dashed: the mean amplitude. The chance of measuring an item is the square of its amplitude. When there are more
          items than pixels, each column stands for several. Rose strip: the boxes opened by a classical searcher who
          looks at one box per oracle call, in a random order. Lime arrow: the last measurement. This is a classical
          simulation storing all 2<sup>n</sup> amplitudes, which is why it stops at 10 qubits; a quantum computer would
          hold them in n qubits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
