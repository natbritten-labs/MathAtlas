'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface RingDef {
  name: string;
  label: string;
  elements: string[];
  add: number[][];
  mul: number[][];
  commutativeMul: boolean;
  hasUnity: boolean;
}

function makeZnZ(n: number, label: string): RingDef {
  const elements = Array.from({ length: n }, (_, i) => String(i));
  const add = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i + j) % n)
  );
  const mul = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i * j) % n)
  );
  return { name: label, label, elements, add, mul, commutativeMul: true, hasUnity: true };
}

const RINGS: RingDef[] = [
  makeZnZ(6, 'Z/6Z'),
  makeZnZ(5, 'Z/5Z'),
  {
    name: '2Z (mod 8)',
    label: '2Z',
    elements: ['0', '2', '4', '6'],
    add: [
      [0, 1, 2, 3], [1, 2, 3, 0], [2, 3, 0, 1], [3, 0, 1, 2],
    ],
    mul: [
      [0, 0, 0, 0], [0, 2, 0, 2], [0, 0, 0, 0], [0, 2, 0, 2],
    ],
    commutativeMul: true,
    hasUnity: false,
  },
  {
    // 2x2 matrices over Z/2Z with zero bottom row: E = [[1,0],[0,0]],
    // F = [[0,1],[0,0]], G = E + F. Noncommutative: EF = F but FE = 0.
    // E is only a left identity, so there is no (two-sided) unity.
    name: 'Row matrices over Z/2Z',
    label: 'Row mats',
    elements: ['0', 'E', 'F', 'G'],
    add: [
      [0, 1, 2, 3], [1, 0, 3, 2], [2, 3, 0, 1], [3, 2, 1, 0],
    ],
    mul: [
      [0, 0, 0, 0], [0, 1, 2, 3], [0, 0, 0, 0], [0, 1, 2, 3],
    ],
    commutativeMul: false,
    hasUnity: false,
  },
];

function checkAssociativity(table: number[][], n: number): boolean {
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++)
      for (let c = 0; c < n; c++)
        if (table[table[a][b]][c] !== table[a][table[b][c]]) return false;
  return true;
}

function checkDistributivity(add: number[][], mul: number[][], n: number): boolean {
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++)
      for (let c = 0; c < n; c++) {
        if (mul[a][add[b][c]] !== add[mul[a][b]][mul[a][c]]) return false;
        if (mul[add[b][c]][a] !== add[mul[b][a]][mul[c][a]]) return false;
      }
  return true;
}

export function RingAxiomCheckerDemo() {
  const [selected, setSelected] = useState(0);
  const ring = RINGS[selected];
  const n = ring.elements.length;

  const axioms = useMemo(() => {
    const closureAdd = true;
    const closureMul = true;
    const assocAdd = checkAssociativity(ring.add, n);
    const assocMul = checkAssociativity(ring.mul, n);
    const addId = ring.add.some((_row, i) =>
      // Check: i + a = a for all a (row i equals [0,1,2,...])
      ring.add[i].every((v, a) => v === a) &&
      // Check: a + i = a for all a
      ring.add.every((r, a) => r[i] === a)
    );
    const addInv = Array.from({ length: n }, (_, a) =>
      ring.add[a].some((v) => v === 0)
    ).every(Boolean);
    const dist = checkDistributivity(ring.add, ring.mul, n);
    const commMul = ring.commutativeMul;
    const mulId = ring.hasUnity;

    return [
      { label: 'Closure (addition)', pass: closureAdd },
      { label: 'Closure (multiplication)', pass: closureMul },
      { label: 'Associativity (addition)', pass: assocAdd },
      { label: 'Associativity (multiplication)', pass: assocMul },
      { label: 'Additive identity', pass: addId },
      { label: 'Additive inverses', pass: addInv },
      { label: 'Distributivity', pass: dist },
      { label: 'Commutativity (multiplication)', pass: commMul },
      { label: 'Multiplicative identity', pass: mulId },
    ];
  }, [ring, n]);

  const cellSize = n > 5 ? 32 : 38;
  const headerSize = cellSize;
  const tableW = headerSize + n * cellSize;
  const tableH = headerSize + n * cellSize;

  const renderTable = (table: number[][], title: string) => (
    <div className="flex flex-col items-center">
      <p className="text-xs font-medium text-gray-400 mb-1">{title}</p>
      <svg width={tableW} height={tableH} className="block">
        {ring.elements.map((el, j) => (
          <text key={`ch-${j}`} x={headerSize + j * cellSize + cellSize / 2} y={headerSize / 2 + 4}
            textAnchor="middle" fill="#94a3b8" fontSize={11}>{el}</text>
        ))}
        {ring.elements.map((el, i) => (
          <React.Fragment key={`row-${i}`}>
            <text x={headerSize / 2} y={headerSize + i * cellSize + cellSize / 2 + 4}
              textAnchor="middle" fill="#94a3b8" fontSize={11}>{el}</text>
            {table[i].map((v, j) => (
              <g key={`c-${i}-${j}`}>
                <rect x={headerSize + j * cellSize} y={headerSize + i * cellSize}
                  width={cellSize} height={cellSize} fill={`hsl(${(v / n) * 150 + 140}, 50%, ${20 + (v / n) * 20}%)`}
                  stroke="#334155" strokeWidth={0.5} />
                <text x={headerSize + j * cellSize + cellSize / 2}
                  y={headerSize + i * cellSize + cellSize / 2 + 4}
                  textAnchor="middle" fill="#e2e8f0" fontSize={11}>
                  {ring.elements[v]}
                </text>
              </g>
            ))}
          </React.Fragment>
        ))}
      </svg>
    </div>
  );

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 flex flex-wrap gap-2 border-b border-border">
        {RINGS.map((r, i) => (
          <ToggleButton
            pressed={i === selected}
            onPressedChange={() => setSelected(i)}
            size="default"
            key={r.name}
          >
            {r.label}
          </ToggleButton>
        ))}
      </div>
      <div className="p-4 flex flex-wrap gap-6 justify-center">
        {renderTable(ring.add, 'Addition')}
        {renderTable(ring.mul, 'Multiplication')}
      </div>
      <div className="p-4 border-t border-border bg-muted/50">
        <p className="text-sm font-semibold text-foreground mb-2">Ring Axiom Checklist</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
          {axioms.map((a) => (
            <div key={a.label} className="flex items-center gap-2 text-sm">
              <span className={a.pass ? 'text-emerald-500' : 'text-red-500'}>{a.pass ? '\u2713' : '\u2717'}</span>
              <span className="text-foreground/80">{a.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
