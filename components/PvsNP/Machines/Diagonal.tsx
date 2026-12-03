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
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  ENUMERATION,
  SIMULATION_OVERHEAD,
  binaryString,
  diagonalCost,
  diagonalMachine,
  diagonalRow,
  listed,
  outcomeTable,
  type BudgetedResult,
  type ListedMachine,
} from '@/lib/pnp/machines';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { count } from './shared';

/**
 * Cantor's diagonal argument run on machines. Row i is machine i, column j
 * is input j, each cell is what the machine has said when a step budget runs
 * out. The bottom row answers the opposite of every diagonal cell, so it is
 * the behaviour of no machine on the list — yet a clocked simulator computes
 * it with a little more time.
 */

const HEIGHT = 540;
const MAX_BUDGET = 80;
const MAX_APPENDED = 3;
const HEADER = 40;
const LABEL_W = 34;
const REJECT_FILL = 'rgba(148, 163, 184, 0.2)';

const ALL = ENUMERATION.map(listed);
const SIZES = [12, 16, 20].map((value) => ({ value, label: `${value} machines` }));
const PRIMES = ['', '′', '″', '‴'];

interface Geometry {
  cell: number;
  left: number;
  top: number;
  bottomTop: number;
}

function geometry(width: number, m: number): Geometry {
  const cell = Math.max(8, Math.min(24, (width - LABEL_W - 8) / m, (HEIGHT - HEADER - 34) / (m + 2.4)));
  const left = LABEL_W + Math.max(0, (width - LABEL_W - 8 - m * cell) / 2);
  return { cell, left, top: HEADER, bottomTop: HEADER + m * cell + cell * 1.2 };
}

function hatch(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 1, y + 1, s - 2, s - 2);
  ctx.clip();
  ctx.strokeStyle = INK.muted;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let d = -s; d < s; d += 5) {
    ctx.moveTo(x + d, y + s);
    ctx.lineTo(x + d + s, y);
  }
  ctx.stroke();
  ctx.restore();
}

function describe(r: BudgetedResult, budget: number): string {
  if (r.outcome === 'accept') return `accepts after ${r.steps} step${r.steps === 1 ? '' : 's'}`;
  if (r.outcome === 'reject') return `rejects after ${r.steps} step${r.steps === 1 ? '' : 's'}`;
  if (r.needs === null) return `is still running after ${budget} steps (we gave up watching after 20,000)`;
  return `is still running after ${budget} steps (it needs ${count(r.needs)})`;
}

