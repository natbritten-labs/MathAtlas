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
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  type Assignment,
  type Formula,
  clauseSatisfied,
  countSolutions,
  formatFormula,
  formatLiteral,
  literalValue,
  mulberry32,
  randomKCnf,
  satisfiedCount,
  subscript,
} from '@/lib/complexity/cnf';
import { INK, pointerPos, useCanvas } from '../shared/canvas';

/**
 * The Switchboard: flip variables, watch clauses light up. A hand-picked
 * 7-variable formula with exactly two satisfying settings out of 128, an
 * impossible one (all eight clauses on three variables), or a random 3-SAT
 * formula at clause density 4.3. A map of all 2ⁿ settings records where the
 * reader has been.
 */

type Preset = 'puzzle' | 'impossible' | 'random';

/**
 * Found by a seeded search over random 3-CNFs: 16 clauses on 7 variables,
 * exactly two solutions (x₁, x₄, x₇ true, x₂, x₅, x₆ false, x₃ free), and 43
 * near misses that satisfy 15 of the 16 clauses.
 */
const PUZZLE: Formula = {
  n: 7,
  clauses: [
    [-1, -2, -3],
    [1, 2, -4],
    [-1, -3, -6],
    [-2, 5, -6],
    [2, -5, -7],
    [3, -5, -7],
    [-1, 4, -7],
    [2, 4, 6],
    [-2, -5, 6],
    [-3, -6, 7],
    [1, -6, 7],
    [-2, 5, 6],
    [1, -6, -7],
    [4, -5, 7],
    [-1, -4, 7],
    [2, 5, -6],
  ],
};

/** Every sign pattern on three variables: each setting falsifies exactly one clause. */
const IMPOSSIBLE: Formula = {
  n: 3,
  clauses: Array.from({ length: 8 }, (_, mask) => [1, 2, 3].map((v) => ((mask >> (3 - v)) & 1 ? -v : v))),
};

const RANDOM_RATIO = 4.3;

function indexOf(a: Assignment, n: number): number {
  let i = 0;
  for (let v = 1; v <= n; v++) i = i * 2 + (a[v] ? 1 : 0);
  return i;
}

function gray(i: number): number {
  return i ^ (i >> 1);
}

/** Map layout: the first ⌊n/2⌋ variables choose the row, the rest the column, both in Gray-code order. */
function mapShape(n: number) {
  const rowBits = Math.floor(n / 2);
  const colBits = n - rowBits;
  return { rowBits, colBits, rows: 2 ** rowBits, cols: 2 ** colBits };
}

function cellOf(index: number, n: number): [number, number] {
  const { colBits, rows, cols } = mapShape(n);
  const hi = index >> colBits;
  const lo = index & (cols - 1);
  // inverse Gray code by search (tiny tables)
  let r = 0;
  while (r < rows && gray(r) !== hi) r++;
  let c = 0;
  while (c < cols && gray(c) !== lo) c++;
  return [r, c];
}

function indexAt(r: number, c: number, n: number): number {
  const { colBits } = mapShape(n);
  return (gray(r) << colBits) | gray(c);
}

function allFalse(n: number): Assignment {
  return new Array(n + 1).fill(false);
}

const MAP_HEIGHT = 200;

