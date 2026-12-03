'use client';

import React, { useState, useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

interface SolvabilityResult {
  place: string;
  solvable: boolean;
  explanation: string;
}

interface PresetExample {
  label: string;
  a: number;
  b: number;
  c: number;
  description: string;
}

const PRESETS: PresetExample[] = [
  { label: 'x\u00B2 + y\u00B2 = 5', a: 1, b: 1, c: 5, description: 'Has solutions everywhere (e.g. x=1, y=2)' },
  { label: 'x\u00B2 + y\u00B2 = 3', a: 1, b: 1, c: 3, description: 'No solution mod 4, blocked at Q\u2082' },
  { label: 'x\u00B2 + y\u00B2 = 2', a: 1, b: 1, c: 2, description: 'Has solutions (x=1, y=1)' },
  { label: 'x\u00B2 + y\u00B2 = 7', a: 1, b: 1, c: 7, description: 'No solution mod 4, blocked at Q\u2082' },
  { label: 'x\u00B2 - y\u00B2 = 1', a: 1, b: -1, c: 1, description: 'Has solutions (x=1, y=0)' },
  { label: '2x\u00B2 + 3y\u00B2 = 1', a: 2, b: 3, c: 1, description: 'Check local solvability at each prime' },
];

const DISPLAY_PRIMES = [2, 3, 5, 7, 11, 13];

function primeFactors(n: number): number[] {
  n = Math.abs(n);
  const out: number[] = [];
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) {
      out.push(d);
      while (n % d === 0) n /= d;
    }
  }
  if (n > 1) out.push(n);
  return out;
}

/** Split n = p^v · u with u coprime to p. */
function stripP(n: number, p: number): { v: number; u: number } {
  let v = 0;
  let u = n;
  while (u % p === 0) {
    u /= p;
    v++;
  }
  return { v, u };
}

/** Legendre symbol (u/p) for odd prime p and u coprime to p. */
function legendreSymbol(u: number, p: number): number {
  const umodp = ((u % p) + p) % p;
  let result = 1;
  let base = umodp;
  let exp = (p - 1) / 2;
  while (exp > 0) {
    if (exp % 2 === 1) result = (result * base) % p;
    base = (base * base) % p;
    exp = Math.floor(exp / 2);
  }
  return result === 1 ? 1 : -1;
}

/** Hilbert symbol (alpha, beta)_p for nonzero integers (Serre, A Course in Arithmetic, III.1). */
function hilbertSymbol(alpha: number, beta: number, p: number): number {
  const { v: i, u } = stripP(alpha, p);
  const { v: j, u: w } = stripP(beta, p);
  if (p === 2) {
    const eps = (m: number) => ((((m - 1) / 2) % 2) + 2) % 2;
    const omega = (m: number) => ((((m * m - 1) / 8) % 2) + 2) % 2;
    const exponent = (eps(u) * eps(w) + i * omega(w) + j * omega(u)) % 2;
    return exponent === 0 ? 1 : -1;
  }
  let s = 1;
  if ((i * j * ((p - 1) / 2)) % 2 === 1) s = -s;
  if (j % 2 === 1) s *= legendreSymbol(u, p);
  if (i % 2 === 1) s *= legendreSymbol(w, p);
  return s;
}

/** Is the nonzero rational q1/q2 a square in Q_p? */
function isSquareInQp(q1: number, q2: number, p: number): boolean {
  const n = stripP(q1, p);
  const d = stripP(q2, p);
  if ((n.v - d.v) % 2 !== 0) return false;
  const unit = n.u * d.u; // same square class as (n.u / d.u)
  if (p === 2) return ((unit % 8) + 8) % 8 === 1;
  return legendreSymbol(unit, p) === 1;
}

/**
 * Check if ax^2 + by^2 = c has a solution in R.
 * If a > 0 and b > 0, need c >= 0.
 * If a < 0 and b < 0, need c <= 0.
 * Otherwise (mixed signs), always solvable in R for any c.
 */
function checkRealSolvability(a: number, b: number, c: number): { solvable: boolean; explanation: string } {
  if (a > 0 && b > 0) {
    if (c > 0) return { solvable: true, explanation: `Both a=${a} and b=${b} are positive, and c=${c} > 0, so real solutions exist.` };
    if (c === 0) return { solvable: true, explanation: 'x = y = 0 is a solution.' };
    return { solvable: false, explanation: `a=${a} > 0 and b=${b} > 0, but c=${c} < 0. Sum of positive terms cannot be negative.` };
  }
  if (a < 0 && b < 0) {
    if (c < 0) return { solvable: true, explanation: `Both a=${a} and b=${b} are negative, and c=${c} < 0, so real solutions exist.` };
    if (c === 0) return { solvable: true, explanation: 'x = y = 0 is a solution.' };
    return { solvable: false, explanation: `a=${a} < 0 and b=${b} < 0, but c=${c} > 0. Sum of negative terms cannot be positive.` };
  }
  if (a === 0 && b === 0) {
    return c === 0
      ? { solvable: true, explanation: 'Every (x, y) is a solution.' }
      : { solvable: false, explanation: `0 = ${c} has no solution.` };
  }
  if (a === 0 || b === 0) {
    const coef = a === 0 ? b : a;
    const ok = c === 0 || c / coef > 0;
    return {
      solvable: ok,
      explanation: ok
        ? `${coef}t² = ${c} has the real solution t = √(${c}/${coef}).`
        : `${coef}t² = ${c} has no real solution since ${c}/${coef} < 0.`,
    };
  }
  // Mixed signs
  return { solvable: true, explanation: 'Mixed signs allow real solutions for any c.' };
}

