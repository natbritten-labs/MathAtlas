'use client';

import React, { useMemo, useState } from 'react';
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
import { mulberry32, plantedKCnf } from '@/lib/complexity/cnf';
import {
  AGE_OF_UNIVERSE_SECONDS,
  STRATEGIES,
  advanceUniversalSearch,
  createUniversalSearch,
  crossover,
  formatDuration,
  largestExponentialInput,
  largestPolynomialInput,
  log10AgesOfUniverse,
  log10Exponential,
  log10Polynomial,
  log10Seconds,
  orderWith,
  powerOfTen,
  soloTime,
  strategyById,
  universalBound,
} from '@/lib/pnp/if-equal';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { count } from './shared';

/**
 * Two reasons a proof of P = NP might change nothing. First, Levin's
 * universal search, run for real over a dozen strategies: it is as fast as
 * the best of them up to a constant, and the constant doubles with every
 * place in the list. Second, a calculator for where a polynomial running time
 * finally drops below an exponential one.
 */

const VARIABLES = 40;
const CLAUSES = 160;
const LANES = STRATEGIES.length;
const GOOD = 'dpll';
const FILLER = 'rgba(148, 163, 184, 0.55)';

const EXPONENTIALS = [
  { id: 'ppsz', label: '1.307^n', base: 1.307, note: 'about the best bound known for 3-SAT' },
  { id: 'two', label: '2^n', base: 2, note: 'trying every assignment' },
  { id: 'tenth', label: '2^(n/10)', base: 2 ** 0.1, note: 'a very mild exponential' },
] as const;
type ExponentialId = (typeof EXPONENTIALS)[number]['id'];

const LANDMARKS = [
  { name: 'one second', log10Ops: 9 },
  { name: 'one year', log10Ops: 9 + Math.log10(365.25 * 86400) },
  { name: 'age of the universe', log10Ops: 9 + Math.log10(AGE_OF_UNIVERSE_SECONDS) },
];

/** A count that may be far too large to write out. */
function big(log10Value: number): string {
  if (log10Value < 6) return count(10 ** log10Value);
  const e = Math.floor(log10Value);
  return e > 15 ? powerOfTen(Math.round(log10Value)) : `${(10 ** (log10Value - e)).toFixed(1)} × ${powerOfTen(e)}`;
}

