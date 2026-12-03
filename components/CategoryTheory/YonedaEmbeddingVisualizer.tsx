'use client';

import React, { useState, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo 2: Yoneda Embedding Visualizer
 * Objects become representable presheaves, fullness/faithfulness verified
 */
export function YonedaEmbeddingVisualizer() {
  const [animating, setAnimating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedObject, setSelectedObject] = useState<string | null>(null);

  useEffect(() => {
    if (!animating) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) { setAnimating(false); return 100; }
        return prev + 2;
      });
    }, 30);
    return () => clearInterval(interval);
  }, [animating]);

  const objects = ['A', 'B', 'C'];

  // Morphisms in the small category
  const morphisms: Record<string, Record<string, string[]>> = {
    A: { A: ['id_A'], B: ['f'], C: ['g∘f'] },
    B: { A: [], B: ['id_B'], C: ['g'] },
    C: { A: [], B: [], C: ['id_C'] },
  };

  // Representable presheaves: Hom(-, X) for each X
  const representable = (x: string) => {
    return objects.map(obj => ({
      target: obj,
      elements: morphisms[obj][x],
      size: morphisms[obj][x].length,
    }));
  };

  // Morphisms between objects for fullness/faithfulness
  const morBetween: { from: string; to: string; mor: string }[] = [
    { from: 'A', to: 'B', mor: 'f' },
    { from: 'B', to: 'C', mor: 'g' },
    { from: 'A', to: 'C', mor: 'g∘f' },
  ];

  const showPresheaves = progress > 30;
  const showEmbedding = progress > 60;
  const showVerification = progress >= 100;

  // Source category positions
  const srcPositions: Record<string, { x: number; y: number }> = {
    A: { x: 50, y: 50 },
    B: { x: 50, y: 130 },
    C: { x: 50, y: 210 },
  };

  // Target presheaf positions
  const tgtPositions: Record<string, { x: number; y: number }> = {
    A: { x: 310, y: 50 },
    B: { x: 310, y: 130 },
    C: { x: 310, y: 210 },
  };

  return (
    <>
      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={() => { setProgress(0); setAnimating(true); setSelectedObject(null); }}
          className="gap-1.5"
        >
          <Play className="w-4 h-4" /> Run Embedding
        </ActionButton>
        <ActionButton
          onClick={() => { setProgress(0); setAnimating(false); setSelectedObject(null); }}
          size="default"
          className="gap-1.5"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 420 260" className="w-full h-auto">
          <defs>
            <marker id="yeArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="yeArrowAmber" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
          </defs>

          {/* Source category label */}
          <text x={50} y={25} textAnchor="middle"
            className="fill-indigo-700 dark:fill-indigo-300 text-xs font-bold">Category C</text>

          {/* Source arrows */}
          <line x1={50} y1={68} x2={50} y2={112}
            className="stroke-indigo-400" strokeWidth="1.5" markerEnd="url(#yeArrow)" />
          <text x={38} y={93} className="fill-indigo-500 text-[9px] italic">f</text>

          <line x1={50} y1={148} x2={50} y2={192}
            className="stroke-indigo-400" strokeWidth="1.5" markerEnd="url(#yeArrow)" />
          <text x={38} y={173} className="fill-indigo-500 text-[9px] italic">g</text>

          {/* Source objects */}
          {objects.map(obj => {
            const pos = srcPositions[obj];
            return (
              <g key={obj}>
                <circle cx={pos.x} cy={pos.y} r={18} className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
                <text x={pos.x} y={pos.y + 5} textAnchor="middle" className="fill-white text-sm font-bold">{obj}</text>
              </g>
            );
          })}

          {/* Yoneda Embedding functor box */}
          <rect x={130} y={70} width={80} height={120} rx={12}
            className="fill-amber-100 dark:fill-amber-900 stroke-amber-500" strokeWidth="2" />
          <text x={170} y={100} textAnchor="middle" className="fill-amber-700 dark:fill-amber-300 text-sm font-bold">y</text>
          <text x={170} y={116} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-[8px]">Yoneda</text>
          <text x={170} y={128} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-[8px]">Embedding</text>

          {/* Mapping dashes from source to functor box */}
          {progress > 10 && objects.map((obj, i) => {
            const src = srcPositions[obj];
            return (
              <line key={`map-${i}`} x1={src.x + 20} y1={src.y} x2={128} y2={70 + 60 * (i / 2 + 0.3)}
                className="stroke-amber-400" strokeWidth="1" strokeDasharray="3,2"
                opacity={Math.min(1, progress / 50)} />
            );
          })}

          {/* Target presheaf category label */}
          {showPresheaves && (
            <text x={310} y={25} textAnchor="middle"
              className="fill-violet-700 dark:fill-violet-300 text-xs font-bold">[C&#x1D52;&#x1D56;, Set]</text>
          )}

          {/* Mapping dashes from functor box to targets */}
          {showPresheaves && objects.map((obj, i) => {
            const tgt = tgtPositions[obj];
            return (
              <line key={`map2-${i}`} x1={212} y1={70 + 60 * (i / 2 + 0.3)} x2={tgt.x - 55} y2={tgt.y}
                className="stroke-amber-400" strokeWidth="1" strokeDasharray="3,2"
                opacity={Math.min(1, (progress - 30) / 40)} />
            );
          })}

          {/* Target presheaf objects */}
          {showPresheaves && objects.map(obj => {
            const pos = tgtPositions[obj];
            const psh = representable(obj);
            const isSelected = selectedObject === obj;
            return (
              <g key={`psh-${obj}`} onClick={() => setSelectedObject(selectedObject === obj ? null : obj)}
                className="cursor-pointer">
                <rect x={pos.x - 50} y={pos.y - 18} width={155} height={36} rx={8}
                  className={isSelected ? 'fill-violet-200 dark:fill-violet-800 stroke-violet-500' : 'fill-violet-100 dark:fill-violet-900 stroke-violet-400'}
                  strokeWidth={isSelected ? 2 : 1.5}
                  opacity={Math.min(1, (progress - 30) / 30)} />
                <text x={pos.x - 38} y={pos.y + 1} textAnchor="start"
                  className="fill-violet-700 dark:fill-violet-300 text-[9px] font-bold"
                  opacity={Math.min(1, (progress - 30) / 30)}>
                  Hom(&minus;,{obj})
                </text>
                <text x={pos.x - 38} y={pos.y + 12} textAnchor="start"
                  className="fill-violet-500 dark:fill-violet-400 text-[7px]"
                  opacity={Math.min(1, (progress - 30) / 30)}>
                  [{psh.map(p => `${p.target}:${p.size}`).join(', ')}]
                </text>
              </g>
            );
          })}

          {/* Arrows between presheaves */}
          {showEmbedding && morBetween.map(({ from, to, mor }, i) => {
            const src = tgtPositions[from];
            const tgt = tgtPositions[to];
            return (
              <g key={`nat-${i}`}>
                <line x1={src.x + 55} y1={src.y + 18} x2={tgt.x + 55} y2={tgt.y - 18}
                  className="stroke-violet-500" strokeWidth="1.5" markerEnd="url(#yeArrow)"
                  opacity={Math.min(1, (progress - 60) / 30)} />
                <text x={src.x + 68} y={(src.y + tgt.y) / 2 + 3}
                  className="fill-violet-600 dark:fill-violet-400 text-[8px] italic"
                  opacity={Math.min(1, (progress - 60) / 30)}>
                  y({mor})
                </text>
              </g>
            );
          })}

          {/* Full & Faithful verification */}
          {showVerification && (
            <g>
              <rect x={120} y={220} width={180} height={30} rx={8}
                className="fill-green-100 dark:fill-green-900 stroke-green-400" strokeWidth="1.5" />
              <text x={210} y={240} textAnchor="middle"
                className="fill-green-700 dark:fill-green-300 text-[10px] font-bold">
                Full &amp; Faithful Embedding Verified
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Detailed presheaf view */}
      {selectedObject && progress > 30 && (
        <div className="mb-4 p-3 bg-violet-50 dark:bg-violet-900/20 rounded-lg border border-violet-200 dark:border-violet-700">
          <h4 className="text-sm font-bold text-violet-800 dark:text-violet-200 mb-2">
            Representable Presheaf: Hom(&minus;, {selectedObject})
          </h4>
          <div className="grid grid-cols-3 gap-2">
            {representable(selectedObject).map(({ target, elements, size }) => (
              <div key={target} className="bg-card rounded p-2 border border-violet-200 dark:border-violet-700">
                <div className="text-xs font-mono text-violet-700 dark:text-violet-300 font-bold">
                  Hom({target},{selectedObject})
                </div>
                <div className="text-[10px] text-muted-foreground">
                  <MathText>{size === 0 ? '(empty set)' : '{' + elements.join(', ') + '}'}</MathText>
                </div>
                <div className="text-[9px] text-gray-400">|&middot;| = {size}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fullness and faithfulness table */}
      {showVerification && (
        <div className="mb-4 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground border-b border-border">Morphism in C</th>
                <th className="px-3 py-2 text-center text-xs font-semibold text-muted-foreground border-b border-border">Nat. Trans. in [C&#x1D52;&#x1D56;, Set]</th>
                <th className="px-3 py-2 text-center text-xs font-semibold text-muted-foreground border-b border-border">Bijection?</th>
              </tr>
            </thead>
            <tbody>
              {morBetween.map(({ from, to, mor }) => (
                <tr key={mor}>
                  <td className="px-3 py-1.5 font-mono text-module">{mor} : {from} &rarr; {to}</td>
                  <td className="px-3 py-1.5 text-center font-mono text-violet-700 dark:text-violet-300">y({mor}) : Hom(&minus;,{from}) &rArr; Hom(&minus;,{to})</td>
                  <td className="px-3 py-1.5 text-center text-green-600 dark:text-green-400 font-bold">1-to-1</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </>
  );
}
