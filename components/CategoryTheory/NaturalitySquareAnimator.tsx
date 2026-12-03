'use client';

import React, { useState, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';

/**
 * Demo 1: Naturality Square Animator
 * Two paths through the naturality square, particles run simultaneously
 */
export function NaturalitySquareAnimator() {
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 200) { setIsPlaying(false); return 200; }
        return prev + 2;
      });
    }, 25);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Square corners: F(A) top-left, F(B) top-right, G(A) bottom-left, G(B) bottom-right
  const FA = { x: 60, y: 50 };
  const FB = { x: 300, y: 50 };
  const GA = { x: 60, y: 190 };
  const GB = { x: 300, y: 190 };

  // Path 1: FA → FB → GB (top then right-down)
  // Path 2: FA → GA → GB (left-down then bottom)
  const getPath1Pos = (t: number) => {
    if (t <= 100) {
      const frac = t / 100;
      return { x: FA.x + (FB.x - FA.x) * frac, y: FA.y };
    }
    const frac = (t - 100) / 100;
    return { x: FB.x, y: FB.y + (GB.y - FB.y) * frac };
  };

  const getPath2Pos = (t: number) => {
    if (t <= 100) {
      const frac = t / 100;
      return { x: FA.x, y: FA.y + (GA.y - FA.y) * frac };
    }
    const frac = (t - 100) / 100;
    return { x: GA.x + (GB.x - GA.x) * frac, y: GA.y };
  };

  const p1 = getPath1Pos(progress);
  const p2 = getPath2Pos(progress);
  const finished = progress >= 200;

  return (
    <>
      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={() => { setProgress(0); setIsPlaying(true); }}
          className="gap-1.5"
        >
          <Play className="w-4 h-4" /> Animate
        </ActionButton>
        <ActionButton
          onClick={() => { setProgress(0); setIsPlaying(false); }}
          size="default"
          className="gap-1.5"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 380 250" className="w-full h-auto">
          <defs>
            <marker id="nsArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <filter id="glowNS">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Arrows */}
          {/* Top: F(f) : F(A) → F(B) */}
          <line x1={FA.x + 25} y1={FA.y} x2={FB.x - 25} y2={FB.y}
            className="stroke-indigo-400" strokeWidth="2" markerEnd="url(#nsArrow)" />
          <text x={180} y={40} textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">F(f)</text>

          {/* Bottom: G(f) : G(A) → G(B) */}
          <line x1={GA.x + 25} y1={GA.y} x2={GB.x - 25} y2={GB.y}
            className="stroke-indigo-400" strokeWidth="2" markerEnd="url(#nsArrow)" />
          <text x={180} y={210} textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">G(f)</text>

          {/* Left: α_A : F(A) → G(A) */}
          <line x1={FA.x} y1={FA.y + 22} x2={GA.x} y2={GA.y - 22}
            className="stroke-violet-500" strokeWidth="2" markerEnd="url(#nsArrow)" />
          <text x={35} y={120} textAnchor="middle" className="fill-violet-600 dark:fill-violet-400 text-xs italic"><SvgMathText>α_A</SvgMathText></text>

          {/* Right: α_B : F(B) → G(B) */}
          <line x1={FB.x} y1={FB.y + 22} x2={GB.x} y2={GB.y - 22}
            className="stroke-violet-500" strokeWidth="2" markerEnd="url(#nsArrow)" />
          <text x={325} y={120} textAnchor="middle" className="fill-violet-600 dark:fill-violet-400 text-xs italic"><SvgMathText>α_B</SvgMathText></text>

          {/* Objects */}
          {[{ pos: FA, label: 'F(A)' }, { pos: FB, label: 'F(B)' }, { pos: GA, label: 'G(A)' }, { pos: GB, label: 'G(B)' }].map(({ pos, label }) => (
            <g key={label}>
              <circle cx={pos.x} cy={pos.y} r={20} className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
              <text x={pos.x} y={pos.y + 4} textAnchor="middle" className="fill-white text-[9px] font-bold">{label}</text>
            </g>
          ))}

          {/* Particles */}
          {progress > 0 && !finished && (
            <>
              <circle cx={p1.x} cy={p1.y} r={7} className="fill-green-400" filter="url(#glowNS)" />
              <circle cx={p2.x} cy={p2.y} r={7} className="fill-amber-400" filter="url(#glowNS)" />
            </>
          )}

          {/* Commutes check */}
          {finished && (
            <text x={180} y={130} textAnchor="middle" className="fill-green-600 dark:fill-green-400 text-sm font-bold">
              Commutes!
            </text>
          )}
        </svg>
      </div>

      <div className="text-center text-sm mb-4">
        <span className="inline-block px-2 py-1 bg-green-100 dark:bg-green-900/30 rounded text-green-700 dark:text-green-300 mr-2">Path 1: F(f) then α<sub>B</sub></span>
        <span className="inline-block px-2 py-1 bg-amber-100 dark:bg-amber-900/30 rounded text-amber-700 dark:text-amber-300">Path 2: α<sub>A</sub> then G(f)</span>
      </div>

    </>
  );
}
