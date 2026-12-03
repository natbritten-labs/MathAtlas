'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Play, Pause } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface MatrixStep {
  matrix: number[][];
  description: string;
  pivotRow?: number;
  pivotCol?: number;
}

interface Preset {
  name: string;
  symbol: string;
  label: string;
  matrix: number[][];
  rowLabels: string[];
  colLabels: string[];
  homologyResult: string;
}

const PRESETS: Record<string, Preset> = {
  triangleBoundary1: {
    name: 'Triangle ∂₁',
    symbol: '∂₁',
    label: '∂₁ of triangle (edges → vertices)',
    matrix: [
      [-1,  0, -1],
      [ 1, -1,  0],
      [ 0,  1,  1],
    ],
    rowLabels: ['v₀', 'v₁', 'v₂'],
    colLabels: ['e₀₁', 'e₁₂', 'e₀₂'],
    homologyResult: 'H₀ = ℤ (one connected component)',
  },
  torusBoundary2: {
    name: 'Torus ∂₂',
    symbol: '∂₂',
    label: '∂₂ of torus (face → edges)',
    matrix: [
      [0],
      [0],
    ],
    rowLabels: ['a', 'b'],
    colLabels: ['σ'],
    homologyResult: 'ker ∂₂ = ℤ → H₂ = ℤ (the torus wraps around itself)',
  },
  rp2Boundary1: {
    name: 'RP² ∂₁',
    symbol: '∂₁',
    label: '∂₁ of RP² (edge → vertices)',
    matrix: [
      [0],
    ],
    rowLabels: ['v'],
    colLabels: ['a'],
    homologyResult: 'ker ∂₁ / im ∂₂ gives H₁ = ℤ/2 (torsion!)',
  },
  rp2Boundary2: {
    name: 'RP² ∂₂',
    symbol: '∂₂',
    label: '∂₂ of RP² (face → edges)',
    matrix: [
      [2],
    ],
    rowLabels: ['a'],
    colLabels: ['σ'],
    homologyResult: 'im ∂₂ = 2ℤ in C₁ → quotient gives ℤ/2 torsion in H₁',
  },
};

function computeSmithSteps(matrix: number[][]): MatrixStep[] {
  const steps: MatrixStep[] = [];
  const m = matrix.length;
  const n = matrix[0]?.length || 0;

  // Deep clone
  const mat = matrix.map((row) => [...row]);
  steps.push({
    matrix: mat.map((r) => [...r]),
    description: 'Starting boundary matrix',
  });

  let pivotRow = 0;
  let pivotCol = 0;

  while (pivotRow < m && pivotCol < n) {
    // Find smallest nonzero entry in submatrix
    let minVal = Infinity;
    let minR = -1;
    let minC = -1;
    for (let r = pivotRow; r < m; r++) {
      for (let c = pivotCol; c < n; c++) {
        if (mat[r][c] !== 0 && Math.abs(mat[r][c]) < minVal) {
          minVal = Math.abs(mat[r][c]);
          minR = r;
          minC = c;
        }
      }
    }

    if (minR === -1) break; // All zeros

    // Swap rows/cols to bring pivot to position
    if (minR !== pivotRow) {
      [mat[pivotRow], mat[minR]] = [mat[minR], mat[pivotRow]];
      steps.push({
        matrix: mat.map((r) => [...r]),
        description: `Swap row ${pivotRow} ↔ row ${minR}`,
        pivotRow,
        pivotCol,
      });
    }

    if (minC !== pivotCol) {
      for (let r = 0; r < m; r++) {
        [mat[r][pivotCol], mat[r][minC]] = [mat[r][minC], mat[r][pivotCol]];
      }
      steps.push({
        matrix: mat.map((r) => [...r]),
        description: `Swap col ${pivotCol} ↔ col ${minC}`,
        pivotRow,
        pivotCol,
      });
    }

    // Make pivot positive
    if (mat[pivotRow][pivotCol] < 0) {
      for (let c = 0; c < n; c++) mat[pivotRow][c] = -mat[pivotRow][c];
      steps.push({
        matrix: mat.map((r) => [...r]),
        description: `Negate row ${pivotRow} to make pivot positive`,
        pivotRow,
        pivotCol,
      });
    }

    // Eliminate entries below pivot in column
    let changed = false;
    for (let r = pivotRow + 1; r < m; r++) {
      if (mat[r][pivotCol] !== 0) {
        const factor = Math.floor(mat[r][pivotCol] / mat[pivotRow][pivotCol]);
        for (let c = 0; c < n; c++) {
          mat[r][c] -= factor * mat[pivotRow][c];
        }
        changed = true;
      }
    }

    // Eliminate entries right of pivot in row
    for (let c = pivotCol + 1; c < n; c++) {
      if (mat[pivotRow][c] !== 0) {
        const factor = Math.floor(mat[pivotRow][c] / mat[pivotRow][pivotCol]);
        for (let r = 0; r < m; r++) {
          mat[r][c] -= factor * mat[r][pivotCol];
        }
        changed = true;
      }
    }

    if (changed) {
      steps.push({
        matrix: mat.map((r) => [...r]),
        description: 'Eliminate entries using pivot',
        pivotRow,
        pivotCol,
      });
    }

    pivotRow++;
    pivotCol++;
  }

  steps.push({
    matrix: mat.map((r) => [...r]),
    description: 'Smith normal form reached — diagonal entries reveal the homology',
    pivotRow: -1,
    pivotCol: -1,
  });

  return steps;
}

