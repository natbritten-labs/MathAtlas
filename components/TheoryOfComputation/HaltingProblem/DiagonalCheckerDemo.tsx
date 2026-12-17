'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CHECKERS, checkerRuns, checkerVerdict, DIAGONAL, parseToy, startToy, TABLE_PROGRAMS, truthOf, type CheckerId, type ToyRun, type Truth } from '@/lib/computation/toy';
import { ToyCode } from './ToyCode';
import { INK } from '../shared/palette';

/**
 * Turing's diagonal, run. Rows are programs, columns are inputs (the same programs' texts), and
 * each cell is what the chosen halting checker claims. The program D asks the checker about its
 * input run on itself and does the opposite; its row disagrees with the diagonal everywhere, and
 * on its own text the checker must be wrong. The page then runs D on D for real.
 */

const ROWS = [...TABLE_PROGRAMS, { name: 'D', label: 'does the opposite of the checker', source: DIAGONAL }];
const LIMITS = [100, 1000, 10_000] as const;
const D_BUDGET = 300_000;

interface Cell {
  says: 0 | 1;
  truth: Truth;
}

const word = (v: 0 | 1) => (v ? 'halts' : 'loops');

export function DiagonalCheckerDemo() {
  const [checker, setChecker] = useState<CheckerId>('run');
  const [limit, setLimit] = useState<number>(1000);
  const [sel, setSel] = useState<[number, number]>([ROWS.length - 1, ROWS.length - 1]);
  const opts = useMemo(() => ({ checker, checkLimit: limit }), [checker, limit]);
  const table = useMemo<Cell[][]>(() => ROWS.map((p) => ROWS.map((x) => ({ says: checkerVerdict(p.source, x.source, opts), truth: truthOf(p.source, x.source, opts) }))), [opts]);
  const wrong = table.flat().filter((c) => c.truth !== 'unknown' && (c.says === 1) !== (c.truth === 'halts')).length;
  const dd = table[ROWS.length - 1][ROWS.length - 1];
  const info = CHECKERS.find((c) => c.id === checker)!;

  // D run on its own text, stepped.
  const program = useMemo(() => parseToy(DIAGONAL), []);
  const runRef = useRef<{ key: string; run: ToyRun } | null>(null);
  const key = `${checker}:${limit}`;
  if (runRef.current?.key !== key) runRef.current = { key, run: startToy(program, DIAGONAL, D_BUDGET, opts, true) };
  const run = runRef.current.run;
  const [, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);

  const [si, sj] = sel;
  const cell = table[si][sj];
  const cellText = `The checker, asked whether ${ROWS[si].name} halts on the text of ${ROWS[sj].name}, says it ${word(cell.says)}. Run for real, it ${cell.truth === 'halts' ? 'halts' : cell.truth === 'loops' ? 'loops: it repeats a configuration exactly' : `is still running after 20,000 steps with no repeat${si === 4 ? ' (P5 counts up for ever, but no finite run can show it)' : ''}`}. ${cell.truth === 'unknown' ? '' : (cell.says === 1) === (cell.truth === 'halts') ? 'The checker is right here.' : 'The checker is wrong here.'}`;

  let callout: string;
  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'rose';
  if (run.steps === 0 && run.status === 'running') {
    callout = `${info.rule} On D’s own text it says D ${word(dd.says)}. D was built to do the opposite, so the checker must be wrong on D. Step D on its own text to watch it happen.`;
    tone = 'teal';
  } else if (run.status === 'halted') {
    callout = `D halted after ${run.work.toLocaleString('en-US')} steps, counting the checker’s simulation inside it. The checker said D loops. Wrong.`;
  } else if (run.status === 'loops') {
    callout = `D is in its while 1 { } loop: the same configuration has come round again, which proves it will never halt. The checker said D halts. Wrong.`;
  } else if (run.status === 'budget') {
    callout = `D ran out of the demo’s ${D_BUDGET.toLocaleString('en-US')}-step budget.`;
    tone = 'orange';
  } else {
    callout = run.lastCheck ? `check(input, input) returned ${run.lastCheck.answer}: the checker says D on D ${word(run.lastCheck.answer)}. D now does the opposite.` : 'D is about to ask the checker about itself.';
    tone = 'teal';
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="overflow-x-auto">
          <table className="mx-auto text-xs" aria-label="What the checker says about each program on each input">
            <thead>
              <tr>
                <th className="px-1 py-1 text-left font-normal" style={{ color: INK.dim }}>
                  program ↓ input →
                </th>
                {ROWS.map((r) => (
                  <th key={r.name} className="px-1 py-1 font-mono font-normal" style={{ color: INK.symbol }}>
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r, i) => (
                <tr key={r.name}>
                  <th className="px-1 py-0.5 text-left font-mono font-normal" style={{ color: r.name === 'D' ? INK.current : INK.machine }}>
                    {r.name}
                  </th>
                  {ROWS.map((x, j) => {
                    const c = table[i][j];
                    const right = c.truth === 'unknown' ? null : (c.says === 1) === (c.truth === 'halts');
                    const colour = right === null ? INK.open : right ? INK.accept : INK.reject;
                    const diag = i === j;
                    const on = si === i && sj === j;
                    return (
                      <td key={x.name} className="p-0.5">
                        <button
                          type="button"
                          onClick={() => setSel([i, j])}
                          aria-label={`${r.name} on ${x.name}: checker says ${word(c.says)}`}
                          aria-pressed={on}
                          className="h-9 w-10 rounded font-mono text-sm sm:w-12"
                          style={{ background: `${colour}26`, color: colour, border: `2px solid ${on ? INK.text : diag ? INK.current : 'transparent'}` }}
                        >
                          {c.says ? 'H' : 'L'}
                          {right === false ? '✗' : ''}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-2 text-xs sm:grid-cols-2" style={{ color: INK.dim }}>
          {ROWS.map((r) => (
            <div key={r.name}>
              <span className="font-mono" style={{ color: r.name === 'D' ? INK.current : INK.machine }}>
                {r.name}
              </span>{' '}
              {r.label}
            </div>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <ToyCode source={DIAGONAL} line={run.line} label="D, run on its own text" colour={INK.current} />
          <div className="space-y-1 text-sm">
            <div style={{ color: INK.dim }}>D on D</div>
            <div>
              status:{' '}
              <span style={{ color: run.status === 'halted' ? INK.accept : run.status === 'loops' ? INK.reject : INK.text }}>
                {run.status === 'running' ? `running, line ${run.line}` : run.status === 'loops' ? 'loops for ever (configuration repeated)' : run.status}
              </span>
            </div>
            <div>
              checker’s answer:{' '}
              <span style={{ color: INK.current }}>{run.lastCheck ? `${run.lastCheck.answer} (“${word(run.lastCheck.answer)}”)` : 'not asked yet'}</span>
            </div>
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Halting checker" options={CHECKERS.map((c) => ({ value: c.id, label: c.label }))} value={checker} onValueChange={setChecker} />
        {checkerRuns(checker) && (
          <OptionGroup aria-label="Step limit" options={LIMITS.map((l) => ({ value: l, label: `${l.toLocaleString('en-US')} steps` }))} value={limit} onValueChange={setLimit} />
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { run.step(); bump(); }} disabled={run.status !== 'running'}>
            Step D on D
          </ActionButton>
          <ActionButton primary onClick={() => { run.run(D_BUDGET); bump(); }} disabled={run.status !== 'running'}>
            Run D on D
          </ActionButton>
          <ActionButton onClick={() => { runRef.current = null; bump(); }}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={wrong} label="Wrong cells in the table" alarming={wrong > 0} />
          <DemoStat value={word(dd.says)} label="Checker on D, D" />
          <DemoStat value={dd.truth === 'halts' ? 'halts' : dd.truth === 'loops' ? 'loops' : '?'} label="D on D, really" tone={dd.truth === 'halts' ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone="teal">{cellText}</DemoCallout>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          H: the checker says halts; L: loops. Green: right; rose with ✗: wrong; orange: still running after 20,000 steps, so no run can say. The diagonal is outlined in yellow;
          tap any cell for details. Steps of a checker’s simulation count towards the program that asked.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
