'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ESCAPED, advanceCensus, censusRunning, qnPlusC, startCensus, type Census } from '@/lib/collatz/generalised';
import { shortNumber } from '@/lib/collatz/input';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';
import { FONT, PixelSvg } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * Every start from 1 to N, classified by where it ends up under the chosen rule: which cycle, or
 * past 10¹² ("escaping"). Under 3n + 1 all go to 1; under 3n − 1 to one of three cycles; under
 * 5n + 1 to three cycles or, mostly, off to large numbers; under 7n + 1 almost all escape. Runs in
 * chunks and pauses while off screen.
 */

type Rule = '3n+1' | '3n-1' | '5n+1' | '7n+1';
const MAPS = { '3n+1': qnPlusC(3, 1, false), '3n-1': qnPlusC(3, -1, false), '5n+1': qnPlusC(5, 1, false), '7n+1': qnPlusC(7, 1, false) };
const LABEL: Record<Rule, string> = { '3n+1': '3n + 1', '3n-1': '3n − 1', '5n+1': '5n + 1', '7n+1': '7n + 1' };
const COLS = 50;
const OTHER = [INK.odd, INK.data, INK.orbit, INK.model, INK.even];
/** Emerald for the cycle through 1, other colours for other cycles. */
const cycleColour = (c: Census, i: number) => (c.cycles[i]?.min === BigInt(1) ? INK.holds : OTHER[i % OTHER.length]);

export function WhereStartsGo() {
  const ref = useRef<HTMLDivElement>(null);
  const [rule, setRule] = useState<Rule>('3n-1');
  const [N, setN] = useState(2500);
  const start = useMemo(() => startCensus(MAPS[rule], 1, N, { maxSteps: 3000, maxValue: 1e12 }), [rule, N]);
  const advance = useCallback((c: Census) => advanceCensus(c, 300), []);
  const census = usePausableRun(ref, start, advance, censusRunning);
  const done = census.next - census.from;
  const running = censusRunning(census);
  const shownRows = Math.ceil(Math.min(N, 1000) / COLS);

  const share = (k: number) => (done ? (100 * k) / done : 0);
  const cycles = census.cycles.map((cy, i) => ({ cy, i, count: census.counts[i] }));

  let callout: string;
  if (rule === '3n+1') callout = `All ${done} starts so far reach the cycle 1 → 4 → 2, as the conjecture says they must.`;
  else if (rule === '3n-1')
    callout = `Under 3n − 1 every start so far ends in one of ${cycles.length} cycles: ${cycles
      .map((c) => `${c.cy.min} (${share(c.count).toFixed(1)}%)`)
      .join(', ')}. The conjecture for 3n − 1 is that these three are the only cycles and that every start reaches one. It is equivalent to the 3n + 1 conjecture for negative numbers.`;
  else if (rule === '5n+1')
    callout = `Under 5n + 1, ${share(census.escaped).toFixed(1)}% of starts climb past 10¹² (rose) and the rest fall into the cycles through ${cycles.map((c) => c.cy.min).join(', ')}. Stochastic models (Kontorovich and Lagarias, 2010) predict that almost every orbit of 5n + 1 escapes to infinity, yet not one orbit has been proved to.`;
  else callout = `Under 7n + 1 the typical factor per odd step is 7/4, and ${share(census.escaped).toFixed(1)}% of starts escape past 10¹². Only a few fall back into cycles.`;
  if (done === 0) callout = `Classifying the starts 1 to ${N.toLocaleString('en-US')} under ${LABEL[rule]}; the census runs while this demo is on screen.`;
  else if (running) callout += ' (Still running.)';

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(260, Math.max(140, (w / COLS) * shownRows + 18))} label={`Starts 1 to ${Math.min(N, 1000)} coloured by where they end under ${LABEL[rule]}.`}>
          {(w, h) => {
            const cell = Math.min((w - 8) / COLS, (h - 18) / shownRows);
            const x0 = (w - cell * COLS) / 2;
            const out: React.ReactNode[] = [];
            for (let i = 0; i < Math.min(done, 1000); i++) {
              const o = census.outcome[i];
              const colour = o >= 0 ? cycleColour(census, o) : o === ESCAPED ? INK.fails : INK.open;
              out.push(<rect key={i} x={x0 + (i % COLS) * cell} y={Math.floor(i / COLS) * cell} width={Math.max(0.5, cell - 0.8)} height={Math.max(0.5, cell - 0.8)} fill={colour} />);
            }
            return (
              <>
                {out}
                <text x={x0} y={h - 4} fontSize={FONT.tick} fill={INK.dim}>
                  starts 1 to {Math.min(N, 1000)}, {COLS} per row{N > 1000 ? ` (the counts below cover all ${N.toLocaleString('en-US')})` : ''}
                </text>
              </>
            );
          }}
        </PixelSvg>
        <ul className="space-y-1 text-xs">
          {cycles.map(({ cy, i, count }) => (
            <li key={i} className="font-mono [overflow-wrap:anywhere]">
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: cycleColour(census, i) }} />
              {cy.values.slice(0, 8).map((v) => shortNumber(v, 10)).join(' → ')}
              {cy.values.length > 8 ? ` → … (${cy.values.length} steps)` : ''}
              <span style={{ color: INK.dim }}> · {count} starts</span>
            </li>
          ))}
          {census.escaped > 0 && <li style={{ color: INK.fails }}>passed 10¹²: {census.escaped} starts</li>}
          {census.capped > 0 && <li style={{ color: INK.open }}>no verdict after 3000 steps: {census.capped}</li>}
        </ul>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Rule" options={(Object.keys(LABEL) as Rule[]).map((r) => ({ value: r, label: LABEL[r] }))} value={rule} onValueChange={setRule} />
        <LabeledSlider label="Starts 1 to N" value={N} min={100} max={50000} step={100} displayValue={N.toLocaleString('en-US')} onValueChange={(v) => setN(Math.round(v))} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={`${done.toLocaleString('en-US')}`} label={running ? 'Starts classified (running)' : 'Starts classified'} />
          <DemoStat value={cycles.length} label="Cycles found" tone="emerald" />
          <DemoStat value={`${share(census.escaped).toFixed(1)}%`} label="Escaped past 10¹²" alarming={census.escaped > 0} />
        </div>
        <DemoCallout tone={census.escaped > 0 ? 'rose' : undefined}>{callout}</DemoCallout>
        <DemoNote>
          Each start runs until a value repeats (its cycle, found exactly), passes 10¹² (rose: escaping, which proves nothing about whether it would return), or takes
          3000 steps (violet). The cycle through 1 is emerald. Values met before are remembered, so later starts finish quickly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
