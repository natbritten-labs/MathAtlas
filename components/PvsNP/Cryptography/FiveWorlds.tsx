'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  CAPABILITIES,
  CONSENSUS_WORLD,
  THREE_SAT_THRESHOLD,
  WORLDS,
  WORLD_QUESTIONS,
  pollardRhoLog10Ops,
  randomSemiprime,
  satEffort,
  type SatEffort,
  type WorldId,
} from '@/lib/pnp/crypto';
import { GROWTH, INK, disc, drawAxes, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Num, fromLog10, grouped, timeForLog10Ops } from './shared';

/**
 * Impagliazzo's five worlds: pick one, and a board shows what can and cannot
 * be done there. Two live measurements illustrate the distinctions the worlds
 * turn on: worst-case against average-case hardness (random 3-SAT near and
 * far from its threshold), and a hard puzzle made together with its answer.
 */

const WORLD_COLORS: Record<WorldId, string> = {
  algorithmica: INK.easy,
  heuristica: GROWTH.quasiPolynomial,
  pessiland: '#94a3b8',
  minicrypt: INK.witness,
  cryptomania: INK.yes,
};

/** The random 3-SAT experiment: this many variables, these clause-to-variable ratios, this many formulas at each. */
const SAT_VARIABLES = 80;
const SAT_RATIOS = [2, THREE_SAT_THRESHOLD, 8];
const SAT_PER_RATIO = 8;
/** DPLL gives up on a formula after this many branching steps, so that no single one holds the page up. */
const SAT_NODE_CAP = 3000;
const PUZZLE_SIZES = [10, 15, 20];

/** A closed, wobbly outline for an island, different for each world. */
function islandPath(seed: number): string {
  const rng = mulberry32(seed);
  const count = 9;
  const points = Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count;
    const radius = 30 + rng() * 12;
    return [50 + radius * 1.25 * Math.cos(angle), 42 + radius * 0.8 * Math.sin(angle)];
  });
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(points[count - 1], points[0]);
  let d = `M ${start[0].toFixed(1)} ${start[1].toFixed(1)}`;
  for (let i = 0; i < count; i++) {
    const next = mid(points[i], points[(i + 1) % count]);
    d += ` Q ${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)} ${next[0].toFixed(1)} ${next[1].toFixed(1)}`;
  }
  return `${d} Z`;
}

const ISLANDS = WORLDS.map((world, i) => islandPath(40 + i * 7));

const median = (values: number[]) => (values.length ? [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] : 0);

interface SatRun {
  seed: number;
  next: number;
  results: SatEffort[];
}

