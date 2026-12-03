'use client';

import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Demo 1: Composition Pipeline
 * Glowing particle travels along f then g; composite arrow g∘f materializes
 */
export function CompositionPipeline() {
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showComposite, setShowComposite] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 200) {
          setIsPlaying(false);
          setShowComposite(true);
          return 200;
        }
        return prev + 2;
      });
    }, 25);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const handlePlay = () => {
    if (progress >= 200) {
      setProgress(0);
      setShowComposite(false);
    }
    setIsPlaying(true);
  };

  const handleReset = () => {
    setProgress(0);
    setIsPlaying(false);
    setShowComposite(false);
  };

  // Object positions
  const A = { x: 60, y: 140 };
  const B = { x: 200, y: 140 };
  const C = { x: 340, y: 140 };

  // Particle position
  let particleX = A.x;
  let particleY = A.y;
  if (progress <= 100) {
    const t = progress / 100;
    particleX = A.x + (B.x - A.x) * t;
    particleY = A.y + (B.y - A.y) * t;
  } else {
    const t = (progress - 100) / 100;
    particleX = B.x + (C.x - B.x) * t;
    particleY = B.y + (C.y - B.y) * t;
  }

  const phase1Active = progress > 0 && progress <= 100;
  const phase2Active = progress > 100;

  return (
    <div>
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 220" className="w-full h-auto">
          <defs>
            <marker id="compArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="8" markerHeight="6" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="compArrowGold" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="8" markerHeight="6" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Arrow f: A → B */}
          <line x1={A.x + 25} y1={A.y} x2={B.x - 25} y2={B.y}
            className={phase1Active ? 'stroke-indigo-400' : 'stroke-indigo-300'}
            strokeWidth={phase1Active ? 3 : 2} markerEnd="url(#compArrow)" />
          <text x={(A.x + B.x) / 2} y={A.y - 15} textAnchor="middle"
            className="fill-indigo-600 dark:fill-indigo-300 text-sm font-semibold italic">f</text>

          {/* Arrow g: B → C */}
          <line x1={B.x + 25} y1={B.y} x2={C.x - 25} y2={C.y}
            className={phase2Active ? 'stroke-indigo-400' : 'stroke-indigo-300'}
            strokeWidth={phase2Active ? 3 : 2} markerEnd="url(#compArrow)" />
          <text x={(B.x + C.x) / 2} y={B.y - 15} textAnchor="middle"
            className="fill-indigo-600 dark:fill-indigo-300 text-sm font-semibold italic">g</text>

          {/* Composite g∘f: A → C (appears after animation) */}
          {showComposite && (
            <g className="animate-fade-in">
              <path d={`M${A.x + 20},${A.y + 25} Q${200},${200} ${C.x - 20},${C.y + 25}`}
                fill="none" className="stroke-amber-500" strokeWidth="2.5"
                markerEnd="url(#compArrowGold)" strokeDasharray="6,3" />
              <text x={200} y={205} textAnchor="middle"
                className="fill-amber-600 dark:fill-amber-400 text-sm font-bold italic">
                g ∘ f
              </text>
            </g>
          )}

          {/* Objects */}
          {[{ pos: A, label: 'A' }, { pos: B, label: 'B' }, { pos: C, label: 'C' }].map(({ pos, label }) => (
            <g key={label}>
              <circle cx={pos.x} cy={pos.y} r={22} className="fill-indigo-500 stroke-indigo-700" strokeWidth="2" />
              <text x={pos.x} y={pos.y + 6} textAnchor="middle" className="fill-white text-base font-bold">{label}</text>
            </g>
          ))}

          {/* Glowing particle */}
          {progress > 0 && progress < 200 && (
            <circle cx={particleX} cy={particleY} r={8}
              className="fill-amber-400" filter="url(#glow)" />
          )}
        </svg>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 mb-4">
        <ActionButton primary size="default" onClick={handlePlay} className="gap-2 font-semibold">
          {isPlaying ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> {progress >= 200 ? 'Replay' : 'Play'}</>}
        </ActionButton>
        <ActionButton onClick={handleReset} size="default" className="gap-2 font-semibold">
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      {/* Status */}
      <div className="text-center text-sm font-medium mb-4">
        {progress === 0 && <span className="text-gray-500">Press Play to see composition in action</span>}
        {phase1Active && <span className="text-module">Traveling along f : A → B...</span>}
        {phase2Active && !showComposite && <span className="text-module">Now traveling along g : B → C...</span>}
        {showComposite && <span className="text-amber-600 dark:text-amber-400">The composite g ∘ f : A → C appears!</span>}
      </div>

    </div>
  );
}
