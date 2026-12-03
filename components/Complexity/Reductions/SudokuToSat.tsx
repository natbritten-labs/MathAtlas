'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import type { Assignment, Formula } from '@/lib/complexity/cnf';
import {
  type ShidokuClauseKind,
  type ShidokuGrid,
  SHIDOKU_KIND_LABEL,
  clueClashes,
  decodeShidoku,
  encodeShidoku,
  formatShidokuClause,
  nextSolution,
} from '@/lib/complexity/reductions';
import { cn } from '@/lib/utils';

/**
 * Shidoku (4×4 Sudoku) → SAT. 64 variables x(r, c, d) and a few hundred short
 * clauses; the clue cells add unit clauses. The DPLL solver from the previous
 * lesson finds a solution, and blocking clauses let it count them.
 */

const LIMIT = 50;
const KINDS: ShidokuClauseKind[] = ['cell-some', 'cell-one', 'row', 'column', 'box', 'clue'];
const KIND_COLOUR: Record<ShidokuClauseKind, string> = {
  'cell-some': 'bg-emerald-400',
  'cell-one': 'bg-rose-400',
  row: 'bg-sky-400',
  column: 'bg-indigo-400',
  box: 'bg-amber-400',
  clue: 'bg-fuchsia-400',
};

const empty = (): ShidokuGrid => Array.from({ length: 4 }, () => [0, 0, 0, 0]);
const PRESETS: Record<string, { label: string; grid: ShidokuGrid }> = {
  unique: {
    label: 'Four clues, one solution',
    grid: [
      [1, 0, 0, 0],
      [0, 0, 0, 2],
      [0, 3, 0, 0],
      [0, 0, 4, 0],
    ],
  },
  two: {
    label: 'Two solutions',
    grid: [
      [0, 0, 0, 4],
      [0, 0, 1, 0],
      [0, 3, 0, 0],
      [2, 0, 0, 0],
    ],
  },
  empty: { label: 'Empty grid', grid: empty() },
  stuck: {
    label: 'Hidden contradiction',
    grid: [
      [0, 2, 0, 1],
      [3, 0, 0, 0],
      [0, 0, 0, 0],
      [4, 0, 0, 0],
    ],
  },
};

type Phase =
  | { kind: 'idle' }
  | { kind: 'running'; found: number; nodes: number }
  | { kind: 'done'; solutions: Assignment[]; nodes: number; complete: boolean };

