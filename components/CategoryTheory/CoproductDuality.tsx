'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Demo 3: Coproduct Duality
 * "Flip arrows" button smoothly reverses product into coproduct diagram
 */
export function CoproductDuality() {
  const [isProduct, setIsProduct] = useState(true);

  return (
    <>
      <ActionButton
        primary
        size="default"
        onClick={() => setIsProduct(!isProduct)}
        className="font-semibold mb-4"
      >
        {isProduct ? 'Flip Arrows → Coproduct' : 'Flip Arrows → Product'}
      </ActionButton>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 240" className="w-full h-auto">
          <defs>
            <marker id="cpArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="cpArrowG" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-green-500" />
            </marker>
          </defs>

          {/* Title */}
          <text x={200} y={20} textAnchor="middle"
            className={`text-sm font-bold ${isProduct ? 'fill-indigo-600 dark:fill-indigo-400' : 'fill-violet-600 dark:fill-violet-400'}`}>
            {isProduct ? 'Product (A × B)' : 'Coproduct (A + B)'}
          </text>

          {/* Central object */}
          <circle cx={200} cy={isProduct ? 70 : 170} r={24}
            className={isProduct ? 'fill-indigo-500' : 'fill-violet-500'} />
          <text x={200} y={isProduct ? 75 : 175} textAnchor="middle" className="fill-white text-[10px] font-bold">
            {isProduct ? 'A×B' : 'A+B'}
          </text>

          {/* A */}
          <circle cx={80} cy={170} r={18} className="fill-indigo-500" />
          <text x={80} y={175} textAnchor="middle" className="fill-white text-sm font-bold">A</text>

          {/* B */}
          <circle cx={320} cy={170} r={18} className="fill-indigo-500" />
          <text x={320} y={175} textAnchor="middle" className="fill-white text-sm font-bold">B</text>

          {/* X/Y (challenger) */}
          <circle cx={200} cy={isProduct ? 220 : 30} r={16} className="fill-amber-500" />
          <text x={200} y={isProduct ? 225 : 35} textAnchor="middle" className="fill-white text-sm font-bold">X</text>

          {/* Arrows — direction depends on product vs coproduct */}
          {isProduct ? (
            <>
              {/* Product: arrows FROM A×B TO A,B (projections) */}
              <line x1={185} y1={90} x2={95} y2={155} className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#cpArrow)" />
              <text x={125} y={110} className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">π₁</text>

              <line x1={215} y1={90} x2={305} y2={155} className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#cpArrow)" />
              <text x={270} y={110} className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">π₂</text>

              {/* X's maps */}
              <line x1={185} y1={210} x2={95} y2={185} className="stroke-amber-400" strokeWidth="1.5" markerEnd="url(#cpArrow)" />
              <line x1={215} y1={210} x2={305} y2={185} className="stroke-amber-400" strokeWidth="1.5" markerEnd="url(#cpArrow)" />

              {/* Unique map */}
              <line x1={200} y1={204} x2={200} y2={96} className="stroke-green-500" strokeWidth="2" strokeDasharray="5,3" markerEnd="url(#cpArrowG)" />
              <text x={215} y={150} className="fill-green-600 dark:fill-green-400 text-xs italic font-bold">∃!</text>
            </>
          ) : (
            <>
              {/* Coproduct: arrows FROM A,B TO A+B (injections) */}
              <line x1={95} y1={155} x2={185} y2={175} className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#cpArrow)" />
              <text x={125} y={150} className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">ι₁</text>

              <line x1={305} y1={155} x2={215} y2={175} className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#cpArrow)" />
              <text x={270} y={150} className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">ι₂</text>

              {/* X's maps */}
              <line x1={95} y1={160} x2={185} y2={40} className="stroke-amber-400" strokeWidth="1.5" markerEnd="url(#cpArrow)" />
              <line x1={305} y1={160} x2={215} y2={40} className="stroke-amber-400" strokeWidth="1.5" markerEnd="url(#cpArrow)" />

              {/* Unique map */}
              <line x1={200} y1={148} x2={200} y2={48} className="stroke-green-500" strokeWidth="2" strokeDasharray="5,3" markerEnd="url(#cpArrowG)" />
              <text x={215} y={100} className="fill-green-600 dark:fill-green-400 text-xs italic font-bold">∃!</text>
            </>
          )}
        </svg>
      </div>

      <div className="grid md:grid-cols-2 gap-3 mb-4">
        <div className={`p-3 rounded-lg border text-sm ${isProduct ? 'bg-primary/10 border-primary/30' : 'bg-muted/50 border-border'}`}>
          <strong>Product A × B:</strong> arrows go OUT (projections π₁, π₂). In Set: Cartesian product.
        </div>
        <div className={`p-3 rounded-lg border text-sm ${!isProduct ? 'bg-violet-50 dark:bg-violet-900/20 border-violet-300 dark:border-violet-700' : 'bg-muted/50 border-border'}`}>
          <strong>Coproduct A + B:</strong> arrows go IN (injections ι₁, ι₂). In Set: disjoint union.
        </div>
      </div>

    </>
  );
}
