'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const GRAY2 = ['0', '1'];
const GRAY4 = ['00', '01', '11', '10'];

const GROUP_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

function getLayout(vars: number): { rows: string[]; cols: string[]; rowVars: string; colVars: string } {
  if (vars === 2) return { rows: GRAY2, cols: GRAY2, rowVars: 'A', colVars: 'B' };
  if (vars === 3) return { rows: GRAY2, cols: GRAY4, rowVars: 'A', colVars: 'BC' };
  return { rows: GRAY4, cols: GRAY4, rowVars: 'AB', colVars: 'CD' };
}

function cellIndex(r: number, c: number, cols: number): number {
  return r * cols + c;
}

function findGroups(grid: number[], rows: number, cols: number): number[][] {
  const groups: number[][] = [];
  const covered = new Set<number>();

  // Try groups from largest to smallest (powers of 2)
  const sizes: [number, number][] = [];
  for (let rr = rows; rr >= 1; rr = rr >> 1) {
    for (let cc = cols; cc >= 1; cc = cc >> 1) {
      if (rr * cc >= 1) sizes.push([rr, cc]);
    }
  }
  sizes.sort((a, b) => b[0] * b[1] - a[0] * a[1]);

  for (const [rr, cc] of sizes) {
    if (rr * cc < 1) continue;
    for (let r0 = 0; r0 < rows; r0++) {
      for (let c0 = 0; c0 < cols; c0++) {
        const cells: number[] = [];
        let allOnes = true;
        let hasUncovered = false;
        for (let dr = 0; dr < rr && allOnes; dr++) {
          for (let dc = 0; dc < cc && allOnes; dc++) {
            const r = (r0 + dr) % rows;
            const c = (c0 + dc) % cols;
            const idx = cellIndex(r, c, cols);
            if (grid[idx] !== 1) { allOnes = false; break; }
            cells.push(idx);
            if (!covered.has(idx)) hasUncovered = true;
          }
        }
        if (allOnes && hasUncovered && cells.length > 0) {
          groups.push(cells);
          for (const idx of cells) covered.add(idx);
        }
      }
    }
  }
  return groups;
}

function buildSOP(groups: number[][], vars: number, rows: string[], cols: string[], colCount: number): string {
  if (groups.length === 0) return '0';
  const varNames = vars === 2 ? ['A', 'B'] : vars === 3 ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D'];
  const terms: string[] = [];

  for (const group of groups) {
    const bits: (0 | 1 | -1)[] = new Array(vars).fill(-1);
    // Initialize from first cell
    const firstR = Math.floor(group[0] / colCount);
    const firstC = group[0] % colCount;
    const firstBits = (rows[firstR] + cols[firstC]).split('').map(Number);
    for (let v = 0; v < vars; v++) bits[v] = firstBits[v] as 0 | 1;
    // Check which bits differ across cells
    for (const idx of group) {
      const r = Math.floor(idx / colCount);
      const c = idx % colCount;
      const cellBits = (rows[r] + cols[c]).split('').map(Number);
      for (let v = 0; v < vars; v++) {
        if (bits[v] !== -1 && bits[v] !== cellBits[v]) bits[v] = -1;
      }
    }
    const literals: string[] = [];
    for (let v = 0; v < vars; v++) {
      if (bits[v] === 1) literals.push(varNames[v]);
      else if (bits[v] === 0) literals.push(`¬${varNames[v]}`);
    }
    terms.push(literals.length === 0 ? '1' : literals.join(''));
  }
  return terms.join(' ∨ ');
}