export function FiveWorlds() {
  const [worldId, setWorldId] = useState<WorldId>(CONSENSUS_WORLD);
  const worldIndex = WORLDS.findIndex((world) => world.id === worldId);
  const world = WORLDS[worldIndex];
  const color = WORLD_COLORS[world.id];

  // ---- Worst case against average case ------------------------------------
  const [satSeed, setSatSeed] = useState(1);
  const satRef = useRef<SatRun | null>(null);
  if (satRef.current === null) satRef.current = { seed: satSeed, next: 0, results: [] };
  const [results, setResults] = useState<SatEffort[]>([]);
  const [measuring, setMeasuring] = useState(true);
  const satTotal = SAT_RATIOS.length * SAT_PER_RATIO;

  useChunkedLoop(
    () => {
      const run = satRef.current;
      if (!run) return false;
      // One formula per slice: the slowest takes about a frame.
      const ratio = SAT_RATIOS[run.next % SAT_RATIOS.length];
      run.results.push(satEffort(SAT_VARIABLES, ratio, run.seed * 1000 + run.next, SAT_NODE_CAP));
      run.next++;
      setResults([...run.results]);
      return run.next < satTotal;
    },
    measuring,
    { onDone: () => setMeasuring(false) },
  );

  const medians = SAT_RATIOS.map((ratio) => median(results.filter((r) => r.ratio === ratio).map((r) => r.nodes)));
  const worst = results.reduce((max, r) => Math.max(max, r.nodes), 0);

  const satCanvas = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, 9], [1, 4.3], { left: 52, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [2, 4, 6, 8], [1, 2, 3, 4], {
        fmtY: (v) => (v <= 3 ? String(10 ** v) : `10^${v}`),
        xLabel: 'clauses per variable',
        yLabel: 'branching steps',
      });
      const tx = plot.x(THREE_SAT_THRESHOLD);
      ctx.strokeStyle = INK.open;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(tx, plot.top);
      ctx.lineTo(tx, plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `threshold ≈ ${THREE_SAT_THRESHOLD}`, tx + 6, plot.top + 10, INK.dim);
      label(ctx, 'almost all satisfiable', plot.x(2), plot.top + plot.height - 10, INK.dim, 'center');
      label(ctx, 'almost none', plot.x(8), plot.top + plot.height - 10, INK.dim, 'center');
      const jitter = mulberry32(5);
      for (const result of results) {
        const px = plot.x(result.ratio) + (jitter() - 0.5) * 34;
        const py = plot.y(Math.log10(Math.max(10, result.nodes)));
        disc(ctx, px, py, 4.5, result.satisfiable ? INK.yes : INK.hard);
        if (result.aborted) label(ctx, 'cut off', px + 7, py, INK.dim);
      }
    },
    [results],
  );

  // ---- A puzzle with a known answer ---------------------------------------
  const [puzzleDigits, setPuzzleDigits] = useState(20);
  const [puzzleSeed, setPuzzleSeed] = useState(1);
  const puzzle = useMemo(() => randomSemiprime(puzzleDigits, mulberry32(puzzleSeed * 53 + puzzleDigits)), [puzzleDigits, puzzleSeed]);
  const puzzleWork = pollardRhoLog10Ops(puzzle.n.toString().length);
  const canMakePuzzles = world.has['hard-puzzles'];
  const canKeepAnswers = world.has['puzzles-with-answers'];

  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: INK.background, color: INK.text }}>
        {/* The archipelago */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="group" aria-label="Choose a world">
          {WORLDS.map((w, i) => {
            const selected = w.id === worldId;
            return (
              <button
                key={w.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setWorldId(w.id)}
                className="rounded-lg border p-2 text-left transition-colors"
                style={{ borderColor: selected ? INK.accent : 'rgba(255,255,255,0.1)', background: selected ? INK.accentSoft : INK.panel }}
              >
                <svg viewBox="0 0 100 84" className="block h-16 w-full" aria-hidden="true">
                  <path d={ISLANDS[i]} fill={WORLD_COLORS[w.id]} fillOpacity={selected ? 0.5 : 0.22} stroke={WORLD_COLORS[w.id]} strokeWidth={selected ? 2.5 : 1.5} />
                  <text x="50" y="47" textAnchor="middle" fontSize="13" fontWeight="600" fill={INK.text}>
                    {i + 1}
                  </text>
                </svg>
                <div className="text-xs font-semibold" style={{ color: WORLD_COLORS[w.id] }}>
                  {w.name}
                </div>
                {w.id === CONSENSUS_WORLD && (
                  <div className="text-[10px] leading-tight" style={{ color: INK.dim }}>
                    most researchers’ bet
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="rounded-lg border p-3" style={{ borderColor: color, background: INK.panel }}>
          <div className="text-sm font-semibold" style={{ color }}>
            {world.name}
          </div>
          <div className="mt-1 text-xs leading-5">{world.premise}</div>
          <div className="mt-1 text-xs leading-5" style={{ color: INK.dim }}>
            {world.description}
          </div>
        </div>

        {/* The four questions that separate the worlds */}
        <div className="grid gap-2 sm:grid-cols-2">
          {WORLD_QUESTIONS.map((question, i) => {
            const yes = i < worldIndex;
            return (
              <div key={question} className="flex items-start gap-2 rounded-lg border border-white/10 p-2 text-xs leading-5" style={{ background: INK.panel }}>
                <span
                  className="mt-0.5 inline-block w-9 shrink-0 rounded px-1 text-center font-mono text-[11px] font-semibold"
                  style={{ background: yes ? INK.hardSoft : INK.easySoft, color: yes ? INK.hard : INK.easy }}
                >
                  {yes ? 'yes' : 'no'}
                </span>
                <span>{question}</span>
              </div>
            );
          })}
        </div>

        {/* The capability board */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
          {CAPABILITIES.map((capability) => {
            const lit = world.has[capability.id];
            return (
              <div
                key={capability.id}
                className="rounded-lg border p-2"
                style={{
                  borderColor: lit ? INK.yes : 'rgba(255,255,255,0.1)',
                  background: lit ? INK.yesSoft : 'transparent',
                  opacity: lit ? 1 : 0.75,
                }}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold" style={{ color: lit ? INK.yes : INK.muted }}>
                  <span>{capability.name}</span>
                  <span className="shrink-0 font-mono text-[10px]">{lit ? 'EXISTS' : 'ABSENT'}</span>
                </div>
                <div className="mt-1 text-[11px] leading-4" style={{ color: lit ? INK.text : INK.dim }}>
                  {world.reasons[capability.id]}
                </div>
              </div>
            );
          })}
        </div>

        {/* Evidence */}
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-white/10 p-3 text-xs leading-5" style={{ background: INK.panel }}>
            <div className="font-semibold" style={{ color: INK.yes }}>
              What would show we live here
            </div>
            {world.ruledInBy}
          </div>
          <div className="rounded-lg border border-white/10 p-3 text-xs leading-5" style={{ background: INK.panel }}>
            <div className="font-semibold" style={{ color: INK.hard }}>
              What would show we do not
            </div>
            {world.ruledOutBy}
          </div>
        </div>
        <div className="rounded-lg border border-dashed p-3 text-xs leading-5" style={{ borderColor: INK.open, color: INK.dim }}>
          No such result exists for any of the five. Most researchers would bet on Cryptomania, because decades of
          effort have failed to break the leading public-key schemes. That is a belief, not a theorem. One recent
          line of work gives the middle question a new form: Yanyi Liu and Rafael Pass showed in 2020 that one-way
          functions exist exactly when a time-bounded version of Kolmogorov complexity is hard to compute on average.
        </div>

        {/* Two measurements */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
              Worst case against average case
            </div>
            <canvas
              ref={satCanvas}
              className="block w-full rounded-lg"
              style={{ height: 250 }}
              role="img"
              aria-label={`Branching steps a DPLL solver needs on random 3-SAT formulas with ${SAT_VARIABLES} variables at three clause ratios. Median ${medians
                .map((m, i) => `${grouped(m)} at ratio ${SAT_RATIOS[i]}`)
                .join(', ')}.`}
            />
            <div className="text-xs leading-5" style={{ color: INK.dim }}>
              Random 3-SAT formulas with {SAT_VARIABLES} variables, solved here by DPLL as you watch. Far from the
              threshold every one is quick. Near it a few take many times longer.{' '}
              {world.has['fast-typical']
                ? `In ${world.name}, every way of generating formulas would look like the easy columns to a good enough solver.`
                : `In ${world.name}, some way of generating formulas produces hard ones most of the time.`}
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
              A puzzle made with its answer
            </div>
            <div className="rounded-lg border border-white/10 p-3 text-xs leading-6" style={{ background: INK.panel }}>
              <div>
                <span style={{ color: INK.easy }}>Published:</span> N = <Num value={puzzle.n} color={INK.easy} />
              </div>
              <div>
                <span style={{ color: INK.witness }}>Kept in your pocket:</span> p = <Num value={puzzle.p} color={INK.witness} />
              </div>
              <div style={{ color: INK.dim }}>
                Made with two random primes and {puzzleDigits * puzzleDigits} digit multiplications. Solving it with Pollard’s rho would
                take about {fromLog10(puzzleWork)} operations: {timeForLog10Ops(puzzleWork)} at a billion a second.
              </div>
            </div>
            <div className="rounded-lg border p-3 text-xs leading-5" style={{ borderColor: canKeepAnswers ? INK.yes : INK.no, color: INK.text }}>
              {canKeepAnswers
                ? `In ${world.name}, some puzzle of this kind really is hard for everyone but its maker: that is what a one-way function is. Whether multiplying primes is one of them is a further belief, also unproved.`
                : canMakePuzzles
                  ? `In ${world.name}, hard puzzles can be generated, but never together with their answers. Some efficient algorithm factors most numbers made this way, and defeats every other recipe of this kind.`
                  : `In ${world.name}, no puzzle that can be generated is hard. Some efficient algorithm factors numbers made this way.`}
            </div>
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            onClick={() => {
              satRef.current = { seed: satSeed + 1, next: 0, results: [] };
              setSatSeed(satSeed + 1);
              setResults([]);
              setMeasuring(true);
            }}
          >
            New random formulas
          </ActionButton>
          <span className="text-xs text-muted-foreground">Digits in each prime of the puzzle</span>
          <OptionGroup<number> aria-label="Digits in each prime of the puzzle" value={puzzleDigits} onValueChange={setPuzzleDigits} options={PUZZLE_SIZES.map((value) => ({ value, label: String(value) }))} />
          <ActionButton onClick={() => setPuzzleSeed(puzzleSeed + 1)}>Make another puzzle</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${CAPABILITIES.filter((c) => world.has[c.id]).length} of ${CAPABILITIES.length}`} label={`capabilities that exist in ${world.name}`} tone="emerald" />
          <DemoStat value={results.length < satTotal ? '…' : grouped(medians[0])} label={`median branching steps at ${SAT_RATIOS[0]} clauses per variable`} tone="cyan" />
          <DemoStat value={results.length < satTotal ? '…' : grouped(medians[1])} label={`median at ${SAT_RATIOS[1]}, the threshold`} tone="rose" />
          <DemoStat value={results.length < satTotal ? '…' : grouped(worst)} label="branching steps for the slowest formula" tone="rose" />
        </div>
        <DemoCallout tone="indigo">
          Read the islands from left to right: each answers yes to one more question than the last. Algorithms are lost
          first, and cryptography arrives only at the fourth island. P ≠ NP is, roughly, only the border of the first island. It
          takes three further steps, each unproved, to reach the world the internet assumes.
        </DemoCallout>
        <DemoNote>
          The board restates Impagliazzo’s definitions and the known implications between them; it is not a
          measurement. The two panels below it are real computations, but small ones: {SAT_VARIABLES} variables and{' '}
          {SAT_PER_RATIO} formulas per column say nothing about how hardness grows, and nobody has proved that random
          formulas at the threshold are hard on average. A formula that needs more than {grouped(SAT_NODE_CAP)} branching
          steps is cut off and marked. Emerald dots are satisfiable formulas, rose ones are not. See
          also the{' '}
          <Link href="/computational-complexity/satisfiability" className="underline">
            Computational Complexity module
          </Link>{' '}
          for the whole phase transition.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
