'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { GCD_FIRST_FAILURE, PATTERNS, type PatternId, checkPattern, gcdAtFirstFailure } from '@/lib/proofs/patterns';
import { INK } from '../shared/palette';

/**
 * Four claims tested case by case until they break: Euler’s n² + n + 41, Fermat’s 2^(2ⁿ) + 1,
 * Mersenne’s 2ᵖ − 1 and gcd(n¹⁷ + 9, (n + 1)¹⁷ + 9) = 1. Every case is computed live, the last
 * one at a 52-digit n.
 */

const SLIDER_MAX: Record<PatternId, number> = { euler: 200, fermat: 12, mersenne: 60, gcd: 3000 };
const START: Record<PatternId, number> = { euler: 30, fermat: 5, mersenne: 4, gcd: 500 };
const COLS = 20;

export function PatternBreaker() {
  const [id, setId] = useState<PatternId>('euler');
  const [counts, setCounts] = useState<Record<PatternId, number>>(START);
  const [picked, setPicked] = useState<number | null>(null);
  const [jump, setJump] = useState<ReturnType<typeof gcdAtFirstFailure> | null>(null);
  const count = counts[id];
  const info = PATTERNS.find((p) => p.id === id)!;
  const cases = useMemo(() => checkPattern(id, count), [id, count]);
  const firstFailure = cases.find((c) => !c.holds) ?? null;
  const failures = cases.filter((c) => !c.holds).length;
  const shown = cases.slice(0, 200);
  const rows = Math.ceil(shown.length / COLS);
  const cell = 22;
  const width = COLS * cell + 8;
  const height = Math.max(1, rows) * cell + 8;
  const inspect = shown.find((c) => c.n === picked) ?? firstFailure ?? cases[cases.length - 1];
  const label = id === 'mersenne' ? 'p' : 'n';

  const choose = (next: PatternId) => {
    setId(next);
    setPicked(null);
  };

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          role="img"
          aria-label={`${cases.length} cases of “${info.claim}” checked; ${failures} fail.`}
        >
          {shown.map((c, k) => {
            const x = 4 + (k % COLS) * cell;
            const y = 4 + Math.floor(k / COLS) * cell;
            const selected = inspect && c.n === inspect.n;
            return (
              <g key={c.n} onClick={() => setPicked(c.n)} style={{ cursor: 'pointer' }}>
                <title>{`${label} = ${c.n}: ${c.detail}`}</title>
                <rect
                  x={x}
                  y={y}
                  width={cell - 3}
                  height={cell - 3}
                  rx={3}
                  fill={c.holds ? INK.holds : INK.fails}
                  opacity={c.holds ? 0.55 : 0.95}
                  stroke={selected ? INK.highlight : 'none'}
                  strokeWidth={2}
                />
                {shown.length <= 100 && (
                  <text x={x + (cell - 3) / 2} y={y + (cell - 3) / 2 + 3.5} fontSize={c.n >= 100 ? 7.5 : 9} fill={INK.background} textAnchor="middle">
                    {c.n}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Claim" options={PATTERNS.map((p) => ({ value: p.id, label: p.label }))} value={id} onValueChange={choose} />
        <LabeledSlider
          label={id === 'mersenne' ? 'Primes p to check' : 'Cases to check'}
          value={count}
          min={1}
          max={SLIDER_MAX[id]}
          onValueChange={(v) => {
            setCounts((c) => ({ ...c, [id]: Math.round(v) }));
            setPicked(null);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={cases.length} label="Cases checked" />
          <DemoStat value={cases.length - failures} label="Cases where it holds (emerald)" tone="emerald" />
          <DemoStat value={firstFailure ? `${label} = ${firstFailure.n}` : 'none yet'} label="First failure (rose)" alarming={!!firstFailure} />
          <DemoStat value={id === 'euler' ? `${Math.round((100 * (cases.length - failures)) / cases.length)}%` : failures} label={id === 'euler' ? 'Share prime' : 'Failures'} />
        </div>
        {inspect && (
          <p className="break-words font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">
            {label} = {inspect.n}: {inspect.detail}
          </p>
        )}
        {id === 'gcd' && (
          <div className="flex flex-wrap items-center gap-3">
            <ActionButton primary onClick={() => setJump(gcdAtFirstFailure())}>
              Test n = 8424…2433
            </ActionButton>
            {jump && (
              <span className="break-words font-mono text-xs [overflow-wrap:anywhere]">
                gcd = {jump.gcd.toString()} ({jump.gcd.toString().length} digits{jump.probablePrime ? ', a probable prime by Miller–Rabin' : ''}); at n − 1 the gcd is{' '}
                {jump.atPrevious.toString()}
              </span>
            )}
          </div>
        )}
        <DemoCallout tone={firstFailure ? 'rose' : 'emerald'}>
          {id === 'euler' && !firstFailure && (
            <>
              Every value so far is prime. Euler noticed this in 1772: n² + n + 41 is prime for all 40 values n = 0, 1, …, 39. Forty cases in a row is far more evidence
              than most people need. Push the slider past 39.
            </>
          )}
          {id === 'euler' && firstFailure && (
            <>
              At n = 40 the value is 1681 = 41 × 41. In hindsight it had to fail there: n² + n = n(n + 1), and at n = 40 or n = 41 one of those two factors is 41, so 41
              divides the whole value. The same happens at every n that is a multiple of 41 or one less than a multiple of 41. Of the first {cases.length} values, {cases.length - failures} are prime.
              The pattern was never a theorem; it was a run of luck with an explanation.
            </>
          )}
          {id === 'fermat' && !firstFailure && (
            <>
              3, 5, 17, 257, 65537: all prime. Pierre de Fermat checked these and wrote in 1640 that he believed every number 2<sup>2ⁿ</sup> + 1 is prime. Add one more case.
            </>
          )}
          {id === 'fermat' && firstFailure && (
            <>
              F₅ = 4,294,967,297 = 641 × 6,700,417, found by Euler in 1732. Every Fermat number checked since has been composite, and nobody knows whether any beyond F₄ is
              prime. The large ones are shown composite by Pépin’s test, which proves a number composite without finding any of its factors: a proof can say more
              than a search.
            </>
          )}
          {id === 'mersenne' && !firstFailure && (
            <>
              2² − 1 = 3, 2³ − 1 = 7, 2⁵ − 1 = 31, 2⁷ − 1 = 127: prime exponents, prime results. Check the fifth prime.
            </>
          )}
          {id === 'mersenne' && firstFailure && (
            <>
              2¹¹ − 1 = 2047 = 23 × 89, so a prime exponent is not enough. The converse does hold, and has a short proof: if p = ab is composite then 2ᵃ − 1 divides 2ᵖ −
              1. Of the first {cases.length} primes, {cases.length - failures} give a prime, each certified by the Lucas–Lehmer test.
            </>
          )}
          {id === 'gcd' && !jump && (
            <>
              {firstFailure
                ? 'A failure in this range would contradict the published value; this should not happen.'
                : `The gcd is 1 for all ${cases.length} cases. It stays 1 far beyond anything you could check by hand or by brute force: test the case below.`}
            </>
          )}
          {id === 'gcd' && jump && (
            <>
              At n = {GCD_FIRST_FAILURE.toString()} the two numbers share the 52-digit prime factor shown. This is the first n where the gcd is not 1, according to OEIS
              A010034. No computer could test every case up to there; the counterexample was found by theory (resultants of polynomials), not by search.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Click a square to see its case. Primality: trial division for Euler’s values, Pépin’s test for Fermat numbers, the Lucas–Lehmer test for 2ᵖ − 1, and BigInt
          arithmetic throughout.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