export function Diagonal() {
  const [size, setSize] = useState(16);
  const [budget, setBudget] = useState(12);
  const [previousBudget, setPreviousBudget] = useState(4);
  const [appended, setAppended] = useState(0);
  const [shuffle, setShuffle] = useState(0);
  const [selected, setSelected] = useState<{ row: number; column: number } | null>(null);

  const base = useMemo(() => {
    const order = ALL.map((_, i) => i);
    if (shuffle > 0) {
      const rng = mulberry32(4242 + shuffle);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    }
    return order.slice(0, size).map((i) => ALL[i]);
  }, [size, shuffle]);

  const build = (b: number): ListedMachine[] => {
    const list = [...base];
    for (let r = 0; r < appended; r++) list.push(diagonalMachine(list, b, `D${PRIMES[r]}`));
    return list;
  };
  const list = useMemo(() => build(budget), [base, appended, budget]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = list.length;
  const table = useMemo(() => outcomeTable(list, m, budget), [list, m, budget]);
  const d = useMemo(() => diagonalRow(list, budget), [list, budget]);
  const before = useMemo(() => diagonalRow(build(previousBudget), previousBudget), [base, appended, previousBudget]); // eslint-disable-line react-hooks/exhaustive-deps
  const flipped = d.map((v, i) => v !== before[i]);
  const flips = flipped.filter(Boolean).length;
  // Over every input up to and including the one that would name this machine itself.
  const cost = diagonalCost(list, budget, m + 1);
  const stillRunning = table.filter((row, i) => row[i].outcome === 'running').length;
  const name = (i: number) => (list[i].diagonal ? list[i].name : `M_${i + 1}`);
  const bottomName = `D${PRIMES[appended]}`;

  const changeBudget = (next: number) => {
    if (next === budget) return;
    setPreviousBudget(budget);
    setBudget(next);
  };

  const canvasRef = useCanvas(
    (ctx, width) => {
      const g = geometry(width, m);
      const { cell, left, top } = g;
      const x = (j: number) => left + j * cell;
      const y = (i: number) => top + i * cell;

      // Column headers: each input as a stack of bits, most significant at the top.
      for (let j = 0; j < m; j++) {
        const w = binaryString(j + 1);
        const cx = x(j) + cell / 2;
        if (w === '') label(ctx, 'ε', cx, top - 9, INK.dim, 'center');
        const bit = Math.min(6, cell - 3);
        for (let b = 0; b < w.length; b++) {
          const by = top - 5 - (w.length - b) * (bit + 1);
          ctx.fillStyle = w[b] === '1' ? '#cbd5e1' : '#334155';
          ctx.fillRect(cx - bit / 2, by, bit, bit);
        }
        if (selected && selected.column === j) {
          ctx.fillStyle = 'rgba(129, 140, 248, 0.12)';
          ctx.fillRect(x(j), top, cell, g.bottomTop + cell - top);
        }
      }
      label(ctx, 'inputs →', left, 8, INK.dim);

      for (let i = 0; i < m; i++) {
        label(ctx, name(i), left - 6, y(i) + cell / 2, list[i].diagonal ? INK.accent : INK.dim, 'right');
        for (let j = 0; j < m; j++) {
          const r = table[i][j];
          if (r.outcome === 'running') {
            hatch(ctx, x(j), y(i), cell);
            // A diagonal machine does answer, only too late: a dot shows what it will say.
            if (list[i].diagonal) {
              const eventually = list[i].within(j + 1, Infinity).outcome;
              ctx.fillStyle = eventually === 'accept' ? INK.yes : '#94a3b8';
              ctx.beginPath();
              ctx.arc(x(j) + cell / 2, y(i) + cell / 2, Math.max(2, cell * 0.16), 0, 2 * Math.PI);
              ctx.fill();
            }
          } else {
            ctx.fillStyle = r.outcome === 'accept' ? INK.yes : REJECT_FILL;
            ctx.fillRect(x(j) + 1, y(i) + 1, cell - 2, cell - 2);
          }
        }
      }
      // The diagonal.
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      for (let i = 0; i < m; i++) ctx.strokeRect(x(i) + 1, y(i) + 1, cell - 2, cell - 2);

      // The diagonal language: the opposite of each outlined cell.
      const by = g.bottomTop;
      label(ctx, bottomName, left - 6, by + cell / 2, INK.accent, 'right');
      for (let j = 0; j < m; j++) {
        if (cell >= 13) label(ctx, '≠', x(j) + cell / 2, by - cell * 0.55, INK.muted, 'center');
        ctx.fillStyle = d[j] ? INK.yes : REJECT_FILL;
        ctx.fillRect(x(j) + 1, by + 1, cell - 2, cell - 2);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(x(j) + 1, by + 1, cell - 2, cell - 2);
        if (flipped[j]) {
          ctx.fillStyle = INK.text;
          ctx.beginPath();
          ctx.moveTo(x(j) + cell / 2, by + cell + 3);
          ctx.lineTo(x(j) + cell / 2 - 4, by + cell + 10);
          ctx.lineTo(x(j) + cell / 2 + 4, by + cell + 10);
          ctx.closePath();
          ctx.fill();
        }
      }
      if (flips > 0) {
        label(ctx, `▲ changed when the budget moved from ${previousBudget} to ${budget}`, left, by + cell + 22, INK.dim);
      }

      if (selected) {
        const sy = selected.row === m ? by : y(selected.row);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(x(selected.column) - 1, sy - 1, cell + 2, cell + 2);
      }
    },
    [list, table, d, selected, flips, previousBudget, budget],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const g = geometry(e.currentTarget.clientWidth, m);
    const column = Math.floor((px - g.left) / g.cell);
    if (column < 0 || column >= m) return setSelected(null);
    const row = py >= g.bottomTop - 2 && py <= g.bottomTop + g.cell + 2 ? m : Math.floor((py - g.top) / g.cell);
    if (row < 0 || row > m) return setSelected(null);
    setSelected(selected && selected.row === row && selected.column === column ? null : { row, column });
  };

  const sel = selected && selected.column < m && selected.row <= m ? selected : null;
  const word = (j: number) => (binaryString(j + 1) === '' ? 'the empty input ε' : `input ${binaryString(j + 1)}`);
  const who = (i: number, capital = false) =>
    list[i].diagonal ? (
      <>
        {capital ? 'The' : 'the'} added machine {list[i].name}
      </>
    ) : (
      <>
        M<sub>{i + 1}</sub> (“{list[i].name}”)
      </>
    );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        onPointerDown={pick}
        className="block w-full cursor-pointer"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`A table of ${m} machines against ${m} inputs with a budget of ${budget} steps. The bottom row, the diagonal language, accepts ${d.filter(Boolean).length} of the ${m} inputs and differs from every machine on that machine’s own input.`}
      />
      <DemoControls>
        <LabeledSlider
          label="Step budget T for every machine"
          value={budget}
          displayValue={`${budget} step${budget === 1 ? '' : 's'}`}
          min={1}
          max={MAX_BUDGET}
          onValueChange={changeBudget}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => { setAppended((a) => a + 1); setSelected(null); }}
            disabled={appended >= MAX_APPENDED}
          >
            Add {bottomName}’s machine to the list
          </ActionButton>
          <ActionButton onClick={() => { setAppended(0); setSelected(null); }} disabled={appended === 0}>
            Remove the added machines
          </ActionButton>
          <ActionButton onClick={() => { setShuffle((s) => s + 1); setSelected(null); }}>Shuffle the list</ActionButton>
          <ActionButton onClick={() => { setShuffle(0); setSelected(null); }} disabled={shuffle === 0}>
            Original order
          </ActionButton>
          <OptionGroup
            aria-label="Number of machines listed"
            options={SIZES}
            value={size}
            onValueChange={(v) => { setSize(v); setSelected(null); }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${m} of ${m}`} label={`machines that ${bottomName} disagrees with on their own input`} />
          <DemoStat value={stillRunning} label={`machines still running on their own input after ${budget} steps`} />
          <DemoStat value={flips} label={`inputs where the bottom row changed (budget ${previousBudget} → ${budget})`} />
          <DemoStat
            value={`${count(cost)} > ${budget}`}
            label={`steps the clocked simulator for ${bottomName} needs at most, against the budget`}
            tone="cyan"
          />
        </div>

        <DemoCallout>
          {sel === null ? (
            <>
              Read down the outlined diagonal and then along the bottom row: wherever machine i accepts input i within{' '}
              {budget} steps, {bottomName} rejects it, and everywhere else {bottomName} accepts. So {bottomName} is not
              the behaviour of any machine on the list within this budget. Yet {bottomName} is easy to compute: run
              machine i against a clock for {budget} steps and answer the opposite, which takes up to {count(cost)}
              steps here. Tap any cell for details.
            </>
          ) : sel.row === m ? (
            <>
              {bottomName} on {word(sel.column)}: {who(sel.column)} {describe(table[sel.column][sel.column], budget)},
              so {bottomName} <strong>{d[sel.column] ? 'accepts' : 'rejects'}</strong>. Whatever that machine computes
              within {budget} steps, it is not {bottomName}: the two disagree on this input.
            </>
          ) : (
            <>
              {who(sel.row, true)} on {word(sel.column)} {describe(table[sel.row][sel.column], budget)}.{' '}
              {list[sel.row].description}
              {sel.row === sel.column && (
                <>
                  {' '}
                  This is a diagonal cell, so {bottomName} answers the opposite here and{' '}
                  <strong>{d[sel.column] ? 'accepts' : 'rejects'}</strong>.
                  {list[sel.row].diagonal && (
                    <>
                      {' '}
                      On its own input this machine is simulating itself, a computation that takes longer than the
                      clock allows, so the clock runs out and it accepts, after{' '}
                      {count(SIMULATION_OVERHEAD * (budget + 1))} steps: too late to count within the budget.
                    </>
                  )}
                </>
              )}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Rows are machines, columns are the binary strings ε, 0, 1, 00, 01, … drawn as stacks of dark (0) and light (1)
          squares. Emerald: accepted within the budget. Grey: rejected. Hatched: still running when the budget ran out,
          which the bottom row counts as “did not accept”. Indigo outlines mark machine i on input i. The list is a
          toy: {ENUMERATION.length} small machines, some written by hand and some with tables filled in at random,
          where the real argument lists every machine there is. The clocked simulator is charged{' '}
          {SIMULATION_OVERHEAD} steps for each step it simulates, a stand-in for the real overhead, which grows with
          the machine being simulated and includes a logarithmic factor for the clock. An added machine’s hatched
          cells carry a dot showing the answer it gives once it is allowed to finish.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
