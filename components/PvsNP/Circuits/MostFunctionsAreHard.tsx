'use client';

import React, { useMemo, useRef, useState } from 'react';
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
import { formatPow2 } from '@/components/Complexity/shared/canvas';
import { andTable, fullMask, majorityTable, orTable, parityTable } from '@/lib/pnp/circuits';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  advanceCensus,
  censusAtMost,
  censusFormula,
  censusMaxSize,
  countingCrossover,
  createCensus,
  enumerateCircuits,
  formatFormula,
  log2CircuitCount,
  log2FunctionCount,
} from '@/lib/pnp/lower-bounds';
import { INK, drawAxes, drawCurve, disc, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { mix, niceStep, percent, rowBits, ticks } from './shared';

/**
 * Shannon's counting argument, and what it predicts checked by brute force.
 * Top: the number of circuits with s gates against the number of functions,
 * on a log scale; where the circuits run out, some function needs more gates.
 * Bottom: the exact smallest formula for every function of 3 or 4 inputs,
 * and where the reader's own truth table falls among them.
 */

const UNREACHED = 255;
const FAMOUS: Array<{ name: string; table: (n: number) => number }> = [
  { name: 'AND', table: andTable },
  { name: 'OR', table: orTable },
  { name: 'majority', table: majorityTable },
  { name: 'parity', table: parityTable },
];
const PRESETS = [...FAMOUS.map((f) => f.name), 'random'] as const;

function randomTable(n: number, rng: () => number): number {
  let t = 0;
  for (let x = 0; x < 1 << n; x++) if (rng() < 0.5) t |= 1 << x;
  return t >>> 0;
}

export function MostFunctionsAreHard() {
  const [n, setN] = useState(8);
  const [inputs, setInputs] = useState<3 | 4>(4);
  const [run, setRun] = useState(0);
  const [, setTick] = useState(0);
  const [running, setRunning] = useState(true);
  const rng = useRef(mulberry32(2026));
  const [table, setTable] = useState(() => randomTable(4, mulberry32(4)));

  // ---- Panel 1: counting -------------------------------------------------
  const bitsOfFunctions = log2FunctionCount(n);
  const crossing = countingCrossover(n);
  const shannon = 2 ** n / n;
  const half = Math.floor(crossing / 2);
  const deficit = bitsOfFunctions - log2CircuitCount(n, half);
  const counted = useMemo(
    () => (n <= 3 ? [1, 2].map((s) => ({ s, functions: enumerateCircuits(n, s).functions.size })) : []),
    [n],
  );

  const countRef = useCanvas(
    (ctx, width, height) => {
      const sMax = Math.max(4, Math.ceil(Math.max(crossing, 1) * 1.7));
      const yMax = bitsOfFunctions * 1.6;
      const plot = makePlot(width, height, [0, sMax], [0, yMax], { left: 58, right: 14, top: 16, bottom: 40 });
      ctx.fillStyle = INK.hardSoft;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(plot.x(0), plot.top, plot.x(crossing) - plot.x(0), plot.height);
      ctx.globalAlpha = 1;
      drawAxes(ctx, plot, ticks(sMax, niceStep(sMax)), [0, 0.5, 1, 1.5].map((f) => f * bitsOfFunctions), {
        xLabel: 'gates in the circuit, s',
        yLabel: 'log₂ of how many there are',
        fmtY: (v) => Math.round(v).toLocaleString('en-US'),
      });
      const curve: [number, number][] = [];
      for (let s = 0; s <= sMax; s++) curve.push([s, log2CircuitCount(n, s)]);
      drawCurve(ctx, plot, [[0, bitsOfFunctions], [sMax, bitsOfFunctions]], INK.hard, 2.5);
      drawCurve(ctx, plot, curve, INK.easy, 2.5);
      // The crossing, and Shannon's rate 2ⁿ/n for comparison.
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.x(crossing), plot.top);
      ctx.lineTo(plot.x(crossing), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      if (shannon <= sMax) {
        const px = plot.x(shannon);
        const py = plot.top + plot.height;
        ctx.fillStyle = INK.witness;
        ctx.beginPath();
        ctx.moveTo(px, py - 9);
        ctx.lineTo(px - 6, py);
        ctx.lineTo(px + 6, py);
        ctx.fill();
        label(ctx, '2^n/n', px, py - 18, INK.witness, 'center');
      }
      for (const point of counted) {
        disc(ctx, plot.x(point.s), plot.y(Math.log2(point.functions)), 4.5, INK.yes);
      }
      label(ctx, `all functions: 2^${bitsOfFunctions.toLocaleString('en-US')}`, plot.left + plot.width - 6, plot.y(bitsOfFunctions) - 11, INK.hard, 'right');
      label(ctx, 'circuits with s gates', plot.left + plot.width - 6, plot.y(yMax * 0.93), INK.easy, 'right');
      if (crossing > 0) {
        label(ctx, `s = ${crossing}`, plot.x(crossing) - 6, plot.top + plot.height - 30, INK.accent, 'right');
        if (plot.x(crossing) - plot.x(0) > 120) label(ctx, 'too few circuits', plot.x(0) + 8, plot.top + 14, INK.hard);
      }
    },
    [n, crossing, bitsOfFunctions, shannon, counted],
  );

  // ---- Panels 2 and 3: the census ---------------------------------------
  const census = useMemo(() => createCensus(inputs), [inputs, run]); // eslint-disable-line react-hooks/exhaustive-deps
  useChunkedLoop(
    (budgetMs) => {
      const started = performance.now();
      let more = true;
      while (more && performance.now() - started < budgetMs) more = advanceCensus(census, 150_000);
      setTick((t) => t + 1);
      return more;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const mask = fullMask(inputs);
  const mine = table & mask;
  const mySize = census.size[mine];
  const reached = mySize !== UNREACHED;
  const top = census.done ? censusMaxSize(census) : inputs === 3 ? 9 : 15;
  const cheaper = reached ? censusAtMost(census, mySize - 1) / census.total : 0;
  const formula = reached ? censusFormula(census, mine) : null;
  const famous = FAMOUS.map((f) => ({ name: f.name, size: census.size[f.table(inputs)] }));
  const nearTop = census.done ? 1 - censusAtMost(census, Math.ceil(top / 2) - 1) / census.total : 0;

  const censusRef = useCanvas(
    (ctx, width, height) => {
      const peak = Math.max(1, ...census.histogram);
      const plot = makePlot(width, height, [-0.6, top + 0.6], [0, peak * 1.3], { left: 52, right: 12, top: 12, bottom: 40 });
      drawAxes(ctx, plot, ticks(top, top > 10 && width < 520 ? 2 : 1), ticks(peak * 1.3, niceStep(peak * 1.3, 4)), {
        xLabel: 'AND/OR gates in the smallest formula',
        yLabel: 'functions',
        fmtY: (v) => v.toLocaleString('en-US'),
      });
      const barW = Math.max(4, (plot.x(1) - plot.x(0)) * 0.72);
      for (let s = 0; s <= top; s++) {
        const count = census.histogram[s] ?? 0;
        if (!count) continue;
        const x = plot.x(s) - barW / 2;
        const y = plot.y(count);
        const building = !census.done && s === census.level;
        ctx.globalAlpha = building ? 0.45 : 1;
        ctx.fillStyle = mix(INK.easy, INK.hard, s / top);
        ctx.fillRect(x, y, barW, plot.top + plot.height - y);
        ctx.globalAlpha = 1;
        if (reached && s === mySize) {
          ctx.strokeStyle = INK.witness;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x - 2, y - 2, barW + 4, plot.top + plot.height - y + 2);
        }
      }
      // Flags for the famous functions, grouped when they share a bar.
      const flags = new Map<number, string[]>();
      for (const f of famous) if (f.size !== UNREACHED) flags.set(f.size, [...(flags.get(f.size) ?? []), f.name]);
      for (const [s, names] of flags) {
        const y = plot.y(census.histogram[s] ?? 0);
        const align = s > top * 0.7 ? 'right' : s < top * 0.2 ? 'left' : 'center';
        const dx = align === 'right' ? barW / 2 : align === 'left' ? -barW / 2 : 0;
        names.forEach((name, i) => label(ctx, name, plot.x(s) + dx, y - 10 - 14 * (names.length - 1 - i), INK.text, align));
      }
      if (reached) {
        const px = plot.x(mySize);
        const py = plot.top + plot.height;
        ctx.fillStyle = INK.witness;
        ctx.beginPath();
        ctx.moveTo(px, py + 2);
        ctx.lineTo(px - 6, py + 11);
        ctx.lineTo(px + 6, py + 11);
        ctx.fill();
      }
    },
    [census, census.found, top, mySize, reached, inputs],
  );

  const restart = (next: 3 | 4) => {
    if (next !== inputs) {
      setInputs(next);
      setTable(randomTable(next, rng.current));
    } else setRun((r) => r + 1);
    setRunning(true);
  };

  const preset = (name: (typeof PRESETS)[number]) => {
    const known = FAMOUS.find((f) => f.name === name);
    setTable(known ? known.table(inputs) : randomTable(inputs, rng.current));
  };

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={countRef}
          className="block w-full"
          style={{ height: 300 }}
          role="img"
          aria-label={`Counting argument for ${n} inputs: the number of circuits with s gates stays below the number of functions until s passes ${crossing}.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Inputs, n" value={n} min={2} max={12} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatPow2(bitsOfFunctions)} label={`functions of ${n} inputs`} tone="rose" />
          <DemoStat value={crossing + 1} label="gates that some function must need, at least" />
          <DemoStat value={shannon >= 100 ? Math.round(shannon).toLocaleString('en-US') : shannon.toFixed(1)} label="Shannon’s rate 2^n/n" tone="amber" />
          <DemoStat
            value={half >= 1 ? `< 2^−${Math.floor(deficit).toLocaleString('en-US')}` : '—'}
            label={half >= 1 ? `share of functions that ${half} ${half === 1 ? 'gate' : 'gates'} can reach` : 'too few gates to halve'}
            tone="cyan"
          />
        </div>
        <DemoCallout tone="indigo">
          {crossing === 0 ? (
            <>
              With {n} inputs there are only {formatPow2(bitsOfFunctions)} functions, and a single gate (any of the 16
              two-input operations) already gives more circuits than that. Counting says nothing yet. Raise n.
            </>
          ) : (
            <>
              With {n} inputs there are more functions than there are circuits with {crossing}{' '}
              {crossing === 1 ? 'gate' : 'gates'}, so at least one function cannot be computed with {crossing} or
              fewer. Nothing was said about which one. The crossing sits at {(crossing / shannon).toFixed(2)} of
              Shannon’s 2<sup>n</sup>/n, and the two stay in step as n grows.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Both curves are on a log scale: the height is the number of binary digits in the count. Rose is the number of
          functions, 2 to the power 2<sup>n</sup>. Sky is the exact number of ways to write down a circuit with s gates when each
          gate may be any of the 16 two-input operations applied to two earlier wires; that is an upper bound on how
          many functions s gates can compute, with reuse of gates allowed.{' '}
          {n <= 3 && 'Emerald dots: the number of different functions those circuits actually compute, counted by running every one. '}
          The amber mark is 2<sup>n</sup>/n.
        </DemoNote>
      </DemoControls>

      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={censusRef}
          className="block w-full"
          style={{ height: 280 }}
          role="img"
          aria-label={`Histogram of the smallest formula size of every function of ${inputs} inputs. ${
            census.done ? `The largest size needed is ${top} gates.` : 'The search is still running.'
          }`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <OptionGroup
            options={[
              { value: 3, label: '3 inputs: 256 functions' },
              { value: 4, label: '4 inputs: 65,536 functions' },
            ]}
            value={inputs}
            onValueChange={(v) => restart(v as 3 | 4)}
            aria-label="Number of inputs for the census"
          />
          <ActionButton onClick={() => restart(inputs)}>Run the search again</ActionButton>
        </div>
        <div>
          <div className="mb-1 flex justify-between gap-3 text-xs text-muted-foreground">
            <span>
              {census.done
                ? 'Every function reached.'
                : `Building formulas with ${census.level} ${census.level === 1 ? 'gate' : 'gates'}…`}
            </span>
            <span className="font-mono tabular-nums text-foreground">
              {census.found.toLocaleString('en-US')} of {census.total.toLocaleString('en-US')} functions ·{' '}
              {census.work.toLocaleString('en-US')} pairs combined
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={census.total} aria-valuenow={census.found} aria-label="Functions reached by the search">
            <div className="h-full rounded-full bg-primary" style={{ width: `${(100 * census.found) / census.total}%` }} />
          </div>
        </div>

        <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
          <div>
            <div className="mb-1 text-xs text-muted-foreground">Your function: tap a row to flip its output</div>
            <div className="grid grid-cols-4 gap-1" role="group" aria-label={`Truth table of your function of ${inputs} inputs`}>
              {Array.from({ length: 1 << inputs }, (_, x) => {
                const on = ((mine >>> x) & 1) === 1;
                return (
                  <button
                    key={x}
                    type="button"
                    onClick={() => setTable((t) => (t ^ (1 << x)) >>> 0)}
                    aria-label={`Inputs ${rowBits(x, inputs)}: output ${on ? 1 : 0}. Tap to flip.`}
                    aria-pressed={on}
                    className="flex h-11 w-14 flex-col items-center justify-center rounded-md border font-mono leading-none"
                    style={{
                      background: on ? INK.witness : INK.background,
                      color: on ? '#0f172a' : INK.text,
                      borderColor: on ? INK.witness : INK.grid,
                    }}
                  >
                    <span className="text-[9px] opacity-70">{rowBits(x, inputs)}</span>
                    <span className="mt-0.5 text-sm font-bold">{on ? 1 : 0}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="min-w-0 flex-1 basis-56 space-y-3">
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((name) => (
                <ActionButton key={name} onClick={() => preset(name)} primary={name === 'random'}>
                  {name === 'random' ? 'Draw a random function' : name[0].toUpperCase() + name.slice(1)}
                </ActionButton>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={reached ? mySize : '…'} label="gates in its smallest formula" tone="amber" />
              <DemoStat value={reached && census.done ? percent(cheaper) : '…'} label="of all functions are cheaper" tone="cyan" />
              <DemoStat value={census.done ? top : '…'} label="gates for the hardest function" tone="rose" />
            </div>
            <div className="overflow-x-auto rounded-md border px-2 py-1.5 font-mono text-xs text-foreground" style={{ background: INK.background }}>
              {formula ? (
                <span className="whitespace-nowrap">{formatFormula(formula)}</span>
              ) : (
                <span className="text-muted-foreground">The search has not reached this function yet.</span>
              )}
            </div>
          </div>
        </div>

        <DemoCallout tone={reached && mySize >= top / 2 ? 'rose' : 'cyan'}>
          {!census.done ? (
            <>The search builds every formula with 1 gate, then 2, and so on, keeping the first formula found for each function.</>
          ) : (
            <>
              A truth table filled in by coin flips is a uniformly random function, so this histogram is exactly the
              distribution of what the random button draws: {percent(nearTop)} of the {census.total.toLocaleString('en-US')}{' '}
              functions need {Math.ceil(top / 2)} gates or more. The simple ones (AND and OR at {famous[0].size}) are the
              rare ones. Parity needs {famous[3].size}
              {famous[3].size === top
                ? (census.histogram[top] ?? 0) === 2
                  ? ', the maximum: only parity and its complement need that many.'
                  : `, the maximum, shared with ${(census.histogram[top] ?? 0) - 1} other functions.`
                : '.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The census counts formulas, not circuits: every gate’s output is used once, the gates are two-input AND and
          OR, and NOT is free. It is exact, because every pair of smaller formulas is combined. Circuits may reuse a
          gate’s output, so they can be smaller (see Circuit Golf below). Rows of the truth table are labelled by the
          inputs x₁x₂…; the amber frame and arrow mark your function’s bar. Majority of 4 means at least 3 of 4. The
          search stops at 4 inputs because 5 inputs have about 4 billion functions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
