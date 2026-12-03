'use client'

import React, { useMemo } from 'react';
import { CubeState } from '@/lib/solver';
import { compareCubeStates, createDifferenceSet } from '@/lib/solver';
import { Cube2D } from '@/components/CubeVisualization/Cube2D';

interface SideBySideViewerProps {
  leftState: CubeState;
  rightState: CubeState;
  leftLabel: string;
  rightLabel: string;
  highlightDifferences?: boolean;
}

/**
 * Side-by-side cube viewer for comparing two states
 * Optionally highlights differences between the two cubes
 */
export function SideBySideViewer({
  leftState,
  rightState,
  leftLabel,
  rightLabel,
  highlightDifferences = false,
}: SideBySideViewerProps) {
  // Calculate differences if highlighting is enabled
  const differences = useMemo(
    () => (highlightDifferences ? compareCubeStates(leftState, rightState) : []),
    [leftState, rightState, highlightDifferences]
  );

  const differenceSet = useMemo(
    () => createDifferenceSet(differences),
    [differences]
  );

  const differenceCount = differences.length;
  const differencePercentage = ((differenceCount / 54) * 100).toFixed(1);

  return (
    <div className="space-y-4">
      {/* Side-by-Side Cubes */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Left Cube */}
        <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg">
          <h3 className="text-center font-semibold mb-3 text-gray-900 dark:text-white">
            {leftLabel}
          </h3>
          <div className="flex justify-center">
            <Cube2D
              state={leftState}
              highlightDifferences={highlightDifferences ? differenceSet : undefined}
            />
          </div>
        </div>

        {/* Right Cube */}
        <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg">
          <h3 className="text-center font-semibold mb-3 text-gray-900 dark:text-white">
            {rightLabel}
          </h3>
          <div className="flex justify-center">
            <Cube2D
              state={rightState}
              highlightDifferences={highlightDifferences ? differenceSet : undefined}
            />
          </div>
        </div>
      </div>

      {/* Difference Stats (if highlighting) */}
      {highlightDifferences && differenceCount > 0 && (
        <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/30 rounded-md">
          <p className="text-yellow-900 dark:text-yellow-200 font-medium">
            {differenceCount} sticker{differenceCount !== 1 ? 's' : ''} different
            ({differencePercentage}% of cube)
          </p>
        </div>
      )}

      {highlightDifferences && differenceCount === 0 && (
        <div className="text-center p-3 bg-green-50 dark:bg-green-900/30 rounded-md">
          <p className="text-green-900 dark:text-green-200 font-medium">
            ✓ Both cubes are identical
          </p>
        </div>
      )}
    </div>
  );
}
