'use client';

import React, { useState, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Demo 2: Pullback Visualizer
 * Pullback square with fiber product in Set, challenger factorization
 */
export function PullbackVisualizer() {
  const [showChallenger, setShowChallenger] = useState(false);
  const [showFactorization, setShowFactorization] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!animating) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) { setAnimating(false); setShowFactorization(true); return 100; }
        return prev + 3;
      });
    }, 25);
    return () => clearInterval(interval);
  }, [animating]);

  // Concrete sets
  const setA = [1, 2, 3, 4];
  const setB = ['a', 'b', 'c'];
  const setC = ['x', 'y'];
  // f: A -> C
  const f: Record<number, string> = { 1: 'x', 2: 'x', 3: 'y', 4: 'y' };
  // g: B -> C
  const g: Record<string, string> = { a: 'x', b: 'y', c: 'x' };
  // Pullback P = { (a,b) | f(a) = g(b) }
  const pullback = setA.flatMap(a =>
    setB.filter(b => f[a] === g[b]).map(b => ({ a, b, fiber: f[a] }))
  );

  const [hoveredPair, setHoveredPair] = useState<number | null>(null);

  // Positions for the commutative square
  const P = { x: 100, y: 60 };
  const A_pos = { x: 340, y: 60 };
  const B_pos = { x: 100, y: 200 };
  const C_pos = { x: 340, y: 200 };
  const X_pos = { x: 60, y: 15 };

  const reset = () => {
    setShowChallenger(false);
    setShowFactorization(false);
    setAnimating(false);
    setProgress(0);
  };

  return (
    <>
      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={() => { setShowChallenger(true); setProgress(0); setShowFactorization(false); setAnimating(true); }}
          className="gap-1.5"
        >
          <Play className="w-4 h-4" /> Show Challenger X
        </ActionButton>
        <ActionButton onClick={reset} size="default" className="gap-1.5">
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      {/* Commutative square diagram */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 440 250" className="w-full h-auto">
          <defs>
            <marker id="pbArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="pbArrowA" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
            <marker id="pbArrowU" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-green-500" />
            </marker>
          </defs>

          {/* P -> A (p1) */}
          <line x1={P.x + 24} y1={P.y} x2={A_pos.x - 24} y2={A_pos.y}
            className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#pbArrow)" />
          <text x={(P.x + A_pos.x) / 2} y={P.y - 10} textAnchor="middle"
            className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">p&#8321;</text>

          {/* P -> B (p2) */}
          <line x1={P.x} y1={P.y + 24} x2={B_pos.x} y2={B_pos.y - 20}
            className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#pbArrow)" />
          <text x={P.x - 16} y={(P.y + B_pos.y) / 2} textAnchor="middle"
            className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">p&#8322;</text>

          {/* A -> C (f) */}
          <line x1={A_pos.x} y1={A_pos.y + 24} x2={C_pos.x} y2={C_pos.y - 20}
            className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#pbArrow)" />
          <text x={A_pos.x + 16} y={(A_pos.y + C_pos.y) / 2} textAnchor="middle"
            className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">f</text>

          {/* B -> C (g) */}
          <line x1={B_pos.x + 24} y1={B_pos.y} x2={C_pos.x - 24} y2={C_pos.y}
            className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#pbArrow)" />
          <text x={(B_pos.x + C_pos.x) / 2} y={B_pos.y + 18} textAnchor="middle"
            className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">g</text>

          {/* Pullback corner symbol */}
          <polyline points={`${P.x + 16},${P.y + 6} ${P.x + 16},${P.y + 16} ${P.x + 6},${P.y + 16}`}
            fill="none" className="stroke-indigo-400" strokeWidth="1.5" />

          {/* Challenger X */}
          {showChallenger && (
            <>
              {/* X -> A */}
              <line x1={X_pos.x + 14} y1={X_pos.y + 10} x2={A_pos.x - 22} y2={A_pos.y - 14}
                className="stroke-amber-500" strokeWidth="1.5" markerEnd="url(#pbArrowA)" />
              <text x={(X_pos.x + A_pos.x) / 2 + 10} y={X_pos.y + 5}
                className="fill-amber-600 dark:fill-amber-400 text-xs italic">h&#8321;</text>

              {/* X -> B */}
              <line x1={X_pos.x - 4} y1={X_pos.y + 16} x2={B_pos.x - 12} y2={B_pos.y - 20}
                className="stroke-amber-500" strokeWidth="1.5" markerEnd="url(#pbArrowA)" />
              <text x={X_pos.x - 28} y={(X_pos.y + B_pos.y) / 2}
                className="fill-amber-600 dark:fill-amber-400 text-xs italic">h&#8322;</text>

              {/* Unique map X -> P */}
              {(animating || showFactorization) && (
                <>
                  <line x1={X_pos.x + 12} y1={X_pos.y + 14} x2={P.x - 12} y2={P.y - 8}
                    className="stroke-green-500" strokeWidth="2.5" strokeDasharray="5,3"
                    markerEnd="url(#pbArrowU)"
                    opacity={showFactorization ? 1 : progress / 100} />
                  {showFactorization && (
                    <text x={(X_pos.x + P.x) / 2 + 8} y={(X_pos.y + P.y) / 2 + 14}
                      className="fill-green-600 dark:fill-green-400 text-xs font-bold italic">
                      &#8707;! u
                    </text>
                  )}
                </>
              )}

              {/* X */}
              <circle cx={X_pos.x} cy={X_pos.y} r={16} className="fill-amber-500" />
              <text x={X_pos.x} y={X_pos.y + 5} textAnchor="middle"
                className="fill-white text-sm font-bold">X</text>
            </>
          )}

          {/* Objects */}
          <circle cx={P.x} cy={P.y} r={22} className="fill-violet-500 stroke-violet-700" strokeWidth="2" />
          <text x={P.x} y={P.y + 2} textAnchor="middle" className="fill-white text-[9px] font-bold">A x&#x1D9C; B</text>

          <circle cx={A_pos.x} cy={A_pos.y} r={20} className="fill-indigo-500" />
          <text x={A_pos.x} y={A_pos.y + 5} textAnchor="middle" className="fill-white text-sm font-bold">A</text>

          <circle cx={B_pos.x} cy={B_pos.y} r={20} className="fill-indigo-500" />
          <text x={B_pos.x} y={B_pos.y + 5} textAnchor="middle" className="fill-white text-sm font-bold">B</text>

          <circle cx={C_pos.x} cy={C_pos.y} r={20} className="fill-indigo-500" />
          <text x={C_pos.x} y={C_pos.y + 5} textAnchor="middle" className="fill-white text-sm font-bold">C</text>
        </svg>
      </div>

      {showFactorization && (
        <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800 mb-4">
          <span className="text-green-700 dark:text-green-300 font-semibold text-sm">
            There exists a UNIQUE map u : X -&gt; P such that p&#8321; &#8728; u = h&#8321; and p&#8322; &#8728; u = h&#8322;
          </span>
        </div>
      )}

      {/* Concrete fiber product */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-5 mb-4">
        <h4 className="text-sm font-bold text-violet-700 dark:text-violet-300 mb-3">
          Concrete Example in Set
        </h4>
        <div className="grid grid-cols-3 gap-4 text-center text-sm mb-3">
          <div>
            <div className="font-bold text-module mb-1">A = {'{'}{setA.join(', ')}{'}'}</div>
            <div className="text-xs text-muted-foreground">
              f: {setA.map(a => `${a}↦${f[a]}`).join(', ')}
            </div>
          </div>
          <div>
            <div className="font-bold text-module mb-1">C = {'{'}{setC.join(', ')}{'}'}</div>
          </div>
          <div>
            <div className="font-bold text-module mb-1">B = {'{'}{setB.join(', ')}{'}'}</div>
            <div className="text-xs text-muted-foreground">
              g: {setB.map(b => `${b}↦${g[b]}`).join(', ')}
            </div>
          </div>
        </div>
        <div className="text-center">
          <div className="font-bold text-violet-700 dark:text-violet-300 mb-2">
            P = A ×<sub>C</sub> B = {'{'} (a, b) | f(a) = g(b) {'}'}
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            {pullback.map((p, i) => (
              <button key={i}
                onMouseEnter={() => setHoveredPair(i)}
                onMouseLeave={() => setHoveredPair(null)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors border ${
                  hoveredPair === i
                    ? 'bg-violet-200 dark:bg-violet-800 border-violet-400 text-violet-800 dark:text-violet-200 scale-110'
                    : 'bg-card border-border text-foreground/80'
                }`}>
                ({p.a}, {p.b})
              </button>
            ))}
          </div>
          {hoveredPair !== null && (
            <div className="mt-2 text-xs text-violet-600 dark:text-violet-400 font-mono">
              f({pullback[hoveredPair].a}) = {pullback[hoveredPair].fiber} = g({pullback[hoveredPair].b})
            </div>
          )}
        </div>
      </div>

    </>
  );
}
