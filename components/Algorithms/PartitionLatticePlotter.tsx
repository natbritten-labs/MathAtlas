'use client';

import React, { useState, useMemo } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

// Bell numbers: number of partitions of a set with n elements
function bellNumbers(maxN: number): number[] {
  const bell: number[][] = Array.from({ length: maxN + 1 }, () => []);

  bell[0] = [1];

  for (let n = 1; n <= maxN; n++) {
    // First element is last element of previous row
    bell[n][0] = bell[n - 1][n - 1];

    // Fill rest using Bell triangle rule
    for (let k = 1; k <= n; k++) {
      bell[n][k] = bell[n - 1][k - 1] + bell[n][k - 1];
    }
  }

  // B_n is the first element of row n
  return bell.map((row) => row[0]);
}

// Stirling numbers of the second kind: S(n,k) = ways to partition n elements into k non-empty subsets
function stirling2(n: number, k: number, memo: Map<string, number> = new Map()): number {
  const key = `${n},${k}`;
  if (memo.has(key)) return memo.get(key)!;

  if (k === 0) return n === 0 ? 1 : 0;
  if (k > n) return 0;
  if (k === n) return 1;
  if (k === 1) return 1;

  const result = k * stirling2(n - 1, k, memo) + stirling2(n - 1, k - 1, memo);
  memo.set(key, result);
  return result;
}

// Generate all partitions of a set
interface Partition {
  blocks: number[][];
}

function generatePartitions(n: number): Partition[] {
  if (n === 0) return [{ blocks: [] }];
  if (n === 1) return [{ blocks: [[1]] }];

  const partitions: Partition[] = [];

  // Recursive approach: place element n in each possible way
  const subPartitions = generatePartitions(n - 1);

  for (const sub of subPartitions) {
    // Add n to each existing block
    for (let i = 0; i < sub.blocks.length; i++) {
      const newBlocks = sub.blocks.map((block, j) =>
        j === i ? [...block, n] : [...block]
      );
      partitions.push({ blocks: newBlocks });
    }

    // Create a new block with just n
    partitions.push({
      blocks: [...sub.blocks.map((b) => [...b]), [n]],
    });
  }

  return partitions;
}

function partitionToString(p: Partition): string {
  return p.blocks.map((block) => `{${block.join(',')}}`).join(' ');
}

