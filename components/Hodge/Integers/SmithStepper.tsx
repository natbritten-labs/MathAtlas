'use client';

import React, { useRef, useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { formatGroup, realBettiNumbers, type IntMat, type SquareHomology } from '@/lib/hodge/torsion';
import { useAnimationLoop } from '../shared/canvas';
import { int } from './format';

/**
 * The boundary matrices ∂₂ and ∂₁ of the glued square, reduced to Smith normal form one row or column
 * operation at a time (the steps recorded by the library), and the homology read off at the end.
 * Mount it with a key per surface so it starts afresh when the surface changes.
 */

interface Step {
  which: 2 | 1;
  matrix: IntMat;
  text: string;
  pivot: number | null;
}

function Matrix({ m, rows, cols, rowNames, colNames, pivot, active }: { m: IntMat; rows: number; cols: number; rowNames: string[]; colNames: string[]; pivot: number | null; active: boolean }) {
  return (
    <div className="relative overflow-x-auto">
      <table className={`font-mono text-sm tabular-nums ${active ? '' : 'opacity-70'}`}>
        <thead>
          <tr>
            <th />
            {colNames.map((c, j) => (
              <th key={j} className="px-2 text-center text-[10px] font-normal text-muted-foreground">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, i) => (
            <tr key={i}>
              <td className="pr-2 text-right text-[10px] text-muted-foreground">{rowNames[i]}</td>
              {Array.from({ length: cols }, (_, j) => {
                const v = m[i][j];
                const isPivot = active && pivot !== null && i === pivot && j === pivot;
                const diagonal = i === j && v !== 0;
                return (
                  <td
                    key={j}
                    className={`border border-border/40 px-2.5 py-0.5 text-center ${isPivot ? 'bg-cyan-500/25' : diagonal ? 'bg-yellow-400/10' : ''}`}
                    style={{ color: v === 0 ? 'rgba(148,163,184,0.6)' : diagonal ? '#facc15' : undefined }}
                  >
                    {int(v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SmithStepper({ homology }: { homology: SquareHomology }) {
  const { complex, smith1, smith2, groups } = homology;
  const steps: Step[] = [
    ...smith2.steps.map((s) => ({ which: 2 as const, ...s })),
    ...smith1.steps.map((s) => ({ which: 1 as const, ...s })),
  ];
  const last = steps.length - 1;
  // Start finished, so the answer is on screen before anything is pressed.
  const [index, setIndex] = useState(last);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);
  const indexRef = useRef(index);
  indexRef.current = index;
  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.8) return;
    clock.current = 0;
    if (indexRef.current >= last) setRunning(false);
    else setIndex(indexRef.current + 1);
  }, running);

  const current = steps[Math.min(index, last)];
  const firstOf1 = smith2.steps.length;
  const show2 = index < firstOf1 ? current.matrix : smith2.D;
  const show1 = index < firstOf1 ? complex.d1 : current.matrix;
  const done = index >= last;
  const E = complex.edges.length;
  const V = complex.vertices;
  const betti = realBettiNumbers(complex);
  const vertexNames = Array.from({ length: V }, (_, v) => `v${'₁₂₃₄'[v] ?? v + 1}`);

  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs text-muted-foreground">∂₂: the face → its boundary (rows: edges)</p>
          <Matrix m={show2} rows={E} cols={1} rowNames={complex.edges} colNames={['face']} pivot={current.which === 2 ? current.pivot : null} active={current.which === 2 || done} />
          <p className="mt-1 font-mono text-xs text-muted-foreground">invariant factors: {smith2.invariants.length ? smith2.invariants.join(', ') : 'none'}</p>
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">∂₁: an edge → (end) − (start) (rows: vertices)</p>
          <Matrix m={show1} rows={V} cols={E} rowNames={vertexNames} colNames={complex.edges} pivot={current.which === 1 ? current.pivot : null} active={current.which === 1 || done} />
          <p className="mt-1 font-mono text-xs text-muted-foreground">invariant factors: {smith1.invariants.length ? smith1.invariants.join(', ') : 'none'}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Step {index + 1} of {steps.length}, on ∂{current.which === 2 ? '₂' : '₁'}: <span className="font-mono text-foreground">{current.text}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <ActionButton onClick={() => { setRunning(false); setIndex(0); }}>From the start</ActionButton>
        <ActionButton onClick={() => setIndex((i) => Math.min(last, i + 1))} disabled={running || done}>
          Next operation
        </ActionButton>
        <ActionButton
          primary={!running && !done}
          onClick={() => {
            if (done) setIndex(0);
            clock.current = 0;
            setRunning((r) => !r);
          }}
        >
          {running ? 'Pause' : done ? 'Replay' : 'Play'}
        </ActionButton>
      </div>
      <div className="grid grid-cols-3 gap-2 rounded-lg border border-border/60 p-3 text-center">
        {(['H₀', 'H₁', 'H₂'] as const).map((name, k) => (
          <div key={name}>
            <div className="font-mono text-lg font-bold" style={{ color: k === 1 && groups[1].torsion.length ? '#facc15' : undefined }}>
              {done ? formatGroup(groups[k]) : '…'}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {name} with integers · with real numbers: {done ? (betti[k] === 0 ? '0' : betti[k] === 1 ? 'ℝ' : `ℝ${'⁰¹²³'[betti[k]] ?? betti[k]}`) : '…'}
            </div>
          </div>
        ))}
      </div>
      {done && (
        <p className="text-xs text-muted-foreground">
          H₁ = ker ∂₁ / im ∂₂: the loops (edge combinations with no boundary, {E} − {smith1.rank} = {E - smith1.rank} of them independent) modulo the
          boundaries of faces. Each invariant factor d of ∂₂ bigger than 1 leaves a ℤ/d: a loop that is not a boundary although d times it is.
        </p>
      )}
    </div>
  );
}