export function KarnaughMapDemo() {
  const [vars, setVars] = useState(3);
  const layout = useMemo(() => getLayout(vars), [vars]);
  const totalCells = layout.rows.length * layout.cols.length;
  const [grid, setGrid] = useState<number[]>(() => new Array(16).fill(0));

  const toggleCell = useCallback((idx: number) => {
    setGrid(prev => { const n = [...prev]; n[idx] = n[idx] === 1 ? 0 : 1; return n; });
  }, []);

  const changeVars = useCallback((v: number) => { setVars(v); setGrid(new Array(16).fill(0)); }, []);

  const groups = useMemo(() => findGroups(grid.slice(0, totalCells), layout.rows.length, layout.cols.length), [grid, totalCells, layout]);
  const sop = useMemo(() => buildSOP(groups, vars, layout.rows, layout.cols, layout.cols.length), [groups, vars, layout]);

  const cellSize = 52;
  const labelW = 50;
  const labelH = 40;
  const pad = 20;
  const gridW = layout.cols.length * cellSize;
  const gridH = layout.rows.length * cellSize;
  const svgW = gridW + labelW + pad * 2 + 20;
  const svgH = gridH + labelH + pad * 2 + 70;
  const ox = pad + labelW;
  const oy = pad + labelH;

  // Map cell index to group indices for coloring
  const cellGroups = useMemo(() => {
    const map = new Map<number, number[]>();
    groups.forEach((g, gi) => { for (const idx of g) { const arr = map.get(idx) ?? []; arr.push(gi); map.set(idx, arr); } });
    return map;
  }, [groups]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto" style={{ maxWidth: '100%' }}>
        <rect width={svgW} height={svgH} fill="#0a0a1a" />
        {/* Variable labels */}
        <text x={ox - 8} y={oy - 12} textAnchor="end" fill="#60a5fa" fontSize="13" fontWeight="bold">{layout.rowVars}</text>
        <text x={ox + gridW / 2} y={oy - 24} textAnchor="middle" fill="#60a5fa" fontSize="13" fontWeight="bold">{layout.colVars}</text>
        {/* Column labels */}
        {layout.cols.map((c, i) => (
          <text key={i} x={ox + i * cellSize + cellSize / 2} y={oy - 6} textAnchor="middle" fill="#93c5fd" fontSize="12" fontFamily="monospace">{c}</text>
        ))}
        {/* Row labels */}
        {layout.rows.map((r, i) => (
          <text key={i} x={ox - 8} y={oy + i * cellSize + cellSize / 2 + 4} textAnchor="end" fill="#93c5fd" fontSize="12" fontFamily="monospace">{r}</text>
        ))}
        {/* Grid cells */}
        {layout.rows.map((_, ri) =>
          layout.cols.map((_, ci) => {
            const idx = ri * layout.cols.length + ci;
            const val = grid[idx];
            const gIdxs = cellGroups.get(idx);
            const gColor = gIdxs && gIdxs.length > 0 ? GROUP_COLORS[gIdxs[0] % GROUP_COLORS.length] : undefined;
            return (
              <g key={idx} onClick={() => toggleCell(idx)} style={{ cursor: 'pointer' }}>
                <rect x={ox + ci * cellSize} y={oy + ri * cellSize} width={cellSize} height={cellSize}
                  fill={gColor ? `${gColor}22` : '#111827'} stroke={gColor ?? '#334155'} strokeWidth={gColor ? 2.5 : 1} rx={3} />
                <text x={ox + ci * cellSize + cellSize / 2} y={oy + ri * cellSize + cellSize / 2 + 5}
                  textAnchor="middle" fill={val ? '#e2e8f0' : '#4b5563'} fontSize="16" fontWeight="bold" fontFamily="monospace">{val}</text>
              </g>
            );
          })
        )}
        {/* SOP expression */}
        <text x={svgW / 2} y={oy + gridH + 28} textAnchor="middle" fill="#60a5fa" fontSize="12" fontWeight="bold">
          Simplified SOP: {sop}
        </text>
        <text x={svgW / 2} y={oy + gridH + 48} textAnchor="middle" fill="#94a3b8" fontSize="11">
          Groups: {groups.length} | Cells with 1: {grid.slice(0, totalCells).filter(v => v === 1).length}
        </text>
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">Variables</label>
          <div className="flex gap-1.5">
            {[2, 3, 4].map(v => (
              <ToggleButton pressed={vars === v} onPressedChange={() => changeVars(v)} key={v}>
                {v} vars
              </ToggleButton>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Click cells to toggle 0/1. Adjacent groups of 1s are detected automatically and the simplified Sum of Products is shown below.</p>
      </div>
    </div>
  );
}
