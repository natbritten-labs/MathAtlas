'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface ChainGroup {
  label: string;
  basis: string[];
}

interface SpaceChainData {
  name: string;
  symbol: string;
  chains: ChainGroup[];
  kernels: number[][];   // kernel basis element indices per chain group
  images: number[][];    // image basis element indices per chain group
  homology: string[];    // H_k description
}

const SPACES: Record<string, SpaceChainData> = {
  sphere: {
    name: 'Sphere S²',
    symbol: 'S²',
    chains: [
      { label: 'C₂', basis: ['σ'] },
      { label: 'C₁', basis: [] },
      { label: 'C₀', basis: ['v'] },
    ],
    kernels: [[0], [], [0]],
    images: [[], [], []],
    homology: ['H₂ = ℤ', 'H₁ = 0', 'H₀ = ℤ'],
  },
  torus: {
    name: 'Torus T²',
    symbol: 'T²',
    chains: [
      { label: 'C₂', basis: ['σ'] },
      { label: 'C₁', basis: ['a', 'b'] },
      { label: 'C₀', basis: ['v'] },
    ],
    kernels: [[0], [0, 1], [0]],
    images: [[], [], []],
    homology: ['H₂ = ℤ', 'H₁ = ℤ ⊕ ℤ', 'H₀ = ℤ'],
  },
  kleinBottle: {
    name: 'Klein Bottle',
    symbol: 'K',
    chains: [
      { label: 'C₂', basis: ['σ'] },
      { label: 'C₁', basis: ['a', 'b'] },
      { label: 'C₀', basis: ['v'] },
    ],
    kernels: [[], [0, 1], [0]],
    images: [[], [1], []],
    homology: ['H₂ = 0', 'H₁ = ℤ ⊕ ℤ/2', 'H₀ = ℤ'],
  },
  rp2: {
    name: 'RP²',
    symbol: 'RP²',
    chains: [
      { label: 'C₂', basis: ['σ'] },
      { label: 'C₁', basis: ['a'] },
      { label: 'C₀', basis: ['v'] },
    ],
    kernels: [[], [0], [0]],
    images: [[], [0], []],
    homology: ['H₂ = 0', 'H₁ = ℤ/2', 'H₀ = ℤ'],
  },
};

type ViewMode = 'chains' | 'kernel-image' | 'homology';

/**
 * Demo 2: Chain Complex Diagram
 * Flowing C₂ → C₁ → C₀ → 0 diagram with kernel/image/homology toggle.
 */
