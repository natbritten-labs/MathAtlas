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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  corruptCells,
  linearFunction,
  linearityTestAccepts,
  nearestLinear,
  rejectionProbability,
  survivalProbability,
  type BitTable,
} from '@/lib/pnp/approximation';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { GapPanel } from './GapPanel';
import { bitString, grouped, percent, xorLabel } from './shared';

/**
 * Linearity testing (Blum, Luby and Rubinfeld): the first ingredient of the
 * algebraic proof of the PCP theorem, and the only part of it run here. The
 * 8 × 8 grid is the table of a function of six bits. The verifier reads
 * three cells, f(x), f(y) and f(x ⊕ y), and rejects with probability at
 * least the fraction of the table that would have to change to make f linear.
 */

const N = 6;
const CELLS = 1 << N;
const SIDE = 8;
const BATCH = 1000;

interface Query {
  x: number;
  y: number;
  accepted: boolean;
}

/** Random corruptions of random linear functions: (distance to linear, rejection probability). */
function scatterPoints(): Array<[number, number]> {
  const rng = mulberry32(77);
  const points: Array<[number, number]> = [];
  for (let flips = 1; flips <= CELLS / 2; flips++) {
    for (let trial = 0; trial < 4; trial++) {
      const f = corruptCells(linearFunction(N, Math.floor(rng() * CELLS)), flips, rng);
      points.push([nearestLinear(f).distance, rejectionProbability(f)]);
    }
  }
  return points;
}

