'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { advanceCensus, censusRunning, oddCount, qnPlusC, startCensus, type Census } from '@/lib/collatz/generalised';
import { shortNumber } from '@/lib/collatz/input';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';
import { PixelSvg, FONT } from '../shared/chart';
import { INK, seriesColour } from '../shared/palette';

/**
 * A live search for cycles of the reader's map: n/2 on even n and (an + b)/2 on odd n, with a and b
 * odd, over every start from −R to R. Each start is run until it repeats a value, so every cycle
 * listed is found exactly; starts that pass 10¹² are counted as escaping. For a = 3 the cycles of
 * (3n + b)/2 are the rational cycles of 3n + 1 with denominator b (Lagarias 1990).
 */

const MAX_STEPS = 4000;
const SHOWN = 8;

export function CycleSearch() {
  const ref = useRef<HTMLDivElement>(null);
  const [a, setA] = useState(3);
  const [b, setB] = useState(1);
  const [range, setRange] = useState(2000);
  const map = useMemo(() => qnPlusC(a, b), [a, b]);
  const start = useMemo(() => startCensus(map, -range, range, { maxSteps: MAX_STEPS, maxValue: 1e12 }), [map, range]);
  const advance = useCallback((c: Census) => advanceCensus(c, 400), []);
  const census = usePausableRun(ref, start, advance, censusRunning);
  const done = census.next - census.from;
  const total = census.to - census.from + 1;
  const running = censusRunning(census);

  const order = census.cycles.map((cy, i) => ({ cy, i, count: census.counts[i] })).sort((x, y) => y.count - x.count);
  const positive = census.cycles.filter((cy) => cy.min > BigInt(0));
  const nonTrivialPositive = a === 3 && b === 1 ? positive.filter((cy) => cy.min !== BigInt(1)) : positive;

  let callout: string;
  if (a === 3 && b === 1)
    callout = `For (3n + 1)/2 the search from −${range} to ${range} finds ${census.cycles.length} cycles${running ? ' so far' : ''}: 0, the cycle 1 → 2, and the negative cycles through −1, −5 and −17. ${nonTrivialPositive.length === 0 ? 'No positive start finds anything but 1 → 2, as the conjecture predicts.' : ''}`;
  else if (a === 1)
    callout = `With a = 1 the odd step (n + ${b})/2 roughly halves, so everything falls into a few small cycles: ${census.cycles.length} found.`;
  else if (a === 3 && b === -1)
    callout = `(3n − 1)/2 is 3n + 1 on the negative numbers with the signs flipped, so its cycles are the same as those of (3n + 1)/2 mirrored: the fixed point 1, the cycle 5 → 7 → 10 and the long cycle through 17, with their negatives −1 → −2 and 0 as well. ${census.cycles.length} found${running ? ' so far' : ''}.`;
  else if (a === 3)
    callout = `(3n ${b < 0 ? '−' : '+'} ${Math.abs(b)})/2 has ${census.cycles.length} cycles in this range${running ? ' so far' : ''}. Dividing a cycle of it by ${b} gives a cycle of 3n + 1 made of fractions with denominator ${Math.abs(b)}: this is how Lagarias (1990) studied the rational cycles${b > 0 && b % 3 !== 0 ? ', and he conjectured that for every such b (prime to 6) at least one cycle has numbers prime to b' : ''}.`;
  else
    callout = `With a = ${a} an odd step multiplies by about ${a}/2 and is followed on average by one more halving, so orbits grow by about ${a}/4 per odd step: ${census.escaped} of ${done} starts passed 10¹² and are counted as escaping. The cycles below are still found exactly.`;
  if (b % 3 === 0 && a === 3) callout += ` Since b is a multiple of 3, the multiples of 3 map among themselves and the search finds cycles of (3n ${b < 0 ? '−' : '+'} ${Math.abs(b / 3)})/2 scaled by 3 as well.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={52} label={`Each start from −${range} to ${range}, coloured by the cycle it reaches.`}>
          {(w, h) => {
            const cols = Math.max(1, Math.floor(w - 8));
            const per = total / cols;
            const cells: React.ReactNode[] = [];
            for (let c = 0; c < cols; c++) {
              const i = Math.floor(c * per);
              if (i >= done) break;
              const o = census.outcome[i];
              const colour = o >= 0 ? seriesColour(o) : o === -1 ? INK.fails : INK.open;
              cells.push(<rect key={c} x={4 + c} y={4} width={1.2} height={h - 26} fill={colour} />);
            }
            return (
              <>
                {cells}
                <text x={4} y={h - 6} fontSize={FONT.tick} fill={INK.dim}>
                  −{range}
                </text>
                <text x={w / 2} y={h - 6} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                  0
                </text>
                <text x={w - 4} y={h - 6} fontSize={FONT.tick} fill={INK.dim} textAnchor="end">
                  {range}
                </text>
              </>
            );
          }}
        </PixelSvg>
        <ul className="space-y-1 text-xs">
          {order.slice(0, SHOWN).map(({ cy, i, count }) => (
            <li key={i} className="font-mono [overflow-wrap:anywhere]">
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: seriesColour(i) }} />
              {cy.values.slice(0, 6).map((v) => shortNumber(v, 12)).join(' → ')}
              {cy.values.length > 6 ? ' → …' : ''}
              <span style={{ color: INK.dim }}>
                {' '}
                ({cy.values.length} {cy.values.length === 1 ? 'step' : 'steps'}, {oddCount(cy)} odd; {count} {count === 1 ? 'start' : 'starts'})
              </span>
            </li>
          ))}
          {order.length > SHOWN && <li style={{ color: INK.dim }}>… and {order.length - SHOWN} more cycles</li>}
          {census.escaped > 0 && (
            <li style={{ color: INK.fails }}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: INK.fails }} />
              {census.escaped} starts passed 10¹² (escaping)
            </li>
          )}
          {census.capped > 0 && <li style={{ color: INK.open }}>{census.capped} starts were still going after {MAX_STEPS} steps</li>}
        </ul>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Multiplier a (odd)" value={a} min={1} max={9} step={2} onValueChange={(v) => setA(Math.round(v) | 1)} />
          <LabeledSlider label="Constant b (odd)" value={b} min={-15} max={15} step={2} onValueChange={(v) => setB(Math.round(v) | 1)} />
          <LabeledSlider label="Search from −R to R" value={range} min={100} max={20000} step={100} displayValue={`R = ${range}`} onValueChange={(v) => setRange(Math.round(v))} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={`${done}/${total}`} label={running ? 'Starts searched (running)' : 'Starts searched'} />
          <DemoStat value={census.cycles.length} label="Cycles found" tone="emerald" />
          <DemoStat value={census.escaped} label="Escaped past 10¹²" alarming={census.escaped > 0} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The map is n/2 for even n and ({a}n {b < 0 ? '−' : '+'} {Math.abs(b)})/2 for odd n. Each start runs until a value repeats (a cycle, found exactly), passes 10¹²,
          or takes {MAX_STEPS} steps; values met before are remembered, so the search pauses when scrolled away and resumes where it stopped.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
