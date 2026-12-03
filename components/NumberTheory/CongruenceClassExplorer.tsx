'use client';

import { useState, useMemo } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const CLASS_COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
  '#14b8a6', '#e11d48',
];

export function CongruenceClassExplorer() {
  const [modulus, setModulus] = useState(5);
  const maxNum = 40;

  const numbers = useMemo(
    () => Array.from({ length: maxNum + 1 }, (_, i) => ({
      value: i,
      residue: i % modulus,
    })),
    [modulus]
  );

  const legend = useMemo(
    () => Array.from({ length: modulus }, (_, i) => ({
      residue: i,
      color: CLASS_COLORS[i % CLASS_COLORS.length],
    })),
    [modulus]
  );

  return (
    <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800 space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        Congruence Class Explorer
      </h3>

      {/* Modulus slider */}
      <label className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="w-28 font-medium">Modulus n = {modulus}</span>
        <RangeInput
          min={2}
          max={12}
          value={modulus}
          onChange={(e) => setModulus(Number(e.target.value))}
          className="flex-1"
        />
      </label>

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {legend.map(({ residue, color }) => (
          <div key={residue} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="inline-block h-4 w-4 rounded" style={{ backgroundColor: color }} />
            <span className="font-mono">[{residue}]</span>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Each integer is colored by its residue class mod {modulus}. Numbers with the same color are congruent.
      </p>

      {/* Number line */}
      <div className="overflow-x-auto rounded border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900">
        <div className="flex flex-wrap gap-1.5">
          {numbers.map(({ value, residue }) => {
            const color = CLASS_COLORS[residue % CLASS_COLORS.length];
            return (
              <div key={value}
                className="flex h-8 w-8 items-center justify-center rounded text-xs font-mono font-medium text-white transition-transform hover:scale-110"
                style={{ backgroundColor: color }}
                title={`${value} ≡ ${residue} (mod ${modulus})`}>
                {value}
              </div>
            );
          })}
        </div>
      </div>

      {/* Grouped view */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-foreground/80">
          Grouped by residue class
        </h4>
        {legend.map(({ residue, color }) => {
          const members = numbers.filter((n) => n.residue === residue).map((n) => n.value);
          return (
            <div key={residue} className="flex items-center gap-2 text-xs">
              <span className="inline-block h-3 w-3 rounded" style={{ backgroundColor: color }} />
              <span className="w-8 font-mono font-semibold text-foreground/80">
                [{residue}]
              </span>
              <span className="font-mono text-muted-foreground">
                {'{ '}{members.join(', ')}{' }'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Notation note */}
      <div className="rounded bg-blue-50 px-3 py-2 text-xs text-blue-800 dark:bg-blue-900/20 dark:text-blue-300">
        <strong>Notation:</strong> [a] = {'{ x \u2208 \u2124 : x \u2261 a (mod ' + modulus + ') }'} denotes
        the congruence class of a modulo {modulus}.
      </div>
    </div>
  );
}