/**
 * Decide whether ax^2 + by^2 = c has a solution in Q_p.
 * For abc \u2260 0 this is equivalent to the ternary form ax\u00B2 + by\u00B2 \u2212 cz\u00B2 being
 * isotropic over Q_p, i.e. to the Hilbert symbol (\u2212ab, ac)_p being +1.
 * (A brute-force search mod p^k is not enough: it can accept the trivial
 * residue x \u2261 y \u2261 0 when p\u00B2 | c, which proves nothing about Q_p.)
 */
function checkPAdicSolvability(a: number, b: number, c: number, p: number): { solvable: boolean; explanation: string } {
  if (c === 0) {
    return { solvable: true, explanation: 'x = y = 0 is a solution.' };
  }
  if (a === 0 && b === 0) {
    return { solvable: false, explanation: `0 = ${c} has no solution.` };
  }
  if (a === 0 || b === 0) {
    const coef = a === 0 ? b : a;
    const variable = a === 0 ? 'y' : 'x';
    const square = isSquareInQp(c, coef, p);
    return {
      solvable: square,
      explanation: square
        ? `${c}/${coef} is a square in Q_${p}, so ${variable} = \u221A(${c}/${coef}) works.`
        : `${c}/${coef} is not a square in Q_${p} (its p-adic valuation or unit part obstructs).`,
    };
  }
  const h = hilbertSymbol(-a * b, a * c, p);
  return {
    solvable: h === 1,
    explanation:
      h === 1
        ? `Hilbert symbol (\u2212ab, ac)_${p} = +1, so the conic has a point over Q_${p}.`
        : `Hilbert symbol (\u2212ab, ac)_${p} = \u22121, so there is no solution in Q_${p}.`,
  };
}

