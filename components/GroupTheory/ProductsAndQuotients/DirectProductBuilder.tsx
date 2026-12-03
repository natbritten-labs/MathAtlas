'use client';

import React, { useState } from 'react';
import { elementColorMap } from '@/lib/group-theory/cayley-table';
import { MathText } from '@/components/shared/MathText';

export function DirectProductBuilder() {
  const [m, setM] = useState(2);
  const [n, setN] = useState(3);

  // Build Z_m x Z_n manually as pairs
  const order = m * n;
  const pairLabels: string[] = [];
  for (let a = 0; a < m; a++) {
    for (let b = 0; b < n; b++) {
      pairLabels.push(`(${a},${b})`);
    }
  }

  // Multiplication: (a1,b1)*(a2,b2) = ((a1+a2)%m, (b1+b2)%n)
  const table: number[][] = [];
  for (let i = 0; i < order; i++) {
    const row: number[] = [];
    const a1 = Math.floor(i / n), b1 = i % n;
    for (let j = 0; j < order; j++) {
      const a2 = Math.floor(j / n), b2 = j % n;
      row.push(((a1 + a2) % m) * n + ((b1 + b2) % n));
    }
    table.push(row);
  }

  const colors = elementColorMap(order);

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm text-foreground/80">Z</label>
        <select value={m} onChange={e => setM(Number(e.target.value))} className="px-2 py-1 text-sm rounded border border-border bg-white dark:bg-gray-700 text-foreground">
          {[2, 3, 4].map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        <span className="text-gray-500">x</span>
        <label className="text-sm text-foreground/80">Z</label>
        <select value={n} onChange={e => setN(Number(e.target.value))} className="px-2 py-1 text-sm rounded border border-border bg-white dark:bg-gray-700 text-foreground">
          {[2, 3, 4].map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        <span className="text-sm text-muted-foreground">= group of order {order}</span>
      </div>

      <div className="overflow-x-auto">
        <table className="border-collapse mx-auto">
          <thead>
            <tr>
              <th className="w-12 h-8 text-[9px] font-mono text-gray-500">*</th>
              {pairLabels.map((l, j) => (
                <th key={j} className="w-12 h-8 text-[9px] font-mono text-center" style={{ color: colors[j] }}><MathText>{l}</MathText></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row, i) => (
              <tr key={i}>
                <td className="w-12 h-8 text-[9px] font-mono text-center font-semibold" style={{ color: colors[i] }}><MathText>{pairLabels[i]}</MathText></td>
                {row.map((val, j) => (
                  <td key={j} className="w-12 h-8 text-[9px] font-mono text-center border border-border" style={{ backgroundColor: colors[val] + '25', color: colors[val] }}>
                    <MathText>{pairLabels[val]}</MathText>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-center text-muted-foreground">
        Each cell shows (a+a&apos; mod {m}, b+b&apos; mod {n}). The grid-like structure comes from the two factors.
      </p>
    </div>
  );
}
