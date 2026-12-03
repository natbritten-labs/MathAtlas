'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';

/**
 * Demo 2: Identity Morphism Demo
 * Toggle identity loops, animate f ∘ id_A = f with visual proof
 */
export function IdentityMorphismDemo() {
  const [showIdentities, setShowIdentities] = useState(true);
  const [selectedLaw, setSelectedLaw] = useState<'left' | 'right'>('right');

  const A = { x: 100, y: 130 };
  const B = { x: 300, y: 130 };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <ToggleButton
          pressed={showIdentities}
          onPressedChange={() => setShowIdentities(!showIdentities)}
          size="default"
        >
          {showIdentities ? 'Hide' : 'Show'} Identity Loops
        </ToggleButton>
        <ToggleButton
          pressed={selectedLaw === 'right'}
          onPressedChange={() => setSelectedLaw('right')}
          tone="violet"
          size="default"
        >
          f ∘ id<sub>A</sub> = f
        </ToggleButton>
        <ToggleButton
          pressed={selectedLaw === 'left'}
          onPressedChange={() => setSelectedLaw('left')}
          tone="violet"
          size="default"
        >
          id<sub>B</sub> ∘ f = f
        </ToggleButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 240" className="w-full h-auto">
          <defs>
            <marker id="idArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="8" markerHeight="6" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="idArrowAmber" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="8" markerHeight="6" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
          </defs>

          {/* Arrow f: A → B */}
          <line x1={A.x + 25} y1={A.y} x2={B.x - 25} y2={B.y}
            className="stroke-indigo-500" strokeWidth="2.5" markerEnd="url(#idArrow)" />
          <text x={200} y={A.y - 15} textAnchor="middle"
            className="fill-indigo-700 dark:fill-indigo-300 text-sm font-semibold italic">f</text>

          {/* Identity loops */}
          {showIdentities && (
            <>
              {/* id_A loop */}
              <path d={`M${A.x - 5},${A.y - 22} C${A.x - 45},${A.y - 65} ${A.x + 45},${A.y - 65} ${A.x + 5},${A.y - 22}`}
                fill="none" className="stroke-amber-500" strokeWidth="2"
                markerEnd="url(#idArrowAmber)" />
              <text x={A.x} y={A.y - 58} textAnchor="middle"
                className="fill-amber-600 dark:fill-amber-400 text-[11px] font-semibold">
                <SvgMathText>id_A</SvgMathText>
              </text>

              {/* id_B loop */}
              <path d={`M${B.x - 5},${B.y - 22} C${B.x - 45},${B.y - 65} ${B.x + 45},${B.y - 65} ${B.x + 5},${B.y - 22}`}
                fill="none" className="stroke-amber-500" strokeWidth="2"
                markerEnd="url(#idArrowAmber)" />
              <text x={B.x} y={B.y - 58} textAnchor="middle"
                className="fill-amber-600 dark:fill-amber-400 text-[11px] font-semibold">
                <SvgMathText>id_B</SvgMathText>
              </text>
            </>
          )}

          {/* Objects */}
          <circle cx={A.x} cy={A.y} r={22}
            className={`fill-indigo-500 stroke-indigo-700 ${selectedLaw === 'right' ? 'stroke-amber-500' : ''}`}
            strokeWidth={selectedLaw === 'right' ? 3 : 2} />
          <text x={A.x} y={A.y + 6} textAnchor="middle" className="fill-white text-base font-bold">A</text>

          <circle cx={B.x} cy={B.y} r={22}
            className={`fill-indigo-500 stroke-indigo-700 ${selectedLaw === 'left' ? 'stroke-amber-500' : ''}`}
            strokeWidth={selectedLaw === 'left' ? 3 : 2} />
          <text x={B.x} y={B.y + 6} textAnchor="middle" className="fill-white text-base font-bold">B</text>

          {/* Law display */}
          <text x={200} y={210} textAnchor="middle"
            className="fill-gray-700 dark:fill-gray-300 text-base font-mono">
            <SvgMathText>{selectedLaw === 'right' ? 'f ∘ id_A = f' : 'id_B ∘ f = f'}</SvgMathText>
          </text>
        </svg>
      </div>

    </div>
  );
}