export function Switchboard() {
  const [preset, setPreset] = useState<Preset>('puzzle');
  const [randomN, setRandomN] = useState(7);
  const [seed, setSeed] = useState(1);
  const [reveal, setReveal] = useState(false);

  const formula = useMemo<Formula>(() => {
    if (preset === 'puzzle') return PUZZLE;
    if (preset === 'impossible') return IMPOSSIBLE;
    return randomKCnf(randomN, Math.round(RANDOM_RATIO * randomN), 3, mulberry32(seed * 7919 + randomN));
  }, [preset, randomN, seed]);
  const n = formula.n;
  const m = formula.clauses.length;

  const [assignment, setAssignment] = useState<Assignment>(() => allFalse(PUZZLE.n));
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0]));
  const [formulaKey, setFormulaKey] = useState(formula);

  // reset when the formula changes (state derived from props, no effect needed)
  if (formulaKey !== formula) {
    setFormulaKey(formula);
    setAssignment(allFalse(formula.n));
    setVisited(new Set([0]));
  }
  const a = assignment.length === n + 1 ? assignment : allFalse(n);

  // per-setting satisfied-clause counts, for the map and the reveal
  const scores = useMemo(() => {
    const out = new Int16Array(2 ** n);
    for (let i = 0; i < out.length; i++) {
      const x: Assignment = [false];
      for (let v = 1; v <= n; v++) x.push(((i >> (n - v)) & 1) === 1);
      out[i] = satisfiedCount(formula, x);
    }
    return out;
  }, [formula, n]);
  const solutionCount = useMemo(() => countSolutions(formula), [formula]);

  const sat = satisfiedCount(formula, a);
  const solved = sat === m;
  const current = indexOf(a, n);

  const goTo = (next: Assignment) => {
    setAssignment(next);
    const i = indexOf(next, n);
    setVisited((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
  };

  const flip = (v: number) => {
    const next = a.slice();
    next[v] = !next[v];
    goTo(next);
  };

  const jumpTo = (index: number) => {
    const next: Assignment = [false];
    for (let v = 1; v <= n; v++) next.push(((index >> (n - v)) & 1) === 1);
    goTo(next);
  };

  const shuffle = () => {
    const rng = mulberry32((Date.now() ^ (visited.size * 2654435761)) >>> 0);
    jumpTo(Math.floor(rng() * 2 ** n));
  };

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const { rows, cols } = mapShape(n);
      const pad = 8;
      const size = Math.max(3, Math.min((width - 2 * pad) / cols, (height - 2 * pad) / rows));
      const ox = (width - size * cols) / 2;
      const oy = (height - size * rows) / 2;
      const gap = size > 10 ? 2 : size > 5 ? 1 : 0.5;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const i = indexAt(r, c, n);
          const x = ox + c * size;
          const y = oy + r * size;
          const isSol = scores[i] === m;
          if (visited.has(i)) {
            if (isSol) ctx.fillStyle = INK.yes;
            else {
              // more violated clauses → stronger red
              const miss = (m - scores[i]) / Math.max(1, Math.min(m, 4));
              ctx.fillStyle = `rgba(251, 113, 133, ${0.25 + 0.6 * Math.min(1, miss)})`;
            }
          } else ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
          ctx.fillRect(x + gap / 2, y + gap / 2, size - gap, size - gap);
          if (reveal && isSol) {
            ctx.strokeStyle = INK.yes;
            ctx.lineWidth = Math.max(1, size / 8);
            ctx.strokeRect(x + gap / 2 + 0.5, y + gap / 2 + 0.5, size - gap - 1, size - gap - 1);
          }
        }
      const [cr, cc] = cellOf(current, n);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(ox + cc * size - 1, oy + cr * size - 1, size + 2, size + 2);
    },
    [n, m, scores, visited, reveal, current]
  );

  const onMapPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const [px, py] = pointerPos(e);
    const { rows, cols } = mapShape(n);
    const pad = 8;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const size = Math.max(3, Math.min((width - 2 * pad) / cols, (height - 2 * pad) / rows));
    const c = Math.floor((px - (width - size * cols) / 2) / size);
    const r = Math.floor((py - (height - size * rows) / 2) / size);
    if (r < 0 || c < 0 || r >= rows || c >= cols) return;
    const i = indexAt(r, c, n);
    if (i !== current) jumpTo(i);
  };

  const total = 2 ** n;
  const nearMisses = useMemo(() => scores.filter((s) => s === m - 1).length, [scores, m]);

  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: INK.background }}>
        {/* switches */}
        <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
          {Array.from({ length: n }, (_, k) => k + 1).map((v) => {
            const on = a[v];
            return (
              <button
                key={v}
                type="button"
                onClick={() => flip(v)}
                aria-pressed={on}
                aria-label={`x${v} is ${on ? 'true' : 'false'}; flip it`}
                className="flex w-14 flex-col items-center gap-1 rounded-lg border border-white/10 bg-white/5 py-2 transition hover:bg-white/10 sm:w-16"
              >
                <span className="font-mono text-sm text-slate-100">x{subscript(v)}</span>
                <span
                  className="relative block h-12 w-7 rounded-full transition-colors"
                  style={{ background: on ? INK.yesSoft : INK.noSoft, border: `1px solid ${on ? INK.yes : INK.no}` }}
                >
                  <span
                    className="absolute left-1/2 block h-5 w-5 -translate-x-1/2 rounded-full shadow transition-all duration-150"
                    style={{ top: on ? 3 : 25, background: on ? INK.yes : INK.no }}
                  />
                </span>
                <span className="text-[10px] font-semibold tracking-wide" style={{ color: on ? INK.yes : INK.no }}>
                  {on ? 'TRUE' : 'FALSE'}
                </span>
              </button>
            );
          })}
        </div>

        {/* clauses */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {formula.clauses.map((clause, ci) => {
            const ok = clauseSatisfied(clause, a);
            return (
              <div
                key={ci}
                className="flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 transition-all"
                style={{
                  border: `1px solid ${ok ? INK.yes : INK.no}`,
                  background: ok ? 'rgba(52, 211, 153, 0.08)' : 'rgba(251, 113, 133, 0.14)',
                  boxShadow: ok ? 'none' : `0 0 12px ${INK.noSoft}`,
                }}
              >
                {clause.map((lit, li) => {
                  const t = literalValue(lit, a);
                  return (
                    <React.Fragment key={li}>
                      {li > 0 && <span className="text-[10px] text-slate-500">∨</span>}
                      <button
                        type="button"
                        onClick={() => flip(Math.abs(lit))}
                        title={`Flip x${Math.abs(lit)}`}
                        className="rounded px-1 py-0.5 font-mono text-xs transition-colors sm:text-sm"
                        style={{
                          color: t ? '#04120c' : INK.dim,
                          background: t ? INK.yes : 'rgba(148, 163, 184, 0.12)',
                        }}
                      >
                        {formatLiteral(lit)}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* the map of all settings */}
        <div>
          <div className="mb-1 flex justify-between text-[11px]" style={{ color: INK.dim }}>
            <span>All {total.toLocaleString('en-US')} switch settings</span>
            <span>tap a square to jump there</span>
          </div>
          <canvas
            ref={mapRef}
            className="block w-full cursor-pointer touch-none rounded-md"
            style={{ height: MAP_HEIGHT }}
            aria-label={`Map of all ${total} assignments; visited ones are coloured`}
            onPointerDown={onMapPointer}
            onPointerMove={(e) => e.buttons && onMapPointer(e)}
          />
        </div>

        <p className="break-words font-mono text-[10px] leading-relaxed sm:text-[11px]" style={{ color: INK.dim }}>
          {formatFormula(formula)}
        </p>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Preset>
            aria-label="Formula"
            value={preset}
            onValueChange={setPreset}
            options={[
              { value: 'puzzle', label: 'The puzzle' },
              { value: 'impossible', label: 'Impossible' },
              { value: 'random', label: 'Random 3-SAT' },
            ]}
          />
          <ToggleButton pressed={reveal} onPressedChange={setReveal}>
            Reveal solutions
          </ToggleButton>
          <ActionButton onClick={shuffle}>Random setting</ActionButton>
          {preset === 'random' && <ActionButton onClick={() => setSeed((s) => s + 1)}>New formula</ActionButton>}
        </div>
        {preset === 'random' && (
          <LabeledSlider
            label="Variables n (clauses m = 4.3n)"
            value={randomN}
            min={5}
            max={10}
            onValueChange={setRandomN}
            displayValue={`n = ${randomN}, m = ${m}`}
          />
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${sat} / ${m}`} label="clauses satisfied" alarming={!solved} tone={solved ? 'emerald' : undefined} />
          <DemoStat value={`${visited.size} / ${total}`} label="different settings tried" />
          <DemoStat
            value={reveal ? `${solutionCount} / ${total}` : '?'}
            label={reveal ? 'settings that satisfy every clause' : 'turn on Reveal to count solutions'}
            tone={reveal && solutionCount > 0 ? 'emerald' : undefined}
            alarming={reveal && solutionCount === 0}
          />
        </div>
        <DemoCallout tone={solved ? 'emerald' : undefined}>
          {solved
            ? `Every clause is satisfied — you found a solution after trying ${visited.size} of the ${total} settings.`
            : preset === 'impossible' && visited.size === total
              ? 'You have tried all 8 settings and every one leaves exactly one clause red. This formula is unsatisfiable: no setting works.'
              : `${m - sat} clause${m - sat === 1 ? '' : 's'} still red. Flipping a switch to fix one clause can break another${
                  reveal
                    ? solutionCount === 0
                      ? ' — and here nothing will ever work.'
                      : ` — only ${solutionCount} of ${total} settings work, while ${nearMisses} fall short by a single clause.`
                    : '.'
                }`}
        </DemoCallout>
        <DemoNote>
          Click a switch or any literal to flip that variable. A literal lights green when it is true; a clause
          (an OR of three literals) is green when at least one of its literals is. In the map, each square is
          one setting: grey is unvisited, red is visited (darker means more clauses violated), green is a
          solution, and the fuchsia outline is where you are. Neighbouring squares differ in exactly one switch.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
