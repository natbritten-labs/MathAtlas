'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

function catalanNumber(n: number): number {
  let c = 1;
  for (let i = 0; i < n; i++) c = (c * 2 * (2 * i + 1)) / (i + 2);
  return Math.round(c);
}

function generateBalancedParens(n: number): string[] {
  const results: string[] = [];
  const build = (s: string, open: number, close: number) => {
    if (open === n && close === n) { results.push(s); return; }
    if (open < n) build(s + '(', open + 1, close);
    if (close < open) build(s + ')', open, close + 1);
  };
  build('', 0, 0);
  return results;
}

interface TreeNode {
  left: TreeNode | null;
  right: TreeNode | null;
}

function parensToTree(s: string): TreeNode {
  // Map balanced parens to full binary tree
  // Empty string -> leaf, (A)B -> node with left=A, right=B
  if (s.length === 0) return { left: null, right: null };
  // Find matching close paren for first open
  let depth = 0, matchIdx = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else depth--;
    if (depth === 0) { matchIdx = i; break; }
  }
  const inside = s.slice(1, matchIdx);
  const rest = s.slice(matchIdx + 1);
  return { left: parensToTree(inside), right: parensToTree(rest) };
}

function parensToDyckPath(s: string): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [{ x: 0, y: 0 }];
  let x = 0, y = 0;
  for (const c of s) {
    x++;
    y += c === '(' ? 1 : -1;
    pts.push({ x, y });
  }
  return pts;
}

function treeLayout(node: TreeNode, x: number, y: number, spread: number): { cx: number; cy: number; left?: ReturnType<typeof treeLayout>; right?: ReturnType<typeof treeLayout>; isLeaf: boolean } {
  const isLeaf = node.left === null && node.right === null;
  if (isLeaf) return { cx: x, cy: y, isLeaf: true };
  return {
    cx: x, cy: y, isLeaf: false,
    left: node.left ? treeLayout(node.left, x - spread, y + 22, spread * 0.55) : undefined,
    right: node.right ? treeLayout(node.right, x + spread, y + 22, spread * 0.55) : undefined,
  };
}

type LayoutNode = ReturnType<typeof treeLayout>;

function renderTree(layout: LayoutNode, elements: React.ReactNode[], key: string, highlighted: boolean) {
  const nodeColor = highlighted ? '#f97316' : '#64748b';
  const leafColor = highlighted ? '#fb923c' : '#475569';

  if (layout.left) {
    elements.push(
      <line key={`${key}-ll`} x1={layout.cx} y1={layout.cy} x2={layout.left.cx} y2={layout.left.cy} stroke={nodeColor} strokeWidth={1.5} />
    );
    renderTree(layout.left, elements, `${key}-l`, highlighted);
  }
  if (layout.right) {
    elements.push(
      <line key={`${key}-rl`} x1={layout.cx} y1={layout.cy} x2={layout.right.cx} y2={layout.right.cy} stroke={nodeColor} strokeWidth={1.5} />
    );
    renderTree(layout.right, elements, `${key}-r`, highlighted);
  }

  elements.push(
    <circle key={`${key}-c`} cx={layout.cx} cy={layout.cy} r={layout.isLeaf ? 3 : 5} fill={layout.isLeaf ? leafColor : nodeColor} />
  );
}

