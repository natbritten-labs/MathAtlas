'use client';

import React, { useState } from 'react';
import { symmetricGroup3, symmetricGroup4, dihedralGroup, alternatingGroup4, type Permutation } from '@/lib/galois/groups';
import { verifySylowTheorems, relevantPrimes } from '@/lib/group-theory/sylow';
import { MathText } from '@/components/shared/MathText';

const GROUPS: { label: string; getElements: () => Permutation[] }[] = [
  { label: 'S3 (order 6)', getElements: symmetricGroup3 },
  { label: 'D4 (order 8)', getElements: () => dihedralGroup(4) },
  { label: 'D5 (order 10)', getElements: () => dihedralGroup(5) },
  { label: 'A4 (order 12)', getElements: alternatingGroup4 },
  { label: 'D6 (order 12)', getElements: () => dihedralGroup(6) },
  { label: 'S4 (order 24)', getElements: symmetricGroup4 },
];

export function SylowCountingVerifier() {
  const [groupIdx, setGroupIdx] = useState(0);

  const elements = GROUPS[groupIdx].getElements();
  const primes = relevantPrimes(elements.length);
  const results = primes.map(p => verifySylowTheorems(elements, p));

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm font-medium text-foreground/80">Group:</label>
        <select value={groupIdx} onChange={e => setGroupIdx(Number(e.target.value))} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUPS.map((g, i) => <option key={i} value={i}>{g.label}</option>)}
        </select>
        <span className="text-sm text-muted-foreground">|G| = {elements.length}</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground border-b border-border">
              <th className="py-2 px-3">Prime p</th>
              <th className="py-2 px-3">p<sup>k</sup></th>
              <th className="py-2 px-3">n<sub>p</sub></th>
              <th className="py-2 px-3">n<sub>p</sub> | m?</th>
              <th className="py-2 px-3">n<sub>p</sub> = 1 mod p?</th>
              <th className="py-2 px-3">All conjugate?</th>
            </tr>
          </thead>
          <tbody>
            {results.map(r => (
              <tr key={r.prime} className="border-b border-gray-100 dark:border-gray-700/50">
                <td className="py-2 px-3 font-mono font-semibold text-module">{r.prime}</td>
                <td className="py-2 px-3 font-mono">{r.sylowOrder}</td>
                <td className="py-2 px-3 font-mono font-semibold">{r.sylowCount}</td>
                <td className="py-2 px-3">
                  <span className={`text-xs font-semibold ${r.dividesGroupOrder ? 'text-module' : 'text-red-500'}`}>
                    {r.dividesGroupOrder ? 'Yes' : 'No'}
                  </span>
                  <span className="text-xs text-gray-400 ml-1">({r.sylowCount} | {r.groupOrder / r.sylowOrder})</span>
                </td>
                <td className="py-2 px-3">
                  <span className={`text-xs font-semibold ${r.congruentOneMod ? 'text-module' : 'text-red-500'}`}>
                    {r.congruentOneMod ? 'Yes' : 'No'}
                  </span>
                  <span className="text-xs text-gray-400 ml-1">({r.sylowCount} mod {r.prime} = {r.sylowCount % r.prime})</span>
                </td>
                <td className="py-2 px-3">
                  <span className={`text-xs font-semibold ${r.allConjugate ? 'text-module' : 'text-red-500'}`}>
                    {r.allConjugate ? 'Yes' : 'N/A'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary boxes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
        {results.map(r => (
          <div key={r.prime} className="bg-muted/50 rounded-lg p-3">
            <p className="text-sm font-semibold text-foreground/80 mb-1">
              Sylow {r.prime}-subgroups
            </p>
            <p className="text-xs text-muted-foreground">
              <MathText>{r.sylowCount === 1
                ? `Unique Sylow ${r.prime}-subgroup of order ${r.sylowOrder} -- it is normal in G.`
                : `${r.sylowCount} conjugate subgroups of order ${r.sylowOrder}. Not normal individually.`
              }</MathText>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
