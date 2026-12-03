'use client';

import React, { useState, useMemo } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * AkraBazziExplorer
 *
 * The Akra-Bazzi method generalizes the Master Theorem to handle:
 * - Unequal subproblem sizes: T(n) = T(n/2) + T(n/3) + f(n)
 * - Non-constant coefficients
 * - Floor/ceiling in arguments
 */

interface SubproblemConfig {
  a: number; // coefficient
  b: number; // size divisor
}

export function AkraBazziExplorer() {
  const [subproblems, setSubproblems] = useState<SubproblemConfig[]>([
    { a: 1, b: 2 },
    { a: 1, b: 3 },
  ]);
  const [d, setD] = useState(1);

  // Find p where Σ a_i / b_i^p = 1
  const findP = useMemo(() => {
    const f = (p: number) =>
      subproblems.reduce((sum, sub) => sum + sub.a / Math.pow(sub.b, p), 0);

    // Binary search for p
    let lo = -5, hi = 10;
    for (let iter = 0; iter < 100; iter++) {
      const mid = (lo + hi) / 2;
      if (f(mid) > 1) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return (lo + hi) / 2;
  }, [subproblems]);

  const sumAtP = useMemo(() =>
    subproblems.reduce((sum, sub) => sum + sub.a / Math.pow(sub.b, findP), 0),
    [subproblems, findP]
  );

  // Determine complexity
  const complexity = useMemo(() => {
    const epsilon = 0.01;
    if (d < findP - epsilon) {
      return {
        text: `Θ(n^${findP.toFixed(2)})`,
        explanation: 'Subproblem work dominates',
        case: 'subproblems',
        color: 'text-blue-400',
      };
    } else if (d > findP + epsilon) {
      return {
        text: `Θ(n^${d})`,
        explanation: 'Divide/combine work dominates',
        case: 'root',
        color: 'text-amber-400',
      };
    } else {
      return {
        text: `Θ(n^${findP.toFixed(2)} log n)`,
        explanation: 'Balanced work across levels',
        case: 'balanced',
        color: 'text-emerald-400',
      };
    }
  }, [d, findP]);

  const addSubproblem = () => {
    if (subproblems.length < 5) {
      setSubproblems([...subproblems, { a: 1, b: 2 }]);
    }
  };

  const removeSubproblem = (index: number) => {
    if (subproblems.length > 1) {
      setSubproblems(subproblems.filter((_, i) => i !== index));
    }
  };

  const updateSubproblem = (index: number, field: 'a' | 'b', value: number) => {
    const updated = [...subproblems];
    updated[index] = { ...updated[index], [field]: value };
    setSubproblems(updated);
  };

  // Preset examples
  const presets = [
    { name: 'Master Theorem', subs: [{ a: 2, b: 2 }], d: 1 },
    { name: 'T(n/2) + T(n/3)', subs: [{ a: 1, b: 2 }, { a: 1, b: 3 }], d: 1 },
    { name: 'Karatsuba-like', subs: [{ a: 2, b: 2 }, { a: 1, b: 2 }], d: 1 },
    { name: 'Strassen-like', subs: [{ a: 4, b: 2 }, { a: 3, b: 2 }], d: 2 },
  ];

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Introduction */}
      <div className="bg-gray-800 rounded p-3 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">Beyond the Master Theorem</h4>
        <p className="text-sm text-gray-300">
          The <span className="text-emerald-400 font-bold">Akra-Bazzi method</span> solves
          recurrences with multiple, differently-sized subproblems:
        </p>
        <div className="font-mono text-center my-2">
          T(n) = Σ a<sub>i</sub> · T(n/b<sub>i</sub>) + f(n)
        </div>
        <p className="text-sm text-gray-300">
          Find <span className="text-purple-400 font-bold">p</span> where
          Σ a<sub>i</sub>/b<sub>i</sub><sup>p</sup> = 1, then compare f(n) to n<sup>p</sup>.
        </p>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => (
          <button
            key={preset.name}
            onClick={() => {
              setSubproblems(preset.subs);
              setD(preset.d);
            }}
            className="px-3 py-1 text-xs rounded-full bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors"
          >
            <MathText>{preset.name}</MathText>
          </button>
        ))}
      </div>

      {/* Subproblem configuration */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <h4 className="text-sm font-medium text-gray-300">Subproblems</h4>
          <ActionButton
            primary
            tone="emerald"
            onClick={addSubproblem}
            disabled={subproblems.length >= 5}
          >
            + Add
          </ActionButton>
        </div>

        {subproblems.map((sub, i) => (
          <div key={i} className="flex items-center gap-4 bg-gray-800 rounded p-2">
            <span className="text-gray-400 text-sm w-16">Term {i + 1}:</span>

            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-400">a<sub>{i + 1}</sub>:</label>
              <input
                type="number"
                min="1"
                max="10"
                value={sub.a}
                onChange={(e) => updateSubproblem(i, 'a', Math.max(1, Number(e.target.value)))}
                className="w-14 px-2 py-1 text-sm bg-gray-700 text-white rounded border border-gray-600"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-400">b<sub>{i + 1}</sub>:</label>
              <input
                type="number"
                min="2"
                max="10"
                value={sub.b}
                onChange={(e) => updateSubproblem(i, 'b', Math.max(2, Number(e.target.value)))}
                className="w-14 px-2 py-1 text-sm bg-gray-700 text-white rounded border border-gray-600"
              />
            </div>

            <span className="text-gray-500 text-sm flex-1">
              → {sub.a} × T(n/{sub.b})
            </span>

            {subproblems.length > 1 && (
              <button
                onClick={() => removeSubproblem(i)}
                className="text-red-400 hover:text-red-300 text-sm"
              >
                ×
              </button>
            )}
          </div>
        ))}

        {/* f(n) configuration */}
        <div className="flex items-center gap-4 bg-gray-800 rounded p-2">
          <span className="text-gray-400 text-sm w-16">f(n):</span>
          <label className="text-xs text-gray-400">d:</label>
          <RangeInput
            min={0}
            max={4}
            step={0.5}
            value={d}
            onChange={(e) => setD(Number(e.target.value))}
            className="w-32"
          />
          <span className="text-amber-400 font-mono">Θ(n{d === 0 ? '⁰' : d === 1 ? '' : <sup>{d}</sup>})</span>
        </div>
      </div>

      {/* Recurrence display */}
      <div className="bg-gray-800 rounded p-3 text-center">
        <span className="font-mono">
          T(n) = {subproblems.map((sub, i) => (
            <span key={i}>
              {i > 0 && ' + '}
              <span className="text-blue-400">{sub.a}</span>
              T(n/<span className="text-purple-400">{sub.b}</span>)
            </span>
          ))} + Θ(n<sup className="text-amber-400">{d}</sup>)
        </span>
      </div>

      {/* Finding p */}
      <div className="bg-gray-800 rounded p-4 space-y-3">
        <h4 className="text-sm font-medium text-white">Finding the Critical Exponent p</h4>

        <div className="text-center">
          <span className="text-gray-400 font-mono">Σ a<sub>i</sub>/b<sub>i</sub><sup>p</sup> = </span>
          {subproblems.map((sub, i) => (
            <span key={i} className="font-mono">
              {i > 0 && <span className="text-gray-400"> + </span>}
              <span className="text-blue-400">{sub.a}</span>
              <span className="text-gray-400">/</span>
              <span className="text-purple-400">{sub.b}</span>
              <sup className="text-gray-400">p</sup>
            </span>
          ))}
          <span className="text-gray-400"> = 1</span>
        </div>

        <div className="flex justify-center items-center gap-4">
          <div className="text-center">
            <div className="text-xs text-gray-400">Solution</div>
            <div className="text-3xl font-bold text-purple-400">p = <MathText>{findP.toFixed(3)}</MathText></div>
          </div>
          <div className="text-center">
            <div className="text-xs text-gray-400">Verification</div>
            <div className="text-lg font-mono text-gray-300">
              Σ = <MathText>{sumAtP.toFixed(4)}</MathText> ≈ 1
            </div>
          </div>
        </div>

        {/* Individual contributions */}
        <div className="flex justify-center gap-4 text-xs">
          {subproblems.map((sub, i) => (
            <div key={i} className="text-center">
              <div className="text-gray-500">{sub.a}/{sub.b}<sup><MathText>{findP.toFixed(2)}</MathText></sup></div>
              <div className="text-gray-400"><MathText>{(sub.a / Math.pow(sub.b, findP)).toFixed(3)}</MathText></div>
            </div>
          ))}
        </div>
      </div>

      {/* Result */}
      <div className={`rounded p-4 text-center ${
        complexity.case === 'subproblems' ? 'bg-blue-900/30' :
        complexity.case === 'root' ? 'bg-amber-900/30' : 'bg-emerald-900/30'
      }`}>
        <div className="text-sm text-gray-400 mb-1">Complexity</div>
        <div className={`text-3xl font-bold ${complexity.color}`}>
          <MathText>{complexity.text}</MathText>
        </div>
        <div className="text-sm text-gray-400 mt-2">
          <MathText>{complexity.explanation}</MathText> (d = {d}, p = <MathText>{findP.toFixed(2)}</MathText>)
        </div>
      </div>

      {/* Comparison with Master Theorem */}
      <details className="bg-gray-800 rounded p-3">
        <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
          Comparison with Master Theorem
        </summary>
        <div className="mt-3 text-sm text-gray-400 space-y-2">
          <p>
            The Master Theorem is a special case of Akra-Bazzi where all subproblems
            have the same size: T(n) = aT(n/b) + f(n).
          </p>
          <p>
            In this case, finding p is simple: a/b<sup>p</sup> = 1 → p = log<sub>b</sub>(a).
          </p>
          <p>
            Akra-Bazzi handles more general recurrences where subproblems may have
            different sizes, like T(n) = T(n/2) + T(n/3) + n.
          </p>
        </div>
      </details>
    </div>
  );
}
