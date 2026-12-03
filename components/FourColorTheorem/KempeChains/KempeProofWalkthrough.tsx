'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface StepData {
  title: string;
  description: string;
  isFlaw?: boolean;
}

const STEPS: StepData[] = [
  {
    title: 'Start with any planar graph G',
    description:
      'We want to show that every planar graph can be properly 4-colored. We proceed by induction on the number of vertices.',
  },
  {
    title: 'By Euler\'s formula, G has a vertex v of degree at most 5',
    description:
      'Every planar graph with at least one vertex has a vertex of degree at most 5. This follows from Euler\'s formula V - E + F = 2 and the edge bound E <= 3V - 6.',
  },
  {
    title: 'Remove v to get G\' with fewer vertices',
    description:
      'Delete vertex v and all its incident edges. The resulting graph G\' has one fewer vertex and is still planar.',
  },
  {
    title: 'By induction, G\' can be 4-colored',
    description:
      'Since G\' has fewer vertices, our induction hypothesis guarantees it has a proper 4-coloring. Color it.',
  },
  {
    title: 'Try to reinsert v and extend the coloring',
    description:
      'Put v back and look at the colors assigned to its neighbors in G\'. We need to find a color for v that differs from all its neighbors.',
  },
  {
    title: 'If deg(v) ≤ 3: v has a free color -- done!',
    description:
      'The neighbors of v use at most 3 of the 4 available colors. There is always a color left over for v. Easy case.',
  },
  {
    title: 'If deg(v) = 4: use a Kempe chain swap',
    description:
      'All 4 colors might be used by v\'s 4 neighbors. Pick two non-adjacent neighbors colored c1 and c3. Find the Kempe chain for c1-c3 starting at the first neighbor. If the second neighbor is not in that chain, swap c1 and c3 along the chain. Now c1 is free for v.',
  },
  {
    title: 'If deg(v) = 5: try two Kempe chain swaps...',
    description:
      'With 5 neighbors using only 4 colors, at least two share a color by pigeonhole. But Kempe tried a more elaborate argument: perform two chain swaps to free a color for v.',
  },
  {
    title: 'THE FLAW: The two chains can interfere!',
    description:
      'Kempe assumed the two chain swaps were independent, but they are not. The second swap can undo the effect of the first because the chains can overlap. Heawood found a specific counterexample to this argument in 1890, eleven years after Kempe published it.',
    isFlaw: true,
  },
];

// Preset graph vertices for the walkthrough diagrams
interface V { x: number; y: number; color: number; label: string; highlight?: boolean; removed?: boolean }
interface E { a: number; b: number }

const GRAPH_V: V[] = [
  { x: 200, y: 50, color: 0, label: 'a' },
  { x: 80, y: 140, color: 1, label: 'b' },
  { x: 320, y: 140, color: 2, label: 'c' },
  { x: 50, y: 260, color: 3, label: 'd' },
  { x: 160, y: 260, color: 0, label: 'e' },
  { x: 280, y: 260, color: 1, label: 'f' },
  { x: 370, y: 260, color: 3, label: 'g' },
  { x: 200, y: 170, color: -1, label: 'v' }, // v is the vertex we focus on
];

const GRAPH_E: E[] = [
  { a: 0, b: 1 }, { a: 0, b: 2 }, { a: 0, b: 7 },
  { a: 1, b: 3 }, { a: 1, b: 4 }, { a: 1, b: 7 },
  { a: 2, b: 5 }, { a: 2, b: 6 }, { a: 2, b: 7 },
  { a: 3, b: 4 }, { a: 4, b: 5 }, { a: 5, b: 6 },
  { a: 4, b: 7 }, { a: 5, b: 7 },
];

const FOUR_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'];
const UNCOLORED = '#6b7280';

function getStepVertices(step: number): V[] {
  const base = GRAPH_V.map((v) => ({ ...v }));

  switch (step) {
    case 0: // show full graph, all uncolored
      return base.map((v) => ({ ...v, color: -1 }));
    case 1: // highlight v
      return base.map((v) => ({
        ...v,
        color: -1,
        highlight: v.label === 'v',
      }));
    case 2: // remove v
      return base.map((v) => ({
        ...v,
        color: -1,
        removed: v.label === 'v',
      }));
    case 3: // G' colored (v removed)
      return base.map((v) => ({
        ...v,
        removed: v.label === 'v',
        color: v.label === 'v' ? -1 : v.color,
      }));
    case 4: // reinsert v, show neighbor colors
      return base.map((v) => ({
        ...v,
        highlight: v.label === 'v',
        color: v.label === 'v' ? -1 : v.color,
      }));
    case 5: // easy case deg <= 3
      return base.map((v) => ({
        ...v,
        color: v.label === 'v' ? -1 : v.color,
        highlight: v.label === 'v',
      }));
    case 6: // deg 4 chain swap works
      return base.map((v) => ({
        ...v,
        highlight: v.label === 'v' || v.label === 'b' || v.label === 'c' || v.label === 'e' || v.label === 'f',
        color: v.label === 'v' ? 3 : v.color,
      }));
    case 7: // deg 5 attempt
      return base.map((v) => ({
        ...v,
        highlight: true,
        color: v.label === 'v' ? -1 : v.color,
      }));
    case 8: // THE FLAW
      return base.map((v) => ({
        ...v,
        highlight: true,
        color: v.label === 'v' ? -1 : v.color,
      }));
    default:
      return base;
  }
}

