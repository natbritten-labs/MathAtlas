'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 3: Equalizer Demo
 * Parallel arrows f,g : A -> B with concrete element-level mappings;
 * equalizer = subset of A where f(a) = g(a)
 */

type MapChoice = 'example1' | 'example2' | 'example3';

interface MapConfig {
  label: string;
  setA: number[];
  setB: string[];
  f: Record<number, string>;
  g: Record<number, string>;
}

const examples: Record<MapChoice, MapConfig> = {
  example1: {
    label: 'Example 1',
    setA: [1, 2, 3, 4, 5],
    setB: ['a', 'b', 'c'],
    f: { 1: 'a', 2: 'b', 3: 'c', 4: 'a', 5: 'b' },
    g: { 1: 'a', 2: 'c', 3: 'c', 4: 'b', 5: 'b' },
  },
  example2: {
    label: 'Example 2',
    setA: [1, 2, 3, 4],
    setB: ['x', 'y', 'z'],
    f: { 1: 'x', 2: 'y', 3: 'z', 4: 'x' },
    g: { 1: 'y', 2: 'y', 3: 'x', 4: 'x' },
  },
  example3: {
    label: 'All Agree',
    setA: [1, 2, 3],
    setB: ['p', 'q'],
    f: { 1: 'p', 2: 'q', 3: 'p' },
    g: { 1: 'p', 2: 'q', 3: 'p' },
  },
};