export function BalancedParenthesesDemo() {
  const [n, setN] = useState(3);
  const [selectedRow, setSelectedRow] = useState<number | null>(null);

  const parens = useMemo(() => generateBalancedParens(n), [n]);
  const catalan = catalanNumber(n);

  const handleRowClick = useCallback((idx: number) => {
    setSelectedRow(prev => prev === idx ? null : idx);
  }, []);

  const svgW = 700;
  const rowH = Math.max(50, Math.min(70, 350 / parens.length));
  const headerH = 60;
  const svgH = Math.max(250, headerH + parens.length * rowH + 40);
  const col1X = 30;
  const col2X = 220;
  const col3X = 440;
  const colW = 180;
  const pathW = 160;
  const pathH = rowH - 16;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ maxWidth: '100%' }}>
        <rect width={svgW} height={svgH} fill="#0a0a1a" />

        {/* Title */}
        <text x={svgW / 2} y={20} textAnchor="middle" fill="#e2e8f0" fontSize="13" fontFamily="sans-serif">
          Three bijective representations — C({n}) = {catalan}
        </text>

        {/* Column headers */}
        <text x={col1X + 80} y={44} textAnchor="middle" fill="#f97316" fontSize="12" fontFamily="sans-serif" fontWeight="bold">
          Parentheses
        </text>
        <text x={col2X + pathW / 2} y={44} textAnchor="middle" fill="#f97316" fontSize="12" fontFamily="sans-serif" fontWeight="bold">
          Dyck Path
        </text>
        <text x={col3X + colW / 2} y={44} textAnchor="middle" fill="#f97316" fontSize="12" fontFamily="sans-serif" fontWeight="bold">
          Binary Tree
        </text>

        {/* Separator */}
        <line x1={10} y1={headerH - 6} x2={svgW - 10} y2={headerH - 6} stroke="#334155" strokeWidth={0.5} />

        {/* Rows */}
        {parens.map((p, idx) => {
          const y = headerH + idx * rowH;
          const isSelected = selectedRow === idx;
          const dyckPts = parensToDyckPath(p);
          const tree = parensToTree(p);
          const layout = treeLayout(tree, col3X + colW / 2, y + 14, 35);

          // Dyck path scaling
          const maxX = dyckPts[dyckPts.length - 1].x;
          const maxY = Math.max(...dyckPts.map(pt => pt.y), 1);
          const scaleX = pathW / Math.max(maxX, 1);
          const scaleY = (pathH - 4) / Math.max(maxY, 1);

          const treeElements: React.ReactNode[] = [];
          renderTree(layout, treeElements, `tree-${idx}`, isSelected);

          return (
            <g key={idx} onClick={() => handleRowClick(idx)} style={{ cursor: 'pointer' }}>
              {/* Row background */}
              <rect x={5} y={y} width={svgW - 10} height={rowH - 2} rx={4}
                fill={isSelected ? 'rgba(249,115,22,0.1)' : 'transparent'}
                stroke={isSelected ? '#f97316' : 'transparent'}
                strokeWidth={1}
              />

              {/* Row number */}
              <text x={col1X - 10} y={y + rowH / 2} textAnchor="middle" dominantBaseline="middle" fill="#475569" fontSize="10" fontFamily="monospace">
                {idx + 1}
              </text>

              {/* Parentheses string */}
              <text x={col1X + 80} y={y + rowH / 2} textAnchor="middle" dominantBaseline="middle"
                fill={isSelected ? '#f97316' : '#e2e8f0'} fontSize="16" fontFamily="monospace" fontWeight={isSelected ? 'bold' : 'normal'}>
                {p}
              </text>

              {/* Dyck path */}
              <polyline
                points={dyckPts.map(pt => `${col2X + pt.x * scaleX},${y + pathH - pt.y * scaleY + 4}`).join(' ')}
                fill="none"
                stroke={isSelected ? '#f97316' : '#64748b'}
                strokeWidth={isSelected ? 2 : 1.5}
              />
              {/* Baseline for Dyck path */}
              <line x1={col2X} y1={y + pathH + 4} x2={col2X + pathW} y2={y + pathH + 4} stroke="#1e293b" strokeWidth={0.5} />

              {/* Binary tree */}
              {treeElements}
            </g>
          );
        })}

        {/* Footer */}
        <text x={svgW / 2} y={svgH - 12} textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily="sans-serif">
          Click a row to highlight the bijection across all three representations
        </text>
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Pairs n = {n} (C({n}) = {catalan})
            </label>
            <RangeInput min={1} max={5} value={n} onChange={e => { setN(Number(e.target.value)); setSelectedRow(null); }} className="w-full" />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Each balanced parenthesization maps bijectively to a Dyck path and a full binary tree. All three are counted by the Catalan number.
        </p>
      </div>
    </div>
  );
}
