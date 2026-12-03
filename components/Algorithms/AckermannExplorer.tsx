'use client';

import React, { useState, useMemo } from 'react';
import { ackermann, inverseAckermann, ackermannTable } from '@/lib/algorithms';
import { MathText } from '@/components/shared/MathText';

export function AckermannExplorer() {
  const [selectedM, setSelectedM] = useState(2);
  const [selectedN, setSelectedN] = useState(2);

  const table = useMemo(() => ackermannTable(4, 5), []);

  const selectedValue = useMemo(() => {
    if (selectedM <= 4 && selectedN <= 5) {
      return ackermann(selectedM, selectedN);
    }
    return Infinity;
  }, [selectedM, selectedN]);

  // Growth comparison data
  const growthData = useMemo(() => {
    const data: Array<{ n: number; linear: number; exponential: number; ackermann: number | string }> = [];

    for (let i = 0; i <= 5; i++) {
      data.push({
        n: i,
        linear: i,
        exponential: Math.pow(2, i),
        ackermann: i <= 3 ? ackermann(i, i) : '∞',
      });
    }

    return data;
  }, []);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Introduction */}
      <div className="bg-gray-800 rounded p-3 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">The Ackermann Function</h4>
        <div className="text-sm text-gray-300 space-y-1">
          <p>A(0, n) = n + 1</p>
          <p>A(m, 0) = A(m-1, 1) for m &gt; 0</p>
          <p>A(m, n) = A(m-1, A(m, n-1)) for m, n &gt; 0</p>
        </div>
        <p className="text-sm text-gray-400 mt-2">
          This recursively-defined function grows faster than any primitive recursive function.
          A(4, 2) has over 19,000 digits!
        </p>
      </div>

      {/* Interactive table */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Ackermann Values A(m, n)</h4>
        <div className="overflow-x-auto">
          <table className="text-sm">
            <thead>
              <tr>
                <th className="px-3 py-2 text-gray-400">m \ n</th>
                {[0, 1, 2, 3, 4, 5].map(n => (
                  <th key={n} className="px-3 py-2 text-blue-400">{n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map((row, m) => (
                <tr key={m}>
                  <td className="px-3 py-2 text-purple-400 font-bold">{m}</td>
                  {row.map((val, n) => {
                    const isSelected = m === selectedM && n === selectedN;
                    const displayVal = val === Infinity ? '∞' : val > 9999 ? val.toExponential(1) : val;

                    return (
                      <td
                        key={n}
                        onClick={() => { setSelectedM(m); setSelectedN(n); }}
                        className={`px-3 py-2 text-center cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-600 text-white font-bold'
                            : 'hover:bg-gray-700 text-gray-300'
                        }`}
                      >
                        {displayVal}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected value details */}
      <div className="bg-gray-800 rounded p-4 text-center">
        <div className="text-gray-400 mb-2">
          A({selectedM}, {selectedN}) =
        </div>
        <div className="text-4xl font-bold text-emerald-400">
          <MathText>{selectedValue === Infinity ? '∞ (too large)' : selectedValue.toLocaleString()}</MathText>
        </div>
      </div>

      {/* Growth comparison */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Growth Comparison: A(n, n)</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400">
                <th className="px-3 py-2 text-left">n</th>
                <th className="px-3 py-2 text-right">Linear (n)</th>
                <th className="px-3 py-2 text-right">Exponential (2ⁿ)</th>
                <th className="px-3 py-2 text-right">Ackermann A(n,n)</th>
              </tr>
            </thead>
            <tbody>
              {growthData.map(row => (
                <tr key={row.n} className="border-t border-gray-700">
                  <td className="px-3 py-2 text-white">{row.n}</td>
                  <td className="px-3 py-2 text-right text-blue-400">{row.linear}</td>
                  <td className="px-3 py-2 text-right text-amber-400">{row.exponential}</td>
                  <td className="px-3 py-2 text-right text-emerald-400 font-bold">
                    <MathText>{row.ackermann === '∞' ? '∞' : row.ackermann.toLocaleString()}</MathText>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inverse Ackermann */}
      <div className="bg-purple-900/30 rounded p-4">
        <h4 className="text-sm font-bold text-purple-400 mb-2">Inverse Ackermann α(n)</h4>
        <p className="text-sm text-gray-300 mb-3">
          α(n) is the smallest m such that A(m, m) ≥ n. Because Ackermann grows so fast,
          its inverse grows incredibly slowly:
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 10, 1000, 1e15].map(val => (
            <div key={val} className="bg-gray-800 rounded p-2 text-center">
              <div className="text-xs text-gray-400">α({val >= 1000 ? val.toExponential(0) : val})</div>
              <div className="text-xl font-bold text-purple-400">{inverseAckermann(val)}</div>
            </div>
          ))}
        </div>
        <p className="text-sm text-gray-400 mt-3">
          For all practical values of n (even 10<sup>80</sup> atoms in the universe), α(n) ≤ 4.
          This is why Union-Find&apos;s O(α(n)) is effectively O(1).
        </p>
      </div>

      {/* Recursive expansion example */}
      <details className="bg-gray-800 rounded p-3">
        <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
          See A(2, 2) Expansion
        </summary>
        <div className="mt-3 text-xs font-mono text-gray-400 space-y-1">
          <p>A(2, 2) = A(1, A(2, 1))</p>
          <p className="pl-4">A(2, 1) = A(1, A(2, 0)) = A(1, A(1, 1)) = A(1, 3) = 5</p>
          <p className="pl-4">A(1, 5) = A(0, A(1, 4)) = A(0, A(0, A(1, 3))) = ...</p>
          <p className="pl-4">= A(0, A(0, 5)) = A(0, 6) = <span className="text-emerald-400 font-bold">7</span></p>
        </div>
      </details>
    </div>
  );
}
