'use client';

import React, { useMemo, useRef, useState } from 'react';
import { MathText } from '@/components/shared/MathText';
import { mulberry32, subscript } from '@/lib/complexity/cnf';
import { QUERY_STRATEGIES, buildOracle } from '@/lib/pnp/barriers';
import {
  COMPARISON_NODE_CAP,
  COMPARISON_SIZES,
  XOR_MAX_VARIABLES,
  bigTwoSat,
  compareWidths,
  median,
  randomXorSystem,
  solveXorSat,
  twoSatOperationBound,
  xorOperationBound,
  type Comparison,
  type Exhibit,
} from '@/lib/pnp/state-of-play';
import { INK, useChunkedLoop } from '../shared/canvas';
import { PANEL_STYLE, grouped, powerOfTwo } from './shared';

/**
 * Live counter-examples for the proof-claim inspector. Each one is computed
 * in the page: an oracle built to defeat a list of algorithms, 2-SAT and
 * XOR-SAT solved in polynomial time beside 3-SAT, and a search that visits
 * far fewer than 2ⁿ assignments.
 */

const RUNS_PER_SIZE = 5;
const BIG_TWO_SAT = 20000;

interface Sweep {
  seed: number;
  next: number;
  runs: Comparison[];
  big: ReturnType<typeof bigTwoSat> | null;
}

