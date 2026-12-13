'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bestLogApproximations, isEven, log10Big, powerRace, rationalLog } from '@/lib/proofs/irrationality';
import { INK } from '../shared/palette';

/**
 * Is log_a b a fraction p/q? Only if a^p = b^q. The reader proposes p/q; the page computes both
 * powers exactly and shows why they can never meet unless a and b are powers of a common base.
 */

const MAX_Q = 60;

function primeFactors(x: number): number[] {
  const out: number[] = [];
  for (let p = 2; p * p <= x; p++) {
    if (x % p === 0) out.push(p);
    while (x % p === 0) x /= p;
  }
  if (x > 1) out.push(x);
  return out;
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => [...String(k)].map((d) => SUB[Number(d)]).join('');

const short = (x: bigint) => {
  const s = x.toString();
  return s.length <= 24 ? s : `${s.slice(0, 10)}…${s.slice(-10)} (${s.length} digits)`;
};

export function LogRace() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [q, setQ] = useState(12);
  const [p, setP] = useState(19);
  const target = Math.log(b) / Math.log(a);
  const exact = rationalLog(a, b);
  const race = powerRace(a, b, p, q);
  const records = bestLogApproximations(a, b, MAX_Q);
  const fa = primeFactors(a);
  const fb = primeFactors(b);
  const onlyA = fa.find((x) => !fb.includes(x));
  const onlyB = fb.find((x) => !fa.includes(x));
  const guess = p / q;
  // log₁₀ of a^p ÷ b^q, exact enough for display.
  const gap = race.compare === 0 ? 0 : log10Big(race.ap) - log10Big(race.bq);
  const ratio = race.compare === 0 ? 'equal' : Math.abs(gap) < 6 ? (10 ** gap).toPrecision(6) : `10^${gap.toFixed(1)}`;

  // Number line around log_a b, wide enough to show the guess.
  const span = Math.max(0.05, Math.abs(guess - target) * 1.4, 0.02 * Math.max(1, target));
  const lo = target - span;
  const hi = target + span;
  const X0 = 20;
  const X1 = 380;
  const xOf = (v: number) => X0 + ((v - lo) / (hi - lo)) * (X1 - X0);
  const visibleRecords = records.filter((r) => r.p / r.q >= lo && r.p / r.q <= hi);

  const reason =
    exact !== null
      ? null
      : a === 2 && b === 3
        ? `2^p is even and 3^q is odd for every p, q ≥ 1, so they are never equal.`
        : onlyA !== undefined
          ? `${onlyA} divides ${a}^p but not ${b}^q, so they are never equal (p ≥ 1).`
          : onlyB !== undefined
            ? `${onlyB} divides ${b}^q but not ${a}^p, so they are never equal (q ≥ 1).`
            : `${a} and ${b} have the same primes, but in proportions no single p/q can match in every prime at once, so by unique factorisation ${a}^p ≠ ${b}^q.`;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox="0 0 400 120" width="100%" role="img" aria-label={`Number line near log base ${a} of ${b}, about ${target.toFixed(6)}, with your fraction ${p}/${q} marked.`}>
          <text x={8} y={16} fontSize={10} fill={INK.dim}>
            near log{sub(a)} {b} ≈ {target.toFixed(8)}; sky ticks: best fractions with q ≤ {MAX_Q}
          </text>
          <line x1={X0} x2={X1} y1={64} y2={64} stroke={INK.grid} strokeWidth={2} />
          {visibleRecords.map((r) => (
            <g key={`${r.p}/${r.q}`}>
              <line x1={xOf(r.p / r.q)} x2={xOf(r.p / r.q)} y1={56} y2={72} stroke={INK.step} strokeWidth={1.5} />
            </g>
          ))}
          <line x1={xOf(target)} x2={xOf(target)} y1={40} y2={88} stroke={INK.object} strokeWidth={2} />
          <text x={xOf(target)} y={102} fontSize={9} fill={INK.object} textAnchor="middle">
            log
          </text>
          <circle cx={xOf(guess)} cy={64} r={6} fill={INK.highlight} />
          <text x={Math.min(360, Math.max(40, xOf(guess)))} y={36} fontSize={10} fill={INK.highlight} textAnchor="middle">
            {p}/{q}
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Base a" value={a} min={2} max={12} onValueChange={setA} />
          <LabeledSlider label="Number b" value={b} min={2} max={12} onValueChange={setB} />
          <LabeledSlider label="Numerator p" value={p} min={1} max={150} onValueChange={setP} />
          <LabeledSlider label="Denominator q" value={q} min={1} max={MAX_Q} onValueChange={setQ} />
        </div>
        <ActionButton onClick={() => setP(Math.min(150, Math.max(1, Math.round(target * q))))}>Best p for this q</ActionButton>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={short(race.ap)} label={`${a}^${p} (${isEven(race.ap) ? 'even' : 'odd'})`} />
          <DemoStat value={short(race.bq)} label={`${b}^${q} (${isEven(race.bq) ? 'even' : 'odd'})`} />
          <DemoStat value={ratio} label={`${a}^${p} ÷ ${b}^${q}`} tone={race.compare === 0 ? 'emerald' : undefined} />
        </div>
        <p className="text-xs text-muted-foreground">
          Closest fractions with q ≤ {MAX_Q}: {records.slice(-6).map((r) => `${r.p}/${r.q}`).join(', ')}
        </p>
        <DemoCallout tone={exact ? 'emerald' : race.compare === 0 ? 'emerald' : undefined}>
          {exact ? (
            race.compare === 0 ? (
              <>
                {a}
                <sup>{p}</sup> = {b}
                <sup>{q}</sup> = {race.ap.toString()}, so log<sub>{a}</sub> {b} = {p}/{q} exactly. Here {a} and {b} are powers of one common number, and the logarithm is rational:
                the argument by contradiction only works when they are not.
              </>
            ) : (
              <>
                log<sub>{a}</sub> {b} is rational, equal to {exact.p}/{exact.q}, because {a} and {b} are powers of a common base. Set p/q to {exact.p}/{exact.q} (or a multiple) and the two
                powers meet.
              </>
            )
          ) : (
            <>
              Suppose log<sub>{a}</sub> {b} = p/q. Then {a}^p = {b}^q. But {reason} That contradiction shows log<sub>{a}</sub> {b} is irrational.{' '}
              {Math.abs(gap) < 0.013
                ? `Your ${p}/${q} gets very close: the two powers differ by under 3 per cent, yet they cannot be equal.`
                : 'Press “Best p for this q” and try q = 12 or 41 to see how close the powers can get.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Both powers are computed exactly with BigInt. The near miss 3¹² = 531,441 against 2¹⁹ = 524,288 says that twelve perfect fifths (frequency ratio 3/2 each) come within about
          1.4 per cent of seven octaves; that gap, the Pythagorean comma, is why twelve-note equal temperament is so nearly in tune.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
