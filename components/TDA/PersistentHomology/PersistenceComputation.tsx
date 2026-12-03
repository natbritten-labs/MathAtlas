'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  generateCircle,
  normalizePointCloud,
  buildFiltration,
  DIMENSION_COLORS,
} from '@/lib/tda';
import type { Point2D, PointCloud, PersistencePair } from '@/lib/tda';
import { ActionButton } from '@/components/shared/DemoControls';


interface ReductionStep {
  type: 'start' | 'findLow' | 'addColumn' | 'pair' | 'done';
  column: number;
  lowIndex: number | null;
  targetColumn?: number;
  pairedWith?: number;
  description: string;
}

/**
 * Visualization of the persistent homology matrix reduction algorithm
 *
 * Shows step-by-step how the boundary matrix is reduced using column operations
 * to extract persistence pairs (birth, death) for topological features.
 */
export function PersistenceComputation() {
  const [numPoints, setNumPoints] = useState(6);
  const [currentStep, setCurrentStep] = useState(0);
  const [cloud, setCloud] = useState<PointCloud<Point2D> | null>(null);
  const [showExplanation, setShowExplanation] = useState(true);

  // Generate a simple point cloud
  const regenerate = useCallback(() => {
    const newCloud = normalizePointCloud(generateCircle(numPoints, 1, 0.05));
    setCloud(newCloud);
    setCurrentStep(0);
  }, [numPoints]);

  // Initialize on mount
  React.useEffect(() => {
    regenerate();
  }, [numPoints]);

  // Build filtration and compute reduction steps
  const { matrix, labels, steps, pairs } = useMemo(() => {
    if (!cloud || cloud.points.length === 0) {
      return { matrix: [], labels: [], steps: [], pairs: [] };
    }

    // Build a simple filtration with small epsilon steps
    const filtration = buildFiltration(cloud);

    // Get simplices in filtration order (up to dimension 1 for simplicity)
    type SimplexWithFiltration = { vertices: number[]; dimension: number; id: string; filtrationValue: number };
    const simplices: SimplexWithFiltration[] = filtration.sequence
      .map((id) => {
        const simplex = filtration.complex.simplices.find((s) => s.id === id);
        return simplex ? { ...simplex, filtrationValue: filtration.values.get(id) || 0 } : null;
      })
      .filter((s): s is SimplexWithFiltration => s !== null && s.dimension <= 1)
      .slice(0, 15); // Limit for visualization

    if (simplices.length === 0) {
      return { matrix: [], labels: [], steps: [], pairs: [] };
    }

    const n = simplices.length;
    const simplexLabels = simplices.map((s) =>
      s.dimension === 0 ? `v${s.vertices[0]}` : `e${s.vertices[0]}${s.vertices[1]}`
    );

    // Build boundary matrix (mod 2)
    const boundaryMatrix: number[][] = Array.from({ length: n }, () =>
      Array(n).fill(0)
    );

    // Map vertex indices to column indices
    const vertexToCol = new Map<number, number>();
    simplices.forEach((s, col) => {
      if (s.dimension === 0) {
        vertexToCol.set(s.vertices[0], col);
      }
    });

    // Fill boundary matrix
    simplices.forEach((s, col) => {
      if (s.dimension === 1) {
        const [v0, v1] = s.vertices;
        const row0 = vertexToCol.get(v0);
        const row1 = vertexToCol.get(v1);
        if (row0 !== undefined) boundaryMatrix[row0][col] = 1;
        if (row1 !== undefined) boundaryMatrix[row1][col] = 1;
      }
    });

    // Perform reduction and record steps
    const reductionSteps: ReductionStep[] = [];
    const reducedMatrix = boundaryMatrix.map((row) => [...row]);
    const low = new Map<number, number>(); // low index -> column
    const pairings: PersistencePair[] = [];

    reductionSteps.push({
      type: 'start',
      column: -1,
      lowIndex: null,
      description: 'Starting matrix reduction over Z/2Z (mod 2 arithmetic)',
    });

    for (let col = 0; col < n; col++) {
      // Find low(col)
      let lowIdx = -1;
      for (let row = n - 1; row >= 0; row--) {
        if (reducedMatrix[row][col] === 1) {
          lowIdx = row;
          break;
        }
      }

      reductionSteps.push({
        type: 'findLow',
        column: col,
        lowIndex: lowIdx >= 0 ? lowIdx : null,
        description:
          lowIdx >= 0
            ? `Column ${simplexLabels[col]}: low = row ${lowIdx} (${simplexLabels[lowIdx]})`
            : `Column ${simplexLabels[col]}: column is zero`,
      });

      // Reduce while there's a conflict
      while (lowIdx >= 0 && low.has(lowIdx)) {
        const targetCol = low.get(lowIdx)!;

        reductionSteps.push({
          type: 'addColumn',
          column: col,
          lowIndex: lowIdx,
          targetColumn: targetCol,
          description: `low(${simplexLabels[col]}) = low(${simplexLabels[targetCol]}) = ${lowIdx}. Add column ${simplexLabels[targetCol]} to ${simplexLabels[col]}`,
        });

        // Add target column to current column (mod 2)
        for (let row = 0; row < n; row++) {
          reducedMatrix[row][col] = (reducedMatrix[row][col] + reducedMatrix[row][targetCol]) % 2;
        }

        // Find new low
        lowIdx = -1;
        for (let row = n - 1; row >= 0; row--) {
          if (reducedMatrix[row][col] === 1) {
            lowIdx = row;
            break;
          }
        }

        reductionSteps.push({
          type: 'findLow',
          column: col,
          lowIndex: lowIdx >= 0 ? lowIdx : null,
          description:
            lowIdx >= 0
              ? `After reduction: low(${simplexLabels[col]}) = ${lowIdx}`
              : `After reduction: column ${simplexLabels[col]} is now zero`,
        });
      }

      // Record pairing
      if (lowIdx >= 0) {
        low.set(lowIdx, col);

        const birthSimplex = simplices[lowIdx];
        const deathSimplex = simplices[col];

        pairings.push({
          birth: birthSimplex.filtrationValue || 0,
          death: deathSimplex.filtrationValue || 0,
          dimension: birthSimplex.dimension,
          birthSimplex: birthSimplex.id,
          deathSimplex: deathSimplex.id,
          persistence: (deathSimplex.filtrationValue || 0) - (birthSimplex.filtrationValue || 0),
        });

        reductionSteps.push({
          type: 'pair',
          column: col,
          lowIndex: lowIdx,
          pairedWith: lowIdx,
          description: `Pairing: ${simplexLabels[lowIdx]} (birth) ↔ ${simplexLabels[col]} (death)`,
        });
      }
    }

    reductionSteps.push({
      type: 'done',
      column: -1,
      lowIndex: null,
      description: `Reduction complete. Found ${pairings.length} pairs.`,
    });

    return {
      matrix: reducedMatrix,
      labels: simplexLabels,
      steps: reductionSteps,
      pairs: pairings,
    };
  }, [cloud]);

  const currentStepInfo = steps[currentStep] || steps[0];

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      {/* Controls */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex flex-wrap gap-4 items-center">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Points</label>
            <select
              value={numPoints}
              onChange={(e) => setNumPoints(Number(e.target.value))}
              className="bg-gray-800 text-white text-sm rounded px-3 py-1.5 border border-gray-600 focus:border-cyan-500 focus:outline-none"
            >
              <option value={4}>4 points</option>
              <option value={5}>5 points</option>
              <option value={6}>6 points</option>
              <option value={8}>8 points</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <ActionButton
              onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
              size="default"
              disabled={currentStep === 0}
            >
              ← Prev
            </ActionButton>
            <span className="text-gray-400 text-sm min-w-[80px] text-center">
              Step {currentStep + 1} / {steps.length}
            </span>
            <ActionButton
              onClick={() => setCurrentStep(Math.min(steps.length - 1, currentStep + 1))}
              size="default"
              disabled={currentStep >= steps.length - 1}
            >
              Next →
            </ActionButton>
          </div>

          <ActionButton onClick={() => setCurrentStep(0)} size="default">
            Reset
          </ActionButton>

          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer ml-auto">
            <input
              type="checkbox"
              checked={showExplanation}
              onChange={(e) => setShowExplanation(e.target.checked)}
              className="accent-primary"
            />
            Show explanation
          </label>

          <ActionButton primary size="default" onClick={regenerate}>
            New Points
          </ActionButton>
        </div>
      </div>

      <div className="p-4">
        {/* Step description */}
        <div
          className={`mb-4 p-3 rounded-lg ${
            currentStepInfo?.type === 'pair'
              ? 'bg-green-900/30 border border-green-700'
              : currentStepInfo?.type === 'addColumn'
              ? 'bg-amber-900/30 border border-amber-700'
              : 'bg-gray-800'
          }`}
        >
          <p className="text-white text-sm">{currentStepInfo?.description}</p>
        </div>

        {/* Matrix visualization */}
        <div className="overflow-x-auto">
          <table className="border-collapse">
            <thead>
              <tr>
                <th className="p-2 text-gray-500 text-xs"></th>
                {labels.map((label, col) => (
                  <th
                    key={col}
                    className={`p-2 text-xs font-mono min-w-[32px] ${
                      currentStepInfo?.column === col
                        ? 'bg-cyan-900/50 text-cyan-400'
                        : currentStepInfo?.targetColumn === col
                        ? 'bg-amber-900/50 text-amber-400'
                        : label.startsWith('v')
                        ? 'text-cyan-400'
                        : 'text-purple-400'
                    }`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  <td
                    className={`p-2 text-xs font-mono ${
                      currentStepInfo?.lowIndex === rowIdx
                        ? 'bg-green-900/50 text-green-400'
                        : labels[rowIdx].startsWith('v')
                        ? 'text-cyan-400'
                        : 'text-purple-400'
                    }`}
                  >
                    {labels[rowIdx]}
                  </td>
                  {row.map((val, colIdx) => (
                    <td
                      key={colIdx}
                      className={`p-2 text-center text-sm font-mono border border-gray-700 min-w-[32px] ${
                        currentStepInfo?.column === colIdx && currentStepInfo?.lowIndex === rowIdx
                          ? 'bg-green-600 text-white'
                          : currentStepInfo?.column === colIdx
                          ? 'bg-cyan-900/30'
                          : currentStepInfo?.targetColumn === colIdx
                          ? 'bg-amber-900/30'
                          : ''
                      }`}
                    >
                      {val === 1 ? (
                        <span className="text-white">1</span>
                      ) : (
                        <span className="text-gray-600">0</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pairs found */}
        {pairs.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-700">
            <h4 className="text-white text-sm font-medium mb-2">Persistence Pairs Found</h4>
            <div className="flex flex-wrap gap-2">
              {pairs.map((pair, i) => (
                <div
                  key={i}
                  className="px-3 py-1.5 rounded text-sm"
                  style={{
                    backgroundColor: `${DIMENSION_COLORS[pair.dimension as 0 | 1]?.fill}30`,
                    borderColor: DIMENSION_COLORS[pair.dimension as 0 | 1]?.fill,
                    borderWidth: 1,
                  }}
                >
                  <span className="text-gray-400">H{pair.dimension}:</span>{' '}
                  <span className="text-cyan-400">{pair.birth.toFixed(2)}</span>
                  <span className="text-gray-400"> → </span>
                  <span className="text-purple-400">{pair.death.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Explanation panel */}
      {showExplanation && (
        <div className="p-4 border-t border-gray-700 bg-gray-800/50">
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div>
              <h5 className="text-cyan-400 font-medium mb-2">Algorithm Overview</h5>
              <ol className="text-gray-400 space-y-1 list-decimal list-inside">
                <li>Build boundary matrix from filtration</li>
                <li>Process columns left to right</li>
                <li>For each column, find lowest 1 (the &quot;low&quot; index)</li>
                <li>If another column has same low, add them (mod 2)</li>
                <li>When low is unique, record birth-death pair</li>
              </ol>
            </div>
            <div>
              <h5 className="text-purple-400 font-medium mb-2">Key Insight</h5>
              <p className="text-gray-400">
                When an edge &quot;kills&quot; a component (connects two pieces),
                we pair the edge with the vertex that was born later — the
                younger component dies while the older one survives.
                The persistence is death - birth.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