function getStepEdges(step: number): E[] {
  if (step === 2 || step === 3) {
    // Remove edges incident to v (index 7)
    return GRAPH_E.filter((e) => e.a !== 7 && e.b !== 7);
  }
  return GRAPH_E;
}

export function KempeProofWalkthrough() {
  const [step, setStep] = useState(0);
  const currentStep = STEPS[step];
  const vertices = getStepVertices(step);
  const edges = getStepEdges(step);

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-sm font-medium text-muted-foreground">
          Step {step + 1} of {STEPS.length}
        </span>
        <div className="flex gap-1 ml-2">
          {STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              className={`w-2.5 h-2.5 rounded-full transition-colors ${
                i === step
                  ? STEPS[i].isFlaw
                    ? 'bg-red-500'
                    : 'bg-blue-500'
                  : i < step
                    ? 'bg-blue-300 dark:bg-blue-700'
                    : 'bg-gray-300 dark:bg-gray-600'
              }`}
              aria-label={`Go to step ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Title */}
      <h3
        className={`text-lg font-semibold mb-2 ${
          currentStep.isFlaw
            ? 'text-red-600 dark:text-red-400'
            : 'text-foreground'
        }`}
      >
        {currentStep.title}
      </h3>

      {/* Description */}
      <p className="text-sm text-foreground/80 mb-4">
        {currentStep.description}
      </p>

      {/* Flaw warning */}
      {currentStep.isFlaw && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-lg text-red-800 dark:text-red-200 text-sm font-medium">
          Kempe&apos;s proof was accepted for 11 years (1879 -- 1890) before Heawood discovered
          this flaw. The four color theorem was not actually proved until 1976.
        </div>
      )}

      {/* SVG Diagram */}
      <div className="w-full overflow-hidden rounded-lg border border-border mb-4">
        <svg viewBox="0 0 420 320" className="w-full h-auto" style={{ maxHeight: '360px' }}>
          <defs>
            <style>{`
              @keyframes proof-pulse {
                0%, 100% { stroke-opacity: 1; stroke-width: 3; }
                50% { stroke-opacity: 0.4; stroke-width: 1.5; }
              }
              .proof-highlight {
                animation: proof-pulse 1.2s ease-in-out infinite;
              }
              @keyframes flaw-flash {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.3; }
              }
              .flaw-flash {
                animation: flaw-flash 0.6s ease-in-out infinite;
              }
            `}</style>
          </defs>

          {/* Flaw overlay: crossing chains */}
          {currentStep.isFlaw && (
            <>
              <rect x="0" y="0" width="420" height="320" fill="rgba(239,68,68,0.05)" />
              {/* Chain 1 path */}
              <path
                d="M80,140 Q140,200 160,260 Q200,280 280,260"
                fill="none"
                stroke="#ef4444"
                strokeWidth={6}
                strokeDasharray="8,4"
                className="flaw-flash"
                opacity={0.7}
              />
              {/* Chain 2 path */}
              <path
                d="M320,140 Q250,200 160,260 Q100,280 50,260"
                fill="none"
                stroke="#3b82f6"
                strokeWidth={6}
                strokeDasharray="8,4"
                className="flaw-flash"
                opacity={0.7}
              />
              {/* Collision indicator */}
              <text x="180" y="230" textAnchor="middle" className="text-lg font-bold" fill="#ef4444">
                OVERLAP
              </text>
            </>
          )}

          {/* Edges */}
          {edges.map((e, i) => {
            const va = vertices[e.a];
            const vb = vertices[e.b];
            if (va.removed || vb.removed) return null;
            return (
              <line
                key={`e-${i}`}
                x1={va.x}
                y1={va.y}
                x2={vb.x}
                y2={vb.y}
                stroke="#9ca3af"
                strokeWidth={1.5}
                strokeOpacity={0.5}
              />
            );
          })}

          {/* Vertices */}
          {vertices.map((v, i) => {
            if (v.removed) return null;
            const fillColor = v.color >= 0 ? FOUR_COLORS[v.color] : UNCOLORED;
            return (
              <g key={`v-${i}`}>
                {v.highlight && (
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r={20}
                    fill="none"
                    stroke={currentStep.isFlaw ? '#ef4444' : '#f59e0b'}
                    strokeWidth={3}
                    className={currentStep.isFlaw ? 'flaw-flash' : 'proof-highlight'}
                  />
                )}
                <circle
                  cx={v.x}
                  cy={v.y}
                  r={14}
                  fill={fillColor}
                  stroke="#374151"
                  strokeWidth={1.5}
                />
                <text
                  x={v.x}
                  y={v.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-xs font-bold pointer-events-none select-none"
                  fill="#ffffff"
                  stroke="rgba(0,0,0,0.3)"
                  strokeWidth={0.5}
                >
                  {v.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <ActionButton
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          size="default"
          disabled={step === 0}
        >
          Previous Step
        </ActionButton>
        <ActionButton
          primary
          size="default"
          onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
          disabled={step === STEPS.length - 1}
        >
          Next Step
        </ActionButton>
      </div>
    </div>
  );
}