export function ChainComplexDiagram() {
  const [spaceKey, setSpaceKey] = useState('torus');
  const [viewMode, setViewMode] = useState<ViewMode>('chains');
  const [hoveredGroup, setHoveredGroup] = useState(-1);

  const space = SPACES[spaceKey];

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select
          value={spaceKey}
          onChange={(e) => setSpaceKey(e.target.value)}
          className="px-3 py-1.5 text-xs bg-secondary rounded-lg border-0 font-medium"
        >
          {Object.entries(SPACES).map(([key, val]) => (
            <option key={key} value={key}>{val.name}</option>
          ))}
        </select>
        <div className="flex gap-1">
          {(['chains', 'kernel-image', 'homology'] as ViewMode[]).map((m) => (
            <ToggleButton pressed={viewMode === m} onPressedChange={() => setViewMode(m)} key={m}>
              {m === 'chains' ? 'Chain Groups' : m === 'kernel-image' ? 'Ker / Im' : 'Homology'}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Chain Complex Visualization */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg p-6 overflow-x-auto">
        <div className="flex items-center justify-center gap-4 min-w-[500px]">
          {/* 0 on the left */}
          <div className="text-gray-400 font-mono text-lg">0</div>

          {space.chains.map((chain, i) => (
            <React.Fragment key={i}>
              {/* Arrow */}
              <div className="flex flex-col items-center">
                <svg width="60" height="30" className="text-gray-400">
                  <defs>
                    <marker id={`arrowHead-${i}`} markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
                      <path d="M0,0 L8,3 L0,6 Z" fill="currentColor" />
                    </marker>
                  </defs>
                  <line x1="5" y1="15" x2="50" y2="15" stroke="currentColor" strokeWidth="1.5" markerEnd={`url(#arrowHead-${i})`} />
                </svg>
                <span className="text-[10px] text-gray-400 font-mono">∂{chain.label.slice(1)}</span>
              </div>

              {/* Chain group box */}
              <div
                className={`relative rounded-xl border-2 px-4 py-3 min-w-[100px] transition-all duration-300 ${
                  hoveredGroup === i
                    ? 'border-rose-400 shadow-lg shadow-rose-200/30'
                    : 'border-border'
                }`}
                onMouseEnter={() => setHoveredGroup(i)}
                onMouseLeave={() => setHoveredGroup(-1)}
              >
                <div className="text-center font-mono text-sm font-semibold text-foreground mb-2">
                  {chain.label}
                </div>

                {/* Basis elements */}
                <div className="flex flex-wrap gap-1 justify-center">
                  {chain.basis.length === 0 ? (
                    <span className="text-xs text-gray-400 italic">empty</span>
                  ) : (
                    chain.basis.map((el, j) => {
                      let colorClass = 'bg-secondary text-foreground/80';

                      if (viewMode === 'kernel-image') {
                        const isKernel = space.kernels[i]?.includes(j);
                        const isImage = space.images[i]?.includes(j);
                        if (isKernel && isImage) {
                          colorClass = 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300';
                        } else if (isKernel) {
                          colorClass = 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300';
                        } else if (isImage) {
                          colorClass = 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300';
                        }
                      }

                      return (
                        <span
                          key={j}
                          className={`px-2 py-0.5 rounded text-xs font-mono transition-colors ${colorClass}`}
                        >
                          {el}
                        </span>
                      );
                    })
                  )}
                </div>

                {/* Homology label */}
                {viewMode === 'homology' && (
                  <div className="mt-2 text-center">
                    <span className="px-2 py-0.5 rounded-full bg-primary/10 text-module text-xs font-mono font-bold">
                      {space.homology[i]}
                    </span>
                  </div>
                )}
              </div>
            </React.Fragment>
          ))}

          {/* Arrow to 0 */}
          <div className="flex flex-col items-center">
            <svg width="60" height="30" className="text-gray-400">
              <defs>
                <marker id="arrowHead-end" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
                  <path d="M0,0 L8,3 L0,6 Z" fill="currentColor" />
                </marker>
              </defs>
              <line x1="5" y1="15" x2="50" y2="15" stroke="currentColor" strokeWidth="1.5" markerEnd="url(#arrowHead-end)" />
            </svg>
          </div>

          {/* 0 on the right */}
          <div className="text-gray-400 font-mono text-lg">0</div>
        </div>
      </div>

      {/* Legend */}
      {viewMode === 'kernel-image' && (
        <div className="mt-4 flex flex-wrap gap-4 text-xs">
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-blue-200 dark:bg-blue-800" />
            <span className="text-muted-foreground">ker ∂ (cycles)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-green-200 dark:bg-green-800" />
            <span className="text-muted-foreground">im ∂ (boundaries)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-amber-200 dark:bg-amber-800" />
            <span className="text-muted-foreground">ker ∩ im (trivial in homology)</span>
          </div>
        </div>
      )}

      {/* Homology summary */}
      {viewMode === 'homology' && (
        <div className="mt-4 bg-card rounded-lg p-4 shadow-sm">
          <div className="text-xs text-muted-foreground mb-2">
            Homology of {space.symbol}: Hₖ = ker ∂ₖ / im ∂ₖ₊₁
          </div>
          <div className="flex flex-wrap gap-3">
            {space.homology.map((h, i) => (
              <span key={i} className="font-mono text-sm text-module">
                {h}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
