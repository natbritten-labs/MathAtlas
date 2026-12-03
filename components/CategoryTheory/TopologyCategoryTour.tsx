'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 3: Topology Category Tour
 * Shape silhouettes, continuous maps as deformations
 */
export function TopologyCategoryTour() {
  const [mapType, setMapType] = useState<'continuous' | 'not-continuous'>('continuous');

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <ToggleButton
          pressed={mapType === 'continuous'}
          onPressedChange={() => setMapType('continuous')}
          tone="emerald"
          size="default"
        >
          Continuous Map
        </ToggleButton>
        <ToggleButton
          pressed={mapType === 'not-continuous'}
          onPressedChange={() => setMapType('not-continuous')}
          tone="rose"
          size="default"
        >
          Not Continuous
        </ToggleButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 200" className="w-full h-auto">
          {/* Source space */}
          <g>
            <text x={80} y={25} textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-xs font-bold">
              Source
            </text>
            {mapType === 'continuous' ? (
              // Circle being stretched into an ellipse
              <g>
                <circle cx={80} cy={100} r={50} className="fill-indigo-200 dark:fill-indigo-800 stroke-indigo-500" strokeWidth="2" />
                <circle cx={60} cy={90} r={4} className="fill-indigo-500" />
                <circle cx={100} cy={90} r={4} className="fill-indigo-500" />
                <circle cx={80} cy={120} r={4} className="fill-indigo-500" />
                <text x={80} y={170} textAnchor="middle" className="fill-gray-500 text-[10px]">Circle</text>
              </g>
            ) : (
              <g>
                <circle cx={80} cy={100} r={50} className="fill-indigo-200 dark:fill-indigo-800 stroke-indigo-500" strokeWidth="2" />
                <circle cx={60} cy={90} r={4} className="fill-red-500" />
                <circle cx={100} cy={90} r={4} className="fill-red-500" />
                <circle cx={80} cy={120} r={4} className="fill-red-500" />
                <text x={80} y={170} textAnchor="middle" className="fill-gray-500 text-[10px]">Circle</text>
              </g>
            )}
          </g>

          {/* Arrow */}
          <g>
            <line x1={145} y1={100} x2={235} y2={100}
              className={mapType === 'continuous' ? 'stroke-green-500' : 'stroke-red-500'}
              strokeWidth="2.5" markerEnd={mapType === 'continuous' ? 'url(#topGreen)' : 'url(#topRed)'} />
            <text x={190} y={90} textAnchor="middle"
              className={`text-xs font-semibold italic ${mapType === 'continuous' ? 'fill-green-600 dark:fill-green-400' : 'fill-red-600 dark:fill-red-400'}`}>
              {mapType === 'continuous' ? 'continuous' : 'tearing!'}
            </text>
          </g>

          {/* Target space */}
          <g>
            <text x={310} y={25} textAnchor="middle" className="fill-violet-700 dark:fill-violet-300 text-xs font-bold">
              Target
            </text>
            {mapType === 'continuous' ? (
              // Ellipse (stretched circle)
              <g>
                <ellipse cx={310} cy={100} rx={60} ry={35} className="fill-violet-200 dark:fill-violet-800 stroke-violet-500" strokeWidth="2" />
                <circle cx={280} cy={95} r={4} className="fill-indigo-500" />
                <circle cx={340} cy={95} r={4} className="fill-indigo-500" />
                <circle cx={310} cy={115} r={4} className="fill-indigo-500" />
                <text x={310} y={170} textAnchor="middle" className="fill-gray-500 text-[10px]">Ellipse (homeomorphic!)</text>
              </g>
            ) : (
              // Two disconnected pieces (torn)
              <g>
                <ellipse cx={280} cy={90} rx={30} ry={25} className="fill-red-200 dark:fill-red-900 stroke-red-500" strokeWidth="2" />
                <ellipse cx={340} cy={110} rx={30} ry={25} className="fill-red-200 dark:fill-red-900 stroke-red-500" strokeWidth="2" />
                <circle cx={270} cy={85} r={4} className="fill-red-500" />
                <circle cx={350} cy={105} r={4} className="fill-red-500" />
                <circle cx={290} cy={100} r={4} className="fill-red-500" />
                <text x={310} y={170} textAnchor="middle" className="fill-gray-500 text-[10px]">Two pieces (torn!)</text>
              </g>
            )}
          </g>

          <defs>
            <marker id="topGreen" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-green-500" />
            </marker>
            <marker id="topRed" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-red-500" />
            </marker>
          </defs>
        </svg>
      </div>

      <div className={`text-center p-3 rounded-lg border mb-4 ${
        mapType === 'continuous'
          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
          : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
      }`}>
        <span className={`font-semibold text-sm ${
          mapType === 'continuous' ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'
        }`}>
          {mapType === 'continuous'
            ? 'Stretching is continuous — nearby points stay nearby. This is a morphism in Top!'
            : 'Tearing is NOT continuous — nearby points get separated. This is NOT a morphism in Top.'}
        </span>
      </div>

    </div>
  );
}
