'use client';

import React, { useState, useMemo } from 'react';
import { solveMasterTheorem, masterTheoremComparison, MASTER_THEOREM_EXAMPLES } from '@/lib/algorithms';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function MasterTheoremVisualizer() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(2);
  const [d, setD] = useState(1);

  const result = useMemo(() => solveMasterTheorem({ a, b, d }), [a, b, d]);
  const comparison = useMemo(() => masterTheoremComparison(a, b, d), [a, b, d]);

  const getCaseColor = (caseNum: 1 | 2 | 3) => {
    switch (caseNum) {
      case 1: return { bg: 'bg-blue-500', text: 'text-blue-400', fill: '#3b82f6' };
      case 2: return { bg: 'bg-emerald-500', text: 'text-emerald-400', fill: '#10b981' };
      case 3: return { bg: 'bg-amber-500', text: 'text-amber-400', fill: '#f59e0b' };
    }
  };

  const caseColors = getCaseColor(result.case);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            a (subproblems): <span className="text-white font-mono">{a}</span>
          </label>
          <RangeInput
            min={1}
            max={9}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            b (size factor): <span className="text-white font-mono">{b}</span>
          </label>
          <RangeInput
            min={2}
            max={5}
            value={b}
            onChange={(e) => setB(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            d (work exponent): <span className="text-white font-mono">{d}</span>
          </label>
          <RangeInput
            min={0}
            max={4}
            step={0.5}
            value={d}
            onChange={(e) => setD(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {/* Recurrence and result */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <div className="text-center">
          <span className="font-mono text-lg">
            T(n) = <span className="text-blue-400">{a}</span>T(n/<span className="text-purple-400">{b}</span>) +
            Θ(n<sup className="text-amber-400">{d}</sup>)
          </span>
        </div>

        <div className="flex justify-center gap-8 text-sm">
          <div>
            <span className="text-gray-400">log</span>
            <sub className="text-purple-400">{b}</sub>
            <span className="text-gray-400">(</span>
            <span className="text-blue-400">{a}</span>
            <span className="text-gray-400">)</span>
            <span className="text-gray-400"> = </span>
            <span className="text-white font-mono"><MathText>{result.logBaseBA.toFixed(3)}</MathText></span>
          </div>
          <div>
            <span className="text-gray-400">d = </span>
            <span className="text-amber-400 font-mono">{d}</span>
          </div>
          <div>
            <span className="text-gray-400">ratio a/b</span>
            <sup>d</sup>
            <span className="text-gray-400"> = </span>
            <span className="text-white font-mono"><MathText>{comparison.ratio.toFixed(3)}</MathText></span>
          </div>
        </div>

        {/* Result */}
        <div className={`text-center p-3 rounded ${caseColors.bg} bg-opacity-20`}>
          <div className={`text-2xl font-bold ${caseColors.text}`}>
            Case {result.case}: <MathText>{result.complexity}</MathText>
          </div>
          <div className="text-sm text-gray-300 mt-2"><MathText>{result.explanation}</MathText></div>
        </div>
      </div>

      {/* Three cases explanation */}
      <div className="grid grid-cols-3 gap-3">
        <div className={`p-3 rounded border-2 ${
          result.case === 1 ? 'border-blue-500 bg-blue-900/20' : 'border-gray-700 bg-gray-800'
        }`}>
          <div className="text-sm font-bold text-blue-400 mb-1">Case 1: Leaf-Dominated</div>
          <div className="text-xs text-gray-400">
            d &lt; log<sub>b</sub>(a)
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Work increases down the tree.
            <br />T(n) = Θ(n<sup>log<sub>b</sub>(a)</sup>)
          </div>
          {result.case === 1 && (
            <div className="mt-2 text-xs text-blue-300">
              Leaves do most work!
            </div>
          )}
        </div>

        <div className={`p-3 rounded border-2 ${
          result.case === 2 ? 'border-emerald-500 bg-emerald-900/20' : 'border-gray-700 bg-gray-800'
        }`}>
          <div className="text-sm font-bold text-emerald-400 mb-1">Case 2: Balanced</div>
          <div className="text-xs text-gray-400">
            d = log<sub>b</sub>(a)
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Same work at each level.
            <br />T(n) = Θ(n<sup>d</sup> log n)
          </div>
          {result.case === 2 && (
            <div className="mt-2 text-xs text-emerald-300">
              Work evenly distributed!
            </div>
          )}
        </div>

        <div className={`p-3 rounded border-2 ${
          result.case === 3 ? 'border-amber-500 bg-amber-900/20' : 'border-gray-700 bg-gray-800'
        }`}>
          <div className="text-sm font-bold text-amber-400 mb-1">Case 3: Root-Dominated</div>
          <div className="text-xs text-gray-400">
            d &gt; log<sub>b</sub>(a)
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Work decreases down the tree.
            <br />T(n) = Θ(n<sup>d</sup>)
          </div>
          {result.case === 3 && (
            <div className="mt-2 text-xs text-amber-300">
              Root does most work!
            </div>
          )}
        </div>
      </div>

      {/* Parameter space visualization */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Parameter Space (for b = {b})</h4>
        <div className="flex justify-center">
          <svg width="300" height="200" className="bg-gray-950 rounded">
            {/* Grid lines */}
            {[0, 1, 2, 3, 4].map(i => (
              <line
                key={`h${i}`}
                x1={30}
                y1={170 - i * 35}
                x2={290}
                y2={170 - i * 35}
                stroke="#374151"
                strokeDasharray="2,2"
              />
            ))}
            {[1, 3, 5, 7, 9].map(i => (
              <line
                key={`v${i}`}
                x1={30 + (i - 1) * 32.5}
                y1={30}
                x2={30 + (i - 1) * 32.5}
                y2={170}
                stroke="#374151"
                strokeDasharray="2,2"
              />
            ))}

            {/* Boundary line: d = log_b(a) */}
            <path
              d={`M 30 ${170} ${Array.from({ length: 9 }, (_, i) => {
                const aVal = i + 1;
                const logBA = Math.log(aVal) / Math.log(b);
                const x = 30 + i * 32.5;
                const y = 170 - logBA * 35;
                return `L ${x} ${Math.max(30, Math.min(170, y))}`;
              }).join(' ')}`}
              stroke="#ffffff"
              strokeWidth="2"
              fill="none"
            />

            {/* Current point */}
            <circle
              cx={30 + (a - 1) * 32.5}
              cy={170 - d * 35}
              r={8}
              fill={caseColors.fill}
              stroke="white"
              strokeWidth={2}
            />

            {/* Axis labels */}
            <text x="160" y="195" textAnchor="middle" fill="#9ca3af" fontSize="11">a (subproblems)</text>
            <text x="15" y="100" textAnchor="middle" fill="#9ca3af" fontSize="11" transform="rotate(-90, 15, 100)">d (work exponent)</text>

            {/* Axis values */}
            {[1, 3, 5, 7, 9].map(i => (
              <text key={`a${i}`} x={30 + (i - 1) * 32.5} y={185} textAnchor="middle" fill="#6b7280" fontSize="9">{i}</text>
            ))}
            {[0, 1, 2, 3, 4].map(i => (
              <text key={`d${i}`} x={22} y={174 - i * 35} textAnchor="end" fill="#6b7280" fontSize="9">{i}</text>
            ))}

            {/* Region labels */}
            <text x={60} y={60} fill="#3b82f6" fontSize="10" opacity={0.7}>Case 1</text>
            <text x={200} y={155} fill="#f59e0b" fontSize="10" opacity={0.7}>Case 3</text>
          </svg>
        </div>
        <div className="text-center text-xs text-gray-500">
          White line: d = log<sub>{b}</sub>(a) — the boundary between cases
        </div>
      </div>

      {/* Common examples */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Common Algorithms</h4>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {MASTER_THEOREM_EXAMPLES.map((example) => {
            const exResult = solveMasterTheorem({ a: example.a, b: example.b, d: example.d });
            const exColors = getCaseColor(exResult.case);
            const isActive = a === example.a && b === example.b && d === example.d;

            return (
              <button
                key={example.name}
                onClick={() => {
                  setA(example.a);
                  setB(example.b);
                  setD(example.d);
                }}
                className={`p-2 rounded text-left transition-colors ${
                  isActive
                    ? `${exColors.bg} bg-opacity-30 border-2 border-current ${exColors.text}`
                    : 'bg-gray-800 hover:bg-gray-700 border border-gray-700'
                }`}
              >
                <div className="font-medium text-sm text-white"><MathText>{example.name}</MathText></div>
                <div className="text-xs font-mono text-gray-400"><MathText>{example.description}</MathText></div>
                <div className={`text-xs mt-1 ${exColors.text}`}>
                  <MathText>{exResult.complexity}</MathText>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