export function EqualizerDemo() {
  const [choice, setChoice] = useState<MapChoice>('example1');
  const [hoveredElement, setHoveredElement] = useState<number | null>(null);
  const [showEqualizer, setShowEqualizer] = useState(true);

  const config = examples[choice];
  const equalizer = config.setA.filter(a => config.f[a] === config.g[a]);
  const isInEqualizer = (a: number) => config.f[a] === config.g[a];

  const svgWidth = 500;
  const aX = 100;
  const bX = 400;
  const eqX = 30;
  const startY = 40;
  const spacingA = 50;
  const spacingB = 60;

  const getAY = (i: number) => startY + i * spacingA;
  const getBY = (j: number) => startY + j * spacingB + (config.setA.length * spacingA - config.setB.length * spacingB) / 2;

  return (
    <>
      {/* Example selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {(Object.keys(examples) as MapChoice[]).map(ex => (
          <ToggleButton
            pressed={choice === ex}
            onPressedChange={() => { setChoice(ex); setHoveredElement(null); }}
            size="default"
            key={ex}
          >
            {examples[ex].label}
          </ToggleButton>
        ))}
        <ToggleButton
          pressed={showEqualizer}
          onPressedChange={() => setShowEqualizer(!showEqualizer)}
          tone="violet"
          size="default"
        >
          {showEqualizer ? 'Hide Equalizer' : 'Show Equalizer'}
        </ToggleButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox={`0 0 ${svgWidth} ${startY + config.setA.length * spacingA}`} className="w-full h-auto">
          <defs>
            <marker id="eqArrowF" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="eqArrowG" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-violet-500" />
            </marker>
            <marker id="eqArrowE" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-green-500" />
            </marker>
          </defs>

          {/* Labels */}
          <text x={aX} y={20} textAnchor="middle"
            className="fill-indigo-700 dark:fill-indigo-300 text-xs font-bold">A</text>
          <text x={bX} y={20} textAnchor="middle"
            className="fill-indigo-700 dark:fill-indigo-300 text-xs font-bold">B</text>
          {showEqualizer && (
            <text x={eqX} y={20} textAnchor="middle"
              className="fill-green-700 dark:fill-green-300 text-xs font-bold">Eq</text>
          )}

          {/* f and g label arcs at top */}
          <text x={(aX + bX) / 2} y={startY - 8} textAnchor="middle"
            className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">f (top) &amp; g (bottom)</text>

          {/* Arrows from A elements to B elements */}
          {config.setA.map((a, i) => {
            const aY = getAY(i);
            const fTarget = config.setB.indexOf(config.f[a]);
            const gTarget = config.setB.indexOf(config.g[a]);
            const fY = getBY(fTarget);
            const gY = getBY(gTarget);
            const isHovered = hoveredElement === a;
            const inEq = isInEqualizer(a);
            return (
              <g key={`arrows-${a}`}>
                {/* f arrow (slightly above) */}
                <line x1={aX + 16} y1={aY - 4} x2={bX - 16} y2={fY - 4}
                  className={isHovered ? 'stroke-indigo-600' : 'stroke-indigo-400'}
                  strokeWidth={isHovered ? 2.5 : 1.5}
                  opacity={isHovered ? 1 : 0.5}
                  markerEnd="url(#eqArrowF)" />
                {/* g arrow (slightly below) */}
                <line x1={aX + 16} y1={aY + 4} x2={bX - 16} y2={gY + 4}
                  className={isHovered ? 'stroke-violet-600' : 'stroke-violet-400'}
                  strokeWidth={isHovered ? 2.5 : 1.5}
                  opacity={isHovered ? 1 : 0.5}
                  strokeDasharray="4,2"
                  markerEnd="url(#eqArrowG)" />
                {/* Equalizer inclusion arrow */}
                {showEqualizer && inEq && (
                  <line x1={eqX + 14} y1={aY} x2={aX - 16} y2={aY}
                    className="stroke-green-500" strokeWidth="2" markerEnd="url(#eqArrowE)" />
                )}
              </g>
            );
          })}

          {/* A elements */}
          {config.setA.map((a, i) => {
            const aY = getAY(i);
            const inEq = isInEqualizer(a);
            return (
              <g key={`a-${a}`}
                onMouseEnter={() => setHoveredElement(a)}
                onMouseLeave={() => setHoveredElement(null)}
                className="cursor-pointer">
                <circle cx={aX} cy={aY} r={14}
                  className={`transition-colors ${
                    hoveredElement === a
                      ? 'fill-amber-500'
                      : inEq && showEqualizer
                        ? 'fill-green-500'
                        : 'fill-indigo-500'
                  }`} />
                <text x={aX} y={aY + 4} textAnchor="middle"
                  className="fill-white text-xs font-bold pointer-events-none">{a}</text>
              </g>
            );
          })}

          {/* B elements */}
          {config.setB.map((b, j) => {
            const bY = getBY(j);
            return (
              <g key={`b-${b}`}>
                <circle cx={bX} cy={bY} r={14} className="fill-indigo-500" />
                <text x={bX} y={bY + 4} textAnchor="middle"
                  className="fill-white text-xs font-bold">{b}</text>
              </g>
            );
          })}

          {/* Equalizer elements */}
          {showEqualizer && equalizer.map((a) => {
            const aY = getAY(config.setA.indexOf(a));
            return (
              <g key={`eq-${a}`}>
                <circle cx={eqX} cy={aY} r={12} className="fill-green-500 stroke-green-700" strokeWidth="1.5" />
                <text x={eqX} y={aY + 4} textAnchor="middle"
                  className="fill-white text-[10px] font-bold">{a}</text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Element-level info */}
      <div className="bg-muted/50 rounded-lg p-4 mb-4">
        <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs font-mono">
          <div className="font-bold text-module col-span-2 mb-1">
            Element mappings:
          </div>
          {config.setA.map(a => {
            const agree = config.f[a] === config.g[a];
            return (
              <div key={a} className={`flex items-center gap-2 ${
                agree
                  ? 'text-green-700 dark:text-green-400 font-semibold'
                  : 'text-muted-foreground'
              }`}>
                <span>f({a}) = {config.f[a]}</span>
                <span className={agree ? 'text-green-500' : 'text-red-400'}>
                  {agree ? '=' : '\u2260'}
                </span>
                <span>g({a}) = {config.g[a]}</span>
                {agree && showEqualizer && (
                  <span className="text-green-600 dark:text-green-400 font-bold ml-1">
                    &isin; Eq
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {showEqualizer && (
        <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800 mb-4">
          <span className="text-green-700 dark:text-green-300 font-semibold text-sm">
            Eq(f, g) = {'{'} {equalizer.join(', ')} {'}'} — the {equalizer.length} element{equalizer.length !== 1 ? 's' : ''} where f and g agree
          </span>
        </div>
      )}

    </>
  );
}