export function ThreeQueries() {
  const [subset, setSubset] = useState(0b101100);
  const [flips, setFlips] = useState(6);
  const [seed, setSeed] = useState(9);
  const [table, setTable] = useState<BitTable>(() => corruptCells(linearFunction(N, 0b101100), 6, mulberry32(9)));
  const [query, setQuery] = useState<Query | null>(null);
  const [tally, setTally] = useState({ runs: 0, rejected: 0 });
  const [auto, setAuto] = useState(false);
  const [k, setK] = useState(10);
  const coins = useRef(mulberry32(2024));

  const nearest = useMemo(() => nearestLinear(table), [table]);
  const rejection = useMemo(() => rejectionProbability(table), [table]);
  const reference = useMemo(() => linearFunction(N, nearest.subset), [nearest.subset]);
  const scatter = useMemo(scatterPoints, []);
  const wrongCells = Math.round(nearest.distance * CELLS);

  const install = (next: BitTable) => {
    setTable(next);
    setQuery(null);
    setTally({ runs: 0, rejected: 0 });
  };
  const rebuild = (nextSubset: number, nextFlips: number, nextSeed: number) => {
    setSubset(nextSubset);
    setFlips(nextFlips);
    setSeed(nextSeed);
    install(corruptCells(linearFunction(N, nextSubset), nextFlips, mulberry32(nextSeed)));
  };

  const runTests = (count: number) => {
    let rejected = 0;
    let last: Query | null = null;
    for (let i = 0; i < count; i++) {
      const x = Math.floor(coins.current() * CELLS);
      const y = Math.floor(coins.current() * CELLS);
      const accepted = linearityTestAccepts(table, x, y);
      if (!accepted) rejected++;
      last = { x, y, accepted };
    }
    setQuery(last);
    setTally((old) => ({ runs: old.runs + count, rejected: old.rejected + rejected }));
  };

  const clock = useRef(0);
  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.6) return;
    clock.current = 0;
    runTests(1);
  }, auto);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 0.5], [0, 1], { left: 48, right: 14, top: 18, bottom: 40 });
      drawAxes(ctx, plot, [0, 0.125, 0.25, 0.375, 0.5], [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'δ: distance to the nearest linear function',
        yLabel: 'chance one test rejects',
        fmtX: (v) => (v === 0 ? '0' : v === 0.5 ? '1/2' : `${v * 8}/8`),
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      drawCurve(ctx, plot, [[0, 0], [0.5, 0.5]], INK.text, 1.5, [5, 4]);
      label(ctx, 'guarantee: at least δ', plot.x(0.5) - 4, plot.y(0.5) + 14, INK.dim, 'right');
      for (const [distance, reject] of scatter) disc(ctx, plot.x(distance), plot.y(reject), 2.2, 'rgba(163, 230, 53, 0.55)');
      const px = plot.x(Math.min(0.5, nearest.distance));
      const py = plot.y(rejection);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, 2 * Math.PI);
      ctx.stroke();
      disc(ctx, px, py, 4, INK.accent);
      label(ctx, 'your table', px + (px > plot.left + plot.width * 0.7 ? -12 : 12), py - 12, INK.accent, px > plot.left + plot.width * 0.7 ? 'right' : 'left');
      if (tally.runs >= 50) {
        const measured = tally.rejected / tally.runs;
        ctx.strokeStyle = INK.coin;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - 12, plot.y(measured));
        ctx.lineTo(px + 12, plot.y(measured));
        ctx.stroke();
      }
    },
    [scatter, nearest, rejection, tally],
  );

  const third = query ? query.x ^ query.y : -1;
  const survive = survivalProbability(rejection, k);
  const chance = survive < 0.001 && survive > 0 ? survive.toExponential(1).replace('e-', ' × 10^−') : percent(survive);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-2" style={{ background: INK.background }}>
        <div>
          <div className="mb-2 text-xs" style={{ color: INK.dim }}>
            The proof: a table of f on all {CELLS} six-bit inputs. Row = first three bits, column = last three.
          </div>
          <div className="mx-auto grid w-fit gap-[3px]" style={{ gridTemplateColumns: `auto repeat(${SIDE}, minmax(0, 1fr))` }}>
            <span />
            {Array.from({ length: SIDE }, (_, c) => (
              <span key={c} className="text-center font-mono text-[10px]" style={{ color: INK.dim }}>
                {bitString(c, 3)}
              </span>
            ))}
            {Array.from({ length: SIDE }, (_, r) => (
              <React.Fragment key={r}>
                <span className="self-center pr-1 font-mono text-[10px]" style={{ color: INK.dim }}>
                  {bitString(r, 3)}
                </span>
                {Array.from({ length: SIDE }, (_, c) => {
                  const x = r * SIDE + c;
                  const wrong = table[x] !== reference[x];
                  const random = query !== null && (x === query.x || x === query.y);
                  const derived = x === third;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        const next = Uint8Array.from(table);
                        next[x] ^= 1;
                        install(next);
                      }}
                      aria-label={`f(${bitString(x, N)}) = ${table[x]}${wrong ? ', differs from the nearest linear function' : ''}`}
                      className="relative h-8 w-8 rounded-sm font-mono text-xs font-semibold sm:h-9 sm:w-9"
                      style={{
                        background: table[x] ? '#cbd5e1' : '#1e293b',
                        color: table[x] ? '#0a0a1a' : INK.dim,
                        boxShadow: random ? `0 0 0 3px ${INK.coin}` : derived ? `0 0 0 3px ${INK.verifier}` : undefined,
                        zIndex: random || derived ? 1 : undefined,
                      }}
                    >
                      {table[x]}
                      {wrong && <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full" style={{ background: INK.hard }} aria-hidden />}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
          <div className="mt-3 min-h-[3.5rem] rounded-md border px-3 py-2 font-mono text-xs" style={{ borderColor: 'rgba(148, 163, 184, 0.3)', color: INK.text }} aria-live="polite">
            {query ? (
              <>
                <div>
                  <span style={{ color: INK.coin }}>x = {bitString(query.x, N)}</span>, <span style={{ color: INK.coin }}>y = {bitString(query.y, N)}</span>,{' '}
                  <span style={{ color: INK.verifier }}>x ⊕ y = {bitString(third, N)}</span>
                </div>
                <div>
                  f(x) ⊕ f(y) = {table[query.x]} ⊕ {table[query.y]} = {table[query.x] ^ table[query.y]}; f(x ⊕ y) = {table[third]}:{' '}
                  <span style={{ color: query.accepted ? INK.yes : INK.hard }}>{query.accepted ? 'accept' : 'reject'}</span>
                </div>
              </>
            ) : (
              <span style={{ color: INK.dim }}>No test run yet on this table. The verifier will read three of the {CELLS} cells.</span>
            )}
          </div>
        </div>
        <canvas
          ref={canvasRef}
          className="block h-[320px] w-full"
          role="img"
          aria-label={`Rejection probability against distance to linear. This table: distance ${wrongCells} of ${CELLS} cells, rejection probability ${percent(rejection)}.`}
        />
      </div>

      <DemoControls>
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">
            Start from the linear function f(x) = <MathText>{xorLabel(subset, N)}</MathText>. Choose which input bits it adds up:
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: N }, (_, i) => {
              const bit = 1 << (N - 1 - i);
              return (
                <ToggleButton key={i} pressed={(subset & bit) !== 0} onPressedChange={() => rebuild(subset ^ bit, flips, seed)} aria-label={`Include input bit ${i + 1}`}>
                  x<sub>{i + 1}</sub>
                </ToggleButton>
              );
            })}
          </div>
        </div>
        <LabeledSlider
          label="Cells flipped at random"
          value={flips}
          displayValue={`${flips} of ${CELLS}`}
          min={0}
          max={CELLS / 2}
          onValueChange={(value) => rebuild(subset, value, seed)}
          tone="rose"
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => runTests(1)}>
            Run one test
          </ActionButton>
          <ToggleButton pressed={auto} onPressedChange={setAuto}>
            {auto ? 'Pause' : 'Play'}
          </ToggleButton>
          <ActionButton onClick={() => runTests(BATCH)}>Run {grouped(BATCH)} tests</ActionButton>
          <ActionButton onClick={() => rebuild(subset, flips, seed + 1)}>New corruption</ActionButton>
          <ActionButton onClick={() => rebuild(subset, 0, seed)}>Reset to linear</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${wrongCells}/${CELLS} = ${percent(nearest.distance)}`} label="δ: cells that differ from the nearest linear function" tone="rose" />
          <DemoStat value={percent(rejection)} label={`exact chance one test rejects, over all ${grouped(CELLS * CELLS)} pairs (x, y)`} tone="indigo" />
          <DemoStat
            value={tally.runs ? `${grouped(tally.rejected)} / ${grouped(tally.runs)}` : '—'}
            label={tally.runs ? `tests rejected so far (${percent(tally.rejected / tally.runs)})` : 'tests rejected so far'}
            tone="emerald"
          />
          <DemoStat value={chance} label={`chance this table survives ${k} tests`} tone="teal" />
        </div>
        <LabeledSlider label="k: independent repetitions of the test" value={k} displayValue={`${k} tests, ${3 * k} cells read`} min={1} max={60} onValueChange={setK} tone="teal" />
        <DemoCallout tone={rejection === 0 ? 'emerald' : 'indigo'}>
          {rejection === 0 ? (
            <>
              This table is exactly the linear function <MathText>{xorLabel(nearest.subset, N)}</MathText>, and a linear
              function passes every one of the {grouped(CELLS * CELLS)} possible tests. An honest proof is never
              rejected. Flip some cells.
            </>
          ) : (
            <>
              The nearest linear function is <MathText>{xorLabel(nearest.subset, N)}</MathText>, and {wrongCells} cell
              {wrongCells === 1 ? '' : 's'} (rose dots) disagree with it: δ = {percent(nearest.distance)}. One test of
              three cells rejects with probability {percent(rejection)}, which is at least δ, as the theorem promises.
              After {k} tests the table survives with probability <MathText>{chance}</MathText>.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Tap any cell to flip it. Lime rings: the two cells chosen by coin flips. Teal ring: the third cell, x ⊕ y,
          which the first two determine. Rose dots: cells where the table differs from the nearest linear function,
          found by comparing with all {CELLS} of them. On the chart, lime dots are random corruptions of random linear
          functions, the indigo ring is your table, and the short lime bar is your measured rejection rate. This is
          the linearity test only, on a 64-cell table. It is not a PCP: a real one encodes a whole NP witness in such
          tables (exponentially long ones, in the simplest textbook construction) and adds further tests to check that the encoded witness is
          valid.
        </DemoNote>
      </DemoControls>
      <GapPanel />
    </DemoFrame>
  );
}
