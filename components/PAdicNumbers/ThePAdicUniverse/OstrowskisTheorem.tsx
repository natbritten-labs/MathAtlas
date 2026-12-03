'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { MathText, SvgMathText } from '@/components/shared/MathText';

const PRIMES = [2, 3, 5, 7, 11, 13];

interface CompletionInfo {
  name: string;
  label: string;
  archimedean: boolean;
  ordered: boolean;
  connected: boolean;
  valuationExamples: { number: string; value: string }[];
  description: string;
}

function getCompletionInfo(p: number | 'real'): CompletionInfo {
  if (p === 'real') {
    return {
      name: 'R',
      label: '\u211D (Real Numbers)',
      archimedean: true,
      ordered: true,
      connected: true,
      valuationExamples: [
        { number: '2', value: '|2| = 2' },
        { number: '1/3', value: '|1/3| = 1/3' },
        { number: '-7', value: '|-7| = 7' },
      ],
      description:
        'The real numbers are the unique archimedean completion of Q. They form a connected, ordered field where the usual absolute value measures size.',
    };
  }
  const examples: { number: string; value: string }[] = [
    { number: `${p}`, value: `|${p}|_${p} = 1/${p}` },
  ];
  if (p === 2) {
    examples.push({ number: '3', value: '|3|_2 = 1' });
    examples.push({ number: '12', value: '|12|_2 = 1/4' });
  } else if (p === 3) {
    examples.push({ number: '2', value: '|2|_3 = 1' });
    examples.push({ number: '27', value: '|27|_3 = 1/27' });
  } else if (p === 5) {
    examples.push({ number: '2', value: `|2|_5 = 1` });
    examples.push({ number: '25', value: '|25|_5 = 1/25' });
  } else if (p === 7) {
    examples.push({ number: '2', value: `|2|_7 = 1` });
    examples.push({ number: '49', value: '|49|_7 = 1/49' });
  } else if (p === 11) {
    examples.push({ number: '2', value: `|2|_11 = 1` });
    examples.push({ number: '121', value: '|121|_11 = 1/121' });
  } else {
    examples.push({ number: '2', value: `|2|_${p} = 1` });
    examples.push({ number: `${p * p}`, value: `|${p * p}|_${p} = 1/${p * p}` });
  }

  return {
    name: `Q_${p}`,
    label: `\u211A${subscript(p)} (${p}-adic Numbers)`,
    archimedean: false,
    ordered: false,
    connected: false,
    valuationExamples: examples,
    description: `The ${p}-adic numbers form a non-archimedean, totally disconnected completion of Q. Numbers divisible by ${p} are "small" here.`,
  };
}

function subscript(n: number): string {
  const digits = String(n);
  const subDigits: Record<string, string> = {
    '0': '\u2080', '1': '\u2081', '2': '\u2082', '3': '\u2083', '4': '\u2084',
    '5': '\u2085', '6': '\u2086', '7': '\u2087', '8': '\u2088', '9': '\u2089',
  };
  return digits.split('').map(d => subDigits[d] || d).join('');
}

