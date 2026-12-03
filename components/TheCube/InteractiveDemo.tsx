'use client'

import React from 'react';
import { CubeState } from '@/lib/solver';
import { Cube2D } from '@/components/CubeVisualization/Cube2D';

interface InteractiveDemoProps {
  cubeState: CubeState;
  onReset: () => void;
  controls?: React.ReactNode;
  status?: string;
}

/**
 * Interactive demo component with cube display and controls
 * Used by all group theory demonstrations
 */
export function InteractiveDemo({ cubeState, onReset, controls, status }: InteractiveDemoProps) {
  return (
    <div className="space-y-4">
      {/* Cube Display */}
      <div className="flex justify-center bg-gray-50 dark:bg-gray-900 p-6 rounded-lg">
        <Cube2D state={cubeState} />
      </div>

      {/* Status Message */}
      {status && (
        <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/30 rounded-md">
          <p className="text-blue-900 dark:text-blue-200 font-medium">{status}</p>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center items-center" role="group" aria-label="Demo controls">
        {controls}
        <button
          onClick={onReset}
          aria-label="Reset cube to initial state"
          className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-md transition-colors focus:ring-2 focus:ring-gray-400 focus:ring-offset-2"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
