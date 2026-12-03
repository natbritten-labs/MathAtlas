'use client';

import React, { useRef, useState } from 'react';
import { createCosetStepper, type CosetStep, type CosetStepper } from '@/lib/poincare/dodecahedral';
import { formatWord, cyclicallyReduce, type Presentation } from '@/lib/poincare/groups';
import { ActionButton, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';

/**
 * Todd–Coxeter coset enumeration, one relator scan or row fill at a time. Each row is a coset (a class
 * of group elements); the entry under x is the coset you reach by multiplying by x. Scanning a relator
 * from a coset must come back to the same coset, which forces entries, and sometimes shows two cosets
 * are the same. When every entry is filled and every relator closes up, the number of rows is the order
 * of the group.
 */

const ROW_LIMIT = 150;
const RATE = { slow: 6, fast: 240 } as const;

interface CosetTablePanelProps {
  presentation: Presentation;
  /** What is being enumerated, for the caption. */
  title: string;
  maxCosets: number;
}

function describe(step: CosetStep | null, p: Presentation, relators: number[][]): string {
  if (!step) return 'Press Play or Step. Each step scans one relator from one coset, or fills the gaps left in a row with new cosets.';
  const cells = step.changed.length;
  const merged = step.merged ? ` ${step.merged} ${step.merged === 1 ? 'coset turned out to be the same as an earlier one' : 'cosets turned out to be the same as earlier ones'} and ${step.merged === 1 ? 'was' : 'were'} struck out.` : '';
  switch (step.kind) {
    case 'scan':
      return `Scanned the relator ${formatWord(relators[step.relator], p.generators)} from coset ${step.coset + 1}: ${cells} ${cells === 1 ? 'entry' : 'entries'} written.${merged}`;
    case 'fill':
      return `Filled the gaps in row ${step.coset + 1}: ${cells ? `${cells} entries written, new cosets defined` : 'nothing was missing'}.${merged}`;
    case 'done':
      return 'Finished: every entry is filled and every relator closes up from every coset.';
    case 'gave-up':
      return 'Gave up: the table keeps growing. The group may be infinite.';
    default:
      return '';
  }
}

export function CosetTablePanel({ presentation, title, maxCosets }: CosetTablePanelProps) {
  const make = () => createCosetStepper(presentation, maxCosets);
  const stepper = useRef<CosetStepper | null>(null);
  if (stepper.current === null) stepper.current = make();
  const [, setTick] = useState(0);
  const [last, setLast] = useState<CosetStep | null>(null);
  const [steps, setSteps] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<keyof typeof RATE>('slow');
  const budget = useRef(0);

  const s = stepper.current;
  const relators = presentation.relators.map(cyclicallyReduce).filter((r) => r.length > 0);
  const over = s.finished || s.gaveUp;

  const advance = (n: number) => {
    let latest: CosetStep | null = null;
    let done = 0;
    for (let i = 0; i < n && !s.finished && !s.gaveUp; i++) {
      latest = s.step();
      done++;
    }
    if (latest) setLast(latest);
    setSteps((k) => k + done);
    if (s.finished || s.gaveUp) setRunning(false);
    setTick((t) => t + 1);
  };

  useAnimationLoop((dt) => {
    budget.current += dt * RATE[speed];
    const n = Math.floor(budget.current);
    budget.current -= n;
    if (n > 0) advance(n);
  }, running && !over);

  const reset = () => {
    stepper.current = make();
    setLast(null);
    setSteps(0);
    setRunning(false);
    budget.current = 0;
  };
  const finish = () => {
    let n = 0;
    let latest: CosetStep | null = null;
    while (!s.finished && !s.gaveUp) {
      latest = s.step();
      n++;
    }
    if (latest) setLast(latest);
    setSteps((k) => k + n);
    setRunning(false);
    setTick((t) => t + 1);
  };

  const stats = s.stats();
  const rows = s.rows(ROW_LIMIT);
  const changed = new Set((last?.changed ?? []).map(([r, c]) => `${r}:${c}`));
  const columns = presentation.generators.flatMap((g) => [g, `${g}⁻¹`]);
  const index = s.index();

  let status: string;
  if (s.gaveUp) status = `gave up after ${stats.defined.toLocaleString('en-GB')} cosets`;
  else if (index !== null) status = `order ${index}`;
  else status = running ? 'running' : steps ? 'paused' : 'ready';

  return (
    <div className="space-y-3 border-t p-4">
      <div className="text-sm font-medium">Coset table: {title}</div>
      {presentation.generators.length === 0 ? (
        <p className="text-sm text-muted-foreground">No generators, so there is nothing to enumerate: the group is trivial, and the table has a single coset.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <SimButtons running={running} onToggle={() => !over && setRunning((r) => !r)} onStep={() => advance(1)} onReset={reset} />
            <ActionButton onClick={finish} disabled={over}>
              Run to the end
            </ActionButton>
            <OptionGroup
              aria-label="Speed"
              options={[
                { value: 'slow', label: 'Slow' },
                { value: 'fast', label: 'Fast' },
              ]}
              value={speed}
              onValueChange={setSpeed}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={steps.toLocaleString('en-GB')} label="steps" />
            <DemoStat value={stats.defined.toLocaleString('en-GB')} label="cosets defined so far" />
            <DemoStat value={stats.live.toLocaleString('en-GB')} label="cosets still distinct" />
            <DemoStat
              value={status}
              label={`entries filled: ${stats.filled.toLocaleString('en-GB')} of ${(stats.live * stats.columns).toLocaleString('en-GB')}`}
              tone={index !== null ? 'emerald' : s.gaveUp ? 'rose' : undefined}
            />
          </div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {describe(last, presentation, relators)}
          </p>
          <div className="max-h-72 overflow-auto rounded-md border bg-muted/20">
            <table className="w-full border-collapse font-mono text-xs tabular-nums">
              <thead className="sticky top-0 bg-card">
                <tr>
                  <th className="px-2 py-1 text-left font-medium text-muted-foreground">coset</th>
                  {columns.map((c) => (
                    <th key={c} className="px-2 py-1 text-right font-medium text-muted-foreground">
                      ×{c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ coset, row }) => (
                  <tr key={coset} className={last && last.coset === coset ? 'bg-rose-500/10' : undefined}>
                    <td className="px-2 py-0.5 text-left text-muted-foreground">{coset + 1}</td>
                    {row.map((v, k) => (
                      <td key={k} className={`px-2 py-0.5 text-right ${changed.has(`${coset}:${k}`) ? 'bg-amber-400/30 text-foreground' : ''}`}>
                        {v < 0 ? '·' : v + 1}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {stats.live > rows.length && <p className="px-2 py-1 text-xs text-muted-foreground">… and {(stats.live - rows.length).toLocaleString('en-GB')} more rows</p>}
          </div>
        </>
      )}
    </div>
  );
}
