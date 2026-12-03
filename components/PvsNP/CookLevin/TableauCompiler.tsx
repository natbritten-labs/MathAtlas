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
import { GUESS_PAIR, runNondeterministic } from '@/lib/pnp/turing';
import {
  compileTableau,
  createSolver,
  decodePartial,
  decodeTableau,
  describeVariable,
  isValidComputation,
  tableauChoices,
  tableauFormulaSize,
  tableauVariable,
  type Cell,
  type ClauseGroup,
  type CompiledTableau,
  type SatSolver,
  type SolveStatus,
} from '@/lib/pnp/cook-levin';
import type { Clause } from '@/lib/complexity/cnf';
import { INK, drawAxes, drawCurve, disc, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { CELL_FONT, drawCell, showCell } from './shared';

/**
 * The compiler at the heart of the Cook–Levin theorem, run on a small
 * nondeterministic machine. The reader picks the input and the time bound,
 * looks at the four groups of clauses, then hands the formula to a SAT
 * solver and watches the satisfying assignment decode into the accepting
 * branch of the machine.
 */

const MACHINE = GUESS_PAIR;
const MAX_INPUT = 8;
const DEFAULT_INPUT = '010110';
const NO_INSTANCE = '011100';

const ROW_H = 26;
const TOP = 22;
const LEFT = 36;
const RIGHT = 8;
const CHART_MAX_N = 24;

const GROUP_INFO: Record<ClauseGroup, { label: string; blurb: string }> = {
  start: { label: 'Start', blurb: 'Row 0 is the machine’s start configuration on this input: one clause per cell, each a single variable.' },
  cell: { label: 'One thing per cell', blurb: 'Every cell holds at least one content, and no two at once.' },
  moves: {
    label: 'Legal moves',
    blurb: 'Each row follows from the one above. Every clause looks only at cells inside one 2 × 3 window.',
  },
  accept: { label: 'Accept', blurb: 'The accepting state appears somewhere in the tableau: one long clause.' },
};

function stateColour(state: string): string {
  if (state === MACHINE.accept) return INK.yes;
  if (state === MACHINE.reject) return INK.hard;
  return state === MACHINE.start ? INK.accent : INK.witness;
}

function grid(width: number, cols: number) {
  const cellW = Math.min(64, (width - LEFT - RIGHT) / cols);
  const x0 = LEFT + (width - LEFT - RIGHT - cellW * cols) / 2;
  return { cellW, x0 };
}

function formatClause(compiled: CompiledTableau, clause: Clause, limit = 5): string {
  const lit = (l: number) => {
    const { t, col, content } = describeVariable(compiled, Math.abs(l));
    return `${l < 0 ? '¬' : ''}x(${t}, ${compiled.lo + col}, ${showCell(content)})`;
  };
  const shown = clause.slice(0, limit).map(lit).join(' ∨ ');
  return clause.length > limit ? `(${shown} ∨ … ${clause.length - limit} more)` : `(${shown})`;
}

/** A few representative clauses from a group, each with what it says. */
function sampleClauses(compiled: CompiledTableau, group: ClauseGroup): Array<{ says: string; clause: Clause }> {
  const { from, to } = compiled.groups[group];
  const clauses = compiled.formula.clauses;
  if (group === 'start') {
    return clauses.slice(from, Math.min(to, from + 3)).map((clause, i) => ({
      says: `At time 0, cell ${compiled.lo + i} holds what the start configuration puts there.`,
      clause,
    }));
  }
  if (group === 'cell') {
    return [
      { says: 'The cell at time 0, position 0 holds at least one of the possible contents…', clause: clauses[from] },
      { says: '…and not these two at once (one such clause for every pair).', clause: clauses[from + 1] },
    ];
  }
  if (group === 'accept') return [{ says: 'At some time, some cell holds the head in the accepting state.', clause: clauses[from] }];
  const k = (content: Cell) => compiled.contents.indexOf(content);
  const first = (t: number, c: number, content: Cell) => {
    const want = -tableauVariable(compiled, t, c, k(content));
    const out: Clause[] = [];
    for (let i = from; i < to && out.length < 2; i++) if (clauses[i][0] === want) out.push(clauses[i]);
    return out;
  };
  const startSymbol = compiled.input[0] ?? '_';
  const nextSymbol = compiled.input[1] ?? '_';
  const head = first(0, 0, `${MACHINE.start}:${startSymbol}`);
  const out: Array<{ says: string; clause: Clause }> = [];
  if (head[0]) out.push({ says: 'A head follows its rule: where the head is now, the next row holds what the rule writes…', clause: head[0] });
  if (head[1]) {
    out.push({
      says: '…and the head turns up next door in one of the states the rule offers. Two states are on offer here: that is the guess.',
      clause: head[1],
    });
  }
  if (compiled.width > 1) {
    const stay = first(0, 1, nextSymbol)[0];
    if (stay) out.push({ says: 'A symbol with no head on it is still there one step later, with or without a head arriving.', clause: stay });
    const source = first(1, 1, `${MACHINE.start}:${nextSymbol}`)[0];
    if (source) out.push({ says: 'A head cannot appear from nowhere: it must have stepped in from a cell that held one.', clause: source });
  }
  return out;
}

interface Run {
  compiled: CompiledTableau;
  solver: SatSolver;
  status: SolveStatus;
  paused: boolean;
}

export function TableauCompiler() {
  const [bits, setBits] = useState(DEFAULT_INPUT);
  const [slack, setSlack] = useState(2);
  const [group, setGroup] = useState<ClauseGroup>('start');
  const [fast, setFast] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [sweep, setSweep] = useState(0);

  const n = bits.length;
  const time = Math.max(1, n + slack);
  const compiled = useMemo(() => compileTableau(MACHINE, bits, time), [bits, time]);
  const size = useMemo(() => tableauFormulaSize(MACHINE, n, time), [n, time]);
  const rows = time + 1;
  const cols = compiled.width;

  const active = run && run.compiled === compiled ? run : null;
  const running = active !== null && active.status === 'running' && !active.paused;
  const stats = active?.solver.stats() ?? { decisions: 0, propagations: 0, conflicts: 0 };

  useChunkedLoop(
    (budgetMs) => {
      if (!active) return false;
      const perFrame = Math.max(8, Math.ceil(compiled.formula.n / (fast ? 12 : 110)));
      const status = active.solver.run(perFrame, budgetMs);
      setRun((r) => (r && r.solver === active.solver ? { ...r, status } : r));
      return status === 'running';
    },
    running,
    { budgetMs: 8 },
  );

  useAnimationLoop((dt) => setSweep((s) => s + dt * 5), group === 'moves' && !active);

  /** What is known about each cell: from the solver once it starts, before that only the row Start pins down. */
  const cells = useMemo(() => {
    if (active) return decodePartial(compiled, (v) => active.solver.value(v) === 1);
    const grid: Array<Array<Cell | null>> = Array.from({ length: time + 1 }, () => new Array<Cell | null>(compiled.width).fill(null));
    for (const [v] of compiled.formula.clauses.slice(compiled.groups.start.from, compiled.groups.start.to)) {
      const { t, col, content } = describeVariable(compiled, v);
      grid[t][col] = content;
    }
    return grid;
  }, [compiled, active, time]);

  const outcome = useMemo(() => {
    if (!active || active.status !== 'sat') return null;
    const tab = decodeTableau(compiled, active.solver.model()!);
    const choices = tableauChoices(MACHINE, bits, tab);
    return { valid: isValidComputation(MACHINE, bits, tab), guessAt: choices ? choices.indexOf(1) : -1, choices };
  }, [active, compiled, bits]);
  const direct = useMemo(() => runNondeterministic(MACHINE, bits, time), [bits, time]);
  const eventually = useMemo(() => runNondeterministic(MACHINE, bits, MAX_INPUT + 4).accepted, [bits]);

  const canvasRef = useCanvas(
    (ctx, width) => {
      const { cellW, x0 } = grid(width, cols);
      const xOf = (c: number) => x0 + c * cellW;
      const yOf = (t: number) => TOP + t * ROW_H;
      ctx.font = `10px ${CELL_FONT}`;
      ctx.fillStyle = INK.dim;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      for (let c = 0; c < cols; c++) ctx.fillText(String(compiled.lo + c), xOf(c) + cellW / 2, TOP - 10);
      ctx.textAlign = 'right';
      for (let t = 0; t < rows; t++) ctx.fillText(`t=${t}`, x0 - 5, yOf(t) + ROW_H / 2);
      for (let t = 0; t < rows; t++) {
        for (let c = 0; c < cols; c++) drawCell(ctx, xOf(c), yOf(t), cellW, ROW_H, cells[t][c], stateColour);
      }

      // Where the selected group of clauses applies.
      ctx.save();
      if (group === 'start') {
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(xOf(0) + 1, yOf(0) + 1, cols * cellW - 2, ROW_H - 2);
      } else if (group === 'cell') {
        ctx.strokeStyle = INK.accent;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1;
        for (let t = 0; t < rows; t++) {
          for (let c = 0; c < cols; c++) ctx.strokeRect(xOf(c) + 2.5, yOf(t) + 2.5, cellW - 5, ROW_H - 5);
        }
      } else if (group === 'moves') {
        ctx.fillStyle = INK.accentSoft;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(xOf(0), yOf(0), cols * cellW, rows * ROW_H);
        ctx.globalAlpha = 1;
        // One window, sweeping over every position in turn.
        const position = Math.floor(sweep) % ((rows - 1) * cols);
        const t = Math.floor(position / cols);
        const c = position % cols;
        const from = Math.max(0, c - 1);
        const to = Math.min(cols - 1, c + 1);
        ctx.fillStyle = INK.easySoft;
        ctx.fillRect(xOf(from), yOf(t), (to - from + 1) * cellW, ROW_H);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(xOf(from) + 1, yOf(t) + 1, (to - from + 1) * cellW - 2, 2 * ROW_H - 2);
      } else {
        ctx.fillStyle = INK.yesSoft;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(xOf(0), yOf(0), cols * cellW, rows * ROW_H);
      }
      ctx.restore();

      if (active?.status === 'unsat') {
        label(ctx, 'unsatisfiable: no way to fill this grid', x0 + (cols * cellW) / 2, yOf(rows / 2), INK.hard, 'center');
      }
    },
    [cells, group, sweep, rows, cols, compiled, active?.status],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, CHART_MAX_N], [1.5, 7.5], { left: 44, right: 12, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 4, 8, 12, 16, 20, 24], [2, 3, 4, 5, 6, 7], {
        xLabel: 'input length n (time bound n + 2)',
        fmtY: (v) => `10^${v}`,
      });
      const ns = Array.from({ length: CHART_MAX_N + 1 }, (_, i) => i);
      const sizes = ns.map((i) => tableauFormulaSize(MACHINE, i, i + 2));
      drawCurve(ctx, plot, ns.map((i) => [i, i * Math.log10(2)]), INK.hard, 1.5, [5, 4]);
      drawCurve(ctx, plot, ns.map((i) => [i, Math.log10(sizes[i].variables)]), INK.easy, 2);
      drawCurve(ctx, plot, ns.map((i) => [i, Math.log10(sizes[i].total)]), INK.text, 2);
      label(ctx, 'clauses', plot.x(1), plot.y(Math.log10(sizes[1].total)) - 10, INK.text);
      label(ctx, 'variables', plot.x(1), plot.y(Math.log10(sizes[1].variables)) + 12, INK.easy);
      label(ctx, '2^n, for comparison', plot.x(CHART_MAX_N) - 4, plot.y(6.4), INK.hard, 'right');
      // This instance, and the largest the demo will build.
      ctx.strokeStyle = INK.open;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(MAX_INPUT), plot.top);
      ctx.lineTo(plot.x(MAX_INPUT), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, plot.x(n), plot.y(Math.log10(size.variables)), 4, INK.easy);
      disc(ctx, plot.x(n), plot.y(Math.log10(size.total)), 4, INK.text);
    },
    [n, size],
  );

  const edit = (next: string) => setBits(next.slice(0, MAX_INPUT));
  const samples = useMemo(() => sampleClauses(compiled, group), [compiled, group]);
  const perCell = Math.round(size.total / (rows * cols));

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: TOP + rows * ROW_H + 8 }}
          role="img"
          aria-label={`A tableau of ${rows} rows by ${cols} columns for the machine ${MACHINE.name} on input ${bits || 'empty'}. ${
            active?.status === 'sat'
              ? 'The solver has filled it in with an accepting run.'
              : active?.status === 'unsat'
                ? 'The formula is unsatisfiable.'
                : 'Not yet solved.'
          }`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Input symbols; tap one to flip it">
            <span className="mr-1 text-xs text-muted-foreground">Input</span>
            {[...bits].map((b, i) => (
              <button
                key={i}
                type="button"
                onClick={() => edit(bits.slice(0, i) + (b === '0' ? '1' : '0') + bits.slice(i + 1))}
                className="h-8 w-7 rounded-md border bg-background font-mono text-sm text-foreground hover:border-primary"
                aria-label={`Symbol ${i} is ${b}; flip it`}
              >
                {b}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => edit(bits + '0')} disabled={n >= MAX_INPUT}>
              Add 0
            </ActionButton>
            <ActionButton onClick={() => edit(bits + '1')} disabled={n >= MAX_INPUT}>
              Add 1
            </ActionButton>
            <ActionButton onClick={() => edit(bits.slice(0, -1))} disabled={n <= 1}>
              Remove last
            </ActionButton>
            <ActionButton onClick={() => edit(bits === NO_INSTANCE ? DEFAULT_INPUT : NO_INSTANCE)}>
              {bits === NO_INSTANCE ? 'A yes-instance' : 'A no-instance'}
            </ActionButton>
          </div>
        </div>

        <LabeledSlider
          label="Time bound T (rows of the tableau after row 0)"
          value={time}
          min={1}
          max={n + 3}
          onValueChange={(v) => setSlack(v - n)}
          displayValue={`T = ${time}`}
        />

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (active && active.status === 'running') setRun({ ...active, paused: !active.paused });
              else {
                const solver = createSolver(compiled.formula);
                setRun({ compiled, solver, status: solver.status(), paused: false });
              }
            }}
          >
            {active?.status === 'running' ? (active.paused ? 'Resume' : 'Pause') : active ? 'Solve again' : 'Solve'}
          </ActionButton>
          <ActionButton onClick={() => setRun(null)} disabled={!active}>
            Reset
          </ActionButton>
          <OptionGroup
            options={[
              { value: 0, label: 'Slow' },
              { value: 1, label: 'Fast' },
            ]}
            value={fast ? 1 : 0}
            onValueChange={(v) => setFast(v === 1)}
            aria-label="Solver speed"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={size.variables.toLocaleString('en-US')} label={`variables: ${rows} × ${cols} cells × ${size.contents} contents`} tone="cyan" />
          <DemoStat value={size.total.toLocaleString('en-US')} label="clauses" tone="cyan" />
          <DemoStat value={stats.decisions} label="solver decisions (guesses)" tone="rose" />
          <DemoStat value={stats.propagations.toLocaleString('en-US')} label="forced assignments" tone="rose" />
          <DemoStat value={stats.conflicts} label="dead ends backed out of" tone="rose" />
        </div>

        {active?.status === 'sat' && outcome && (
          <DemoCallout tone="emerald">
            Satisfiable. Read row by row, the true variables are a run of the machine
            {outcome.guessAt >= 0 ? (
              <>
                : it scans to cell {outcome.guessAt}, guesses there (amber), and three cells on finds another{' '}
                <code>{bits[outcome.guessAt]}</code>
              </>
            ) : null}
            . {outcome.valid ? 'Every 2 × 3 window of the decoded grid is legal, and' : 'The decoded grid fails the window check, and'}{' '}
            {outcome.choices ? 'replaying those choices on the real machine accepts.' : 'it does not replay on the real machine.'} The
            solver never ran the machine; it only satisfied clauses. Simulating every branch directly (
            {direct.explored} configurations) agrees.
          </DemoCallout>
        )}
        {active?.status === 'unsat' && (
          <DemoCallout tone="rose">
            Unsatisfiable: the solver tried every guess and each one broke a clause, so no branch of the machine
            accepts within {time} steps. Simulating every branch directly ({direct.explored} configurations) agrees.{' '}
            {eventually
              ? 'The input does have a matching pair, though: the time bound is too small to reach it. Raise T.'
              : 'This input has no two equal symbols three apart, so no time bound would help.'}
          </DemoCallout>
        )}
        {(!active || active.status === 'running') && (
          <DemoCallout>
            The machine accepts if some symbol equals the one three cells to its right, and it finds the place by
            guessing. The formula asks whether the grid above can be filled in so that all{' '}
            {size.total.toLocaleString('en-US')} clauses hold. Press Solve, then flip an input symbol and solve again.
          </DemoCallout>
        )}

        <div className="space-y-2">
          <OptionGroup
            options={(['start', 'cell', 'moves', 'accept'] as ClauseGroup[]).map((g) => ({
              value: g,
              label: `${GROUP_INFO[g].label} · ${size.clauses[g].toLocaleString('en-US')}`,
            }))}
            value={group}
            onValueChange={setGroup}
            aria-label="Clause group to show"
          />
          <p className="text-sm text-foreground">{GROUP_INFO[group].blurb}</p>
          <div className="space-y-2 overflow-x-auto rounded-lg border p-3" style={{ background: INK.background }}>
            {samples.map((s, i) => (
              <div key={i}>
                <div className="text-xs" style={{ color: INK.dim }}>
                  {s.says}
                </div>
                <pre className="whitespace-pre font-mono text-xs" style={{ color: INK.text }}>
                  {formatClause(compiled, s.clause)}
                </pre>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            Size of the formula as the input grows (logarithmic scale). The dots are this instance; the dashed line is
            the largest input this demo builds.
          </div>
          <div className="overflow-hidden rounded-lg" style={{ background: INK.background }}>
            <canvas
              ref={chartRef}
              className="block w-full"
              style={{ height: 210 }}
              role="img"
              aria-label="Chart of the number of variables and clauses against input length, compared with two to the n. The formula grows like n squared; two to the n overtakes both."
            />
          </div>
        </div>

        <DemoNote>
          The variable x(t, i, c) means “at time t, tape cell i holds c”, where c is a symbol or, written state▸symbol,
          the head in that state over that symbol; □ is a blank. The head is indigo while it scans, amber once it has
          guessed, emerald when it accepts. The formula has {size.contents} variables and about {perCell} clauses for
          each of the {rows} × {cols} cells, so it grows like the square of the time bound, with a constant that
          depends only on the machine. Inputs are capped at {MAX_INPUT} symbols (at most{' '}
          {tableauFormulaSize(MACHINE, MAX_INPUT, MAX_INPUT + 3).total.toLocaleString('en-US')} clauses); the solver is
          slowed down so that you can watch it, and finishes in a few milliseconds otherwise. This machine never moves
          left, so the tableau starts at cell 0; a general machine needs columns on both sides.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