export function UniversalSearch() {
  // ---- Part 1: universal search ------------------------------------------
  const [seed, setSeed] = useState(3);
  const [position, setPosition] = useState(9);
  const [run, setRun] = useState(0);
  const [, setTick] = useState(0);
  const [running, setRunning] = useState(true);
  const [sweeping, setSweeping] = useState(false);
  const [results, setResults] = useState<Record<number, number>>({});

  const formula = useMemo(() => plantedKCnf(VARIABLES, CLAUSES, 3, mulberry32(seed)).formula, [seed]);
  const order = useMemo(() => orderWith(GOOD, position), [position]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const search = useMemo(() => createUniversalSearch(formula, order, seed), [formula, order, run]);
  const solo = useMemo(() => soloTime(strategyById(GOOD), formula, seed, 500_000), [formula, seed]);
  const bound = universalBound(position, solo ?? 1000, LANES);

  const finish = () => {
    setResults((r) => ({ ...r, [position]: search.total }));
    if (sweeping && position < LANES) {
      setPosition(position + 1);
      return true;
    }
    setSweeping(false);
    return false;
  };

  useChunkedLoop(
    (budgetMs) => {
      const started = performance.now();
      let quota = Math.max(1, Math.ceil(search.total * (sweeping ? 0.3 : 0.05)));
      let more = search.winner < 0;
      while (more && quota > 0 && performance.now() - started < budgetMs) {
        const chunk = Math.min(quota, 2000);
        more = advanceUniversalSearch(search, chunk);
        quota -= chunk;
      }
      setTick((t) => t + 1);
      return more ? true : finish();
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const restart = (place: number) => {
    setPosition(place);
    setRun((r) => r + 1);
    setRunning(true);
  };

  const winner = search.winner >= 0 ? search.order[search.winner] : null;
  const winnerSolo = winner ? search.steps[search.winner] : null;

  const lanesRef = useCanvas(
    (ctx, width, height) => {
      const narrow = width < 460;
      const nameW = narrow ? 138 : 190;
      const countW = narrow ? 52 : 70;
      const top = 24;
      const rowH = (height - top - 6) / LANES;
      const barX = nameW + 6;
      const barW = Math.max(20, width - barX - countW);
      const scale = Math.log2(Math.max(4, bound));
      const font = narrow ? '11px ui-sans-serif, system-ui, sans-serif' : undefined;
      label(ctx, 'place and program', 8, 11, INK.dim, 'left', font);
      label(ctx, 'steps given (log scale)', barX, 11, INK.dim, 'left', font);
      for (let j = 0; j < LANES; j++) {
        const strategy = search.order[j];
        const y = top + rowH * j;
        const mid = y + rowH / 2;
        const won = search.winner === j;
        if (strategy.id === GOOD) {
          ctx.fillStyle = INK.accentSoft;
          ctx.fillRect(0, y + 1, nameW, rowH - 2);
        }
        label(ctx, `${j + 1}`, 8, mid, INK.dim, 'left', font);
        label(ctx, strategy.name, 28, mid, strategy.real ? INK.text : INK.dim, 'left', font);
        ctx.fillStyle = INK.grid;
        ctx.fillRect(barX, mid - 6, barW, 9);
        const steps = search.steps[j];
        const len = Math.min(1, Math.log2(steps + 1) / scale) * barW;
        ctx.fillStyle = won ? INK.yes : strategy.real ? INK.accent : FILLER;
        ctx.fillRect(barX, mid - 6, len, 9);
        // Candidates this program printed, every one of them checked.
        const printed = Math.min(1, Math.log2(search.outputs[j] + 1) / scale) * barW;
        ctx.fillStyle = INK.verifier;
        ctx.fillRect(barX, mid + 4, printed, 2.5);
        label(ctx, won ? `${count(steps)} ✓` : count(steps), width - 6, mid, won ? INK.yes : INK.text, 'right', font);
      }
    },
    [search, search.total, search.winner, bound],
  );

  const costRef = useCanvas(
    (ctx, width, height) => {
      const yMax = Math.ceil(Math.log10(universalBound(LANES, solo ?? 1000, LANES))) + 0.3;
      const plot = makePlot(width, height, [0.5, LANES + 0.5], [0, yMax], { left: 50, right: 14, top: 14, bottom: 40 });
      drawAxes(
        ctx,
        plot,
        Array.from({ length: LANES }, (_, i) => i + 1).filter((i) => width > 480 || i % 2 === 1),
        Array.from({ length: Math.floor(yMax) + 1 }, (_, i) => i),
        { xLabel: 'place of the backtracking solver in the list, i', yLabel: 'total steps', fmtY: (v) => (v === 0 ? '1' : v === 1 ? '10' : `10^${v}`) },
      );
      if (solo !== null) {
        const guarantee: [number, number][] = [];
        for (let i = 1; i <= LANES; i++) guarantee.push([i, Math.log10(2 ** i * solo)]);
        drawCurve(ctx, plot, guarantee, INK.hard, 2);
        drawCurve(ctx, plot, [[0.5, Math.log10(solo)], [LANES + 0.5, Math.log10(solo)]], INK.easy, 2, [5, 4]);
        label(ctx, `alone: T = ${count(solo)} steps`, plot.left + plot.width - 6, plot.y(Math.log10(solo)) - 10, INK.easy, 'right');
        label(ctx, 'guarantee: 2^i · T', plot.left + 8, plot.top + 12, INK.hard);
      }
      for (const [place, total] of Object.entries(results)) {
        const here = Number(place) === position;
        disc(ctx, plot.x(Number(place)), plot.y(Math.log10(Math.max(1, total))), here ? 5.5 : 4, here ? INK.witness : INK.yes);
      }
    },
    [results, solo, position],
  );

  // ---- Part 2: polynomial against exponential ------------------------------
  const [k, setK] = useState(100);
  const [logC, setLogC] = useState(0);
  const [expId, setExpId] = useState<ExponentialId>('two');
  const exponential = EXPONENTIALS.find((e) => e.id === expId) ?? EXPONENTIALS[1];
  const c = 10 ** logC;
  const star = crossover(c, k, exponential.base);
  const opsAtStar = star === null ? null : log10Polynomial(c, k, star);
  const secondsAtStar = opsAtStar === null ? null : log10Seconds(opsAtStar);
  const agesAtStar = secondsAtStar === null ? null : log10AgesOfUniverse(secondsAtStar);
  const polyReach = largestPolynomialInput(c, k, AGE_OF_UNIVERSE_SECONDS);
  const expReach = largestExponentialInput(exponential.base, AGE_OF_UNIVERSE_SECONDS);

  const galacticRef = useCanvas(
    (ctx, width, height) => {
      const xMax = Math.max(3, Math.ceil(Math.log10(Math.max(star ?? 10, expReach)) + 0.7));
      const yMax = Math.max(32, (opsAtStar ?? 20) * 1.35);
      const plot = makePlot(width, height, [0, xMax], [0, yMax], { left: 58, right: 14, top: 14, bottom: 40 });
      const yStep = yMax > 600 ? 200 : yMax > 250 ? 100 : yMax > 120 ? 50 : yMax > 60 ? 20 : 10;
      const yTicks: number[] = [];
      for (let v = 0; v <= yMax; v += yStep) yTicks.push(v);
      if (star !== null) {
        ctx.fillStyle = INK.hardSoft;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(plot.left, plot.top, plot.x(Math.log10(star)) - plot.left, plot.height);
        ctx.globalAlpha = 1;
      }
      drawAxes(ctx, plot, Array.from({ length: xMax + 1 }, (_, i) => i), yTicks, {
        xLabel: 'input size n (log scale)',
        yLabel: 'operations (log scale)',
        fmtX: (v) => (v === 0 ? '1' : v === 1 ? '10' : `10^${v}`),
        fmtY: (v) => (v === 0 ? '1' : `10^${v}`),
      });
      for (const mark of LANDMARKS) {
        if (mark.log10Ops > yMax) continue;
        drawCurve(ctx, plot, [[0, mark.log10Ops], [xMax, mark.log10Ops]], INK.open, 1, [3, 4]);
        label(ctx, mark.name, plot.left + plot.width - 6, plot.y(mark.log10Ops) - 8, INK.dim, 'right');
      }
      const poly: [number, number][] = [];
      const expo: [number, number][] = [];
      for (let i = 0; i <= 240; i++) {
        const lx = (xMax * i) / 240;
        const n = 10 ** lx;
        poly.push([lx, log10Polynomial(c, k, n)]);
        const e = log10Exponential(exponential.base, n);
        if (e <= yMax * 1.5) expo.push([lx, e]);
      }
      drawCurve(ctx, plot, expo, INK.hard, 2.5);
      drawCurve(ctx, plot, poly, INK.easy, 2.5);
      if (star !== null && opsAtStar !== null) {
        const px = plot.x(Math.log10(star));
        const py = plot.y(opsAtStar);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        ctx.restore();
        disc(ctx, px, py, 5, INK.accent);
        label(ctx, `n* ≈ ${count(star)}`, px - 8, plot.top + plot.height - 14, INK.accent, 'right');
        if (px - plot.left > 150) label(ctx, 'exponential is faster here', plot.left + 8, plot.top + 14, INK.hard);
      }
    },
    [c, k, exponential.base, star, opsAtStar, expReach],
  );

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={lanesRef}
          className="block w-full"
          style={{ height: 348 }}
          role="img"
          aria-label={`Universal search over ${LANES} programs with the backtracking solver in place ${position}. ${count(search.total)} steps given so far. ${
            winner ? `${winner.name} printed an assignment that passed the check.` : 'No answer has passed the check yet.'
          }`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Place of the backtracking solver in the list, i"
          value={position}
          min={1}
          max={LANES}
          onValueChange={(v) => {
            setSweeping(false);
            restart(v);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} disabled={winner !== null} primary>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              if (!advanceUniversalSearch(search, 1)) setResults((r) => ({ ...r, [position]: search.total }));
              setTick((t) => t + 1);
            }}
            disabled={winner !== null}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSweeping(false);
              restart(position);
            }}
          >
            Reset
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSweeping(true);
              restart(1);
            }}
          >
            Try every place in turn
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSweeping(false);
              setResults({});
              setSeed((s) => s + 1);
              setRun((r) => r + 1);
              setRunning(true);
            }}
          >
            New formula
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(search.total)} label="steps given to all programs together" tone="rose" />
          <DemoStat value={winnerSolo !== null ? count(winnerSolo) : '…'} label="steps the winner needed for itself, T" tone="cyan" />
          <DemoStat
            value={winnerSolo ? `${count(search.total / winnerSolo)}×` : '…'}
            label={winner ? `slowdown; the guarantee for place ${search.winner + 1} is ${count(2 ** (search.winner + 1))}×` : 'slowdown from running everything at once'}
          />
          <DemoStat value={count(search.checks)} label="printed answers the verifier checked" tone="teal" />
        </div>
      </DemoControls>

      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={costRef}
          className="block w-full"
          style={{ height: 220 }}
          role="img"
          aria-label="Total steps of universal search against the place of the backtracking solver in the list, on a log scale, with the guarantee 2 to the i times T."
        />
      </div>
      <DemoControls>
        <DemoCallout tone={winner ? 'emerald' : 'indigo'}>
          {winner ? (
            <>
              <strong>{winner.name}</strong>, in place {search.winner + 1}, printed an assignment that satisfies all{' '}
              {CLAUSES} clauses. It used {count(winnerSolo ?? 0)} steps of its own; the search as a whole used{' '}
              {count(search.total)}, because every program ahead of it in the list was given more.{' '}
              {winner.id === GOOD
                ? 'Move the solver one place later and the bill doubles.'
                : 'Another program got there before the backtracking solver did, which the procedure neither knows nor cares about.'}{' '}
              With a real enumeration of every program, a solver’s place is about 2 to the power of its length in bits:
              for a program a thousand bytes long the constant is 2<sup>8000</sup>. It does not grow with the formula,
              and it is far beyond anything that could ever be paid.
            </>
          ) : (
            <>
              No program is trusted. Each is run a little at a time, the program in place i getting a share 2<sup>−i</sup>{' '}
              of the steps, and anything a program prints is handed to the verifier. The first answer that passes
              ends the search.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The formula is a random 3-SAT instance with {VARIABLES} variables and {CLAUSES} clauses, built round a hidden
          solution so that it is satisfiable. A step is one variable set, one flip or one printed guess. Thick bars
          are steps given to each program on a log scale, so equal drops from lane to lane are equal halvings; indigo
          bars are the programs that genuinely search, grey ones only fill the list, and the thin teal line counts the
          answers each program printed, all of them checked. The lower chart collects the total for every place you
          have tried (emerald dots, amber for the current one) against the guarantee in rose. A dozen hand-picked
          strategies stand in for the list of all programs; the real list is infinite and almost all of it is rubbish.
        </DemoNote>
      </DemoControls>

      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={galacticRef}
          className="block w-full"
          style={{ height: 300 }}
          role="img"
          aria-label={`Operations against input size on log axes for a polynomial with exponent ${k} and an exponential with base ${exponential.base.toFixed(3)}. ${
            star === null ? 'The polynomial is smaller at every size.' : `They cross near n = ${count(star)}.`
          }`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Exponent of the polynomial, k" value={k} min={1} max={100} onValueChange={setK} tone="cyan" />
          <LabeledSlider
            label="Constant in front, c"
            value={logC}
            min={0}
            max={12}
            onValueChange={setLogC}
            displayValue={logC === 0 ? '1' : powerOfTen(logC)}
            tone="cyan"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Exponential algorithm:</span>
          <OptionGroup
            options={EXPONENTIALS.map((e) => ({ value: e.id, label: e.label, tone: 'rose' as const }))}
            value={expId}
            onValueChange={setExpId}
            aria-label="Exponential running time to compare against"
          />
          <span className="text-xs text-muted-foreground">{exponential.note}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={star === null ? 'none' : count(star)} label="crossover n*: beyond it the polynomial wins" />
          <DemoStat
            value={secondsAtStar === null ? '—' : formatDuration(secondsAtStar)}
            label="running time at the crossover, at 10⁹ operations a second"
            alarming={agesAtStar !== null && agesAtStar > 0}
          />
          <DemoStat value={polyReach === 0 ? 'none' : `n = ${big(Math.log10(polyReach))}`} label="largest input the polynomial algorithm finishes in the age of the universe" tone="cyan" />
          <DemoStat value={`n = ${count(expReach)}`} label="largest input the exponential algorithm finishes in that time" tone="rose" />
        </div>
        <DemoCallout tone={agesAtStar !== null && agesAtStar > 0 ? 'rose' : 'cyan'}>
          {star === null || opsAtStar === null || secondsAtStar === null || agesAtStar === null ? (
            <>
              With these settings the polynomial algorithm is the faster one at every input size. This is the picture
              people have in mind when they say that P = NP would change everything. Raise k.
            </>
          ) : agesAtStar > 0 ? (
            <>
              Below n ≈ {count(star)} the exponential algorithm is faster. At the crossover both need about{' '}
              {big(opsAtStar)} operations, which is {formatDuration(secondsAtStar)}: {big(agesAtStar)} times the age of
              the universe. The polynomial algorithm wins only on inputs that neither could ever finish. In the time
              since the Big Bang it would get through {polyReach === 0 ? 'no input at all' : `n = ${count(polyReach)}`},
              and the exponential one through n = {count(expReach)}.
            </>
          ) : (
            <>
              Below n ≈ {count(star)} the exponential algorithm is faster; beyond it the polynomial one wins, and at
              the crossover each takes {formatDuration(secondsAtStar)}. Here “polynomial” does mean practical. Raise
              k and watch the crossover leave the range of any computation that could be carried out.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Sky is the polynomial c·n<sup>k</sup>, rose the exponential; both axes are logarithmic, so the polynomial is a
          straight line of slope k. The rose band is where the exponential algorithm is the faster of the two. Times
          assume a billion operations a second and take the universe to be 13.8 billion years old. An algorithm that
          is polynomial on paper and useless at every feasible size is sometimes called galactic.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
