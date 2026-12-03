'use client';

import React, { useState } from 'react';

/* ------------------------------------------------------------------ */
/*  Data: finite groups realized as Galois groups over Q               */
/* ------------------------------------------------------------------ */

interface SubgroupEdge {
  from: number;
  to: number;
}

interface GroupEntry {
  name: string;
  order: number;
  polynomial: string;
  roots: string[];
  automorphisms: string[];
  /** Hasse diagram nodes: [label, x (0-1), y (0-1)] */
  lattice: [string, number, number][];
  latticeEdges: SubgroupEdge[];
}

const GROUPS: GroupEntry[] = [
  {
    name: 'Z/2Z',
    order: 2,
    polynomial: 'x² - 2',
    roots: ['√2', '-√2'],
    automorphisms: ['id', '√2 → -√2'],
    lattice: [
      ['Z/2Z', 0.5, 0.1],
      ['{e}', 0.5, 0.9],
    ],
    latticeEdges: [{ from: 0, to: 1 }],
  },
  {
    name: 'Z/3Z',
    order: 3,
    polynomial: 'x³ - 3x + 1',
    roots: ['2cos(2π/9)', '2cos(8π/9)', '2cos(14π/9)'],
    automorphisms: ['id', 'r -> r\' (cyclic shift)', 'r -> r\'\' (cyclic shift²)'],
    lattice: [
      ['Z/3Z', 0.5, 0.1],
      ['{e}', 0.5, 0.9],
    ],
    latticeEdges: [{ from: 0, to: 1 }],
  },
  {
    name: 'Z/4Z',
    order: 4,
    polynomial: 'x⁴ - 4x² + 2',
    roots: ['√(2+√2)', '-√(2+√2)', '√(2-√2)', '-√(2-√2)'],
    automorphisms: ['id', 'σ (order 4)', 'σ² (order 2)', 'σ³ (order 4)'],
    lattice: [
      ['Z/4Z', 0.5, 0.1],
      ['<σ²>', 0.5, 0.5],
      ['{e}', 0.5, 0.9],
    ],
    latticeEdges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
    ],
  },
  {
    name: 'V₄ (Klein 4)',
    order: 4,
    polynomial: 'x⁴ - 5x² + 6',
    roots: ['√2', '-√2', '√3', '-√3'],
    automorphisms: ['id', '√2->-√2', '√3->-√3', 'both negated'],
    lattice: [
      ['V₄', 0.5, 0.1],
      ['<a>', 0.15, 0.5],
      ['<b>', 0.5, 0.5],
      ['<ab>', 0.85, 0.5],
      ['{e}', 0.5, 0.9],
    ],
    latticeEdges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 1, to: 4 },
      { from: 2, to: 4 },
      { from: 3, to: 4 },
    ],
  },
  {
    name: 'Z/5Z',
    order: 5,
    polynomial: 'x⁵ + x⁴ - 4x³ - 3x² + 3x + 1',
    roots: ['2cos(2k·π/11), k=1..5'],
    automorphisms: ['id', 'σ', 'σ²', 'σ³', 'σ⁴'],
    lattice: [
      ['Z/5Z', 0.5, 0.1],
      ['{e}', 0.5, 0.9],
    ],
    latticeEdges: [{ from: 0, to: 1 }],
  },
  {
    name: 'S₃',
    order: 6,
    polynomial: 'x³ - 2',
    roots: ['∛2', '∛2·ζ₃', '∛2·ζ₃²'],
    automorphisms: ['id', '(1 2)', '(1 3)', '(2 3)', '(1 2 3)', '(1 3 2)'],
    lattice: [
      ['S₃', 0.5, 0.05],
      ['A₃=Z/3Z', 0.2, 0.35],
      ['<(1 2)>', 0.5, 0.35],
      ['<(1 3)>', 0.8, 0.35],
      ['<(2 3)>', 0.65, 0.6],
      ['{e}', 0.5, 0.9],
    ],
    latticeEdges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 0, to: 4 },
      { from: 1, to: 5 },
      { from: 2, to: 5 },
      { from: 3, to: 5 },
      { from: 4, to: 5 },
    ],
  },
  {
    name: 'D4',
    order: 8,
    polynomial: 'x⁴ - 2',
    roots: ['∜2', '-∜2', 'i·∜2', '-i·∜2'],
    automorphisms: ['id', 'r', 'r²', 'r³', 's', 'sr', 'sr²', 'sr³'],
    lattice: [
      ['D4', 0.5, 0.05],
      ['<r>', 0.15, 0.3],
      ['<r²,s>', 0.5, 0.3],
      ['<r²,sr>', 0.85, 0.3],
      ['<r²>', 0.5, 0.6],
      ['{e}', 0.5, 0.9],
    ],
    latticeEdges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 1, to: 4 },
      { from: 2, to: 4 },
      { from: 3, to: 4 },
      { from: 4, to: 5 },
    ],
  },
  {
    name: 'A₄',
    order: 12,
    polynomial: 'x⁴ + 8x + 12',
    roots: ['(4 complex roots, approx.)'],
    automorphisms: [
      'id', '(1 2)(3 4)', '(1 3)(2 4)', '(1 4)(2 3)',
      '(1 2 3)', '(1 3 2)', '(1 2 4)', '(1 4 2)',
      '(1 3 4)', '(1 4 3)', '(2 3 4)', '(2 4 3)',
    ],
    lattice: [
      ['A₄', 0.5, 0.05],
      ['V₄', 0.3, 0.35],
      ['Z/3Z (x3)', 0.7, 0.35],
      ['{e}', 0.5, 0.9],
    ],
    latticeEdges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 1, to: 3 },
      { from: 2, to: 3 },
    ],
  },
  {
    name: 'S₄',
    order: 24,
    polynomial: 'x⁴ - x - 1',
    roots: ['4 roots of x⁴ - x - 1'],
    automorphisms: ['All 24 permutations of 4 roots'],
    lattice: [
      ['S₄', 0.5, 0.05],
      ['A₄', 0.25, 0.25],
      ['D4 (x3)', 0.75, 0.25],
      ['V₄', 0.25, 0.5],
      ['S₃ (x4)', 0.75, 0.5],
      ['Z/3Z', 0.15, 0.7],
      ['Z/2Z (x...)', 0.55, 0.7],
      ['{e}', 0.5, 0.9],
    ],
    latticeEdges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 1, to: 3 },
      { from: 1, to: 4 },
      { from: 2, to: 3 },
      { from: 3, to: 5 },
      { from: 3, to: 6 },
      { from: 4, to: 6 },
      { from: 5, to: 7 },
      { from: 6, to: 7 },
    ],
  },
  {
    name: 'A₅',
    order: 60,
    polynomial: 'x⁵ + 20x + 16',
    roots: ['5 roots, not expressible in radicals (non-solvable!)'],
    automorphisms: ['All 60 even permutations of 5 elements'],
    lattice: [
      ['A₅', 0.5, 0.05],
      ['A₄', 0.15, 0.3],
      ['D5', 0.5, 0.3],
      ['S₃', 0.85, 0.3],
      ['V₄', 0.1, 0.55],
      ['Z/5Z', 0.4, 0.55],
      ['Z/3Z', 0.7, 0.55],
      ['Z/2Z', 0.9, 0.55],
      ['{e}', 0.5, 0.9],
    ],
    latticeEdges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 1, to: 4 },
      { from: 2, to: 5 },
      { from: 3, to: 6 },
      { from: 3, to: 7 },
      { from: 4, to: 8 },
      { from: 5, to: 8 },
      { from: 6, to: 8 },
      { from: 7, to: 8 },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Subgroup lattice Hasse diagram (SVG)                               */