/**
 * Demo 3: Smith Normal Form Matrix Reduction
 * Step through reducing boundary matrices to diagonal form.
 * Diagonal entries reveal homology groups.
 */
export function MatrixReductionStepper() {
  const [presetKey, setPresetKey] = useState('triangleBoundary1');
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const preset = PRESETS[presetKey];
  const steps = computeSmithSteps(preset.matrix);
  const currentStep = steps[Math.min(stepIdx, steps.length - 1)];
  const isLast = stepIdx >= steps.length - 1;

  const handlePresetChange = (key: string) => {
    setPresetKey(key);
    setStepIdx(0);
    setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1200);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, steps.length]);

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select
          value={presetKey}
          onChange={(e) => handlePresetChange(e.target.value)}
          className="px-3 py-1.5 text-xs bg-secondary rounded-lg border-0 font-medium"
        >
          {Object.entries(PRESETS).map(([key, val]) => (
            <option key={key} value={key}>{val.name}</option>
          ))}
        </select>
        <div className="flex items-center gap-1">
          <ActionButton
            onClick={() => setStepIdx(Math.max(0, stepIdx - 1))}
            disabled={stepIdx === 0}
          >
            <ChevronLeft className="w-4 h-4" />
          </ActionButton>
          <ActionButton onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </ActionButton>
          <ActionButton
            onClick={() => setStepIdx(Math.min(steps.length - 1, stepIdx + 1))}
            disabled={isLast}
          >
            <ChevronRight className="w-4 h-4" />
          </ActionButton>
          <ActionButton onClick={() => { setStepIdx(0); setIsPlaying(false); }}>
            <RotateCcw className="w-4 h-4" />
          </ActionButton>
        </div>
        <span className="text-xs text-gray-400">
          Step {stepIdx + 1} / {steps.length}
        </span>
      </div>

      {/* Matrix Display */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg p-6">
        <div className="text-xs text-muted-foreground mb-3 text-center">
          {preset.label}
        </div>

        <div className="flex justify-center">
          {/* Left bracket */}
          <div className="flex items-center text-gray-400 text-4xl font-light mr-2">[</div>

          <table className="border-separate border-spacing-1">
            {currentStep.matrix.length > 0 && (
              <thead>
                <tr>
                  <th />
                  {preset.colLabels.map((l, c) => (
                    <th key={c} className="text-[10px] text-gray-400 font-mono font-normal px-2 pb-1">
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {currentStep.matrix.map((row, r) => (
                <tr key={r}>
                  <td className="text-[10px] text-gray-400 font-mono pr-2">
                    {preset.rowLabels[r] || ''}
                  </td>
                  {row.map((val, c) => {
                    const isPivot = currentStep.pivotRow === r && currentStep.pivotCol === c;
                    const isDiagonal = r === c && isLast;
                    return (
                      <td
                        key={c}
                        className={`w-10 h-10 text-center font-mono text-sm rounded-lg transition-all duration-500 ${
                          isPivot
                            ? 'bg-rose-200 dark:bg-rose-800 text-rose-800 dark:text-rose-200 font-bold scale-110'
                            : isDiagonal && val !== 0
                            ? 'bg-primary/10 text-module font-bold'
                            : val === 0
                            ? 'bg-muted/50 text-gray-300 dark:text-gray-600'
                            : 'bg-white dark:bg-gray-700 text-foreground'
                        }`}
                      >
                        {val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Right bracket */}
          <div className="flex items-center text-gray-400 text-4xl font-light ml-2">]</div>
        </div>

        {/* Step description */}
        <div className="text-center mt-4 text-sm text-foreground/80">
          {currentStep.description}
        </div>
      </div>

      {/* Result */}
      {isLast && (
        <div className="mt-4 bg-card rounded-lg p-4 shadow-sm border-l-4 border-rose-500">
          <div className="text-sm font-semibold text-module mb-1">
            Homology Revealed
          </div>
          <div className="text-sm text-foreground/80">
            {preset.homologyResult}
          </div>
        </div>
      )}
    </div>
  );
}
