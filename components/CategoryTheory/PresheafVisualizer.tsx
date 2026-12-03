'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 4: Presheaf Visualizer
 * Fiber bundle view of presheaves, restriction maps between fibers
 */
export function PresheafVisualizer() {
  const [selectedMorphism, setSelectedMorphism] = useState<string | null>(null);
  const [showRestrictions, setShowRestrictions] = useState(false);

  // Small category: A --f--> B --g--> C
  // Presheaf P: C^op -> Set
  //   P(A) = {a1, a2, a3}  (3 elements)
  //   P(B) = {b1, b2}      (2 elements)
  //   P(C) = {c1}           (1 element)
  // Restriction maps (contravariant!):
  //   P(f): P(B) -> P(A),  b1 -> a1, b2 -> a2
  //   P(g): P(C) -> P(B),  c1 -> b1
  //   P(g∘f): P(C) -> P(A), c1 -> a1

  const objects = [
    { id: 'A', x: 80, fiber: ['a1', 'a2', 'a3'], color: 'indigo' },
    { id: 'B', x: 200, fiber: ['b1', 'b2'], color: 'violet' },
    { id: 'C', x: 320, fiber: ['c1'], color: 'purple' },
  ];

  const morphisms = [
    { id: 'f', from: 'A', to: 'B', label: 'f' },
    { id: 'g', from: 'B', to: 'C', label: 'g' },
    { id: 'gf', from: 'A', to: 'C', label: 'g∘f' },
  ];

  // Restriction maps (go backwards! from codomain fiber to domain fiber)
  const restrictions: Record<string, { from: string; to: string; maps: [string, string][] }> = {
    f: { from: 'B', to: 'A', maps: [['b1', 'a1'], ['b2', 'a2']] },
    g: { from: 'C', to: 'B', maps: [['c1', 'b1']] },
    gf: { from: 'C', to: 'A', maps: [['c1', 'a1']] },
  };

  // Fiber element positions
  const fiberBaseY = 60;
  const fiberSpacing = 30;
  const getFiberElementPos = (objId: string, elementIndex: number) => {
    const obj = objects.find(o => o.id === objId)!;
    return { x: obj.x, y: fiberBaseY + elementIndex * fiberSpacing };
  };

  const activeRestriction = selectedMorphism ? restrictions[selectedMorphism] : null;

  return (
    <>
      {/* Controls */}
      <div className="flex flex-wrap gap-2 mb-4">
        <ToggleButton
          pressed={showRestrictions}
          onPressedChange={() => setShowRestrictions(!showRestrictions)}
          size="default"
        >
          {showRestrictions ? 'Hide' : 'Show'} Restriction Maps
        </ToggleButton>
        {morphisms.map(m => (
          <ToggleButton
            pressed={selectedMorphism === m.id}
            onPressedChange={() => setSelectedMorphism(selectedMorphism === m.id ? null : m.id)}
            tone="violet"
            size="default"
            key={m.id}
          >
            P({m.label})
          </ToggleButton>
        ))}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 280" className="w-full h-auto">
          <defs>
            <marker id="pvArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="pvArrowRestrict" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
            <filter id="glowPV">
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Title row */}
          <text x={200} y={20} textAnchor="middle"
            className="fill-gray-600 dark:fill-gray-300 text-[10px] font-bold">
            Fibers (sets assigned to each object)
          </text>

          {/* Fiber columns with elements */}
          {objects.map(obj => {
            const isActive = activeRestriction && (activeRestriction.from === obj.id || activeRestriction.to === obj.id);
            return (
              <g key={obj.id}>
                {/* Fiber column background */}
                <rect x={obj.x - 28} y={35} width={56} height={obj.fiber.length * fiberSpacing + 15} rx={10}
                  className={isActive
                    ? 'fill-amber-50 dark:fill-amber-950 stroke-amber-400'
                    : 'fill-white/50 dark:fill-gray-800/50 stroke-gray-300 dark:stroke-gray-600'}
                  strokeWidth={isActive ? 2 : 1}
                  strokeDasharray={isActive ? 'none' : '3,2'} />

                {/* Fiber label */}
                <text x={obj.x} y={obj.fiber.length * fiberSpacing + fiberBaseY + 20} textAnchor="middle"
                  className="fill-gray-600 dark:fill-gray-300 text-[9px] font-bold">
                  P({obj.id}) = {'{'}{obj.fiber.join(', ')}{'}'}
                </text>

                {/* Fiber elements */}
                {obj.fiber.map((el, i) => {
                  const pos = getFiberElementPos(obj.id, i);
                  const isHighlighted = activeRestriction && activeRestriction.maps.some(
                    ([from, to]) => (from === el || to === el)
                  );
                  return (
                    <g key={el}>
                      <circle cx={pos.x} cy={pos.y} r={14}
                        className={isHighlighted
                          ? 'fill-amber-500 stroke-amber-700'
                          : obj.color === 'indigo'
                            ? 'fill-indigo-500 stroke-indigo-700'
                            : obj.color === 'violet'
                              ? 'fill-violet-500 stroke-violet-700'
                              : 'fill-purple-500 stroke-purple-700'}
                        strokeWidth="1.5"
                        filter={isHighlighted ? 'url(#glowPV)' : undefined} />
                      <text x={pos.x} y={pos.y + 4} textAnchor="middle"
                        className="fill-white text-[9px] font-bold">{el}</text>
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Category morphisms at the bottom */}
          <text x={200} y={objects.reduce((max, o) => Math.max(max, o.fiber.length), 0) * fiberSpacing + fiberBaseY + 40}
            textAnchor="middle"
            className="fill-gray-600 dark:fill-gray-300 text-[10px] font-bold">
            Base Category C
          </text>

          {/* Base category objects */}
          {objects.map(obj => {
            const baseY = 230;
            return (
              <g key={`base-${obj.id}`}>
                <circle cx={obj.x} cy={baseY} r={16}
                  className={obj.color === 'indigo'
                    ? 'fill-indigo-600 stroke-indigo-800'
                    : obj.color === 'violet'
                      ? 'fill-violet-600 stroke-violet-800'
                      : 'fill-purple-600 stroke-purple-800'}
                  strokeWidth="1.5" />
                <text x={obj.x} y={baseY + 5} textAnchor="middle"
                  className="fill-white text-xs font-bold">{obj.id}</text>

                {/* Vertical dashed line connecting base to fiber */}
                <line x1={obj.x} y1={baseY - 18}
                  x2={obj.x} y2={obj.fiber.length * fiberSpacing + fiberBaseY + 25}
                  className="stroke-gray-300 dark:stroke-gray-600" strokeWidth="1" strokeDasharray="3,3" />
              </g>
            );
          })}

          {/* Base category arrows: f and g */}
          <line x1={98} y1={230} x2={182} y2={230}
            className="stroke-indigo-400" strokeWidth="1.5" markerEnd="url(#pvArrow)" />
          <text x={140} y={225} textAnchor="middle" className="fill-indigo-500 text-[9px] italic">f</text>

          <line x1={218} y1={230} x2={302} y2={230}
            className="stroke-indigo-400" strokeWidth="1.5" markerEnd="url(#pvArrow)" />
          <text x={260} y={225} textAnchor="middle" className="fill-indigo-500 text-[9px] italic">g</text>

          {/* Curved arrow for g∘f */}
          <path d={`M 98 240 Q 200 275 302 240`}
            className="stroke-indigo-300" strokeWidth="1" fill="none" markerEnd="url(#pvArrow)" />
          <text x={200} y={268} textAnchor="middle" className="fill-indigo-400 text-[8px] italic">g∘f</text>

          {/* Restriction map arrows (between fiber elements) */}
          {showRestrictions && Object.entries(restrictions).map(([morId, restriction]) => {
            const isActive = selectedMorphism === morId;
            return restriction.maps.map(([fromEl, toEl], mapIdx) => {
              const fromObj = objects.find(o => o.fiber.includes(fromEl))!;
              const toObj = objects.find(o => o.fiber.includes(toEl))!;
              const fromIdx = fromObj.fiber.indexOf(fromEl);
              const toIdx = toObj.fiber.indexOf(toEl);
              const fromPos = getFiberElementPos(fromObj.id, fromIdx);
              const toPos = getFiberElementPos(toObj.id, toIdx);

              // Offset to avoid overlapping with straight-across arrows
              const midY = (fromPos.y + toPos.y) / 2 - (morId === 'gf' ? 15 : 0);

              return (
                <g key={`restrict-${morId}-${mapIdx}`} opacity={isActive ? 1 : 0.4}>
                  <path d={`M ${fromPos.x - 16} ${fromPos.y} Q ${(fromPos.x + toPos.x) / 2} ${midY} ${toPos.x + 16} ${toPos.y}`}
                    className={isActive ? 'stroke-amber-500' : 'stroke-amber-300 dark:stroke-amber-700'}
                    strokeWidth={isActive ? 2.5 : 1.5}
                    fill="none"
                    markerEnd="url(#pvArrowRestrict)" />
                  {isActive && (
                    <text x={(fromPos.x + toPos.x) / 2} y={midY - 5} textAnchor="middle"
                      className="fill-amber-600 dark:fill-amber-400 text-[8px] font-mono font-bold">
                      {fromEl} &rarr; {toEl}
                    </text>
                  )}
                </g>
              );
            });
          })}
        </svg>
      </div>

      {/* Restriction map detail */}
      {selectedMorphism && (
        <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
          <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200 mb-2">
            Restriction Map: P({morphisms.find(m => m.id === selectedMorphism)?.label})
          </h4>
          <p className="text-xs text-amber-700 dark:text-amber-300 mb-2">
            For the morphism {morphisms.find(m => m.id === selectedMorphism)?.label} : {restrictions[selectedMorphism].to} &rarr; {restrictions[selectedMorphism].from} in C,
            the presheaf gives a <strong>reverse</strong> map P({morphisms.find(m => m.id === selectedMorphism)?.label}) : P({restrictions[selectedMorphism].from}) &rarr; P({restrictions[selectedMorphism].to})
          </p>
          <div className="flex gap-3">
            {restrictions[selectedMorphism].maps.map(([from, to], i) => (
              <div key={i} className="flex items-center gap-2 bg-card rounded px-3 py-1.5 border border-amber-200 dark:border-amber-700">
                <span className="font-mono text-sm text-amber-700 dark:text-amber-300 font-bold">{from}</span>
                <span className="text-amber-500">&rarr;</span>
                <span className="font-mono text-sm text-amber-700 dark:text-amber-300 font-bold">{to}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Functoriality check */}
      <div className="mb-4 p-3 bg-muted/50 rounded-lg border border-border">
        <h4 className="text-sm font-bold text-foreground/80 mb-2">Functoriality Check</h4>
        <div className="text-xs text-muted-foreground space-y-1 font-mono">
          <div>P(g∘f)(c1) = a1</div>
          <div>P(f) ∘ P(g)(c1) = P(f)(b1) = a1 <span className="text-green-600 dark:text-green-400 font-bold ml-2">Consistent!</span></div>
          <div className="pt-1 text-gray-500">P(g∘f) = P(f) ∘ P(g) &mdash; contravariant composition reverses order</div>
        </div>
      </div>

    </>
  );
}
