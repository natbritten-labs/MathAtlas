'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 4: Limit Zoo
 * Tabs showing terminal object, product, equalizer, pullback
 * with their index category shapes and corresponding limits
 */

type LimitKind = 'terminal' | 'product' | 'equalizer' | 'pullback';

interface LimitInfo {
  name: string;
  indexLabel: string;
  description: string;
  inSet: string;
  colimitDual: string;
}

const limits: Record<LimitKind, LimitInfo> = {
  terminal: {
    name: 'Terminal Object',
    indexLabel: 'Empty category',
    description: 'The limit of the empty diagram is the terminal object — an object with exactly one morphism from every other object.',
    inSet: 'Any singleton set {*}',
    colimitDual: 'Initial object (empty set in Set)',
  },
  product: {
    name: 'Product',
    indexLabel: 'Discrete pair',
    description: 'The limit of two objects with no morphisms between them is their product A x B, equipped with projections to each factor.',
    inSet: 'Cartesian product A x B',
    colimitDual: 'Coproduct / disjoint union A + B',
  },
  equalizer: {
    name: 'Equalizer',
    indexLabel: 'Parallel pair',
    description: 'The limit of two parallel arrows f, g : A -> B is the equalizer — the largest subobject of A on which f and g agree.',
    inSet: '{ a in A | f(a) = g(a) }',
    colimitDual: 'Coequalizer (quotient)',
  },
  pullback: {
    name: 'Pullback',
    indexLabel: 'Cospan',
    description: 'The limit of a cospan A -> C <- B is the pullback (fiber product), consisting of compatible pairs from A and B.',
    inSet: '{ (a,b) | f(a) = g(b) }',
    colimitDual: 'Pushout',
  },
};

const tabOrder: LimitKind[] = ['terminal', 'product', 'equalizer', 'pullback'];

