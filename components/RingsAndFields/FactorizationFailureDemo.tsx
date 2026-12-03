'use client';

import React, { useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Factor {
  label: string;
  normLabel: string;
  normValue: number;
  irreducibleReason: string;
}

const FACTORS_A: Factor[] = [
  { label: '2', normLabel: 'N(2) = 4', normValue: 4, irreducibleReason: '4 = 2\u00D72, but no element has norm 2 (a\u00B2+5b\u00B2=2 has no integer solution)' },
  { label: '3', normLabel: 'N(3) = 9', normValue: 9, irreducibleReason: '9 = 3\u00D73, but no element has norm 3 (a\u00B2+5b\u00B2=3 has no integer solution)' },
];

const FACTORS_B: Factor[] = [
  { label: '1+\u221A(\u22125)', normLabel: 'N(1+\u221A(\u22125)) = 1+5 = 6', normValue: 6, irreducibleReason: '6 = 2\u00D73, but no elements of norm 2 or 3 exist, so cannot factor further' },
  { label: '1\u2212\u221A(\u22125)', normLabel: 'N(1\u2212\u221A(\u22125)) = 1+5 = 6', normValue: 6, irreducibleReason: '6 = 2\u00D73, but no elements of norm 2 or 3 exist, so cannot factor further' },
];

export function FactorizationFailureDemo() {
  const [selectedFactor, setSelectedFactor] = useState<Factor | null>(null);
  const [showProof, setShowProof] = useState(false);

  const handleFactorClick = useCallback((f: Factor) => {
    setSelectedFactor((prev) => prev?.label === f.label ? null : f);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox="0 0 700 380" className="w-full" style={{ maxHeight: 400 }}>
        <rect width="700" height="380" className="fill-gray-50 dark:fill-gray-900" />

        {/* Title */}
        <text x="350" y="30" textAnchor="middle" className="fill-emerald-600 dark:fill-emerald-400" fontSize="15" fontWeight="bold" fontFamily="ui-sans-serif, system-ui, sans-serif">
          Two distinct factorizations of 6 in Z[{'√(−5)'}]
        </text>

        {/* Factorization A: 6 = 2 x 3 */}
        <rect x="40" y="50" width="280" height="140" rx="8" className="fill-white dark:fill-gray-800 stroke-gray-200 dark:stroke-gray-700" strokeWidth="1" />
        <text x="180" y="75" textAnchor="middle" className="fill-gray-700 dark:fill-gray-300" fontSize="14" fontWeight="bold" fontFamily="ui-monospace, monospace">
          6 = 2 × 3
        </text>
        {FACTORS_A.map((f, i) => {
          const isSel = selectedFactor?.label === f.label;
          return (
            <g key={f.label} onClick={() => handleFactorClick(f)} style={{ cursor: 'pointer' }}>
              <rect x={60 + i * 130} y={90} width={120} height={45} rx="6"
                fill={isSel ? '#10b981' : 'transparent'}
                stroke={isSel ? '#10b981' : '#6b7280'}
                strokeWidth={isSel ? 2 : 1}
                opacity={isSel ? 0.15 : 1}
              />
              <rect x={60 + i * 130} y={90} width={120} height={45} rx="6"
                fill="transparent" stroke={isSel ? '#10b981' : '#6b7280'}
                strokeWidth={isSel ? 2 : 1}
              />
              <text x={120 + i * 130} y={108} textAnchor="middle"
                className={isSel ? 'fill-emerald-600 dark:fill-emerald-400' : 'fill-gray-700 dark:fill-gray-300'}
                fontSize="16" fontWeight="bold" fontFamily="ui-monospace, monospace">
                {f.label}
              </text>
              <text x={120 + i * 130} y={127} textAnchor="middle" className="fill-gray-500 dark:fill-gray-400" fontSize="10" fontFamily="ui-monospace, monospace">
                {f.normLabel}
              </text>
            </g>
          );
        })}
        <text x="180" y="170" textAnchor="middle" className="fill-gray-500 dark:fill-gray-400" fontSize="10" fontFamily="ui-sans-serif, system-ui, sans-serif">
          Both irreducible (click to see why)
        </text>

        {/* Factorization B: 6 = (1+sqrt(-5))(1-sqrt(-5)) */}
        <rect x="380" y="50" width="280" height="140" rx="8" className="fill-white dark:fill-gray-800 stroke-gray-200 dark:stroke-gray-700" strokeWidth="1" />
        <text x="520" y="75" textAnchor="middle" className="fill-gray-700 dark:fill-gray-300" fontSize="13" fontWeight="bold" fontFamily="ui-monospace, monospace">
          6 = (1+√(−5))(1−√(−5))
        </text>
        {FACTORS_B.map((f, i) => {
          const isSel = selectedFactor?.label === f.label;
          return (
            <g key={f.label} onClick={() => handleFactorClick(f)} style={{ cursor: 'pointer' }}>
              <rect x={395 + i * 130} y={90} width={125} height={45} rx="6"
                fill="transparent" stroke={isSel ? '#10b981' : '#6b7280'}
                strokeWidth={isSel ? 2 : 1}
              />
              <text x={457 + i * 130} y={108} textAnchor="middle"
                className={isSel ? 'fill-emerald-600 dark:fill-emerald-400' : 'fill-gray-700 dark:fill-gray-300'}
                fontSize="13" fontWeight="bold" fontFamily="ui-monospace, monospace">
                {f.label}
              </text>
              <text x={457 + i * 130} y={127} textAnchor="middle" className="fill-gray-500 dark:fill-gray-400" fontSize="10" fontFamily="ui-monospace, monospace">
                {f.normLabel}
              </text>
            </g>
          );
        })}
        <text x="520" y="170" textAnchor="middle" className="fill-gray-500 dark:fill-gray-400" fontSize="10" fontFamily="ui-sans-serif, system-ui, sans-serif">
          Both irreducible (click to see why)
        </text>

        {/* "2 is not prime" box */}
        <rect x="40" y="205" width="620" height="70" rx="8" className="fill-red-50 dark:fill-red-950/30 stroke-red-300 dark:stroke-red-800" strokeWidth="1" />
        <text x="350" y="228" textAnchor="middle" className="fill-red-600 dark:fill-red-400" fontSize="13" fontWeight="bold" fontFamily="ui-sans-serif, system-ui, sans-serif">
          2 is irreducible but NOT prime in Z[√(−5)]
        </text>
        <text x="350" y="248" textAnchor="middle" className="fill-red-500 dark:fill-red-400" fontSize="11" fontFamily="ui-monospace, monospace">
          2 | (1+√(−5))(1−√(−5)) = 6, but 2 ∤ (1+√(−5)) and 2 ∤ (1−√(−5))
        </text>
        <text x="350" y="265" textAnchor="middle" className="fill-gray-500 dark:fill-gray-400" fontSize="10" fontFamily="ui-sans-serif, system-ui, sans-serif">
          In a UFD, irreducible ⟹ prime. This failure means unique factorization fails.
        </text>

        {/* Contrast boxes */}
        <rect x="40" y="290" width="300" height="50" rx="8" className="fill-emerald-50 dark:fill-emerald-950/30 stroke-emerald-300 dark:stroke-emerald-800" strokeWidth="1" />
        <text x="190" y="320" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400" fontSize="14" fontWeight="bold" fontFamily="ui-sans-serif, system-ui, sans-serif">
          Z[i] is a UFD ✓
        </text>

        <rect x="360" y="290" width="300" height="50" rx="8" className="fill-red-50 dark:fill-red-950/30 stroke-red-300 dark:stroke-red-800" strokeWidth="1" />
        <text x="510" y="320" textAnchor="middle" className="fill-red-600 dark:fill-red-400" fontSize="14" fontWeight="bold" fontFamily="ui-sans-serif, system-ui, sans-serif">
          Z[√(−5)] is NOT a UFD ✗
        </text>

        {/* Detail tooltip */}
        {selectedFactor && (
          <g>
            <rect x="100" y="345" width="500" height="28" rx="4" className="fill-gray-800 dark:fill-gray-200" opacity="0.9" />
            <text x="350" y="364" textAnchor="middle" className="fill-white dark:fill-gray-900" fontSize="11" fontFamily="ui-sans-serif, system-ui, sans-serif">
              {selectedFactor.label}: {selectedFactor.irreducibleReason}
            </text>
          </g>
        )}
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <ActionButton
          onClick={() => setShowProof(!showProof)}
          size="default"
          className="font-semibold"
        >
          {showProof ? 'Hide' : 'Show'} why no elements of norm 2 or 3 exist
        </ActionButton>
        {showProof && (
          <div className="text-xs text-muted-foreground space-y-1 font-mono bg-secondary p-3 rounded">
            <p>N(a + b√(−5)) = a² + 5b²</p>
            <p>For norm 2: a² + 5b² = 2. If b ≠ 0, then 5b² ≥ 5 &gt; 2. If b = 0, a² = 2: no integer solution.</p>
            <p>For norm 3: a² + 5b² = 3. If b ≠ 0, then 5b² ≥ 5 &gt; 3. If b = 0, a² = 3: no integer solution.</p>
            <p>Therefore 2, 3, 1±√(−5) are all irreducible (their norms cannot be nontrivially factored).</p>
          </div>
        )}
      </div>
    </div>
  );
}