function WidthComparison({ seed, emphasis }: { seed: number; emphasis: 'two-sat' | 'search' }) {
  const total = COMPARISON_SIZES.length * RUNS_PER_SIZE;
  const sweep = useRef<Sweep | null>(null);
  const [runs, setRuns] = useState<Comparison[]>([]);
  const [big, setBig] = useState<Sweep['big']>(null);
  const [running, setRunning] = useState(true);
  // The parent remounts this component (key = seed) for a new set of formulas.
  if (sweep.current === null) sweep.current = { seed, next: 0, runs: [], big: null };

  useChunkedLoop(
    () => {
      const state = sweep.current;
      if (!state) return false;
      if (state.next < total) {
        // One pair of formulas per slice: the slowest takes a few milliseconds.
        const n = COMPARISON_SIZES[Math.floor(state.next / RUNS_PER_SIZE)];
        state.runs.push(compareWidths(n, state.seed * 100 + (state.next % RUNS_PER_SIZE)));
        state.next++;
        setRuns([...state.runs]);
        return true;
      }
      state.big = bigTwoSat(BIG_TWO_SAT, state.seed);
      setBig(state.big);
      return false;
    },
    running,
    { onDone: () => setRunning(false) },
  );

  const rows = COMPARISON_SIZES.map((n) => {
    const here = runs.filter((r) => r.n === n);
    return {
      n,
      done: here.length === RUNS_PER_SIZE,
      twoOps: median(here.map((r) => r.twoSatOperations)),
      twoBound: twoSatOperationBound(n, n),
      decisions: median(here.map((r) => r.threeSatDecisions)),
      worst: here.reduce((m, r) => Math.max(m, r.threeSatDecisions), 0),
      cutOff: here.some((r) => r.threeSatCutOff),
    };
  });
  const cell = 'px-2 py-1 text-right font-mono tabular-nums';

  return (
    <div className="space-y-2">
      <div className="text-[11px]" style={{ color: INK.dim }} aria-live="polite">
        {running ? `Solving formulas: ${runs.length} of ${total} pairs…` : `${total} pairs of random formulas solved in this page, ${RUNS_PER_SIZE} at each size.`}
      </div>
      <div className="overflow-x-auto rounded-lg border border-white/10" style={PANEL_STYLE}>
        <table className="w-full min-w-[520px] text-[11px]">
          <thead>
            <tr style={{ color: INK.dim }}>
              <th className="px-2 py-1 text-left font-medium">variables n</th>
              {rows.map((r) => (
                <th key={r.n} className={cell}>
                  {r.n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr style={{ color: INK.easy }}>
              <td className="px-2 py-1">2-SAT, operations used</td>
              {rows.map((r) => (
                <td key={r.n} className={cell}>
                  {r.done ? grouped(r.twoOps) : '…'}
                </td>
              ))}
            </tr>
            <tr style={{ color: INK.easy, opacity: 0.7 }}>
              <td className="px-2 py-1">2-SAT, proved ceiling 7n</td>
              {rows.map((r) => (
                <td key={r.n} className={cell}>
                  {grouped(r.twoBound)}
                </td>
              ))}
            </tr>
            <tr style={{ color: INK.hard }}>
              <td className="px-2 py-1">3-SAT, branching decisions (median)</td>
              {rows.map((r) => (
                <td key={r.n} className={cell}>
                  {r.done ? grouped(r.decisions) : '…'}
                </td>
              ))}
            </tr>
            <tr style={{ color: INK.hard, opacity: 0.85 }}>
              <td className="px-2 py-1">3-SAT, slowest of {RUNS_PER_SIZE}</td>
              {rows.map((r) => (
                <td key={r.n} className={cell}>
                  {r.done ? `${grouped(r.worst)}${r.cutOff ? '+' : ''}` : '…'}
                </td>
              ))}
            </tr>
            <tr style={{ color: INK.open }}>
              <td className="px-2 py-1">assignments, 2ⁿ (rounded)</td>
              {rows.map((r) => (
                <td key={r.n} className={cell}>
                  <MathText>{r.n <= 30 ? powerOfTwo(r.n) : `10^${Math.round(r.n * Math.log10(2))}`}</MathText>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {emphasis === 'two-sat' ? (
        <p className="text-xs leading-5">
          <span style={{ color: INK.easy }}>
            2-SAT with {grouped(BIG_TWO_SAT)} variables and as many clauses: {big ? `${big.satisfiable ? 'satisfied' : 'shown unsatisfiable'} in ${grouped(big.operations)} operations` : 'solving…'}
          </span>
          , under its ceiling of {grouped(twoSatOperationBound(BIG_TWO_SAT, BIG_TWO_SAT))}. That ceiling is a theorem about every 2-SAT formula. An argument that “satisfiability
          needs exhaustive search” without using the width of the clauses would contradict it.
        </p>
      ) : (
        <p className="text-xs leading-5">
          Even this simple solver makes{' '}
          <span style={{ color: INK.hard }}>{rows[rows.length - 1].done ? grouped(rows[rows.length - 1].decisions) : '…'} branching decisions</span> at n ={' '}
          {COMPARISON_SIZES[COMPARISON_SIZES.length - 1]}, not <MathText>{powerOfTwo(COMPARISON_SIZES[COMPARISON_SIZES.length - 1])}</MathText>. “It must
          try every assignment” is false of the algorithms we already have; a lower bound has to hold for the ones we do not have yet.
        </p>
      )}
      <p className="text-[11px] leading-4" style={{ color: INK.dim }}>
        Random formulas at the clause ratios where each problem is hardest for known methods (n clauses for 2-SAT, about 4.26n for 3-SAT). The two
        rows count different things, operations and branching decisions, each of which costs at least a pass over the clauses. Sizes are capped at
        n = {COMPARISON_SIZES[COMPARISON_SIZES.length - 1]} and DPLL at {grouped(COMPARISON_NODE_CAP)} decisions so that nothing stalls the page. Six small
        sizes show nothing about growth for large n: that 3-SAT needs more than polynomial time is the open question itself.
      </p>
    </div>
  );
}

function OracleExhibit() {
  const staged = useMemo(() => buildOracle(QUERY_STRATEGIES), []);
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-lg border border-white/10" style={PANEL_STYLE}>
        <table className="w-full min-w-[480px] text-[11px]">
          <thead>
            <tr style={{ color: INK.dim }}>
              <th className="px-2 py-1 text-left font-medium">algorithm</th>
              <th className="px-2 py-1 text-right font-medium">length n</th>
              <th className="px-2 py-1 text-right font-medium">questions</th>
              <th className="px-2 py-1 text-right font-medium">strings</th>
              <th className="px-2 py-1 text-left font-medium">it says</th>
              <th className="px-2 py-1 text-left font-medium">the truth</th>
            </tr>
          </thead>
          <tbody>
            {staged.stages.map((stage) => (
              <tr key={stage.strategy.id}>
                <td className="px-2 py-1">{stage.strategy.name}</td>
                <td className="px-2 py-1 text-right font-mono">{stage.n}</td>
                <td className="px-2 py-1 text-right font-mono" style={{ color: INK.easy }}>
                  {grouped(stage.queries.length)}
                </td>
                <td className="px-2 py-1 text-right font-mono" style={{ color: INK.hard }}>
                  {grouped(2 ** stage.n)}
                </td>
                <td className="px-2 py-1">{stage.verdict ? 'some string is in B' : 'none is in B'}</td>
                <td className="px-2 py-1" style={{ color: INK.hard }}>
                  {stage.truth ? 'one is: wrong' : 'none is: wrong'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs leading-5">
        An oracle B built just now, one stage per algorithm: wait for each to finish asking, then put a string where it did not look (or leave the
        length empty if it said yes). A machine that guesses checks one string and is always right. Relative to this B the guessing machine beats
        all {staged.stages.length} algorithms, and the full construction beats every polynomial-time one. Any proof that ignores the oracle would
        have to hold here too.
      </p>
      <p className="text-[11px] leading-4" style={{ color: INK.dim }}>
        A toy: five algorithms and lengths up to {Math.max(...staged.stages.map((s) => s.n))}. Baker, Gill and Solovay run the same stages against a list of
        all polynomial-time oracle machines, and build a second oracle relative to which P = NP.
      </p>
    </div>
  );
}

function XorExhibit({ seed }: { seed: number }) {
  const n = XOR_MAX_VARIABLES;
  const m = 28;
  const system = useMemo(() => randomXorSystem(n, m, 3, mulberry32(seed * 31 + 7)), [n, seed]);
  const result = useMemo(() => solveXorSat(system), [system]);
  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-white/10 p-2 font-mono text-[11px] leading-5" style={PANEL_STYLE}>
        {system.equations.slice(0, 5).map((eq, i) => (
          <div key={i}>
            {eq.variables.map((v) => `x${subscript(v)}`).join(' ⊕ ')} = {eq.rhs}
          </div>
        ))}
        <div style={{ color: INK.dim }}>… and {m - 5} more equations on {n} variables</div>
      </div>
      <p className="text-xs leading-5">
        Each equation fixes whether an odd or an even number of its three variables are true: three variables per constraint, exactly as in 3-SAT.{' '}
        <span style={{ color: INK.easy }}>
          Gaussian elimination {result.satisfiable ? 'found a solution' : 'proved there is none'} in {grouped(result.operations)} row operations
        </span>{' '}
        (ceiling {grouped(xorOperationBound(n, m))}), out of <span style={{ color: INK.hard }}>{grouped(2 ** n)} assignments</span>.
        {result.satisfiable && (
          <>
            {' '}
            It also counted them: <MathText>{`2^${n - result.rank}`}</MathText> solutions.
          </>
        )}
      </p>
      <p className="text-[11px] leading-4" style={{ color: INK.dim }}>
        XOR constraints have algebra that OR constraints lack: equations can be added together. A proof that 3-SAT is hard has to use a property
        3-SAT has and this problem does not. Capped at {n} variables, because the rows are stored as bit masks.
      </p>
    </div>
  );
}

export function ExhibitPanel({ exhibit, seed }: { exhibit: Exhibit; seed: number }) {
  switch (exhibit) {
    case 'oracle':
      return <OracleExhibit />;
    case 'two-sat':
      return <WidthComparison key={seed} seed={seed} emphasis="two-sat" />;
    case 'search':
      return <WidthComparison key={seed} seed={seed} emphasis="search" />;
    case 'xor-sat':
      return <XorExhibit seed={seed} />;
  }
}
