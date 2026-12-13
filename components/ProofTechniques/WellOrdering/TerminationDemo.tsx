'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { bitLength, collatz, euclid, subtractiveSteps } from '@/lib/proofs/euclidAlgorithm';
import { parseNatural } from '@/lib/proofs/naturalInput';
import { INK } from '../shared/palette';

/**
 * Why processes stop. Euclid's algorithm on the reader's numbers (BigInt, up to 300 digits):
 * the remainders are whole numbers that strictly fall, so they must reach 0. The subtractive form
 * stops for the same reason with a + b as the falling measure, after possibly astronomically many
 * steps, counted exactly without running them. The Collatz process is the contrast: no falling
 * measure is known, and it is not known to stop for every start.
 */

type Process = 'division' | 'subtraction' | 'collatz';

const BARS = 120;
const ROWS_SHOWN = 8;
const COLLATZ_CAP = 20_000;
const SUBTRACTION_SHOWN = 400;

const FIB = (() => {
  const f = [BigInt(1), BigInt(1)];
  while (f.length < 100) f.push(f[f.length - 1] + f[f.length - 2]);
  return f;
})();

function short(n: bigint): string {
  const s = n.toString();
  return s.length > 22 ? `${s.slice(0, 8)}…${s.slice(-6)} (${s.length} digits)` : s;
}

/** Up to BARS evenly spaced samples of a long list, always keeping the last. */
function sample<T>(list: T[]): { index: number; value: T }[] {
  if (list.length <= BARS) return list.map((value, index) => ({ index, value }));
  return Array.from({ length: BARS }, (_, k) => {
    const index = Math.round((k * (list.length - 1)) / (BARS - 1));
    return { index, value: list[index] };
  });
}

