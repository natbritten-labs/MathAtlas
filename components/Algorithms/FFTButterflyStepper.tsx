'use client';

import React, { useState, useMemo } from 'react';
import {
  complex,
  fftWithSteps,
  generateButterflyDiagram,
  reverseBits,
  formatComplex,
  Complex,
} from '@/lib/algorithms';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

export function FFTButterflyStepper() {
  const [input, setInput] = useState('1,2,3,4');
  const [currentStage, setCurrentStage] = useState(0);
  const [showBitReverse, setShowBitReverse] = useState(true);

  const inputArray = useMemo(() => {
    const nums = input.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
    // Pad to power of 2
    const n = Math.pow(2, Math.ceil(Math.log2(nums.length)));
    while (nums.length < n) nums.push(0);
    return nums.map(x => complex(x));
  }, [input]);

  const n = inputArray.length;
  const logN = Math.log2(n);
  const stages = Math.ceil(logN);

  const { result, steps } = useMemo(() => {
    return fftWithSteps(inputArray);
  }, [inputArray]);

  const butterflies = useMemo(() => {
    return generateButterflyDiagram(n);
  }, [n]);

  const bitReverseOrder = useMemo(() => {
    return Array.from({ length: n }, (_, i) => ({
      original: i,
      reversed: reverseBits(i, logN),
      binary: i.toString(2).padStart(logN, '0'),
      reversedBinary: reverseBits(i, logN).toString(2).padStart(logN, '0'),
    }));
  }, [n, logN]);

  const stageButterflies = useMemo(() => {
    return butterflies.filter(b => b.stage === currentStage);
  }, [butterflies, currentStage]);

  const boxWidth = 80;
  const boxHeight = 36;
  const stageWidth = 150;
  const verticalGap = 45;

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Input */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">Input sequence:</label>
          <input
            type="text"
            value={input}
            onChange={(e) => { setInput(e.target.value); setCurrentStage(0); }}
            className="bg-gray-700 text-white px-3 py-1 rounded font-mono w-48"
            placeholder="1,2,3,4"
          />
        </div>
        <div className="text-sm text-gray-400">
          n = {n}, log₂(n) = {logN}
        </div>
      </div>

      {/* Stage controls */}
      <div className="flex gap-2 items-center">
        <ActionButton onClick={() => setCurrentStage(0)} disabled={currentStage === 0}>
          Reset
        </ActionButton>
        <ActionButton
          onClick={() => setCurrentStage(s => Math.max(0, s - 1))}
          disabled={currentStage === 0}
        >
          ← Prev
        </ActionButton>
        <ActionButton
          primary
          tone="fuchsia"
          onClick={() => setCurrentStage(s => Math.min(stages, s + 1))}
          disabled={currentStage >= stages}
        >
          Next →
        </ActionButton>
        <span className="text-sm text-gray-400 ml-2">
          Stage {currentStage} / {stages}
        </span>
      </div>

      {/* Bit-reverse permutation */}
      {showBitReverse && (
        <div className="bg-gray-800 rounded p-3">
          <div className="flex justify-between items-center mb-2">
            <h4 className="text-sm font-bold text-fuchsia-400">Bit-Reverse Permutation</h4>
            <button
              onClick={() => setShowBitReverse(false)}
              className="text-xs text-gray-400 hover:text-white"
            >
              Hide
            </button>
          </div>
          <p className="text-xs text-gray-400 mb-2">
            First, reorder input by reversing the binary representation of each index.
          </p>
          <div className="overflow-x-auto">
            <table className="text-xs">
              <thead>
                <tr className="text-gray-400">
                  <th className="px-2">Index</th>
                  <th className="px-2">Binary</th>
                  <th className="px-2">Reversed</th>
                  <th className="px-2">New Index</th>
                  <th className="px-2">Value</th>
                </tr>
              </thead>
              <tbody>
                {bitReverseOrder.map(({ original, reversed, binary, reversedBinary }) => (
                  <tr key={original}>
                    <td className="px-2 text-center">{original}</td>
                    <td className="px-2 text-center font-mono text-blue-400"><MathText>{binary}</MathText></td>
                    <td className="px-2 text-center font-mono text-emerald-400"><MathText>{reversedBinary}</MathText></td>
                    <td className="px-2 text-center">{reversed}</td>
                    <td className="px-2 text-center font-mono"><MathText>{formatComplex(inputArray[original])}</MathText></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Butterfly diagram */}
      <div className="bg-gray-800 rounded p-4 overflow-x-auto">
        <h4 className="text-sm font-bold text-white mb-3">Butterfly Diagram</h4>
        <svg
          width={stageWidth * (stages + 2)}
          height={n * verticalGap + 20}
          className="text-xs"
        >
          {/* Stage labels */}
          <text x={stageWidth / 2} y={15} fill="#9CA3AF" textAnchor="middle">Input</text>
          {Array.from({ length: stages }, (_, s) => (
            <text
              key={s}
              x={stageWidth * (s + 1.5)}
              y={15}
              fill={s + 1 === currentStage ? '#D946EF' : '#9CA3AF'}
              textAnchor="middle"
              fontWeight={s + 1 === currentStage ? 'bold' : 'normal'}
            >
              Stage {s + 1}
            </text>
          ))}
          <text
            x={stageWidth * (stages + 0.5)}
            y={15}
            fill="#9CA3AF"
            textAnchor="middle"
          >
            Output
          </text>

          {/* Draw butterflies for current stage */}
          {stageButterflies.map((bf, i) => {
            const x1 = stageWidth * bf.stage;
            const x2 = stageWidth * (bf.stage + 1);
            const y1 = 30 + bf.topIndex * verticalGap + boxHeight / 2;
            const y2 = 30 + bf.bottomIndex * verticalGap + boxHeight / 2;

            return (
              <g key={i}>
                {/* Top to top (straight) */}
                <line
                  x1={x1 + boxWidth}
                  y1={y1}
                  x2={x2}
                  y2={y1}
                  stroke="#10B981"
                  strokeWidth="2"
                />
                {/* Bottom to bottom (straight) */}
                <line
                  x1={x1 + boxWidth}
                  y1={y2}
                  x2={x2}
                  y2={y2}
                  stroke="#10B981"
                  strokeWidth="2"
                />
                {/* Cross: bottom to top */}
                <line
                  x1={x1 + boxWidth}
                  y1={y2}
                  x2={x2}
                  y2={y1}
                  stroke="#8B5CF6"
                  strokeWidth="2"
                  strokeDasharray="4"
                />
                {/* Cross: top to bottom (negative) */}
                <line
                  x1={x1 + boxWidth}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#F43F5E"
                  strokeWidth="2"
                  strokeDasharray="4"
                />
                {/* Twiddle factor label */}
                <text
                  x={(x1 + boxWidth + x2) / 2}
                  y={(y1 + y2) / 2 - 5}
                  fill="#D946EF"
                  fontSize="10"
                  textAnchor="middle"
                >
                  <SvgMathText>{`ω^{${bf.twiddleExponent}}`}</SvgMathText>
                </text>
              </g>
            );
          })}

          {/* Value boxes at each stage */}
          {Array.from({ length: stages + 2 }, (_, stage) => (
            <g key={stage}>
              {Array.from({ length: n }, (_, i) => {
                const x = stageWidth * stage + (stage > 0 ? 20 : 0);
                const y = 30 + i * verticalGap;

                // Determine value to show
                let value: Complex;
                if (stage === 0) {
                  // Input (bit-reversed)
                  const bitReversed = reverseBits(i, logN);
                  value = inputArray[bitReversed];
                } else if (stage <= currentStage) {
                  // Use computed values up to current stage
                  const stageSteps = steps.filter(s => s.operation === 'combine');
                  const stageData = stageSteps.find(s => s.level === stage);
                  value = stageData?.values[i] || complex(0);
                } else if (stage === stages + 1) {
                  // Final output
                  value = result[i];
                } else {
                  value = complex(0);
                }

                const isCurrent = stage === currentStage || stage === currentStage + 1;

                return (
                  <g key={i}>
                    <rect
                      x={x}
                      y={y}
                      width={boxWidth}
                      height={boxHeight}
                      fill={isCurrent ? '#1F2937' : '#111827'}
                      stroke={isCurrent ? '#D946EF' : '#374151'}
                      strokeWidth={isCurrent ? 2 : 1}
                      rx="4"
                    />
                    <text
                      x={x + boxWidth / 2}
                      y={y + boxHeight / 2 + 4}
                      fill={stage <= currentStage || stage === stages + 1 ? '#E5E7EB' : '#6B7280'}
                      textAnchor="middle"
                      fontSize="10"
                    >
                      <SvgMathText>{stage <= currentStage || stage === 0 || stage === stages + 1
                        ? formatComplex(value)
                        : '?'
                      }</SvgMathText>
                    </text>
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      </div>

      {/* Current stage info */}
      {currentStage > 0 && currentStage <= stages && (
        <div className="bg-fuchsia-900/30 rounded p-3 border border-fuchsia-500">
          <h4 className="font-bold text-fuchsia-400 mb-2">Stage {currentStage} Details</h4>
          <div className="text-sm text-gray-300">
            <p>
              Group size: {Math.pow(2, currentStage)} elements
              ({n / Math.pow(2, currentStage)} groups)
            </p>
            <p>
              Butterflies: {stageButterflies.length} operations
            </p>
            <p className="mt-2">
              Each butterfly computes:
            </p>
            <div className="bg-gray-800 rounded p-2 font-mono text-xs mt-1">
              <div>X[k] = X[k] + ω<sup>exp</sup> · X[k + m/2]</div>
              <div>X[k + m/2] = X[k] - ω<sup>exp</sup> · X[k + m/2]</div>
            </div>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex gap-4 text-xs text-gray-400">
        <div className="flex items-center gap-1">
          <span className="w-4 h-0.5 bg-emerald-500 inline-block"></span>
          <span>Add path</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-4 h-0.5 bg-rose-500 inline-block" style={{ strokeDasharray: '4' }}></span>
          <span>Subtract path</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-4 h-0.5 bg-purple-500 inline-block"></span>
          <span>Multiply by twiddle factor</span>
        </div>
      </div>

      {/* Complexity note */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">Why O(n log n)?</h4>
        <p className="text-sm text-gray-300">
          There are log₂(n) = {stages} stages. Each stage performs n/2 = {n / 2} butterfly operations.
          Total: {stages} × {n / 2} = <strong className="text-fuchsia-400">{stages * n / 2}</strong> operations = O(n log n).
        </p>
      </div>
    </div>
  );
}