function computeValuation(n: number, p: number): number {
  if (n === 0) return Infinity;
  let val = 0;
  let m = Math.abs(n);
  while (m % p === 0) {
    val++;
    m = m / p;
  }
  return val;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

function computeRationalValuation(num: number, den: number, p: number): number {
  return computeValuation(num, p) - computeValuation(den, p);
}

function relevantPrimes(num: number, den: number): number[] {
  const primes = new Set<number>();
  const n = Math.abs(num);
  const d = Math.abs(den);
  for (const x of [n, d]) {
    let m = x;
    for (let f = 2; f * f <= m; f++) {
      if (m % f === 0) {
        primes.add(f);
        while (m % f === 0) m = m / f;
      }
      if (m > 1) primes.add(m);
    }
    if (x > 1) {
      // factor the remaining
      let rem = x;
      for (let f = 2; f * f <= rem; f++) {
        if (rem % f === 0) {
          primes.add(f);
          while (rem % f === 0) rem = rem / f;
        }
      }
      if (rem > 1) primes.add(rem);
    }
  }
  return Array.from(primes).sort((a, b) => a - b);
}

export function OstrowskisTheorem() {
  const [selectedCompletion, setSelectedCompletion] = useState<number | 'real'>('real');
  const [productNumerator, setProductNumerator] = useState('12');
  const [productDenominator, setProductDenominator] = useState('1');

  const info = getCompletionInfo(selectedCompletion);

  const num = parseInt(productNumerator) || 0;
  const den = parseInt(productDenominator) || 1;
  const g = den !== 0 ? gcd(Math.abs(num), Math.abs(den)) : 1;
  const simpNum = den !== 0 ? num / g : num;
  const simpDen = den !== 0 ? Math.abs(den) / g : 1;

  // Product formula verification
  const primes = num !== 0 && den !== 0 ? relevantPrimes(Math.abs(num), Math.abs(den)) : [];
  const realAbsValue = simpDen !== 0 ? Math.abs(simpNum) / simpDen : 0;

  const padicValues: { p: number; valuation: number; absValue: number }[] = primes.map(p => {
    const v = computeRationalValuation(Math.abs(simpNum), simpDen, p);
    return { p, valuation: v, absValue: Math.pow(p, -v) };
  });

  const product = num !== 0
    ? realAbsValue * padicValues.reduce((acc, pv) => acc * pv.absValue, 1)
    : 0;

  const handleReset = () => {
    setSelectedCompletion('real');
    setProductNumerator('12');
    setProductDenominator('1');
  };

  // SVG layout for the completions diagram
  const cx = 200;
  const cy = 180;
  const radius = 130;
  const completions: { key: number | 'real'; x: number; y: number; label: string }[] = [];

  // Real at the top
  completions.push({
    key: 'real',
    x: cx,
    y: cy - radius - 10,
    label: '\u211D',
  });

  // Primes arranged around
  const displayPrimes = PRIMES;
  displayPrimes.forEach((p, i) => {
    const angle = -Math.PI / 2 + ((i + 1) / (displayPrimes.length + 1)) * 2 * Math.PI;
    completions.push({
      key: p,
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
      label: `\u211A${subscript(p)}`,
    });
  });

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Ostrowski&apos;s Theorem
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
        Every nontrivial absolute value on the rationals is equivalent to the real absolute value
        or to a p-adic absolute value. Click on a completion to explore its properties.
      </p>

      {/* Completions Diagram */}
      <div className="flex flex-col lg:flex-row gap-6 mb-6">
        <div className="flex-shrink-0">
          <svg
            viewBox="0 0 400 370"
            className="w-full max-w-[400px] mx-auto"
            aria-label="Completions of the rational numbers diagram"
          >
            {/* Center: Q */}
            <circle cx={cx} cy={cy} r={28} className="fill-amber-100 dark:fill-amber-900/40 stroke-amber-500" strokeWidth={2} />
            <text x={cx} y={cy + 6} textAnchor="middle" className="fill-amber-700 dark:fill-amber-300" fontSize="18" fontWeight="bold" fontFamily="serif">
              {'\u211A'}
            </text>

            {/* Lines and nodes */}
            {completions.map((c) => (
              <g key={String(c.key)}>
                {/* Line from center to completion */}
                <line
                  x1={cx}
                  y1={cy}
                  x2={c.x}
                  y2={c.y}
                  className={
                    selectedCompletion === c.key
                      ? 'stroke-amber-500'
                      : 'stroke-gray-300 dark:stroke-gray-600'
                  }
                  strokeWidth={selectedCompletion === c.key ? 2.5 : 1.5}
                  strokeDasharray={selectedCompletion === c.key ? undefined : '4,4'}
                />
                {/* Completion circle */}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={24}
                  className={`cursor-pointer transition-all ${
                    selectedCompletion === c.key
                      ? 'fill-amber-500 stroke-amber-600'
                      : 'fill-gray-100 dark:fill-gray-700 stroke-gray-400 dark:stroke-gray-500 hover:fill-amber-200 dark:hover:fill-amber-900/40'
                  }`}
                  strokeWidth={2}
                  onClick={() => setSelectedCompletion(c.key)}
                />
                <text
                  x={c.x}
                  y={c.y + 5}
                  textAnchor="middle"
                  className={`pointer-events-none ${
                    selectedCompletion === c.key
                      ? 'fill-white'
                      : 'fill-gray-700 dark:fill-gray-300'
                  }`}
                  fontSize="13"
                  fontWeight="bold"
                  fontFamily="serif"
                >
                  <SvgMathText>{c.label}</SvgMathText>
                </text>
                {/* Archimedean / non-archimedean label */}
                {selectedCompletion === c.key && (
                  <text
                    x={c.x}
                    y={c.y + (c.y < cy ? -32 : 40)}
                    textAnchor="middle"
                    className="fill-amber-600 dark:fill-amber-400"
                    fontSize="10"
                    fontWeight="500"
                  >
                    {c.key === 'real' ? 'archimedean' : 'non-archimedean'}
                  </text>
                )}
              </g>
            ))}

            {/* Ellipsis for more primes */}
            <text
              x={cx + radius * Math.cos(-Math.PI / 2 + (7 / 7) * 2 * Math.PI) * 0.85}
              y={cy + radius * Math.sin(-Math.PI / 2 + (7 / 7) * 2 * Math.PI) * 0.85}
              textAnchor="middle"
              className="fill-gray-400 dark:fill-gray-500"
              fontSize="20"
              fontWeight="bold"
            >
              ...
            </text>
          </svg>
        </div>

        {/* Properties panel */}
        <div className="flex-1 min-w-0">
          <div className="bg-primary/10 rounded-lg p-4 mb-4">
            <h4 className="font-semibold text-amber-800 dark:text-amber-200 mb-2">
              <MathText>{info.label}</MathText>
            </h4>
            <p className="text-sm text-foreground/80 mb-3">
              <MathText>{info.description}</MathText>
            </p>
          </div>

          {/* Properties table */}
          <table className="w-full text-sm mb-4">
            <tbody>
              <tr className="border-b border-border">
                <td className="py-2 text-muted-foreground font-medium">Archimedean</td>
                <td className="py-2 text-right">
                  <span className={info.archimedean ? 'text-green-600 dark:text-green-400 font-semibold' : 'text-red-500 dark:text-red-400'}>
                    {info.archimedean ? 'Yes' : 'No'}
                  </span>
                </td>
              </tr>
              <tr className="border-b border-border">
                <td className="py-2 text-muted-foreground font-medium">Ordered</td>
                <td className="py-2 text-right">
                  <span className={info.ordered ? 'text-green-600 dark:text-green-400 font-semibold' : 'text-red-500 dark:text-red-400'}>
                    {info.ordered ? 'Yes' : 'No'}
                  </span>
                </td>
              </tr>
              <tr className="border-b border-border">
                <td className="py-2 text-muted-foreground font-medium">Connected</td>
                <td className="py-2 text-right">
                  <span className={info.connected ? 'text-green-600 dark:text-green-400 font-semibold' : 'text-red-500 dark:text-red-400'}>
                    {info.connected ? 'Yes (continuum)' : 'No (totally disconnected)'}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Valuation examples */}
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Example Absolute Values
            </p>
            {info.valuationExamples.map((ex, i) => (
              <div key={i} className="font-mono text-sm text-foreground/80 bg-gray-50 dark:bg-gray-700/50 rounded px-3 py-1.5">
                <MathText>{ex.value}</MathText>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Product Formula Section */}
      <div className="border-t border-border pt-6">
        <h4 className="font-semibold text-foreground mb-2">
          The Product Formula
        </h4>
        <p className="text-sm text-foreground/80 mb-4">
          For any nonzero rational number q, the product of all absolute values equals 1:
        </p>
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4 text-center font-mono text-lg text-foreground">
          |q|<sub>{'\u221E'}</sub> &middot; {'\u220F'}<sub>p</sub> |q|<sub>p</sub> = 1
        </div>

        <div className="flex flex-wrap gap-3 mb-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Numerator
            </label>
            <input
              type="number"
              value={productNumerator}
              onChange={(e) => setProductNumerator(e.target.value)}
              className="w-24 px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Denominator
            </label>
            <input
              type="number"
              value={productDenominator}
              onChange={(e) => setProductDenominator(e.target.value)}
              className="w-24 px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none font-mono"
            />
          </div>
        </div>

        {num !== 0 && den !== 0 && (
          <div className="bg-primary/10 rounded-lg p-4">
            <p className="text-sm font-medium text-foreground/80 mb-3">
              q = {simpDen === 1 ? simpNum : `${simpNum}/${simpDen}`}
            </p>

            <div className="space-y-2 font-mono text-sm">
              {/* Real absolute value */}
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground w-20">|q|<sub>{'\u221E'}</sub></span>
                <span className="text-gray-400">=</span>
                <span className="text-module font-semibold">
                  {simpDen === 1 ? Math.abs(simpNum) : `${Math.abs(simpNum)}/${simpDen}`}
                </span>
              </div>

              {/* p-adic absolute values */}
              {padicValues.map((pv) => (
                <div key={pv.p} className="flex items-center gap-2">
                  <span className="text-muted-foreground w-20">|q|<MathText>{subscript(pv.p)}</MathText></span>
                  <span className="text-gray-400">=</span>
                  <span className="text-module font-semibold">
                    <MathText>{pv.valuation === 0
                      ? '1'
                      : pv.valuation > 0
                        ? `1/${pv.p ** pv.valuation}`
                        : `${pv.p ** (-pv.valuation)}`}</MathText>
                  </span>
                  <span className="text-gray-400 text-xs">
                    (v<MathText>{subscript(pv.p)}</MathText> = {pv.valuation})
                  </span>
                </div>
              ))}

              {/* Product */}
              <div className="border-t border-border pt-2 mt-2 flex items-center gap-2">
                <span className="text-muted-foreground w-20">Product</span>
                <span className="text-gray-400">=</span>
                <span className={`font-bold text-lg ${
                  Math.abs(product - 1) < 1e-10
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-module'
                }`}>
                  <MathText>{Math.abs(product - 1) < 1e-10 ? '1' : product.toFixed(6)}</MathText>
                </span>
                {Math.abs(product - 1) < 1e-10 && (
                  <span className="text-green-600 dark:text-green-400 text-xs font-medium ml-2">
                    Product formula verified!
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {(num === 0) && (
          <p className="text-sm text-muted-foreground italic">
            Enter a nonzero rational number to verify the product formula.
          </p>
        )}
      </div>
    </div>
  );
}
