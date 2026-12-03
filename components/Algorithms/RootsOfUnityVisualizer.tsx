'use client';

import React, { useState, useMemo } from 'react';
import {
  allRootsOfUnity,
  verifyCancellationLemma,
  verifyHalvingLemma,
  verifySummationLemma,
  formatComplex,
} from '@/lib/algorithms';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function RootsOfUnityVisualizer() {
  const [n, setN] = useState(8);
  const [selectedRoot, setSelectedRoot] = useState(0);
  const [showLemma, setShowLemma] = useState<'cancellation' | 'halving' | 'summation'>('cancellation');

  const roots = useMemo(() => allRootsOfUnity(n), [n]);

  const cancellation = useMemo(() => {
    return verifyCancellationLemma(n, selectedRoot, 2);
  }, [n, selectedRoot]);

  const halving = useMemo(() => {
    return n >= 2 && n % 2 === 0 ? verifyHalvingLemma(n) : null;
  }, [n]);

  const summation = useMemo(() => {
    return verifySummationLemma(n, selectedRoot);
  }, [n, selectedRoot]);

  const circleRadius = 120;
  const centerX = 150;
  const centerY = 150;

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">n (roots):</label>
          <select
            value={n}
            onChange={(e) => {
              setN(Number(e.target.value));
              setSelectedRoot(0);
            }}
            className="bg-gray-700 text-white px-3 py-1 rounded"
          >
            {[2, 3, 4, 5, 6, 8, 10, 12, 16].map(v => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">k (power):</label>
          <select
            value={selectedRoot}
            onChange={(e) => setSelectedRoot(Number(e.target.value))}
            className="bg-gray-700 text-white px-3 py-1 rounded"
          >
            {Array.from({ length: n }, (_, i) => (
              <option key={i} value={i}>ω{[...String(i)].map((digit) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]).join('')}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Unit circle visualization */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <svg width="300" height="300" className="bg-gray-800 rounded">
            {/* Grid */}
            <line x1={centerX} y1="20" x2={centerX} y2="280" stroke="#374151" strokeWidth="1" />
            <line x1="20" y1={centerY} x2="280" y2={centerY} stroke="#374151" strokeWidth="1" />

            {/* Unit circle */}
            <circle
              cx={centerX}
              cy={centerY}
              r={circleRadius}
              fill="none"
              stroke="#4B5563"
              strokeWidth="2"
            />

            {/* Axis labels */}
            <text x="275" y={centerY - 5} fill="#9CA3AF" fontSize="12">Re</text>
            <text x={centerX + 5} y="25" fill="#9CA3AF" fontSize="12">Im</text>

            {/* Connection lines for selected root */}
            {selectedRoot > 0 && (
              <line
                x1={centerX}
                y1={centerY}
                x2={centerX + roots[selectedRoot].re * circleRadius}
                y2={centerY - roots[selectedRoot].im * circleRadius}
                stroke="#8B5CF6"
                strokeWidth="2"
                strokeDasharray="4"
              />
            )}

            {/* Roots of unity */}
            {roots.map((root, i) => {
              const x = centerX + root.re * circleRadius;
              const y = centerY - root.im * circleRadius;
              const isSelected = i === selectedRoot;

              return (
                <g key={i} onClick={() => setSelectedRoot(i)} style={{ cursor: 'pointer' }}>
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 10 : 7}
                    fill={isSelected ? '#8B5CF6' : '#10B981'}
                    stroke={isSelected ? '#C4B5FD' : '#34D399'}
                    strokeWidth="2"
                  />
                  <text
                    x={x + (root.re >= 0 ? 12 : -20)}
                    y={y + (root.im >= 0 ? -8 : 15)}
                    fill="#E5E7EB"
                    fontSize="11"
                  >
                    ω{i > 0 && <tspan baselineShift="super" fontSize="8">{i}</tspan>}
                  </text>
                </g>
              );
            })}

            {/* Origin */}
            <circle cx={centerX} cy={centerY} r="3" fill="#6B7280" />
          </svg>
        </div>

        {/* Selected root info */}
        <div className="flex-1 space-y-3">
          <div className="bg-gray-800 rounded p-3">
            <h4 className="text-sm font-bold text-purple-400 mb-2">
              Selected: ω<sub>{n}</sub><sup>{selectedRoot}</sup>
            </h4>
            <div className="text-sm text-gray-300 space-y-1">
              <div>Value: <span className="text-white font-mono"><MathText>{formatComplex(roots[selectedRoot])}</MathText></span></div>
              <div>Angle: <span className="text-white font-mono"><MathText>{((360 * selectedRoot) / n).toFixed(1)}</MathText>°</span></div>
              <div>
                Formula: e<sup>2πi·{selectedRoot}/{n}</sup> = cos(<MathText>{((360 * selectedRoot) / n).toFixed(0)}</MathText>°) + i·sin(<MathText>{((360 * selectedRoot) / n).toFixed(0)}</MathText>°)
              </div>
            </div>
          </div>

          <div className="bg-gray-800 rounded p-3">
            <h4 className="text-sm font-bold text-emerald-400 mb-2">All {n}th Roots of Unity</h4>
            <div className="grid grid-cols-2 gap-1 text-xs font-mono">
              {roots.map((root, i) => (
                <div
                  key={i}
                  className={`p-1 rounded ${i === selectedRoot ? 'bg-purple-900/50' : ''}`}
                >
                  ω<sup>{i}</sup> = <MathText>{formatComplex(root)}</MathText>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Lemma selector */}
      <div className="flex gap-2">
        <ToggleButton
          pressed={showLemma === 'cancellation'}
          onPressedChange={() => setShowLemma('cancellation')}
          tone="fuchsia"
          size="default"
        >
          Cancellation Lemma
        </ToggleButton>
        <ToggleButton
          pressed={showLemma === 'halving'}
          onPressedChange={() => setShowLemma('halving')}
          tone="fuchsia"
          size="default"
        >
          Halving Lemma
        </ToggleButton>
        <ToggleButton
          pressed={showLemma === 'summation'}
          onPressedChange={() => setShowLemma('summation')}
          tone="fuchsia"
          size="default"
        >
          Summation Lemma
        </ToggleButton>
      </div>

      {/* Lemma demonstrations */}
      {showLemma === 'cancellation' && (
        <div className="bg-fuchsia-900/30 rounded p-4 border border-fuchsia-500">
          <h4 className="font-bold text-fuchsia-400 mb-2">Cancellation Lemma</h4>
          <p className="text-sm text-gray-300 mb-3">
            ω<sub>dn</sub><sup>dk</sup> = ω<sub>n</sub><sup>k</sup> for any positive integer d
          </p>
          <div className="bg-gray-800 rounded p-3 font-mono text-sm">
            <div>With d = 2:</div>
            <div className="ml-4 mt-1">
              ω<sub>{2 * n}</sub><sup>{2 * selectedRoot}</sup> = <MathText>{formatComplex(cancellation.left)}</MathText>
            </div>
            <div className="ml-4">
              ω<sub>{n}</sub><sup>{selectedRoot}</sup> = <MathText>{formatComplex(cancellation.right)}</MathText>
            </div>
            <div className={`mt-2 ${cancellation.equal ? 'text-emerald-400' : 'text-red-400'}`}>
              {cancellation.equal ? '✓ Equal!' : '✗ Not equal (error)'}
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            This lemma lets us relate roots of different orders, crucial for FFT recursion.
          </p>
        </div>
      )}

      {showLemma === 'halving' && halving && (
        <div className="bg-fuchsia-900/30 rounded p-4 border border-fuchsia-500">
          <h4 className="font-bold text-fuchsia-400 mb-2">Halving Lemma</h4>
          <p className="text-sm text-gray-300 mb-3">
            The squares of the n nth roots of unity are the (n/2) (n/2)th roots of unity.
          </p>
          <div className="bg-gray-800 rounded p-3 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-gray-400 mb-1">{n}th roots (squared):</div>
                <div className="font-mono text-xs space-y-0.5">
                  {halving.squared.slice(0, n / 2).map((sq, i) => (
                    <div key={i}>(ω<sup>{i}</sup>)² = <MathText>{formatComplex(sq)}</MathText></div>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-gray-400 mb-1">{n / 2}th roots:</div>
                <div className="font-mono text-xs space-y-0.5">
                  {halving.halvingRoots.map((r, i) => (
                    <div key={i}>ω<sub>{n / 2}</sub><sup>{i}</sup> = <MathText>{formatComplex(r)}</MathText></div>
                  ))}
                </div>
              </div>
            </div>
            <div className={`mt-2 ${halving.valid ? 'text-emerald-400' : 'text-red-400'}`}>
              {halving.valid ? '✓ Halving property verified!' : '✗ Verification failed'}
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            This is why FFT can split a size-n problem into two size-n/2 problems.
          </p>
        </div>
      )}

      {showLemma === 'summation' && (
        <div className="bg-fuchsia-900/30 rounded p-4 border border-fuchsia-500">
          <h4 className="font-bold text-fuchsia-400 mb-2">Summation Lemma</h4>
          <p className="text-sm text-gray-300 mb-3">
            Σ<sub>j=0</sub><sup>n-1</sup> (ω<sub>n</sub><sup>k</sup>)<sup>j</sup> = {'{'}0 if k ≢ 0 (mod n), n if k ≡ 0 (mod n){'}'}
          </p>
          <div className="bg-gray-800 rounded p-3 font-mono text-sm">
            <div>For k = {selectedRoot}:</div>
            <div className="ml-4 mt-1">
              Σ (ω<sub>{n}</sub><sup>{selectedRoot}</sup>)<sup>j</sup> = <MathText>{formatComplex(summation.sum)}</MathText>
            </div>
            <div className="mt-2">
              <span className="text-gray-400">Expected: </span>
              <span><MathText>{summation.expectedZero ? '0 (k not divisible by n)' : `${n} (k divisible by n)`}</MathText></span>
            </div>
            <div className={`mt-1 ${summation.isZero === summation.expectedZero ? 'text-emerald-400' : 'text-red-400'}`}>
              {summation.isZero === summation.expectedZero ? '✓ Verified!' : '✗ Mismatch'}
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            This orthogonality property enables the inverse FFT to recover original coefficients.
          </p>
        </div>
      )}

      {/* Key insight */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">Why Roots of Unity Matter</h4>
        <p className="text-sm text-gray-300">
          Evaluating a degree-(n-1) polynomial at all n roots of unity takes O(n²) naively.
          But the roots have special structure: <strong>ω<sup>k+n/2</sup> = -ω<sup>k</sup></strong>.
          This means half the evaluations share work with the other half, giving O(n log n)!
        </p>
      </div>
    </div>
  );
}