export function SudokuToSat() {
  const [presetKey, setPresetKey] = useState('unique');
  const [grid, setGrid] = useState<ShidokuGrid>(() => PRESETS.unique.grid.map((r) => r.slice()));
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [shown, setShown] = useState(0);
  const [view, setView] = useState<ShidokuClauseKind>('clue');
  const [flash, setFlash] = useState(0);
  /** Replaced whenever the puzzle changes; a search stops as soon as its token is cancelled. */
  const tokenRef = useRef({ cancelled: false });

  const encoding = useMemo(() => encodeShidoku(grid), [grid]);
  const counts = useMemo(() => {
    const c = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<ShidokuClauseKind, number>;
    for (const k of encoding.kinds) c[k]++;
    return c;
  }, [encoding]);
  const clashes = useMemo(() => clueClashes(grid), [grid]);
  const clashCells = new Set(clashes.flat().map(([r, c]) => `${r},${c}`));
  const maxCount = Math.max(...KINDS.map((k) => counts[k]));

  // cancel any running search when the puzzle changes or on unmount
  useEffect(() => {
    const token = { cancelled: false };
    tokenRef.current = token;
    setPhase({ kind: 'idle' });
    setShown(0);
    return () => {
      token.cancelled = true;
    };
  }, [grid]);

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(0), 1400);
    return () => clearTimeout(id);
  }, [flash]);

  const cycle = (r: number, c: number) => {
    setGrid((g) => g.map((row, i) => row.map((d, j) => (i === r && j === c ? (d + 1) % 5 : d))));
    setPresetKey('custom');
  };

  const solve = () => {
    const token = tokenRef.current;
    const work: Formula = { n: 64, clauses: encoding.formula.clauses.slice() };
    const solutions: Assignment[] = [];
    let nodes = 0;
    setShown(0);
    setPhase({ kind: 'running', found: 0, nodes: 0 });
    const slice = () => {
      if (token.cancelled) return;
      const start = performance.now();
      // one DPLL call at a time; a call takes a few milliseconds here
      while (performance.now() - start < 10) {
        const step = nextSolution(work, true);
        nodes += step.nodes;
        if (!step.solution || !step.blocking || solutions.length >= LIMIT) {
          const complete = !step.solution;
          setPhase({ kind: 'done', solutions, nodes, complete });
          if (solutions.length === 0) setFlash(Date.now());
          return;
        }
        solutions.push(step.solution);
        work.clauses.push(step.blocking);
      }
      setPhase({ kind: 'running', found: solutions.length, nodes });
      setTimeout(slice, 0);
    };
    setTimeout(slice, 0);
  };

  const solvedGrid = phase.kind === 'done' && phase.solutions.length > 0 ? decodeShidoku(phase.solutions[shown]) : null;
  const unsat = phase.kind === 'done' && phase.solutions.length === 0;

  const clauseList = useMemo(() => {
    const out: string[] = [];
    encoding.formula.clauses.forEach((c, i) => {
      if (encoding.kinds[i] === view) out.push(formatShidokuClause(c));
    });
    return out;
  }, [encoding, view]);

  let countText = '—';
  if (phase.kind === 'running') countText = `${phase.found}…`;
  if (phase.kind === 'done') countText = phase.complete ? String(phase.solutions.length) : `${LIMIT}+`;

  return (
    <DemoFrame>
      <div className="grid gap-6 p-4 md:grid-cols-[auto_1fr]" style={{ background: '#0a0a1a' }}>
        {/* the grid */}
        <div className="mx-auto">
          <div
            className={cn(
              'grid grid-cols-4 overflow-hidden rounded-lg border-2 transition-colors duration-500',
              unsat && flash ? 'border-rose-400 bg-rose-500/25' : 'border-slate-400/60 bg-slate-900/40'
            )}
            style={{ width: 232, height: 232 }}
          >
            {grid.map((row, r) =>
              row.map((d, c) => {
                const clue = d > 0;
                const solved = solvedGrid?.[r][c] ?? 0;
                const clash = clashCells.has(`${r},${c}`);
                return (
                  <button
                    type="button"
                    key={`${r}-${c}`}
                    onClick={() => cycle(r, c)}
                    aria-label={`Row ${r + 1}, column ${c + 1}: ${clue ? `clue ${d}` : 'blank'}. Click to change the clue.`}
                    className={cn(
                      'flex items-center justify-center font-mono text-2xl transition-colors hover:bg-fuchsia-400/10',
                      c === 1 && 'border-r-2 border-r-slate-400/60',
                      c !== 1 && c !== 3 && 'border-r border-r-slate-600/50',
                      r === 1 && 'border-b-2 border-b-slate-400/60',
                      r !== 1 && r !== 3 && 'border-b border-b-slate-600/50',
                      clash && 'bg-rose-500/30'
                    )}
                  >
                    {clue ? (
                      <span className={clash ? 'text-rose-300' : 'font-bold text-slate-100'}>{d}</span>
                    ) : solved ? (
                      <span
                        key={`${shown}-${phase.kind}`}
                        className="animate-in fade-in text-fuchsia-300 duration-700 fill-mode-both"
                        style={{ animationDelay: `${(r * 4 + c) * 45}ms` }}
                      >
                        {solved}
                      </span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-400">Click a cell to cycle its clue: blank, 1, 2, 3, 4</p>
        </div>

        {/* the formula */}
        <div className="min-w-0 space-y-3">
          <div className="text-xs text-slate-300">
            <span className="font-mono text-fuchsia-300">64</span> variables x(r,c,d) = “row r, column c holds d” ·{' '}
            <span className="font-mono text-fuchsia-300">{encoding.formula.clauses.length}</span> clauses
          </div>
          <div className="space-y-1">
            {KINDS.map((k) => (
              <button
                type="button"
                key={k}
                onClick={() => setView(k)}
                className={cn(
                  'flex w-full items-center gap-2 rounded px-1 py-0.5 text-left text-xs transition-colors',
                  view === k ? 'bg-white/10 text-slate-100' : 'text-slate-400 hover:bg-white/5'
                )}
              >
                <span className="w-40 shrink-0 truncate sm:w-48">{SHIDOKU_KIND_LABEL[k]}</span>
                <span className="relative h-3 flex-1 rounded bg-white/5">
                  <span
                    className={cn('absolute inset-y-0 left-0 rounded transition-all duration-500', KIND_COLOUR[k])}
                    style={{ width: `${maxCount ? (counts[k] / maxCount) * 100 : 0}%`, opacity: 0.8 }}
                  />
                </span>
                <span className="w-8 text-right font-mono tabular-nums">{counts[k]}</span>
              </button>
            ))}
          </div>
          <div className="h-40 overflow-y-auto rounded border border-white/10 bg-black/30 p-2 font-mono text-[11px] leading-5 text-slate-300">
            {clauseList.length === 0 ? (
              <span className="text-slate-500">No clues yet — click a cell to add one.</span>
            ) : (
              clauseList.map((c, i) => (
                <div key={i}>
                  <span className={cn('mr-2 inline-block h-2 w-2 rounded-full', KIND_COLOUR[view])} />
                  {c}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={solve} disabled={phase.kind === 'running'}>
            Solve with SAT
          </ActionButton>
          {phase.kind === 'done' && phase.solutions.length > 1 && (
            <ActionButton onClick={() => setShown((s) => (s + 1) % phase.solutions.length)}>
              Next solution ({shown + 1} of {phase.complete ? phase.solutions.length : `${LIMIT}+`})
            </ActionButton>
          )}
          <ActionButton
            onClick={() => {
              setGrid(empty());
              setPresetKey('custom');
            }}
          >
            Clear
          </ActionButton>
        </div>
        <OptionGroup
          aria-label="Puzzle"
          value={presetKey}
          onValueChange={(k) => {
            setPresetKey(k);
            setGrid(PRESETS[k].grid.map((r) => r.slice()));
          }}
          options={Object.entries(PRESETS).map(([value, p]) => ({ value, label: p.label }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={encoding.formula.clauses.length} label="clauses" />
          <DemoStat value={counts.clue} label="clue (unit) clauses" />
          <DemoStat value={countText} label={`solutions (counting stops at ${LIMIT})`} alarming={unsat} />
          <DemoStat
            value={phase.kind === 'idle' ? '—' : phase.nodes.toLocaleString('en-US')}
            label="DPLL branching nodes, all calls"
          />
        </div>
        <DemoCallout tone={unsat ? 'rose' : phase.kind === 'done' ? 'emerald' : undefined}>
          {phase.kind === 'idle' &&
            (clashes.length > 0
              ? 'Two clues clash directly — the solver will find the formula unsatisfiable.'
              : 'Press “Solve with SAT”. The solver knows nothing about Sudoku: it sees only clauses over 64 switches.')}
          {phase.kind === 'running' && `Searching… ${phase.found} solution${phase.found === 1 ? '' : 's'} so far.`}
          {phase.kind === 'done' &&
            (unsat ? (
              <>
                Unsatisfiable: no setting of the 64 switches satisfies every clause, so no way to fill the grid exists
                {clashes.length === 0 && ', even though no two clues share a row, column or box with the same digit'}.
              </>
            ) : phase.complete && phase.solutions.length === 1 ? (
              <>The formula has exactly one satisfying assignment, decoded above: the puzzle has a unique solution.</>
            ) : phase.complete ? (
              <>
                {phase.solutions.length} satisfying assignments, so {phase.solutions.length} ways to finish the grid. Step
                through them with “Next solution”.
              </>
            ) : (
              <>
                At least {LIMIT} solutions; the counter stopped there. (The empty grid has 288 — every possible
                completed Shidoku.)
              </>
            ))}
        </DemoCallout>
        <DemoNote>
          Click a bar to list that family of clauses. “Each cell holds a digit” clauses have four positive literals;
          every other rule is a pair of negated literals saying “not both”. To count solutions, each one found is
          forbidden by a new clause — the negation of its 16 true variables — and the solver is run again.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