/* ------------------------------------------------------------------ */

function HasseDiagram({ group }: { group: GroupEntry }) {
  const W = 360;
  const H = 260;
  const PAD = 30;

  const pos = (node: [string, number, number]) => ({
    x: PAD + node[1] * (W - 2 * PAD),
    y: PAD + node[2] * (H - 2 * PAD),
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md mx-auto">
      {/* Edges */}
      {group.latticeEdges.map((e, i) => {
        const a = pos(group.lattice[e.from]);
        const b = pos(group.lattice[e.to]);
        return (
          <line
            key={i}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke="currentColor"
            className="text-purple-400 dark:text-purple-500"
            strokeWidth={1.5}
          />
        );
      })}
      {/* Nodes */}
      {group.lattice.map((node, i) => {
        const p = pos(node);
        return (
          <g key={i}>
            <circle
              cx={p.x}
              cy={p.y}
              r={10}
              className="fill-purple-100 dark:fill-purple-900/60 stroke-purple-500 dark:stroke-purple-400"
              strokeWidth={1.5}
            />
            <text
              x={p.x}
              y={p.y + 22}
              textAnchor="middle"
              className="fill-gray-700 dark:fill-gray-300 text-[9px] font-mono"
            >
              {node[0]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export function InverseGaloisExplorer() {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const group = selectedIdx !== null ? GROUPS[selectedIdx] : null;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-module mb-1">
          Inverse Galois Explorer
        </h3>
        <p className="text-xs text-muted-foreground">
          Every finite group below is realized as a Galois group over Q.
          Click a group to inspect its subgroup lattice, roots, and automorphisms.
        </p>
      </div>

      {/* Group catalog */}
      <div className="p-4 border-b border-border">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {GROUPS.map((g, i) => (
            <button
              key={g.name}
              onClick={() => setSelectedIdx(selectedIdx === i ? null : i)}
              className={`px-3 py-2 text-xs rounded-lg border transition-colors text-center ${
                selectedIdx === i
                  ? 'bg-primary/10 border-purple-400 dark:border-purple-600 text-module font-medium'
                  : 'bg-gray-50 dark:bg-gray-700 border-border text-muted-foreground hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
            >
              <span className="block font-mono font-semibold">{g.name}</span>
              <span className="block text-[10px] opacity-70">|G| = {g.order}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Detail panel */}
      {group && (
        <div className="p-4 space-y-4">
          {/* Polynomial */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Realizing Polynomial over Q
            </h4>
            <p className="font-mono text-sm text-module bg-primary/10 px-3 py-2 rounded-lg">
              {group.polynomial}
            </p>
          </div>

          {/* Lattice */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Subgroup Lattice (Hasse Diagram)
            </h4>
            <div className="bg-muted/50 rounded-lg p-2">
              <HasseDiagram group={group} />
            </div>
          </div>

          {/* Roots */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Roots
            </h4>
            <ul className="space-y-0.5">
              {group.roots.map((r, i) => (
                <li key={i} className="text-xs font-mono text-foreground/80">
                  {r}
                </li>
              ))}
            </ul>
          </div>

          {/* Automorphisms */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Automorphisms
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {group.automorphisms.map((a, i) => (
                <span
                  key={i}
                  className="inline-block text-[10px] font-mono px-2 py-1 rounded bg-secondary text-foreground/80"
                >
                  {a}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {!group && (
        <div className="p-8 text-center text-xs text-muted-foreground">
          Select a group above to view details.
        </div>
      )}
    </div>
  );
}
