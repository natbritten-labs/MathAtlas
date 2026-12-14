'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { gcd, parseRational, stepOverDenominator } from '@/lib/collatz/cycles';
import { canonicalCycle, qnPlusC, runCensus } from '@/lib/collatz/generalised';
import { shortNumber } from '@/lib/collatz/input';
import { NumberField } from '../shared/NumberField';
import { INK } from '../shared/palette';

/**
 * The shortcut map T on negative integers and on fractions with odd denominators. A start p/q is
 * run on its numerator by T_q(p) = p/2 or (3p + q)/2, which stays a whole number, until a numerator
 * repeats. Below, a census over every start with a chosen denominator: q = 1 gives the negative
 * integers and their three cycles; other q give the rational cycles Lagarias studied in 1990.
 */

const MAX_STEPS = 5000;
const MAX_BITS = 400;
const DENOMINATORS = [1, 5, 7, 11, 13, 17, 19, 23, 25, 29, 31, 35, 37, 41, 43, 47];
const B = (n: number) => BigInt(n);

function show(p: bigint, q: bigint): string {
  const g = gcd(p, q) || B(1);
  const [a, b] = [p / g, q / g];
  return b === B(1) ? shortNumber(a, 14) : `${shortNumber(a, 12)}/${shortNumber(b, 10)}`;
}

function runRational(p0: bigint, q: bigint) {
  const seen = new Map<string, number>();
  const values: bigint[] = [];
  let p = p0;
  for (let k = 0; k <= MAX_STEPS; k++) {
    const key = p.toString();
    const at = seen.get(key);
    if (at !== undefined) return { values, cycleStart: at, outcome: 'cycle' as const };
    seen.set(key, k);
    values.push(p);
    if ((p < B(0) ? -p : p).toString(2).length > MAX_BITS) return { values, cycleStart: -1, outcome: 'escaped' as const };
    p = stepOverDenominator(p, q);
  }
  return { values, cycleStart: -1, outcome: 'capped' as const };
}

export function OtherStarts() {
  const [text, setText] = useState('-17');
  const [qIndex, setQIndex] = useState(0);
  const [range, setRange] = useState(2000);
  const parsed = useMemo(() => parseRational(text), [text]);
  const orbit = useMemo(() => (parsed.ok ? runRational(parsed.p, parsed.q) : null), [parsed]);
  const q = DENOMINATORS[qIndex];
  const census = useMemo(() => (q === 1 ? runCensus(qnPlusC(3, 1), -range, -1) : runCensus(qnPlusC(3, q), -range, range)), [q, range]);
  const cycles = census.cycles.map((cy, i) => ({ cy, count: census.counts[i] })).sort((a, b) => b.count - a.count);

  let callout = parsed.ok ? '' : 'Type a whole number or a fraction with an odd denominator.';
  if (parsed.ok && orbit) {
    const len = orbit.values.length - orbit.cycleStart;
    if (orbit.outcome === 'cycle') {
      const cyc = canonicalCycle(orbit.values.slice(orbit.cycleStart));
      const lowest = show(cyc.min, parsed.q);
      callout = `${show(parsed.p, parsed.q)} reaches the cycle through ${lowest} after ${orbit.cycleStart} steps; the cycle has ${len} steps of T. ${
        parsed.q === B(1) && parsed.p < B(0)
          ? 'Every negative integer tried so far ends in one of three cycles, through −1, −5 and −17. Flipping signs turns this into the 3n − 1 problem.'
          : parsed.q > B(1)
            ? `Its numerators follow (3p + ${parsed.q})/2, so this is an integer cycle of that map divided by ${parsed.q}: one of the rational cycles of Lagarias (1990).`
            : ''
      }`;
    } else callout = `No repeat within ${MAX_STEPS} steps or ${MAX_BITS} binary digits, where the page stops.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {orbit && parsed.ok && (
          <p className="font-mono text-xs leading-relaxed [overflow-wrap:anywhere]">
            {orbit.values.slice(0, 40).map((p, i) => (
              <span key={i} style={{ color: i >= orbit.cycleStart && orbit.cycleStart >= 0 ? INK.fails : p % B(2) === B(0) ? INK.even : INK.odd }}>
                {show(p, parsed.q)}
                {i < Math.min(39, orbit.values.length - 1) ? ' → ' : ''}
              </span>
            ))}
            {orbit.values.length > 40 ? ' → …' : orbit.outcome === 'cycle' ? ` → ${show(orbit.values[orbit.cycleStart], parsed.q)}` : ''}
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs">
            <thead style={{ color: INK.dim }}>
              <tr>
                <th className="pr-2 text-left font-normal">cycle (denominator {q})</th>
                <th className="pr-2 text-right font-normal">length</th>
                <th className="text-right font-normal">starts</th>
              </tr>
            </thead>
            <tbody>
              {cycles.slice(0, 8).map(({ cy, count }) => (
                <tr key={cy.min.toString()}>
                  <td className="pr-2 [overflow-wrap:anywhere]">
                    {cy.values
                      .slice(0, 5)
                      .map((v) => show(v, B(q)))
                      .join(' → ')}
                    {cy.values.length > 5 ? ' → …' : ''}
                  </td>
                  <td className="pr-2 text-right">{cy.values.length}</td>
                  <td className="text-right">{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {cycles.length > 8 && (
            <p className="text-xs" style={{ color: INK.dim }}>
              … and {cycles.length - 8} more cycles
            </p>
          )}
        </div>
      </div>
      <DemoControls>
        <NumberField label="Start (a negative number, or a fraction with odd denominator)" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <div className="flex flex-wrap gap-2">
          {['-1', '-5', '-17', '-1000', '1/5', '-1/7', '5/13'].map((s) => (
            <ActionButton key={s} onClick={() => setText(s)}>
              {s.replace('-', '−')}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Census denominator q" value={qIndex} min={0} max={DENOMINATORS.length - 1} displayValue={q === 1 ? '1 (negative integers)' : String(q)} onValueChange={(v) => setQIndex(Math.round(v))} />
          <LabeledSlider label="Numerators up to" value={range} min={100} max={10000} step={100} displayValue={range.toLocaleString('en-US')} onValueChange={(v) => setRange(Math.round(v))} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={census.cycles.length} label={q === 1 ? `Cycles among −${range} to −1` : `Cycles with denominator ${q}`} tone="emerald" />
          <DemoStat value={census.escaped + census.capped} label="Starts without a verdict" alarming={census.escaped + census.capped > 0} />
          <DemoStat value={orbit && orbit.outcome === 'cycle' ? orbit.values.length - orbit.cycleStart : '—'} label="Your start’s cycle length" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A fraction p/q with q odd is run as T(p/q) = T<sub>q</sub>(p)/q, with T<sub>q</sub>(p) = p/2 for even p and (3p + q)/2 for odd p. Rose marks the cycle; orange and cyan the odd
          and even steps before it. The census runs every numerator from −{range} to {range} (or −{range} to −1 for q = 1); a numerator sharing a factor with q gives a cycle
          of a smaller denominator.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
