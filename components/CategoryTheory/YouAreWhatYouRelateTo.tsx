'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';

/**
 * Demo 1: You Are What You Relate To
 * Mystery object "?" that reveals identity as hom-sets are explored
 * Fingerprint builds up as user clicks objects to reveal Hom(?,X)
 */
export function YouAreWhatYouRelateTo() {
  const [revealedObjects, setRevealedObjects] = useState<Set<string>>(new Set());

  // The mystery object is "B" in a category {A, B, C}
  // Hom-sets from B to each object:
  const homSets: Record<string, string[]> = {
    A: ['f₁'],
    B: ['id_B', 'f₂'],
    C: ['g₁', 'g₂', 'g₃'],
  };

  // Known objects' hom-set signatures for comparison
  const knownSignatures: Record<string, Record<string, number>> = {
    A: { A: 1, B: 2, C: 1 },
    B: { A: 1, B: 2, C: 3 },
    C: { A: 1, B: 1, C: 1 },
  };

  const objects = ['A', 'B', 'C'];
  const revealed = revealedObjects.size;
  const allRevealed = revealed === objects.length;

  // Check if identity is determined (need at least 2 hom-sets to narrow down)
  const isIdentified = allRevealed;

  const handleClick = (obj: string) => {
    setRevealedObjects(prev => {
      const next = new Set(prev);
      next.add(obj);
      return next;
    });
  };

  // Positions for the SVG
  const mysteryPos = { x: 200, y: 60 };
  const objectPositions: Record<string, { x: number; y: number }> = {
    A: { x: 70, y: 200 },
    B: { x: 200, y: 200 },
    C: { x: 330, y: 200 },
  };

  return (
    <>
      <div className="flex gap-2 mb-4">
        <ActionButton
          onClick={() => setRevealedObjects(new Set())}
          size="default"
          className="gap-1.5"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
        <div className="flex items-center px-3 py-2 text-sm text-muted-foreground">
          Fingerprint: {revealed}/{objects.length} hom-sets revealed
        </div>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 280" className="w-full h-auto">
          <defs>
            <marker id="yartArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="yartArrowRevealed" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-violet-500" />
            </marker>
            <filter id="glowYart">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Mystery object */}
          <circle cx={mysteryPos.x} cy={mysteryPos.y} r={28}
            className={isIdentified ? 'fill-green-500 stroke-green-700' : 'fill-gray-400 stroke-gray-600'}
            strokeWidth="2.5"
            filter={isIdentified ? 'url(#glowYart)' : undefined} />
          <text x={mysteryPos.x} y={mysteryPos.y + 6} textAnchor="middle"
            className="fill-white text-sm font-bold">
            {isIdentified ? 'B' : '?'}
          </text>
          <text x={mysteryPos.x} y={mysteryPos.y - 38} textAnchor="middle"
            className="fill-gray-600 dark:fill-gray-300 text-[10px] font-semibold">
            {isIdentified ? 'Identity Revealed!' : 'Mystery Object'}
          </text>

          {/* Arrows from mystery to each object */}
          {objects.map(obj => {
            const pos = objectPositions[obj];
            const isRevealed = revealedObjects.has(obj);
            const dx = pos.x - mysteryPos.x;
            const dy = pos.y - mysteryPos.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const nx = dx / dist;
            const ny = dy / dist;
            const startX = mysteryPos.x + nx * 30;
            const startY = mysteryPos.y + ny * 30;
            const endX = pos.x - nx * 22;
            const endY = pos.y - ny * 22;

            return (
              <g key={obj}>
                {isRevealed && (
                  <>
                    <line x1={startX} y1={startY} x2={endX} y2={endY}
                      className="stroke-violet-500" strokeWidth="2"
                      markerEnd="url(#yartArrowRevealed)" />
                    <text x={(startX + endX) / 2 + (obj === 'A' ? -18 : obj === 'C' ? 18 : -20)}
                      y={(startY + endY) / 2}
                      textAnchor="middle"
                      className="fill-violet-600 dark:fill-violet-400 text-[9px] font-mono">
                      |Hom(?,{obj})| = {homSets[obj].length}
                    </text>
                  </>
                )}
                {!isRevealed && (
                  <line x1={startX} y1={startY} x2={endX} y2={endY}
                    className="stroke-gray-300 dark:stroke-gray-600" strokeWidth="1.5"
                    strokeDasharray="4,3" />
                )}
              </g>
            );
          })}

          {/* Target objects (clickable) */}
          {objects.map(obj => {
            const pos = objectPositions[obj];
            const isRevealed = revealedObjects.has(obj);
            return (
              <g key={obj} onClick={() => handleClick(obj)} className="cursor-pointer">
                <circle cx={pos.x} cy={pos.y} r={20}
                  className={isRevealed ? 'fill-indigo-500 stroke-indigo-700' : 'fill-indigo-300 dark:fill-indigo-700 stroke-indigo-500'}
                  strokeWidth="2" />
                <text x={pos.x} y={pos.y + 5} textAnchor="middle"
                  className="fill-white text-sm font-bold pointer-events-none">{obj}</text>

                {/* Hom-set display below each object */}
                {isRevealed && (
                  <>
                    <rect x={pos.x - 40} y={pos.y + 28} width={80} height={28} rx={6}
                      className="fill-white dark:fill-gray-800 stroke-violet-300 dark:stroke-violet-600" strokeWidth="1" />
                    <text x={pos.x} y={pos.y + 39} textAnchor="middle"
                      className="fill-violet-700 dark:fill-violet-300 text-[8px] font-mono">
                      Hom(?,{obj})
                    </text>
                    <text x={pos.x} y={pos.y + 50} textAnchor="middle"
                      className="fill-gray-500 dark:fill-gray-400 text-[7px]">
                      <SvgMathText>{'{' + homSets[obj].join(', ') + '}'}</SvgMathText>
                    </text>
                  </>
                )}

                {!isRevealed && (
                  <text x={pos.x} y={pos.y + 35} textAnchor="middle"
                    className="fill-indigo-400 dark:fill-indigo-500 text-[9px] italic pointer-events-none">
                    click to reveal
                  </text>
                )}
              </g>
            );
          })}

          {/* Fingerprint summary */}
          {allRevealed && (
            <g>
              <rect x={280} y={15} width={110} height={60} rx={8}
                className="fill-green-100 dark:fill-green-900 stroke-green-400" strokeWidth="1.5" />
              <text x={335} y={32} textAnchor="middle"
                className="fill-green-700 dark:fill-green-300 text-[9px] font-bold">Fingerprint Match</text>
              {objects.map((obj, i) => (
                <text key={obj} x={335} y={44 + i * 10} textAnchor="middle"
                  className="fill-green-600 dark:fill-green-400 text-[7px] font-mono">
                  |Hom(?,{obj})| = {homSets[obj].length} = |Hom(B,{obj})|
                </text>
              ))}
            </g>
          )}
        </svg>
      </div>

      {/* Comparison table */}
      {revealed > 0 && (
        <div className="mb-4 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground border-b border-border">Object</th>
                {objects.map(obj => (
                  <th key={obj} className="px-3 py-2 text-center text-xs font-semibold text-muted-foreground border-b border-border">
                    |Hom(−,{obj})|
                  </th>
                ))}
                <th className="px-3 py-2 text-center text-xs font-semibold text-muted-foreground border-b border-border">Match?</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-violet-50 dark:bg-violet-900/20">
                <td className="px-3 py-1.5 font-bold text-violet-700 dark:text-violet-300">?</td>
                {objects.map(obj => (
                  <td key={obj} className="px-3 py-1.5 text-center font-mono text-violet-600 dark:text-violet-400">
                    {revealedObjects.has(obj) ? homSets[obj].length : '—'}
                  </td>
                ))}
                <td className="px-3 py-1.5 text-center">—</td>
              </tr>
              {objects.map(candidate => {
                const matches = objects.every(obj =>
                  !revealedObjects.has(obj) || knownSignatures[candidate][obj] === homSets[obj].length
                );
                return (
                  <tr key={candidate}>
                    <td className="px-3 py-1.5 font-bold text-foreground/80">{candidate}</td>
                    {objects.map(obj => (
                      <td key={obj} className="px-3 py-1.5 text-center font-mono text-muted-foreground">
                        {knownSignatures[candidate][obj]}
                      </td>
                    ))}
                    <td className={`px-3 py-1.5 text-center font-bold ${matches ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                      {matches ? 'possible' : 'ruled out'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

    </>
  );
}
