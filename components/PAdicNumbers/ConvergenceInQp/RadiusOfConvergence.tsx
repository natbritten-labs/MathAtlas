'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

const PRIMES = [2, 3, 5] as const;
const MAX_N = 12;

// Compute v_p(n!) = sum of floor(n/p^k)
function padicValuationFactorial(n: number, p: number): number {
  if (n <= 0) return 0;
  let val = 0;
  let pk = p;
  while (pk <= n) {
    val += Math.floor(n / pk);
    pk *= p;
  }
  return val;
}

function factorial(n: number): number {
  if (n <= 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

// p-adic radius of convergence for exp(x): p^(-1/(p-1))
function convergenceRadius(p: number): number {
  return Math.pow(p, -1 / (p - 1));
}

export function RadiusOfConvergence() {
  const [prime, setPrime] = useState<number>(2);
  const [xInput, setXInput] = useState('1');
  const [xNumerator, setXNumerator] = useState(1);
  const [xDenominator, setXDenominator] = useState(1);
  const [useFraction, setUseFraction] = useState(false);

  const x = useFraction ? xNumerator / xDenominator : parseFloat(xInput) || 0;

  // Compute |x|_p for the given x
  // For simplicity, we work with rational inputs: x = a/b
  function padicAbsRational(num: number, den: number, p: number): number {
    if (num === 0) return 0;
    let vNum = 0;
    let n = Math.abs(Math.round(num));
    while (n > 0 && n % p === 0) { vNum++; n /= p; }
    let vDen = 0;
    let d = Math.abs(Math.round(den));
    while (d > 0 && d % p === 0) { vDen++; d /= p; }
    return Math.pow(p, -(vNum - vDen));
  }

  const padicAbsX = useFraction
    ? padicAbsRational(xNumerator, xDenominator, prime)
    : padicAbsRational(Math.round(x * 1000), 1000, prime);

  const radius = convergenceRadius(prime);

  // Compute table of |x^n/n!| in R and Q_p
  const tableData = useMemo(() => {
    const rows: {
      n: number;
      realTermAbs: number;
      padicTermAbs: number;
      realPartialSum: number;
      vpNFactorial: number;
    }[] = [];
    let realSum = 0;
    const absX = Math.abs(x);

    for (let n = 0; n <= MAX_N; n++) {
      const nFact = factorial(n);
      const realTermAbs = Math.pow(absX, n) / nFact;
      realSum += (n === 0 ? 1 : (Math.pow(x, n) / nFact));

      // |x^n/n!|_p = |x|_p^n * p^(v_p(n!))
      const vpNFact = padicValuationFactorial(n, prime);
      const padicTermAbs = Math.pow(padicAbsX, n) * Math.pow(prime, vpNFact);

      rows.push({
        n,
        realTermAbs,
        padicTermAbs,
        realPartialSum: realSum,
        vpNFactorial: vpNFact,
      });
    }
    return rows;
  }, [x, prime, padicAbsX]);

  // Determine convergence
  const realConverges = true; // exp(x) converges for all real x
  const padicConverges = padicAbsX < radius;
  const padicBoundary = Math.abs(padicAbsX - radius) < 0.001;

  // Check if p-adic terms are growing

  const handleReset = useCallback(() => {
    setPrime(2);
    setXInput('1');
    setXNumerator(1);
    setXDenominator(1);
    setUseFraction(false);
  }, []);

  // Preset x values that are interesting
  const presets = useMemo(() => {
    const p = prime;
    return [
      {
        label: `x = ${p}`,
        num: p,
        den: 1,
        desc:
          p === 2
            ? `|2|_2 = 1/2 = radius -- diverges!`
            : `|${p}|_${p} = 1/${p} < radius -- converges`,
      },
      { label: `x = ${p}^2`, num: p * p, den: 1, desc: `|${p}^2|_${p} = 1/${p}^2 -- converges` },
      { label: 'x = 1', num: 1, den: 1, desc: `|1|_${p} = 1 > radius -- diverges!` },
      { label: `x = 1/${p}`, num: 1, den: p, desc: `|1/${p}|_${p} = ${p} -- diverges!` },
    ];
  }, [prime]);

  // SVG for convergence radius visualization
  const svgWidth = 400;
  const svgHeight = 100;
  const lineY = 50;
  const lineLeft = 40;
  const lineRight = svgWidth - 20;
  const lineWidth = lineRight - lineLeft;

  // Map values to positions on a log scale
  const logScale = (val: number): number => {
    if (val <= 0) return lineLeft;
    const logVal = Math.log10(val);
    // Center around the radius
    const logRadius = Math.log10(radius);
    const range = 3; // show 3 orders of magnitude
    const frac = (logVal - logRadius + range / 2) / range;
    return lineLeft + Math.max(0, Math.min(1, frac)) * lineWidth;
  };

  const radiusPos = logScale(radius);
  const xPos = logScale(padicAbsX);

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Radius of Convergence
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-2">
        The exponential series exp(x) = 1 + x + x&sup2;/2! + x&sup3;/3! + ... converges for all
        real x, but in Q<sub>p</sub> it only converges when |x|<sub>p</sub> &lt; p<sup>&minus;1/(p&minus;1)</sup>.
      </p>
      <p className="text-sm text-foreground/80 mb-4">
        For p = {prime}: radius = {prime}<sup>&minus;1/({prime} &minus; 1)</sup> = <MathText>{radius.toFixed(4)}</MathText>.
        Any x with |x|<sub>{prime}</sub> &ge; <MathText>{radius.toFixed(4)}</MathText> makes exp(x) diverge p-adically.
      </p>

      {/* Controls */}
      <div className="flex flex-wrap items-end gap-4 mb-4">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Prime p
          </label>
          <div className="flex gap-1.5">
            {PRIMES.map((p) => (
              <button
                key={p}
                onClick={() => setPrime(p)}
                className={`w-10 h-10 rounded-lg text-sm font-semibold transition-all ${
                  prime === p
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground/80 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-1">
            <input
              type="checkbox"
              checked={useFraction}
              onChange={(e) => setUseFraction(e.target.checked)}
              className="accent-primary"
            />
            Use fraction input
          </label>
          {useFraction ? (
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={xNumerator}
                onChange={(e) => setXNumerator(parseInt(e.target.value) || 0)}
                className="w-16 px-2 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-amber-400 outline-none"
              />
              <span className="text-muted-foreground font-bold">/</span>
              <input
                type="number"
                value={xDenominator}
                onChange={(e) => setXDenominator(parseInt(e.target.value) || 1)}
                min={1}
                className="w-16 px-2 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-amber-400 outline-none"
              />
            </div>
          ) : (
            <input
              type="number"
              value={xInput}
              onChange={(e) => setXInput(e.target.value)}
              step="any"
              className="w-24 px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-amber-400 outline-none"
            />
          )}
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2 mb-6">
        {presets.map((preset, i) => (
          <ActionButton
            onClick={() => {
              setUseFraction(true);
              setXNumerator(preset.num);
              setXDenominator(preset.den);
            }}
            key={i}
            title={preset.desc}
          >
            <MathText>{preset.label}</MathText>
          </ActionButton>
        ))}
      </div>

      {/* Convergence status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <div className={`p-3 rounded-lg border ${realConverges ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'}`}>
          <div className="text-xs font-semibold text-muted-foreground mb-1">In R</div>
          <div className={`text-sm font-bold ${realConverges ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
            {realConverges ? 'CONVERGES' : 'DIVERGES'}
          </div>
          <div className="text-xs text-muted-foreground">
            exp({x}) = <MathText>{Math.exp(x).toFixed(4)}</MathText> (radius = infinity)
          </div>
        </div>
        <div className={`p-3 rounded-lg border ${padicConverges ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'}`}>
          <div className="text-xs font-semibold text-muted-foreground mb-1">In Q<sub>{prime}</sub></div>
          <div className={`text-sm font-bold ${padicConverges ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
            {padicBoundary ? 'BOUNDARY' : padicConverges ? 'CONVERGES' : 'DIVERGES'}
          </div>
          <div className="text-xs text-muted-foreground">
            |x|<sub>{prime}</sub> = <MathText>{padicAbsX.toFixed(4)}</MathText> {padicConverges ? '<' : '>='} <MathText>{radius.toFixed(4)}</MathText> = radius
          </div>
        </div>
      </div>

      {/* Radius visualization */}
      <div className="mb-4">
        <h4 className="text-sm font-semibold text-foreground/80 mb-2">
          Convergence Radius in Q<sub>{prime}</sub>
        </h4>
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full bg-gray-50 dark:bg-gray-700/30 rounded-lg">
          {/* Convergence region */}
          <rect
            x={lineLeft} y={lineY - 18}
            width={Math.max(radiusPos - lineLeft, 0)} height={36}
            fill="#dcfce7" opacity={0.5} rx={4}
          />
          <rect
            x={radiusPos} y={lineY - 18}
            width={Math.max(lineRight - radiusPos, 0)} height={36}
            fill="#fecaca" opacity={0.3} rx={4}
          />

          {/* Labels */}
          <text x={Math.max(lineLeft + 5, (lineLeft + radiusPos) / 2)} y={lineY - 22} fontSize={9} fill="#16a34a" textAnchor="middle" fontWeight="bold">
            Converges
          </text>
          <text x={Math.min(lineRight - 5, (radiusPos + lineRight) / 2)} y={lineY - 22} fontSize={9} fill="#dc2626" textAnchor="middle" fontWeight="bold">
            Diverges
          </text>

          {/* Number line */}
          <line x1={lineLeft} y1={lineY} x2={lineRight} y2={lineY} stroke="currentColor" strokeWidth={1.5} className="text-muted-foreground" />

          {/* Radius marker */}
          <line x1={radiusPos} y1={lineY - 16} x2={radiusPos} y2={lineY + 16} stroke="#d97706" strokeWidth={2} strokeDasharray="4,2" />
          <text x={radiusPos} y={lineY + 28} textAnchor="middle" fontSize={9} fill="#d97706" fontWeight="bold">
            r = <SvgMathText>{radius.toFixed(3)}</SvgMathText>
          </text>

          {/* Zero marker */}
          <circle cx={lineLeft} cy={lineY} r={3} fill="currentColor" className="text-muted-foreground" />
          <text x={lineLeft} y={lineY + 16} textAnchor="middle" fontSize={8} fill="currentColor" className="text-muted-foreground">0</text>

          {/* x marker */}
          {padicAbsX > 0 && (
            <g>
              <circle cx={xPos} cy={lineY} r={6} fill={padicConverges ? '#22c55e' : '#ef4444'} stroke="white" strokeWidth={2} />
              <text x={xPos} y={lineY - 10} textAnchor="middle" fontSize={9} fill={padicConverges ? '#16a34a' : '#dc2626'} fontWeight="bold">
                |x|=<SvgMathText>{padicAbsX.toFixed(3)}</SvgMathText>
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Term table */}
      <div className="overflow-x-auto max-h-64 overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-card">
            <tr className="border-b border-border">
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">n</th>
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">|x<sup>n</sup>/n!| (R)</th>
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">|x<sup>n</sup>/n!|<sub>{prime}</sub></th>
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">v<sub>{prime}</sub>(n!)</th>
            </tr>
          </thead>
          <tbody>
            {tableData.map((row, i) => {
              const prevPadic = i > 0 ? tableData[i - 1].padicTermAbs : 0;
              const isGrowing = i > 0 && row.padicTermAbs > prevPadic && !padicConverges;
              return (
                <tr key={i} className={`border-b border-gray-100 dark:border-gray-700 ${isGrowing ? 'bg-red-50 dark:bg-red-900/10' : ''}`}>
                  <td className="py-1 px-2 font-mono text-foreground/80">{row.n}</td>
                  <td className="py-1 px-2 font-mono text-foreground/80">
                    <MathText>{row.realTermAbs >= 0.0001 ? row.realTermAbs.toFixed(6) : row.realTermAbs.toExponential(2)}</MathText>
                  </td>
                  <td className={`py-1 px-2 font-mono ${isGrowing ? 'text-red-600 dark:text-red-400 font-bold' : 'text-foreground/80'}`}>
                    <MathText>{row.padicTermAbs >= 0.0001 ? row.padicTermAbs.toFixed(6) : row.padicTermAbs.toExponential(2)}</MathText>
                    {isGrowing && ' (growing!)'}
                  </td>
                  <td className="py-1 px-2 font-mono text-foreground/80">{row.vpNFactorial}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