export function PartitionLatticePlotter() {
  const [n, setN] = useState(4);
  const [selectedK, setSelectedK] = useState<number | null>(null);

  const bells = useMemo(() => bellNumbers(n), [n]);
  const partitions = useMemo(() => (n <= 5 ? generatePartitions(n) : []), [n]);

  // Group partitions by number of blocks
  const partitionsByK = useMemo(() => {
    const groups = new Map<number, Partition[]>();
    for (const p of partitions) {
      const k = p.blocks.length;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(p);
    }
    return groups;
  }, [partitions]);

  // Stirling triangle
  const stirlingTriangle = useMemo(() => {
    const triangle: number[][] = [];
    for (let i = 0; i <= n; i++) {
      const row: number[] = [];
      for (let k = 0; k <= i; k++) {
        row.push(stirling2(i, k));
      }
      triangle.push(row);
    }
    return triangle;
  }, [n]);

  return (
    <div className="bg-card rounded-lg p-6 border border-border">
      {/* Controls */}
      <div className="flex gap-4 mb-6 items-center">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Set size n = {n}
          </label>
          <RangeInput
            min={1}
            max={6}
            value={n}
            onChange={(e) => {
              setN(Number(e.target.value));
              setSelectedK(null);
            }}
            className="w-40"
          />
        </div>
        <div className="text-sm text-muted-foreground">
          Set: {`{${Array.from({ length: n }, (_, i) => i + 1).join(', ')}}`}
        </div>
      </div>

      {/* Bell Number Display */}
      <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-sm text-emerald-700 dark:text-emerald-300">
              B<sub>{n}</sub> =
            </span>
            <span className="ml-2 text-2xl font-bold text-emerald-800 dark:text-emerald-200">
              {bells[n]}
            </span>
          </div>
          <div className="text-sm text-muted-foreground">
            = total number of ways to partition {n} element{n !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Stirling Triangle */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground/80 mb-3">
          Stirling Numbers of the Second Kind S(n, k)
        </h4>
        <p className="text-xs text-muted-foreground mb-3">
          S(n, k) = number of ways to partition n elements into exactly k non-empty blocks
        </p>
        <div className="overflow-x-auto">
          <table className="text-sm font-mono">
            <thead>
              <tr>
                <th className="px-2 py-1 text-gray-500">n\k</th>
                {Array.from({ length: n + 1 }, (_, k) => (
                  <th
                    key={k}
                    className={`px-2 py-1 cursor-pointer transition-colors ${
                      selectedK === k
                        ? 'bg-emerald-200 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-200'
                        : 'text-gray-500 hover:bg-muted/50'
                    }`}
                    onClick={() => setSelectedK(selectedK === k ? null : k)}
                  >
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stirlingTriangle.map((row, i) => (
                <tr key={i}>
                  <td className="px-2 py-1 text-gray-500 font-medium">{i}</td>
                  {row.map((val, k) => (
                    <td
                      key={k}
                      className={`px-2 py-1 text-center transition-colors ${
                        selectedK === k
                          ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-bold'
                          : val === 0
                            ? 'text-gray-300 dark:text-gray-600'
                            : 'text-foreground/80'
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                  {/* Pad remaining columns */}
                  {Array.from({ length: n + 1 - row.length }, (_, j) => (
                    <td key={`pad-${j}`} className="px-2 py-1 text-gray-300 dark:text-gray-600">
                      0
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-2 text-xs text-muted-foreground">
          Row sums = Bell numbers: {stirlingTriangle.map((row) => row.reduce((a, b) => a + b, 0)).join(', ')}
        </div>
      </div>

      {/* Partitions Visualization */}
      {n <= 5 && (
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-foreground/80 mb-3">
            All Partitions of {`{1, ..., ${n}}`}
            {selectedK !== null && ` with ${selectedK} block${selectedK !== 1 ? 's' : ''}`}
          </h4>
          <div className="space-y-4">
            {Array.from(partitionsByK.entries())
              .sort((a, b) => a[0] - b[0])
              .filter(([k]) => selectedK === null || k === selectedK)
              .map(([k, parts]) => (
                <div key={k} className="p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      k = {k} blocks
                    </span>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400">
                      (S({n}, {k}) = {parts.length})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {parts.map((p, i) => (
                      <div
                        key={i}
                        className="px-2 py-1 bg-card rounded border border-border text-sm font-mono"
                      >
                        {partitionToString(p)}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {n > 5 && (
        <div className="mb-6 p-4 bg-muted/50 rounded-lg text-center text-muted-foreground">
          (Partition listing disabled for n &gt; 5 due to size)
        </div>
      )}

      {/* Bell Triangle */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground/80 mb-3">
          Bell Triangle (First {n + 1} rows)
        </h4>
        <div className="overflow-x-auto">
          <div className="inline-block">
            {bells.map((_, i) => {
              // Compute Bell triangle row
              const bellRow: number[] = [];
              if (i === 0) {
                bellRow.push(1);
              } else {
                // First element is last element of previous computation
                let prev = [1];
                for (let r = 1; r <= i; r++) {
                  const curr = [prev[prev.length - 1]];
                  for (let c = 1; c <= r; c++) {
                    curr.push(prev[c - 1] + curr[c - 1]);
                  }
                  prev = curr;
                }
                bellRow.push(...prev);
              }

              return (
                <div key={i} className="flex justify-center gap-2 my-1">
                  {bellRow.slice(0, i + 1).map((val, j) => (
                    <span
                      key={j}
                      className={`w-10 text-center text-sm font-mono ${
                        j === 0 ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
                      }`}
                    >
                      {val}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          First element of each row = Bell number B<sub>n</sub>
        </p>
      </div>

      {/* Key Insight */}
      <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-1">
          Combinatorial Explosion
        </h4>
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Bell numbers grow super-exponentially: B<sub>1</sub>=1, B<sub>5</sub>=52, B<sub>10</sub>=115,975.
          This rapid growth appears in clustering problems, database query optimization, and anywhere
          we need to consider all possible groupings.
        </p>
      </div>
    </div>
  );
}