export function LimitZoo() {
  const [activeTab, setActiveTab] = useState<LimitKind>('terminal');
  const info = limits[activeTab];

  return (
    <>
      {/* Tabs */}
      <div className="flex flex-wrap gap-1 mb-4">
        {tabOrder.map(kind => (
          <ToggleButton
            pressed={activeTab === kind}
            onPressedChange={() => setActiveTab(kind)}
            size="default"
            key={kind}
          >
            {limits[kind].name}
          </ToggleButton>
        ))}
      </div>

      {/* Index category shape */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <div className="grid md:grid-cols-2 gap-0">
          {/* Left: Index category */}
          <div className="p-4 border-b md:border-b-0 md:border-r border-indigo-200/50 dark:border-indigo-800/50">
            <div className="text-xs font-bold text-module mb-2 text-center">
              Index Category J
            </div>
            <svg viewBox="0 0 200 120" className="w-full h-auto">
              <defs>
                <marker id="zooArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
                  markerWidth="7" markerHeight="5" orient="auto-start-reverse">
                  <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
                </marker>
              </defs>
              {activeTab === 'terminal' && (
                <>
                  {/* Empty — nothing to draw */}
                  <text x={100} y={65} textAnchor="middle"
                    className="fill-gray-400 dark:fill-gray-500 text-sm italic">
                    (empty)
                  </text>
                </>
              )}
              {activeTab === 'product' && (
                <>
                  {/* Two disconnected dots */}
                  <circle cx={60} cy={60} r={10} className="fill-indigo-500" />
                  <text x={60} y={64} textAnchor="middle" className="fill-white text-xs font-bold">1</text>
                  <circle cx={140} cy={60} r={10} className="fill-indigo-500" />
                  <text x={140} y={64} textAnchor="middle" className="fill-white text-xs font-bold">2</text>
                </>
              )}
              {activeTab === 'equalizer' && (
                <>
                  {/* Two dots with parallel arrows */}
                  <circle cx={50} cy={60} r={10} className="fill-indigo-500" />
                  <text x={50} y={64} textAnchor="middle" className="fill-white text-xs font-bold">1</text>
                  <circle cx={150} cy={60} r={10} className="fill-indigo-500" />
                  <text x={150} y={64} textAnchor="middle" className="fill-white text-xs font-bold">2</text>
                  {/* Two parallel arrows */}
                  <line x1={62} y1={54} x2={138} y2={54}
                    className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#zooArrow)" />
                  <line x1={62} y1={66} x2={138} y2={66}
                    className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#zooArrow)" />
                </>
              )}
              {activeTab === 'pullback' && (
                <>
                  {/* Cospan: 1 -> 3 <- 2 */}
                  <circle cx={40} cy={40} r={10} className="fill-indigo-500" />
                  <text x={40} y={44} textAnchor="middle" className="fill-white text-xs font-bold">1</text>
                  <circle cx={160} cy={40} r={10} className="fill-indigo-500" />
                  <text x={160} y={44} textAnchor="middle" className="fill-white text-xs font-bold">2</text>
                  <circle cx={100} cy={95} r={10} className="fill-indigo-500" />
                  <text x={100} y={99} textAnchor="middle" className="fill-white text-xs font-bold">3</text>
                  {/* 1 -> 3 */}
                  <line x1={48} y1={48} x2={92} y2={87}
                    className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#zooArrow)" />
                  {/* 2 -> 3 */}
                  <line x1={152} y1={48} x2={108} y2={87}
                    className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#zooArrow)" />
                </>
              )}
            </svg>
            <div className="text-center text-xs text-muted-foreground mt-1 italic">
              {info.indexLabel}
            </div>
          </div>

          {/* Right: The resulting limit */}
          <div className="p-4">
            <div className="text-xs font-bold text-violet-700 dark:text-violet-300 mb-2 text-center">
              Limit = {info.name}
            </div>
            <svg viewBox="0 0 200 120" className="w-full h-auto">
              <defs>
                <marker id="zooLimArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
                  markerWidth="7" markerHeight="5" orient="auto-start-reverse">
                  <polygon points="0 0, 10 3.5, 0 7" className="fill-violet-500" />
                </marker>
              </defs>
              {activeTab === 'terminal' && (
                <>
                  {/* Single object with identity */}
                  <circle cx={100} cy={60} r={16} className="fill-violet-500 stroke-violet-700" strokeWidth="2" />
                  <text x={100} y={64} textAnchor="middle" className="fill-white text-xs font-bold">1</text>
                  <text x={100} y={100} textAnchor="middle"
                    className="fill-violet-600 dark:fill-violet-300 text-[10px]">terminal object</text>
                </>
              )}
              {activeTab === 'product' && (
                <>
                  {/* Product with projections */}
                  <circle cx={100} cy={30} r={14} className="fill-violet-500 stroke-violet-700" strokeWidth="2" />
                  <text x={100} y={34} textAnchor="middle" className="fill-white text-[9px] font-bold">AxB</text>
                  <circle cx={50} cy={95} r={12} className="fill-indigo-500" />
                  <text x={50} y={99} textAnchor="middle" className="fill-white text-xs font-bold">A</text>
                  <circle cx={150} cy={95} r={12} className="fill-indigo-500" />
                  <text x={150} y={99} textAnchor="middle" className="fill-white text-xs font-bold">B</text>
                  <line x1={90} y1={42} x2={58} y2={84}
                    className="stroke-violet-500" strokeWidth="2" markerEnd="url(#zooLimArrow)" />
                  <text x={64} y={58} className="fill-violet-600 dark:fill-violet-300 text-[10px] italic">pi1</text>
                  <line x1={110} y1={42} x2={142} y2={84}
                    className="stroke-violet-500" strokeWidth="2" markerEnd="url(#zooLimArrow)" />
                  <text x={132} y={58} className="fill-violet-600 dark:fill-violet-300 text-[10px] italic">pi2</text>
                </>
              )}
              {activeTab === 'equalizer' && (
                <>
                  {/* Equalizer: E -> A => B */}
                  <circle cx={30} cy={60} r={12} className="fill-green-500 stroke-green-700" strokeWidth="2" />
                  <text x={30} y={64} textAnchor="middle" className="fill-white text-[10px] font-bold">E</text>
                  <circle cx={100} cy={60} r={12} className="fill-indigo-500" />
                  <text x={100} y={64} textAnchor="middle" className="fill-white text-xs font-bold">A</text>
                  <circle cx={170} cy={60} r={12} className="fill-indigo-500" />
                  <text x={170} y={64} textAnchor="middle" className="fill-white text-xs font-bold">B</text>
                  {/* E -> A */}
                  <line x1={44} y1={60} x2={86} y2={60}
                    className="stroke-green-500" strokeWidth="2" markerEnd="url(#zooLimArrow)" />
                  <text x={65} y={52} className="fill-green-600 dark:fill-green-300 text-[10px] italic">e</text>
                  {/* A => B (parallel) */}
                  <line x1={114} y1={54} x2={156} y2={54}
                    className="stroke-indigo-500" strokeWidth="1.5" markerEnd="url(#zooArrow)" />
                  <line x1={114} y1={66} x2={156} y2={66}
                    className="stroke-indigo-500" strokeWidth="1.5" markerEnd="url(#zooArrow)" />
                  <text x={135} y={48} className="fill-indigo-600 dark:fill-indigo-300 text-[10px] italic">f</text>
                  <text x={135} y={80} className="fill-indigo-600 dark:fill-indigo-300 text-[10px] italic">g</text>
                </>
              )}
              {activeTab === 'pullback' && (
                <>
                  {/* Pullback square */}
                  <circle cx={50} cy={30} r={12} className="fill-violet-500 stroke-violet-700" strokeWidth="2" />
                  <text x={50} y={34} textAnchor="middle" className="fill-white text-[8px] font-bold">AxcB</text>
                  <circle cx={150} cy={30} r={12} className="fill-indigo-500" />
                  <text x={150} y={34} textAnchor="middle" className="fill-white text-xs font-bold">A</text>
                  <circle cx={50} cy={95} r={12} className="fill-indigo-500" />
                  <text x={50} y={99} textAnchor="middle" className="fill-white text-xs font-bold">B</text>
                  <circle cx={150} cy={95} r={12} className="fill-indigo-500" />
                  <text x={150} y={99} textAnchor="middle" className="fill-white text-xs font-bold">C</text>
                  {/* P -> A */}
                  <line x1={64} y1={30} x2={136} y2={30}
                    className="stroke-violet-500" strokeWidth="2" markerEnd="url(#zooLimArrow)" />
                  {/* P -> B */}
                  <line x1={50} y1={44} x2={50} y2={81}
                    className="stroke-violet-500" strokeWidth="2" markerEnd="url(#zooLimArrow)" />
                  {/* A -> C */}
                  <line x1={150} y1={44} x2={150} y2={81}
                    className="stroke-indigo-500" strokeWidth="1.5" markerEnd="url(#zooArrow)" />
                  <text x={158} y={65} className="fill-indigo-600 dark:fill-indigo-300 text-[10px] italic">f</text>
                  {/* B -> C */}
                  <line x1={64} y1={95} x2={136} y2={95}
                    className="stroke-indigo-500" strokeWidth="1.5" markerEnd="url(#zooArrow)" />
                  <text x={100} y={108} className="fill-indigo-600 dark:fill-indigo-300 text-[10px] italic">g</text>
                  {/* Corner symbol */}
                  <polyline points="64,36 64,44 56,44" fill="none" className="stroke-violet-400" strokeWidth="1.5" />
                </>
              )}
            </svg>
          </div>
        </div>
      </div>

      {/* Info panel */}
      <div className="grid md:grid-cols-2 gap-3 mb-4">
        <div className="p-3 rounded-lg border bg-muted/50 border-border text-sm">
          <div className="font-semibold text-foreground mb-1">{info.description}</div>
        </div>
        <div className="space-y-2">
          <div className="p-3 rounded-lg border bg-violet-50 dark:bg-violet-900/20 border-violet-200 dark:border-violet-800 text-sm">
            <strong className="text-violet-800 dark:text-violet-200">In Set:</strong>{' '}
            <span className="text-violet-700 dark:text-violet-300 font-mono text-xs">{info.inSet}</span>
          </div>
          <div className="p-3 rounded-lg border bg-primary/10 border-primary/30 text-sm">
            <strong className="text-indigo-800 dark:text-indigo-200">Colimit dual:</strong>{' '}
            <span className="text-module">{info.colimitDual}</span>
          </div>
        </div>
      </div>

    </>
  );
}
