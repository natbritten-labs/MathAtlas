'use client';

import React, { useState, useMemo } from 'react';
import {
  convolveNaive,
  multiplyPolynomials,
  complex,
  fftIterative,
  formatComplex,
} from '@/lib/algorithms';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function PolynomialMultiplicationCompare() {
  const [polyA, setPolyA] = useState('1,2,3');
  const [polyB, setPolyB] = useState('1,1');
  const [view, setView] = useState<'coefficient' | 'pointvalue'>('coefficient');

  const coeffsA = useMemo(() => {
    return polyA.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
  }, [polyA]);

  const coeffsB = useMemo(() => {
    return polyB.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
  }, [polyB]);

  const naiveResult = useMemo(() => {
    if (coeffsA.length === 0 || coeffsB.length === 0) return [];
    return convolveNaive(coeffsA, coeffsB);
  }, [coeffsA, coeffsB]);

  const fftResult = useMemo(() => {
    if (coeffsA.length === 0 || coeffsB.length === 0) return [];
    return multiplyPolynomials(coeffsA, coeffsB);
  }, [coeffsA, coeffsB]);

  // Point-value representations
  const n = Math.max(8, Math.pow(2, Math.ceil(Math.log2(coeffsA.length + coeffsB.length - 1))));

  const pointValueA = useMemo(() => {
    if (coeffsA.length === 0) return [];
    const padded = [...coeffsA.map(x => complex(x))];
    while (padded.length < n) padded.push(complex(0));
    return fftIterative(padded);
  }, [coeffsA, n]);

  const pointValueB = useMemo(() => {
    if (coeffsB.length === 0) return [];
    const padded = [...coeffsB.map(x => complex(x))];
    while (padded.length < n) padded.push(complex(0));
    return fftIterative(padded);
  }, [coeffsB, n]);

  const naiveOps = coeffsA.length * coeffsB.length;
  const fftOps = Math.ceil(3 * n * Math.log2(n)); // 3 FFTs

  const formatPoly = (coeffs: number[]): string => {
    if (coeffs.length === 0) return '0';
    return coeffs
      .map((c, i) => {
        if (Math.abs(c) < 1e-10) return null;
        const sign = c >= 0 ? (i === 0 ? '' : '+') : '-';
        const absC = Math.abs(c);
        const coef = absC === 1 && i > 0 ? '' : absC.toString();
        const term = i === 0 ? '' : i === 1 ? 'x' : `x^${i}`;
        return `${sign}${coef}${term}`;
      })
      .filter(Boolean)
      .join(' ') || '0';
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Input polynomials */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-400 mb-1">
            Polynomial A (coefficients, lowest degree first):
          </label>
          <input
            type="text"
            value={polyA}
            onChange={(e) => setPolyA(e.target.value)}
            className="w-full bg-gray-800 text-white px-3 py-2 rounded font-mono"
            placeholder="1,2,3 means 1 + 2x + 3x²"
          />
          <div className="text-sm text-emerald-400 mt-1">
            A(x) = <MathText>{formatPoly(coeffsA)}</MathText>
          </div>
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">
            Polynomial B (coefficients):
          </label>
          <input
            type="text"
            value={polyB}
            onChange={(e) => setPolyB(e.target.value)}
            className="w-full bg-gray-800 text-white px-3 py-2 rounded font-mono"
            placeholder="1,1 means 1 + x"
          />
          <div className="text-sm text-blue-400 mt-1">
            B(x) = <MathText>{formatPoly(coeffsB)}</MathText>
          </div>
        </div>
      </div>

      {/* View toggle */}
      <div className="flex gap-2">
        <ToggleButton
          pressed={view === 'coefficient'}
          onPressedChange={() => setView('coefficient')}
          tone="fuchsia"
          size="default"
        >
          Coefficient View
        </ToggleButton>
        <ToggleButton
          pressed={view === 'pointvalue'}
          onPressedChange={() => setView('pointvalue')}
          tone="fuchsia"
          size="default"
        >
          Point-Value View
        </ToggleButton>
      </div>

      {view === 'coefficient' ? (
        <>
          {/* Coefficient representation comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-amber-900/30 rounded p-4 border border-amber-500">
              <h4 className="font-bold text-amber-400 mb-2">
                Naive O(n²) Multiplication
              </h4>
              <div className="text-sm text-gray-300 mb-3">
                Multiply each coefficient of A with each coefficient of B, then collect like terms.
              </div>
              <div className="bg-gray-800 rounded p-2 font-mono text-sm">
                <div className="text-gray-400 mb-1">A × B:</div>
                {coeffsA.map((a, i) =>
                  coeffsB.map((b, j) => (
                    <div key={`${i}-${j}`} className="text-xs">
                      {a}·x<sup>{i}</sup> × {b}·x<sup>{j}</sup> = {a * b}·x<sup>{i + j}</sup>
                    </div>
                  ))
                ).flat().slice(0, 8)}
                {coeffsA.length * coeffsB.length > 8 && <div className="text-gray-500">...</div>}
              </div>
              <div className="mt-2 text-amber-400">
                Operations: {naiveOps}
              </div>
            </div>

            <div className="bg-emerald-900/30 rounded p-4 border border-emerald-500">
              <h4 className="font-bold text-emerald-400 mb-2">
                FFT O(n log n) Multiplication
              </h4>
              <div className="text-sm text-gray-300 mb-3">
                Transform to point-value form, multiply pointwise, transform back.
              </div>
              <div className="bg-gray-800 rounded p-2 text-sm">
                <div className="text-gray-400">1. FFT(A) → point-values</div>
                <div className="text-gray-400">2. FFT(B) → point-values</div>
                <div className="text-gray-400">3. Multiply pointwise</div>
                <div className="text-gray-400">4. Inverse FFT → coefficients</div>
              </div>
              <div className="mt-2 text-emerald-400">
                Operations: ~{fftOps}
              </div>
            </div>
          </div>

          {/* Result */}
          <div className="bg-gray-800 rounded p-4">
            <h4 className="font-bold text-white mb-2">Result: A(x) × B(x)</h4>
            <div className="text-lg text-fuchsia-400 font-mono">
              <MathText>{formatPoly(naiveResult)}</MathText>
            </div>
            <div className="mt-2 text-sm text-gray-400">
              Coefficients: [<MathText>{naiveResult.map(c => Math.round(c * 1000) / 1000).join(', ')}</MathText>]
            </div>
            <div className={`mt-2 text-sm ${
              naiveResult.every((c, i) => Math.abs(c - (fftResult[i] || 0)) < 0.001)
                ? 'text-emerald-400'
                : 'text-red-400'
            }`}>
              {naiveResult.every((c, i) => Math.abs(c - (fftResult[i] || 0)) < 0.001)
                ? '✓ Naive and FFT results match'
                : '✗ Results differ'}
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Point-value representation */}
          <div className="bg-fuchsia-900/30 rounded p-4 border border-fuchsia-500">
            <h4 className="font-bold text-fuchsia-400 mb-2">
              Point-Value Representation
            </h4>
            <p className="text-sm text-gray-300 mb-3">
              A polynomial of degree n-1 is uniquely determined by its values at n points.
              FFT evaluates polynomials at the nth roots of unity in O(n log n).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-800 rounded p-3">
                <div className="text-sm text-emerald-400 font-bold mb-2">A evaluated at ω<sub>{n}</sub><sup>k</sup></div>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {pointValueA.slice(0, 8).map((v, k) => (
                    <div key={k} className="text-xs font-mono">
                      A(ω<sup>{k}</sup>) = <MathText>{formatComplex(v)}</MathText>
                    </div>
                  ))}
                  {pointValueA.length > 8 && <div className="text-gray-500 text-xs">...</div>}
                </div>
              </div>

              <div className="bg-gray-800 rounded p-3">
                <div className="text-sm text-blue-400 font-bold mb-2">B evaluated at ω<sub>{n}</sub><sup>k</sup></div>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {pointValueB.slice(0, 8).map((v, k) => (
                    <div key={k} className="text-xs font-mono">
                      B(ω<sup>{k}</sup>) = <MathText>{formatComplex(v)}</MathText>
                    </div>
                  ))}
                  {pointValueB.length > 8 && <div className="text-gray-500 text-xs">...</div>}
                </div>
              </div>
            </div>

            <div className="mt-4 bg-gray-800 rounded p-3">
              <div className="text-sm text-fuchsia-400 font-bold mb-2">
                Pointwise Product: (A × B)(ω<sup>k</sup>) = A(ω<sup>k</sup>) · B(ω<sup>k</sup>)
              </div>
              <div className="max-h-32 overflow-y-auto space-y-1">
                {pointValueA.slice(0, 4).map((a, k) => {
                  const b = pointValueB[k];
                  const product = { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
                  return (
                    <div key={k} className="text-xs font-mono">
                      <MathText>{formatComplex(a)}</MathText> × <MathText>{formatComplex(b)}</MathText> = <MathText>{formatComplex(product)}</MathText>
                    </div>
                  );
                })}
                {pointValueA.length > 4 && <div className="text-gray-500 text-xs">...</div>}
              </div>
            </div>
          </div>

          <div className="bg-gray-800 rounded p-3">
            <h4 className="text-sm font-medium text-white mb-2">The Key Insight</h4>
            <p className="text-sm text-gray-300">
              In <strong>coefficient form</strong>, adding is O(n) but multiplying is O(n²).
              In <strong>point-value form</strong>, both adding and multiplying are O(n)!
              FFT converts between forms in O(n log n), making multiplication O(n log n) overall.
            </p>
          </div>
        </>
      )}

      {/* Complexity comparison */}
      <div className="bg-gray-800 rounded p-4">
        <h4 className="text-sm font-medium text-white mb-3">Complexity Comparison</h4>
        <div className="grid grid-cols-3 gap-4 text-center text-sm">
          <div>
            <div className="text-gray-400">Operation</div>
          </div>
          <div>
            <div className="text-amber-400">Coefficient</div>
          </div>
          <div>
            <div className="text-emerald-400">Point-Value</div>
          </div>

          <div className="text-gray-300">Addition</div>
          <div className="text-amber-400">O(n)</div>
          <div className="text-emerald-400">O(n)</div>

          <div className="text-gray-300">Multiplication</div>
          <div className="text-amber-400">O(n²)</div>
          <div className="text-emerald-400">O(n)</div>

          <div className="text-gray-300">Evaluation</div>
          <div className="text-amber-400">O(n) per point</div>
          <div className="text-emerald-400">O(1) per point</div>

          <div className="text-gray-300">Conversion (FFT)</div>
          <div className="text-fuchsia-400 col-span-2 text-center">O(n log n)</div>
        </div>
      </div>
    </div>
  );
}
