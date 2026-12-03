'use client';

import React, { useState, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Demo 1: Functor Machine
 * Two categories side-by-side with a "functor machine" box between them
 */
export function FunctorMachine() {
  const [animating, setAnimating] = useState(false);
  const [progress, setProgress] = useState(0);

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

  const sourceObjs = [
    { id: 'A', x: 40, y: 50 }, { id: 'B', x: 40, y: 130 }, { id: 'C', x: 40, y: 210 },
  ];
  const targetObjs = [
    { id: 'F(A)', x: 340, y: 50 }, { id: 'F(B)', x: 340, y: 130 }, { id: 'F(C)', x: 340, y: 210 },
  ];

  const showTarget = progress > 30;
  const showArrows = progress > 60;

  return (
    <>
      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={() => { setProgress(0); setAnimating(true); }}
          className="gap-1.5"
        >
          <Play className="w-4 h-4" /> Run Functor
        </ActionButton>
        <ActionButton
          onClick={() => { setProgress(0); setAnimating(false); }}
          size="default"
          className="gap-1.5"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 250" className="w-full h-auto">
          <defs>
            <marker id="fmArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="fmArrowV" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-violet-500" />
            </marker>
          </defs>

          {/* Source category label */}
          <text x={40} y={20} textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-xs font-bold">C</text>

          {/* Source arrows */}
          <line x1={40} y1={68} x2={40} y2={112} className="stroke-indigo-400" strokeWidth="1.5" markerEnd="url(#fmArrow)" />
          <text x={28} y={93} className="fill-indigo-500 text-[9px] italic">f</text>
          <line x1={40} y1={148} x2={40} y2={192} className="stroke-indigo-400" strokeWidth="1.5" markerEnd="url(#fmArrow)" />
          <text x={28} y={173} className="fill-indigo-500 text-[9px] italic">g</text>

          {/* Source objects */}
          {sourceObjs.map(o => (
            <g key={o.id}>
              <circle cx={o.x} cy={o.y} r={16} className="fill-indigo-500" />
              <text x={o.x} y={o.y + 5} textAnchor="middle" className="fill-white text-xs font-bold">{o.id}</text>
            </g>
          ))}

          {/* Functor Machine Box */}
          <rect x={140} y={60} width={100} height={130} rx={12}
            className="fill-amber-100 dark:fill-amber-900 stroke-amber-500" strokeWidth="2" />
          <text x={190} y={90} textAnchor="middle" className="fill-amber-700 dark:fill-amber-300 text-sm font-bold">F</text>
          <text x={190} y={110} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-[9px]">Functor</text>

          {/* Mapping arrows */}
          {progress > 10 && sourceObjs.map((o, i) => (
            <line key={i} x1={56} y1={o.y} x2={138} y2={60 + 65 * (i / 2 + 0.3)}
              className="stroke-amber-400" strokeWidth="1" strokeDasharray="3,2" opacity={Math.min(1, progress / 50)} />
          ))}

          {/* Target category label */}
          {showTarget && <text x={340} y={20} textAnchor="middle" className="fill-violet-700 dark:fill-violet-300 text-xs font-bold">D</text>}

          {/* Target arrows */}
          {showArrows && (
            <>
              <line x1={340} y1={68} x2={340} y2={112} className="stroke-violet-400" strokeWidth="1.5" markerEnd="url(#fmArrowV)" />
              <text x={355} y={93} className="fill-violet-500 text-[9px] italic">F(f)</text>
              <line x1={340} y1={148} x2={340} y2={192} className="stroke-violet-400" strokeWidth="1.5" markerEnd="url(#fmArrowV)" />
              <text x={355} y={173} className="fill-violet-500 text-[9px] italic">F(g)</text>
            </>
          )}

          {/* Target objects */}
          {showTarget && targetObjs.map((o) => (
            <g key={o.id}>
              <circle cx={o.x} cy={o.y} r={16} className="fill-violet-500" opacity={Math.min(1, (progress - 30) / 30)} />
              <text x={o.x} y={o.y + 5} textAnchor="middle" className="fill-white text-[9px] font-bold"
                opacity={Math.min(1, (progress - 30) / 30)}>{o.id}</text>
            </g>
          ))}

          {/* Mapping lines from box to target */}
          {showTarget && targetObjs.map((o, i) => (
            <line key={i} x1={242} y1={60 + 65 * (i / 2 + 0.3)} x2={324} y2={o.y}
              className="stroke-amber-400" strokeWidth="1" strokeDasharray="3,2"
              opacity={Math.min(1, (progress - 30) / 40)} />
          ))}
        </svg>
      </div>

    </>
  );
}
