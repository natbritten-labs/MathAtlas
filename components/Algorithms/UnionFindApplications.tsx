'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { createUnionFind, unionByRank, getAllSets } from '@/lib/algorithms';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

// Sample graph for Kruskal's MST
const SAMPLE_GRAPH = {
  nodes: 7,
  edges: [
    { u: 0, v: 1, weight: 7 },
    { u: 0, v: 3, weight: 5 },
    { u: 1, v: 2, weight: 8 },
    { u: 1, v: 3, weight: 9 },
    { u: 1, v: 4, weight: 7 },
    { u: 2, v: 4, weight: 5 },
    { u: 3, v: 4, weight: 15 },
    { u: 3, v: 5, weight: 6 },
    { u: 4, v: 5, weight: 8 },
    { u: 4, v: 6, weight: 9 },
    { u: 5, v: 6, weight: 11 },
  ],
};

type Application = 'kruskal' | 'components';

export function UnionFindApplications() {
  const [application, setApplication] = useState<Application>('kruskal');
  const [step, setStep] = useState(0);

  // Kruskal's Algorithm state
  const kruskalState = useMemo(() => {
    const sortedEdges = [...SAMPLE_GRAPH.edges].sort((a, b) => a.weight - b.weight);
    const uf = createUnionFind(SAMPLE_GRAPH.nodes);
    const mstEdges: typeof sortedEdges = [];
    const steps: Array<{
      edge: typeof sortedEdges[0];
      accepted: boolean;
      reason: string;
      sets: number[][];
      mstWeight: number;
    }> = [];

    let totalWeight = 0;

    for (const edge of sortedEdges) {
      const result = unionByRank(uf, edge.u, edge.v, true);

      if (result.merged) {
        mstEdges.push(edge);
        totalWeight += edge.weight;
        steps.push({
          edge,
          accepted: true,
          reason: `Connects different components`,
          sets: getAllSets(uf),
          mstWeight: totalWeight,
        });
      } else {
        steps.push({
          edge,
          accepted: false,
          reason: `Would create cycle (${edge.u} and ${edge.v} already connected)`,
          sets: getAllSets(uf),
          mstWeight: totalWeight,
        });
      }
    }

    return { sortedEdges, steps, mstEdges, totalWeight };
  }, []);

  // Connected components state (grid-based)
  const gridSize = 5;
  const [grid, setGrid] = useState<boolean[][]>(() =>
    Array.from({ length: gridSize }, () => Array(gridSize).fill(false))
  );

  const toggleCell = useCallback((row: number, col: number) => {
    setGrid(g => {
      const newGrid = g.map(r => [...r]);
      newGrid[row][col] = !newGrid[row][col];
      return newGrid;
    });
  }, []);

  const components = useMemo(() => {
    const n = gridSize * gridSize;
    const uf = createUnionFind(n);

    const getIdx = (r: number, c: number) => r * gridSize + c;

    // Union adjacent filled cells
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (!grid[r][c]) continue;

        // Check right neighbor
        if (c + 1 < gridSize && grid[r][c + 1]) {
          unionByRank(uf, getIdx(r, c), getIdx(r, c + 1), true);
        }
        // Check bottom neighbor
        if (r + 1 < gridSize && grid[r + 1][c]) {
          unionByRank(uf, getIdx(r, c), getIdx(r + 1, c), true);
        }
      }
    }

    // Count filled components
    const filledRoots = new Set<number>();
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (grid[r][c]) {
          const idx = getIdx(r, c);
          let root = idx;
          while (uf.parent[root] !== root) {
            root = uf.parent[root];
          }
          filledRoots.add(root);
        }
      }
    }

    return {
      uf,
      numComponents: filledRoots.size,
      roots: filledRoots,
    };
  }, [grid, gridSize]);

  const currentKruskalStep = step < kruskalState.steps.length ? kruskalState.steps[step] : null;

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Application selector */}
      <div className="flex gap-2">
        <ToggleButton
          pressed={application === 'kruskal'}
          onPressedChange={() => { setApplication('kruskal'); setStep(0); }}
          tone="emerald"
          size="default"
        >
          Kruskal&apos;s MST
        </ToggleButton>
        <ToggleButton
          pressed={application === 'components'}
          onPressedChange={() => setApplication('components')}
          tone="emerald"
          size="default"
        >
          Connected Components
        </ToggleButton>
      </div>

      {application === 'kruskal' ? (
        <>
          {/* Kruskal's explanation */}
          <div className="bg-gray-800 rounded p-3 border border-gray-700">
            <h4 className="text-sm font-bold text-white mb-2">Kruskal&apos;s Algorithm</h4>
            <p className="text-sm text-gray-300">
              Sort edges by weight. For each edge, use Union-Find to check if it connects
              different components. If yes, add to MST. If no, skip (would create cycle).
            </p>
          </div>

          {/* Step controls */}
          <div className="flex gap-2 items-center">
            <ActionButton onClick={() => setStep(0)} disabled={step === 0}>
              Reset
            </ActionButton>
            <ActionButton onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}>
              Back
            </ActionButton>
            <ActionButton
              primary
              tone="emerald"
              onClick={() => setStep(s => Math.min(kruskalState.steps.length, s + 1))}
              disabled={step >= kruskalState.steps.length}
            >
              Next
            </ActionButton>
            <ActionButton primary tone="blue" onClick={() => setStep(kruskalState.steps.length)}>
              Complete
            </ActionButton>
            <span className="text-sm text-gray-400 ml-2">
              Step {step} / {kruskalState.steps.length}
            </span>
          </div>

          {/* Current edge info */}
          {currentKruskalStep && (
            <div className={`rounded p-3 ${
              currentKruskalStep.accepted
                ? 'bg-emerald-900/30 border border-emerald-500'
                : 'bg-red-900/30 border border-red-500'
            }`}>
              <div className="flex justify-between items-center">
                <span>
                  Edge ({currentKruskalStep.edge.u}, {currentKruskalStep.edge.v})
                  weight = {currentKruskalStep.edge.weight}
                </span>
                <span className={currentKruskalStep.accepted ? 'text-emerald-400' : 'text-red-400'}>
                  {currentKruskalStep.accepted ? '✓ Accept' : '✗ Reject'}
                </span>
              </div>
              <div className="text-sm text-gray-400 mt-1"><MathText>{currentKruskalStep.reason}</MathText></div>
            </div>
          )}

          {/* Edge list */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 text-xs">
                  <th className="text-left px-2">Edge</th>
                  <th className="text-right px-2">Weight</th>
                  <th className="text-center px-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {kruskalState.sortedEdges.map((edge, i) => {
                  const stepData = i < step ? kruskalState.steps[i] : null;
                  const isCurrent = i === step;

                  return (
                    <tr
                      key={i}
                      className={`${
                        isCurrent ? 'bg-blue-900/30' :
                        stepData?.accepted ? 'bg-emerald-900/20' :
                        stepData ? 'bg-gray-800 text-gray-500' : ''
                      }`}
                    >
                      <td className="px-2">({edge.u}, {edge.v})</td>
                      <td className="text-right px-2">{edge.weight}</td>
                      <td className="text-center px-2">
                        {isCurrent && '→'}
                        {stepData?.accepted && '✓'}
                        {stepData && !stepData.accepted && '✗'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* MST result */}
          {step > 0 && (
            <div className="bg-gray-800 rounded p-3">
              <div className="flex justify-between">
                <span className="text-gray-400">MST Weight:</span>
                <span className="text-emerald-400 font-bold">
                  {kruskalState.steps[step - 1]?.mstWeight || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Components:</span>
                <span className="text-blue-400">
                  {kruskalState.steps[step - 1]?.sets.length || SAMPLE_GRAPH.nodes}
                </span>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Connected components explanation */}
          <div className="bg-gray-800 rounded p-3 border border-gray-700">
            <h4 className="text-sm font-bold text-white mb-2">Connected Components</h4>
            <p className="text-sm text-gray-300">
              Click cells to toggle them on/off. Adjacent cells (horizontally/vertically)
              form components. Union-Find efficiently tracks how many separate components exist.
            </p>
          </div>

          {/* Grid */}
          <div className="flex justify-center">
            <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}>
              {grid.map((row, r) =>
                row.map((cell, c) => {
                  const idx = r * gridSize + c;
                  let root = idx;
                  while (components.uf.parent[root] !== root) {
                    root = components.uf.parent[root];
                  }

                  // Assign color based on root
                  const colors = ['bg-emerald-600', 'bg-blue-600', 'bg-purple-600', 'bg-amber-600', 'bg-rose-600'];
                  const rootArray = [...components.roots];
                  const colorIdx = rootArray.indexOf(root);
                  const color = cell ? colors[colorIdx % colors.length] : 'bg-gray-700';

                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => toggleCell(r, c)}
                      className={`w-10 h-10 rounded ${color} hover:opacity-80 transition-colors`}
                    />
                  );
                })
              )}
            </div>
          </div>

          {/* Component count */}
          <div className="bg-gray-800 rounded p-4 text-center">
            <div className="text-gray-400 mb-1">Connected Components</div>
            <div className="text-4xl font-bold text-emerald-400">
              {components.numComponents}
            </div>
          </div>

          {/* Clear button */}
          <ActionButton
            onClick={() => setGrid(Array.from({ length: gridSize }, () => Array(gridSize).fill(false)))}
            size="default"
          >
            Clear Grid
          </ActionButton>
        </>
      )}
    </div>
  );
}
