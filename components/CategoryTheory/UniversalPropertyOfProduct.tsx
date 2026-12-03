'use client';

import React, { useState, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Demo 1: Universal Property of Product
 * Challenger X with arrows to A,B; unique factorization through A×B animates in
 */
export function UniversalPropertyOfProduct() {
  const [showUnique, setShowUnique] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!animating) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) { setAnimating(false); setShowUnique(true); return 100; }
        return prev + 3;
      });
    }, 25);
    return () => clearInterval(interval);
  }, [animating]);

  // Positions
  const AxB = { x: 200, y: 80 };
  const A = { x: 80, y: 200 };
  const B = { x: 320, y: 200 };
  const X = { x: 200, y: 15 };

  return (
    <>
      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={() => { setProgress(0); setShowUnique(false); setAnimating(true); }}
          className="gap-1.5"
        >
          <Play className="w-4 h-4" /> Show Unique Map
        </ActionButton>
        <ActionButton
          onClick={() => { setProgress(0); setShowUnique(false); setAnimating(false); }}
          size="default"
          className="gap-1.5"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 240" className="w-full h-auto">
          <defs>
            <marker id="upArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="upArrowG" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
            <marker id="upArrowU" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-green-500" />
            </marker>
          </defs>

          {/* Projections from A×B */}
          <line x1={AxB.x - 15} y1={AxB.y + 20} x2={A.x + 15} y2={A.y - 15}
            className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#upArrow)" />
          <text x={125} y={140} className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">π₁</text>

          <line x1={AxB.x + 15} y1={AxB.y + 20} x2={B.x - 15} y2={B.y - 15}
            className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#upArrow)" />
          <text x={275} y={140} className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">π₂</text>

          {/* X's maps to A and B */}
          <line x1={X.x - 18} y1={X.y + 10} x2={A.x + 10} y2={A.y - 18}
            className="stroke-amber-500" strokeWidth="2" markerEnd="url(#upArrowG)" />
          <text x={115} y={90} className="fill-amber-600 dark:fill-amber-400 text-xs italic">f</text>

          <line x1={X.x + 18} y1={X.y + 10} x2={B.x - 10} y2={B.y - 18}
            className="stroke-amber-500" strokeWidth="2" markerEnd="url(#upArrowG)" />
          <text x={280} y={90} className="fill-amber-600 dark:fill-amber-400 text-xs italic">g</text>

          {/* Unique map X → A×B (animated) */}
          {(animating || showUnique) && (
            <line x1={X.x} y1={X.y + 14} x2={AxB.x} y2={AxB.y - 18}
              className="stroke-green-500" strokeWidth="2.5"
              markerEnd="url(#upArrowU)"
              strokeDasharray="5,3"
              opacity={showUnique ? 1 : progress / 100} />
          )}
          {showUnique && (
            <text x={X.x + 18} y={(X.y + AxB.y) / 2}
              className="fill-green-600 dark:fill-green-400 text-xs font-bold italic">∃! ⟨f,g⟩</text>
          )}

          {/* Objects */}
          <circle cx={AxB.x} cy={AxB.y} r={22} className="fill-indigo-500 stroke-indigo-700" strokeWidth="2" />
          <text x={AxB.x} y={AxB.y + 5} textAnchor="middle" className="fill-white text-[10px] font-bold">A×B</text>

          <circle cx={A.x} cy={A.y} r={18} className="fill-indigo-500" />
          <text x={A.x} y={A.y + 5} textAnchor="middle" className="fill-white text-sm font-bold">A</text>

          <circle cx={B.x} cy={B.y} r={18} className="fill-indigo-500" />
          <text x={B.x} y={B.y + 5} textAnchor="middle" className="fill-white text-sm font-bold">B</text>

          <circle cx={X.x} cy={X.y} r={16} className="fill-amber-500" />
          <text x={X.x} y={X.y + 5} textAnchor="middle" className="fill-white text-sm font-bold">X</text>
        </svg>
      </div>

      {showUnique && (
        <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800 mb-4">
          <span className="text-green-700 dark:text-green-300 font-semibold text-sm">
            There exists a UNIQUE map ⟨f,g⟩ : X → A×B such that π₁ ∘ ⟨f,g⟩ = f and π₂ ∘ ⟨f,g⟩ = g
          </span>
        </div>
      )}

    </>
  );
}