export function LocalGlobalPrinciple() {
  const [a, setA] = useState(1);
  const [b, setB] = useState(1);
  const [c, setC] = useState(3);

  const results = useMemo(() => {
    const checks: SolvabilityResult[] = [];

    // Real check
    const real = checkRealSolvability(a, b, c);
    checks.push({ place: '\u211D', solvable: real.solvable, explanation: real.explanation });

    // p-adic checks: the standard small primes plus every prime dividing 2abc
    // (at all other primes a nondegenerate conic always has Q_p points)
    const relevant = new Set(DISPLAY_PRIMES);
    for (const n of [2, a, b, c]) {
      for (const q of primeFactors(n)) relevant.add(q);
    }
    const checkPrimes = Array.from(relevant).sort((x, y) => x - y);
    for (const p of checkPrimes) {
      const padic = checkPAdicSolvability(a, b, c, p);
      checks.push({
        place: `\u211A${subscript(p)}`,
        solvable: padic.solvable,
        explanation: padic.explanation,
      });
    }

    return checks;
  }, [a, b, c]);

  const allSolvable = results.every((r) => r.solvable);
  const blockedAt = results.filter((r) => !r.solvable);

  const handleReset = () => {
    setA(1);
    setB(1);
    setC(3);
  };

  const applyPreset = (preset: PresetExample) => {
    setA(preset.a);
    setB(preset.b);
    setC(preset.c);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Local-Global Principle
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        The Hasse-Minkowski theorem says a quadratic form has a rational solution if and only if
        it has a solution in every completion of Q (the reals and all p-adic fields). Enter
        coefficients for <strong>ax&sup2; + by&sup2; = c</strong> and check local solvability.
      </p>

      {/* Preset examples */}
      <div className="mb-4">
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">
          Preset Examples
        </p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset, i) => (
            <ToggleButton
              pressed={a === preset.a && b === preset.b && c === preset.c}
              onPressedChange={() => applyPreset(preset)}
              key={i}
              title={preset.description}
            >
              <MathText>{preset.label}</MathText>
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Input controls */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            a
          </label>
          <input
            type="number"
            value={a}
            onChange={(e) => setA(parseInt(e.target.value) || 0)}
            className="w-20 px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none font-mono"
          />
        </div>
        <div className="flex items-end pb-2">
          <span className="text-muted-foreground font-mono">x&sup2; +</span>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            b
          </label>
          <input
            type="number"
            value={b}
            onChange={(e) => setB(parseInt(e.target.value) || 0)}
            className="w-20 px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none font-mono"
          />
        </div>
        <div className="flex items-end pb-2">
          <span className="text-muted-foreground font-mono">y&sup2; =</span>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            c
          </label>
          <input
            type="number"
            value={c}
            onChange={(e) => setC(parseInt(e.target.value) || 0)}
            className="w-20 px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none font-mono"
          />
        </div>
      </div>

      {/* Equation display */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 mb-6 text-center font-mono text-lg text-foreground">
        {a === 1 ? '' : a === -1 ? '-' : a}x&sup2;{' '}
        {b >= 0 ? '+' : '-'}{' '}
        {Math.abs(b) === 1 ? '' : Math.abs(b)}y&sup2;{' '}
        = {c}
      </div>

      {/* Results checklist */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground/80 mb-3">
          Local Solvability Check
        </h4>
        <div className="space-y-2">
          {results.map((result, i) => (
            <div
              key={i}
              className={`flex items-start gap-3 rounded-lg p-3 transition-all ${
                result.solvable
                  ? 'bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800/30'
                  : 'bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/30'
              }`}
            >
              <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                result.solvable
                  ? 'bg-green-500 text-white'
                  : 'bg-red-500 text-white'
              }`}>
                {result.solvable ? '\u2713' : '\u2717'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold font-mono text-sm text-foreground">
                    <MathText>{result.place}</MathText>
                  </span>
                  <span className={`text-xs font-medium ${
                    result.solvable
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}>
                    {result.solvable ? 'Solvable' : 'Not solvable'}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  <MathText>{result.explanation}</MathText>
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Verdict */}
      <div className={`rounded-lg p-4 ${
        allSolvable
          ? 'bg-green-50 dark:bg-green-900/20 border border-green-300 dark:border-green-700'
          : 'bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-700'
      }`}>
        <h4 className={`font-semibold mb-1 ${
          allSolvable
            ? 'text-green-800 dark:text-green-300'
            : 'text-red-800 dark:text-red-300'
        }`}>
          {allSolvable ? 'Global Solution Exists!' : 'No Global Solution'}
        </h4>
        <p className={`text-sm ${
          allSolvable
            ? 'text-green-700 dark:text-green-400'
            : 'text-red-700 dark:text-red-400'
        }`}>
          <MathText>{allSolvable
            ? 'By the Hasse-Minkowski theorem, since solutions exist in every local completion, a rational solution to this equation exists.'
            : `Blocked at: ${blockedAt.map(r => r.place).join(', ')}. Since there is no solution in ${blockedAt[0]?.place}, the Hasse-Minkowski theorem guarantees no rational solution exists.`
          }</MathText>
        </p>
      </div>

      {/* Visual summary */}
      <div className="mt-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${Math.max(500, 40 + results.length * 65)} 80`}
          className="w-full min-w-[400px]"
          aria-label="Local solvability summary"
        >
          {results.map((result, i) => {
            const x = 30 + i * 65;
            return (
              <g key={i}>
                <circle
                  cx={x}
                  cy={30}
                  r={18}
                  className={result.solvable
                    ? 'fill-green-100 dark:fill-green-900/30 stroke-green-500'
                    : 'fill-red-100 dark:fill-red-900/30 stroke-red-500'
                  }
                  strokeWidth={2}
                />
                <text
                  x={x}
                  y={34}
                  textAnchor="middle"
                  className={result.solvable
                    ? 'fill-green-700 dark:fill-green-400'
                    : 'fill-red-700 dark:fill-red-400'
                  }
                  fontSize="11"
                  fontWeight="bold"
                  fontFamily="serif"
                >
                  {result.solvable ? '\u2713' : '\u2717'}
                </text>
                <text
                  x={x}
                  y={62}
                  textAnchor="middle"
                  className="fill-gray-600 dark:fill-gray-400"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  <SvgMathText>{result.place}</SvgMathText>
                </text>
              </g>
            );
          })}

          {/* Arrow to verdict */}
          <line
            x1={30 + results.length * 65 - 40}
            y1={30}
            x2={30 + results.length * 65 + 10}
            y2={30}
            className="stroke-gray-400 dark:stroke-gray-500"
            strokeWidth={2}
            markerEnd="url(#arrowhead)"
          />
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-gray-400 dark:fill-gray-500" />
            </marker>
          </defs>
          <text
            x={30 + results.length * 65 + 30}
            y={34}
            textAnchor="start"
            className={allSolvable
              ? 'fill-green-600 dark:fill-green-400'
              : 'fill-red-600 dark:fill-red-400'
            }
            fontSize="12"
            fontWeight="bold"
          >
            {allSolvable ? 'Q: Yes' : 'Q: No'}
          </text>
        </svg>
      </div>
    </div>
  );
}

function subscript(n: number): string {
  const digits = String(n);
  const subDigits: Record<string, string> = {
    '0': '\u2080', '1': '\u2081', '2': '\u2082', '3': '\u2083', '4': '\u2084',
    '5': '\u2085', '6': '\u2086', '7': '\u2087', '8': '\u2088', '9': '\u2089',
  };
  return digits.split('').map(d => subDigits[d] || d).join('');
}
