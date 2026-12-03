'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 3: Associativity Checker
 * Side-by-side: h∘(g∘f) vs (h∘g)∘f — both produce the same arrow
 */
export function AssociativityChecker() {
  const [highlight, setHighlight] = useState<'left' | 'right' | 'both'>('both');

  const nodes = [
    { label: 'A', x: 40, y: 60 },
    { label: 'B', x: 140, y: 60 },
    { label: 'C', x: 240, y: 60 },
    { label: 'D', x: 340, y: 60 },
  ];

  const renderDiagram = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const active = highlight === side || highlight === 'both';

    return (
      <svg viewBox="0 0 380 130" className="w-full h-auto">
        <defs>
          <marker id={`assocArr-${side}`} viewBox="0 0 10 7" refX="10" refY="3.5"
            markerWidth="7" markerHeight="5" orient="auto-start-reverse">
            <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
          </marker>
          <marker id={`assocArrH-${side}`} viewBox="0 0 10 7" refX="10" refY="3.5"
            markerWidth="7" markerHeight="5" orient="auto-start-reverse">
            <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
          </marker>
        </defs>

        {/* Arrows */}
        {/* f: A→B */}
        <line x1={nodes[0].x + 18} y1={nodes[0].y} x2={nodes[1].x - 18} y2={nodes[1].y}
          className={isLeft && active ? 'stroke-amber-500' : 'stroke-indigo-400'}
          strokeWidth={isLeft && active ? 3 : 2}
          markerEnd={isLeft && active ? `url(#assocArrH-${side})` : `url(#assocArr-${side})`} />
        <text x={90} y={nodes[0].y - 10} textAnchor="middle"
          className="fill-indigo-600 dark:fill-indigo-300 text-[11px] italic">f</text>

        {/* g: B→C */}
        <line x1={nodes[1].x + 18} y1={nodes[1].y} x2={nodes[2].x - 18} y2={nodes[2].y}
          className={active ? 'stroke-amber-500' : 'stroke-indigo-400'}
          strokeWidth={active ? 3 : 2}
          markerEnd={active ? `url(#assocArrH-${side})` : `url(#assocArr-${side})`} />
        <text x={190} y={nodes[1].y - 10} textAnchor="middle"
          className="fill-indigo-600 dark:fill-indigo-300 text-[11px] italic">g</text>

        {/* h: C→D */}
        <line x1={nodes[2].x + 18} y1={nodes[2].y} x2={nodes[3].x - 18} y2={nodes[3].y}
          className={!isLeft && active ? 'stroke-amber-500' : 'stroke-indigo-400'}
          strokeWidth={!isLeft && active ? 3 : 2}
          markerEnd={!isLeft && active ? `url(#assocArrH-${side})` : `url(#assocArr-${side})`} />
        <text x={290} y={nodes[2].y - 10} textAnchor="middle"
          className="fill-indigo-600 dark:fill-indigo-300 text-[11px] italic">h</text>

        {/* Bracket indicator */}
        {isLeft ? (
          // h ∘ (g ∘ f): bracket under g∘f first
          <g>
            <path d={`M${nodes[0].x},${nodes[0].y + 24} L${nodes[0].x},${nodes[0].y + 30} L${nodes[2].x},${nodes[2].y + 30} L${nodes[2].x},${nodes[2].y + 24}`}
              fill="none" className="stroke-amber-500" strokeWidth="1.5" />
            <text x={(nodes[0].x + nodes[2].x) / 2} y={nodes[0].y + 45} textAnchor="middle"
              className="fill-amber-600 dark:fill-amber-400 text-[10px] font-semibold">g ∘ f first</text>
          </g>
        ) : (
          // (h ∘ g) ∘ f: bracket under h∘g first
          <g>
            <path d={`M${nodes[1].x},${nodes[1].y + 24} L${nodes[1].x},${nodes[1].y + 30} L${nodes[3].x},${nodes[3].y + 30} L${nodes[3].x},${nodes[3].y + 24}`}
              fill="none" className="stroke-amber-500" strokeWidth="1.5" />
            <text x={(nodes[1].x + nodes[3].x) / 2} y={nodes[1].y + 45} textAnchor="middle"
              className="fill-amber-600 dark:fill-amber-400 text-[10px] font-semibold">h ∘ g first</text>
          </g>
        )}

        {/* Nodes */}
        {nodes.map(n => (
          <g key={n.label}>
            <circle cx={n.x} cy={n.y} r={16} className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
            <text x={n.x} y={n.y + 5} textAnchor="middle" className="fill-white text-xs font-bold">{n.label}</text>
          </g>
        ))}
      </svg>
    );
  };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {(['left', 'right', 'both'] as const).map(opt => (
          <ToggleButton
            pressed={highlight === opt}
            onPressedChange={() => setHighlight(opt)}
            size="default"
            key={opt}
          >
            {opt === 'left' ? 'h ∘ (g ∘ f)' : opt === 'right' ? '(h ∘ g) ∘ f' : 'Both Equal!'}
          </ToggleButton>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-3">
          <div className="text-center text-sm font-mono font-bold text-module mb-2">
            h ∘ (g ∘ f)
          </div>
          {renderDiagram('left')}
        </div>
        <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-3">
          <div className="text-center text-sm font-mono font-bold text-module mb-2">
            (h ∘ g) ∘ f
          </div>
          {renderDiagram('right')}
        </div>
      </div>

      <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800 mb-4">
        <span className="text-green-700 dark:text-green-300 font-semibold">
          h ∘ (g ∘ f) = (h ∘ g) ∘ f — Associativity holds!
        </span>
      </div>

    </div>
  );
}
