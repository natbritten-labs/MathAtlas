'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

function getPartitions(n: number): number[][] {
  const result: number[][] = [];
  const partition: number[] = [];
  function generate(remaining: number, maxPart: number) {
    if (remaining === 0) { result.push([...partition]); return; }
    for (let i = Math.min(remaining, maxPart); i >= 1; i--) {
      partition.push(i);
      generate(remaining - i, i);
      partition.pop();
    }
  }
  generate(n, n);
  return result;
}

const ORANGE_SHADES = [
  '#f97316', '#fb923c', '#fdba74', '#fed7aa', '#ffedd5',
  '#ea580c', '#c2410c', '#9a3412',
];

export function FerrersDiagramDemo() {
  const [n, setN] = useState(5);
  const [selected, setSelected] = useState<number | null>(null);

  const partitions = useMemo(() => getPartitions(n), [n]);

  const handleSelect = useCallback((idx: number) => {
    setSelected(prev => prev === idx ? null : idx);
  }, []);

  const renderDiagram = useCallback((parts: number[], size: number, showLabel: boolean) => {
    const rows = parts.length;
    const cols = parts[0] || 0;
    const w = cols * size + 2;
    const h = rows * size + (showLabel ? 18 : 2);
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {parts.map((count, r) =>
          Array.from({ length: count }, (_, c) => (
            <rect
              key={`${r}-${c}`}
              x={1 + c * size}
              y={1 + r * size}
              width={size - 2}
              height={size - 2}
              rx={2}
              fill={ORANGE_SHADES[r % ORANGE_SHADES.length]}
            />
          ))
        )}
        {showLabel && (
          <text x={w / 2} y={h - 3} textAnchor="middle" fontSize={11} fill="#9ca3af">
            ({parts.join(',')})
          </text>
        )}
      </svg>
    );
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="bg-[#0a0a1a] p-4 min-h-[350px]">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-300">
            Partitions of <span className="font-bold text-orange-400">{n}</span>
          </span>
          <span className="text-sm font-mono text-orange-400">
            p({n}) = {partitions.length}
          </span>
        </div>

        {selected !== null && partitions[selected] && (
          <div className="flex flex-col items-center mb-4 p-3 bg-gray-800/60 rounded-lg">
            <span className="text-xs text-gray-400 mb-2">
              Partition: ({partitions[selected].join(', ')})
            </span>
            {renderDiagram(partitions[selected], 28, false)}
            <button
              onClick={() => setSelected(null)}
              className="mt-2 text-xs text-orange-400 hover:text-orange-300"
            >
              Close
            </button>
          </div>
        )}

        <div
          className="grid gap-2 overflow-y-auto max-h-[260px] pr-1"
          style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${Math.max(60, n * 10 + 10)}px, 1fr))` }}
        >
          {partitions.map((parts, idx) => {
            const cellSize = Math.max(5, Math.min(12, 80 / Math.max(parts[0], parts.length)));
            return (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                className={`flex flex-col items-center p-1.5 rounded cursor-pointer transition-colors ${
                  selected === idx
                    ? 'bg-orange-500/20 ring-1 ring-orange-500'
                    : 'bg-gray-800/40 hover:bg-gray-700/60'
                }`}
              >
                {renderDiagram(parts, cellSize, false)}
                <span className="text-[9px] text-gray-500 mt-0.5">
                  ({parts.join(',')})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          n:
          <RangeInput
            min={1}
            max={15}
            value={n}
            onChange={e => { setN(Number(e.target.value)); setSelected(null); }}
            className="w-40"
          />
          <span className="font-mono font-bold text-orange-500 w-6">{n}</span>
        </label>
        <p className="text-xs text-muted-foreground">
          A <strong>Ferrers diagram</strong> represents an integer partition as rows of boxes in descending order.
          Click any partition to enlarge it. The partition function p({n}) counts all ways to write {n} as a sum of positive integers.
        </p>
      </div>
    </div>
  );
}
