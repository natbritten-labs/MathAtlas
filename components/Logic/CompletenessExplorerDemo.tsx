'use client';

import React, { useState, useMemo } from 'react';

/** All 16 truth functions on 2 variables (p, q) */
function generateAllFunctions(): { id: number; results: boolean[]; formula: string; kind: 'tautology' | 'contradiction' | 'contingency'; proof: string }[] {
  const inputs: [boolean, boolean][] = [[false, false], [false, true], [true, false], [true, true]];
  const formulas: { id: number; results: boolean[]; formula: string; kind: 'tautology' | 'contradiction' | 'contingency'; proof: string }[] = [];

  const formulaNames: Record<number, { f: string; p: string }> = {
    0: { f: '⊥ (contradiction)', p: '' },
    1: { f: 'p ∧ q', p: '' },
    2: { f: 'p ∧ ¬q', p: '' },
    3: { f: 'p', p: '' },
    4: { f: '¬p ∧ q', p: '' },
    5: { f: 'q', p: '' },
    6: { f: 'p ⊕ q (XOR)', p: '' },
    7: { f: 'p ∨ q', p: '' },
    8: { f: '¬(p ∨ q) (NOR)', p: '' },
    9: { f: 'p ↔ q', p: '' },
    10: { f: '¬q', p: '' },
    11: { f: 'p ∨ ¬q', p: '' },
    12: { f: '¬p', p: '' },
    13: { f: '¬p ∨ q (p→q)', p: '' },
    14: { f: '¬(p ∧ q) (NAND)', p: '' },
    15: { f: '⊤ (tautology)', p: 'Axiom: ⊤' },
  };

  for (let i = 0; i < 16; i++) {
    const results = inputs.map((_, idx) => Boolean((i >> (3 - idx)) & 1));
    const allTrue = results.every(Boolean);
    const allFalse = results.every(r => !r);
    const kind = allTrue ? 'tautology' : allFalse ? 'contradiction' : 'contingency';
    const name = formulaNames[i] || { f: `f${i}`, p: '' };

    let proof = '';
    if (allTrue) proof = 'Provable: truth table all T';
    else if (allFalse) proof = 'Refutable: truth table all F';

    formulas.push({ id: i, results, formula: name.f, kind, proof });
  }

  return formulas;
}

export function CompletenessExplorerDemo() {
  const [selectedId, setSelectedId] = useState<number | null>(15);

  const functions = useMemo(() => generateAllFunctions(), []);
  const tautologies = useMemo(() => functions.filter(f => f.kind === 'tautology'), [functions]);
  const contradictions = useMemo(() => functions.filter(f => f.kind === 'contradiction'), [functions]);
  const contingencies = useMemo(() => functions.filter(f => f.kind === 'contingency'), [functions]);

  const selected = selectedId !== null ? functions[selectedId] : null;
  const inputs: [string, string][] = [['F', 'F'], ['F', 'T'], ['T', 'F'], ['T', 'T']];

  const cellSize = 58;
  const cols = 4;
  const rows = 4;
  const padding = 10;
  const svgWidth = cols * cellSize + padding * 2;
  const svgHeight = rows * cellSize + padding * 2 + 20;

  return (
    <>
      <p className="text-sm text-muted-foreground mb-3">
        All 16 possible truth functions on two variables (p, q). Click any cell to inspect it.
      </p>

      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-lg overflow-hidden mb-4 p-2">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto" style={{ maxHeight: 320 }}>
          <text x={svgWidth / 2} y={14} textAnchor="middle"
            className="fill-blue-800 dark:fill-blue-200 text-[9px] font-bold">
            16 Truth Functions (p, q) — click to inspect
          </text>
          {functions.map((fn, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const x = padding + col * cellSize;
            const y = 22 + row * cellSize;
            const isSelected = selectedId === idx;
            const fillClass = fn.kind === 'tautology'
              ? 'fill-blue-200 dark:fill-blue-800'
              : fn.kind === 'contradiction'
                ? 'fill-red-200 dark:fill-red-900'
                : 'fill-gray-100 dark:fill-gray-800';
            const strokeClass = isSelected
              ? 'stroke-blue-600 dark:stroke-blue-400'
              : 'stroke-gray-300 dark:stroke-gray-600';

            return (
              <g key={idx} onClick={() => setSelectedId(idx)} className="cursor-pointer">
                <rect x={x + 2} y={y + 2} width={cellSize - 4} height={cellSize - 4} rx={4}
                  className={`${fillClass} ${strokeClass} transition-colors`}
                  strokeWidth={isSelected ? 2.5 : 1} />
                {/* Mini truth values */}
                {fn.results.map((r, ri) => {
                  const cx = x + 10 + (ri % 2) * 18;
                  const cy = y + 16 + Math.floor(ri / 2) * 14;
                  return (
                    <text key={ri} x={cx} y={cy}
                      className={`text-[8px] font-mono ${r ? 'fill-green-600 dark:fill-green-400' : 'fill-red-500 dark:fill-red-400'}`}>
                      {r ? 'T' : 'F'}
                    </text>
                  );
                })}
                <text x={x + cellSize / 2} y={y + cellSize - 8} textAnchor="middle"
                  className="fill-gray-600 dark:fill-gray-300 text-[6px]">
                  #{idx}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected function details */}
      {selected && (
        <div className="bg-muted/50 rounded-lg p-4 mb-4">
          <h4 className="font-semibold text-foreground mb-2 text-sm">
            #{selected.id}: {selected.formula}
            <span className={`ml-2 px-2 py-0.5 rounded text-xs ${
              selected.kind === 'tautology' ? 'bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200'
                : selected.kind === 'contradiction' ? 'bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200'
                  : 'bg-muted text-foreground/80'
            }`}>
              {selected.kind}
            </span>
          </h4>
          <div className="flex gap-4 text-xs font-mono mb-2">
            {inputs.map((inp, i) => (
              <span key={i} className="text-muted-foreground">
                p={inp[0]}, q={inp[1]} → <span className={selected.results[i] ? 'text-green-600 font-bold' : 'text-red-500 font-bold'}>
                  {selected.results[i] ? 'T' : 'F'}
                </span>
              </span>
            ))}
          </div>
          {selected.proof && (
            <p className="text-xs text-module">{selected.proof}</p>
          )}
        </div>
      )}

      {/* Counts */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-primary/10 rounded-lg p-3 text-center border border-primary/30">
          <div className="text-lg font-bold text-module">{tautologies.length}/16</div>
          <div className="text-xs text-module">Tautologies</div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 text-center border border-red-200 dark:border-red-800">
          <div className="text-lg font-bold text-red-700 dark:text-red-300">{contradictions.length}/16</div>
          <div className="text-xs text-red-600 dark:text-red-400">Contradictions</div>
        </div>
        <div className="bg-muted/50 rounded-lg p-3 text-center border border-border">
          <div className="text-lg font-bold text-foreground/80">{contingencies.length}/16</div>
          <div className="text-xs text-muted-foreground">Contingencies</div>
        </div>
      </div>

      <div className="bg-primary/10 rounded-lg border border-primary/30 p-3">
        <p className="text-xs text-module">
          <strong>Completeness Theorem:</strong> The set of tautologies (blue cells) equals exactly the set of
          provable formulas. Every truth function that is always true has a formal proof, and every provable
          formula is indeed always true.
        </p>
      </div>
    </>
  );
}