export function TerminationDemo() {
  const [process, setProcess] = useState<Process>('division');
  const [aText, setA] = useState(FIB[99].toString());
  const [bText, setB] = useState(FIB[98].toString());
  const a = useMemo(() => parseNatural(aText, { min: 1 }), [aText]);
  const b = useMemo(() => parseNatural(bText, { min: 1 }), [bText]);
  const ok = a.ok && (process === 'collatz' || b.ok);

  const data = useMemo(() => {
    if (!a.ok) return null;
    if (process === 'collatz') {
      const run = collatz(a.value, COLLATZ_CAP);
      return { kind: 'collatz' as const, run, measure: run.values };
    }
    if (!b.ok) return null;
    const run = euclid(a.value, b.value);
    if (process === 'division') return { kind: 'division' as const, run, measure: [run.steps[0].a, ...run.steps.map((s) => s.b), BigInt(0)] };
    const pairs = subtractiveSteps(a.value, b.value, SUBTRACTION_SHOWN);
    return { kind: 'subtraction' as const, run, pairs, measure: pairs.map(([x, y]) => x + y) };
  }, [a, b, process]);

  const bars = data ? sample(data.measure).map((s) => ({ ...s, bits: bitLength(s.value) })) : [];
  const maxBits = Math.max(1, ...bars.map((s) => s.bits));
  const barW = 400 / Math.max(bars.length, 1);

  const presets: { label: string; run: () => void }[] =
    process === 'collatz'
      ? [
          { label: '27', run: () => setA('27') },
          { label: '97', run: () => setA('97') },
          { label: '2¹⁰⁰', run: () => setA((BigInt(2) ** BigInt(100)).toString()) },
          { label: 'a 100-digit number', run: () => setA('7'.repeat(100)) },
        ]
      : [
          { label: 'Fibonacci F₁₀₀, F₉₉', run: () => (setA(FIB[99].toString()), setB(FIB[98].toString())) },
          { label: '252 and 105', run: () => (setA('252'), setB('105')) },
          { label: '10¹⁰⁰ and 7', run: () => (setA('1' + '0'.repeat(100)), setB('7')) },
        ];

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs" style={{ color: INK.dim }}>
            {process === 'collatz' ? 'Start n' : 'a'}
            <input className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground" value={aText} inputMode="numeric" spellCheck={false} aria-label="First number" onChange={(e) => setA(e.target.value)} />
          </label>
          {process !== 'collatz' && (
            <label className="block text-xs" style={{ color: INK.dim }}>
              b
              <input className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground" value={bText} inputMode="numeric" spellCheck={false} aria-label="Second number" onChange={(e) => setB(e.target.value)} />
            </label>
          )}
        </div>
        {!a.ok && <p className="text-sm" style={{ color: INK.fails }}>First number: {a.error}.</p>}
        {process !== 'collatz' && !b.ok && <p className="text-sm" style={{ color: INK.fails }}>Second number: {b.error}.</p>}
        {data && (
          <svg viewBox="0 0 400 130" width="100%" role="img" aria-label={`The size of the measure at each step, in binary digits, over ${data.measure.length} values.`}>
            {bars.map((s, k) => {
              const prev = k > 0 ? bars[k - 1].value : null;
              const rising = prev !== null && s.value > prev;
              const h = (s.bits / maxBits) * 100;
              return <rect key={k} x={k * barW + 0.5} y={112 - h} width={Math.max(0.5, barW - 1)} height={Math.max(h, 0.5)} fill={rising ? INK.fails : INK.holds} fillOpacity={0.85} />;
            })}
            <line x1={0} x2={400} y1={112} y2={112} stroke={INK.muted} />
            <text x={2} y={126} fontSize={9} fill={INK.dim}>
              {data.kind === 'division' ? 'remainders' : data.kind === 'subtraction' ? 'a + b' : 'the value'}, height = number of binary digits · rose = went up
            </text>
          </svg>
        )}
        {data?.kind === 'division' && (
          <ol className="space-y-0.5 font-mono text-xs [overflow-wrap:anywhere]">
            {data.run.steps.slice(0, ROWS_SHOWN).map((s, k) => (
              <li key={k}>
                {short(s.a)} = {short(s.q)} × {short(s.b)} + <span style={{ color: INK.holds }}>{short(s.r)}</span>
              </li>
            ))}
            {data.run.steps.length > ROWS_SHOWN && <li style={{ color: INK.dim }}>… {data.run.steps.length - ROWS_SHOWN} more</li>}
          </ol>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Process"
          options={[
            { value: 'division', label: 'Euclid by division' },
            { value: 'subtraction', label: 'Euclid by subtraction' },
            { value: 'collatz', label: 'Collatz 3n + 1' },
          ]}
          value={process}
          onValueChange={setProcess}
        />
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <ActionButton key={p.label} onClick={p.run}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        {data && (
          <div className="grid grid-cols-3 gap-3">
            {data.kind === 'collatz' ? (
              <>
                <DemoStat value={data.run.reachedOne ? data.run.steps : `> ${COLLATZ_CAP}`} label="Steps to reach 1" />
                <DemoStat value={short(data.run.peak)} label="Highest value reached" />
                <DemoStat value={data.run.rises} label="Steps that went up" alarming={data.run.rises > 0} />
              </>
            ) : (
              <>
                <DemoStat value={short(data.run.gcd)} label="gcd(a, b)" tone="emerald" />
                <DemoStat value={data.kind === 'division' ? data.run.steps.length : short(data.run.subtractions)} label={data.kind === 'division' ? 'Division steps' : 'Subtractions'} />
                <DemoStat value={data.kind === 'division' ? data.run.lameBound : data.run.steps.length} label={data.kind === 'division' ? 'Lamé’s bound: 5 × digits of the smaller' : 'Division steps, for comparison'} />
              </>
            )}
          </div>
        )}
        <DemoCallout tone={!ok ? 'rose' : data?.kind === 'collatz' ? 'amber' : 'emerald'}>
          {!ok || !data
            ? 'Type whole numbers of at least 1, up to 300 digits.'
            : data.kind === 'division'
              ? `Each remainder is smaller than the number before it and never negative, so the remainders form a strictly decreasing sequence of whole numbers. By the well-ordering principle such a sequence cannot go on forever, so it reaches 0, here after ${data.run.steps.length} steps. ${data.run.steps.length > 5 && data.run.steps.slice(0, -1).every((s) => s.q === BigInt(1)) ? `Every quotient but the last is 1, the pattern of consecutive Fibonacci numbers, which are the slowest inputs of their size: ${data.run.steps.length} steps against Lamé’s bound of ${data.run.lameBound}.` : 'The last non-zero remainder is the gcd.'}`
              : data.kind === 'subtraction'
                ? `Replacing the larger number by the difference makes a + b smaller every time, so this stops as well. It can take far longer: ${short(data.run.subtractions)} subtractions here, against ${data.run.steps.length} division steps. The count comes from adding the quotients, since each division step does the work of that many subtractions; the chart shows the first ${Math.min(data.measure.length, SUBTRACTION_SHOWN + 1)} values. A proof of termination says nothing about speed.`
                : data.run.reachedOne
                  ? `Halve when even, triple and add one when odd. This start reached 1 after ${data.run.steps} steps, but ${data.run.rises} of them went up (rose), so the value itself is not a decreasing measure. Nobody has found any quantity that must fall, and whether every start reaches 1 is the Collatz conjecture, open since Lothar Collatz posed it in 1937.`
                  : `This start has not reached 1 after ${COLLATZ_CAP} steps, where the page stops. That proves nothing either way: the Collatz process has no known measure that always falls, so there is no argument that it stops, and none that it does not.`}
        </DemoCallout>
        <DemoNote>
          All arithmetic is exact, in BigInt. The chart samples at most {BARS} steps evenly; the counts are exact. Gabriel Lamé proved his bound in 1844; it is often called the
          first analysis of an algorithm’s running time.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
