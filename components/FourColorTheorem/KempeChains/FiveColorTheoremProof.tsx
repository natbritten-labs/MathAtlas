'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface StepData {
  title: string;
  description: string;
}

const STEPS: StepData[] = [
  {
    title: 'Every planar graph has a vertex of degree at most 5',
    description:
      'By Euler\'s formula, every planar graph must have at least one vertex with 5 or fewer neighbors. We pick such a vertex v and proceed by induction.',
  },
  {
    title: 'Remove v, 5-color the rest by induction',
    description:
      'Delete v from the graph. The remaining graph G\' has fewer vertices and is still planar. By the induction hypothesis, G\' can be properly 5-colored.',
  },
  {
    title: 'If deg(v) ≤ 4: pick the 5th color -- done!',
    description:
      'The neighbors of v use at most 4 of the 5 available colors. There is always at least one color left over. Assign it to v and we are done.',
  },
  {
    title: 'If deg(v) = 5: all 5 colors might be used by neighbors',
    description:
      'When v has exactly 5 neighbors and each uses a different color, all 5 colors are taken. We cannot simply pick a free color -- we need a cleverer approach.',
  },
  {
    title: 'Use a Kempe chain argument (which works here!)',
    description:
      'Pick two non-adjacent neighbors of v, say colored c1 and c3. If the c1-c3 Kempe chain starting at the first neighbor does not reach the second, swap c1 and c3 along it to free c1 for v. If it does reach it, the chain plus v forms a closed curve separating the c2-colored and c4-colored neighbors, so the c2-c4 chain cannot connect them -- swap that one instead. Either way, a single swap frees a color, which is why 5 colors avoid the interference that sinks the 4-color argument.',
  },
  {
    title: 'Success: v gets the freed color',
    description:
      'After the Kempe chain swap, one of the 5 colors is no longer used by any neighbor of v. Assign that color to v. The coloring is valid. This completes the proof of the five color theorem.',
  },
];

// Graph with 8 vertices for the five-color proof
const FIVE_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7'];
const UNCOLORED = '#6b7280';

interface V { x: number; y: number; color: number; label: string }

const BASE_VERTICES: V[] = [
  { x: 200, y: 30, color: 0, label: 'a' },     // Red
  { x: 80, y: 120, color: 1, label: 'b' },      // Blue
  { x: 320, y: 120, color: 2, label: 'c' },     // Green
  { x: 40, y: 240, color: 3, label: 'd' },      // Yellow
  { x: 160, y: 240, color: 4, label: 'e' },     // Purple
  { x: 280, y: 240, color: 0, label: 'f' },     // Red
  { x: 380, y: 240, color: 3, label: 'g' },     // Yellow
  { x: 200, y: 145, color: -1, label: 'v' },    // v - the focus vertex (deg 5)
];

interface E { a: number; b: number }

const BASE_EDGES: E[] = [
  { a: 0, b: 1 }, { a: 0, b: 2 }, { a: 0, b: 7 },
  { a: 1, b: 3 }, { a: 1, b: 4 }, { a: 1, b: 7 },
  { a: 2, b: 5 }, { a: 2, b: 6 }, { a: 2, b: 7 },
  { a: 3, b: 4 },
  { a: 4, b: 5 }, { a: 4, b: 7 },
  { a: 5, b: 6 }, { a: 5, b: 7 },
];

function getStepVertices(step: number): (V & { highlight?: boolean; removed?: boolean; swapped?: boolean })[] {
  const base = BASE_VERTICES.map((v) => ({ ...v, highlight: false, removed: false, swapped: false }));

  switch (step) {
    case 0: // Highlight v as low-degree vertex
      return base.map((v) => ({
        ...v,
        color: -1,
        highlight: v.label === 'v',
      }));
    case 1: // Remove v, color the rest
      return base.map((v) => ({
        ...v,
        removed: v.label === 'v',
        color: v.label === 'v' ? -1 : v.color,
      }));
    case 2: // Easy case: deg <= 4, show free color
      return base.map((v) => ({
        ...v,
        removed: v.label === 'v',
        color: v.label === 'v' ? -1 : v.color,
        highlight: v.label === 'v',
      }));
    case 3: // All 5 colors used by neighbors
      return base.map((v) => {
        // v's neighbors: a(0=R), b(1=B), c(2=G), e(4=P), f(0=R)
        // Reassign so all 5 distinct colors appear on neighbors
        const fiveColorAssign: Record<string, number> = {
          a: 0, b: 1, c: 2, d: 3, e: 4, f: 3, g: 0, v: -1,
        };
        return {
          ...v,
          color: fiveColorAssign[v.label] ?? v.color,
          highlight: ['a', 'b', 'c', 'e', 'f'].includes(v.label),
        };
      });
    case 4: // Kempe chain swap
      return base.map((v) => {
        const chainAssign: Record<string, number> = {
          a: 0, b: 1, c: 2, d: 3, e: 4, f: 3, g: 0, v: -1,
        };
        // Neighbors b (Blue) and f (Yellow) are non-adjacent. The Blue-Yellow
        // Kempe chain from b is {b, d} and does not reach f, so swapping
        // Blue and Yellow along it (b -> Yellow, d -> Blue) frees Blue for v.
        const swapAssign: Record<string, number> = {
          a: 0, b: 3, c: 2, d: 1, e: 4, f: 3, g: 0, v: -1,
        };
        return {
          ...v,
          color: swapAssign[v.label] ?? chainAssign[v.label],
          highlight: v.label === 'b' || v.label === 'd',
          swapped: v.label === 'b' || v.label === 'd',
        };
      });
    case 5: // Success: v gets the freed color (Blue = 1)
      return base.map((v) => {
        const finalAssign: Record<string, number> = {
          a: 0, b: 3, c: 2, d: 1, e: 4, f: 3, g: 0, v: 1,
        };
        return {
          ...v,
          color: finalAssign[v.label] ?? v.color,
          highlight: v.label === 'v',
        };
      });
    default:
      return base;
  }
}

function getStepEdges(step: number): E[] {
  if (step === 1) {
    return BASE_EDGES.filter((e) => e.a !== 7 && e.b !== 7);
  }
  return BASE_EDGES;
}

export function FiveColorTheoremProof() {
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
                  ? 'bg-blue-500'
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
      <h3 className="text-lg font-semibold text-foreground mb-2">
        {currentStep.title}
      </h3>

      {/* Description */}
      <p className="text-sm text-foreground/80 mb-4">
        {currentStep.description}
      </p>

      {/* Success message on final step */}
      {step === STEPS.length - 1 && (
        <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/30 border border-green-300 dark:border-green-700 rounded-lg text-green-800 dark:text-green-200 text-sm font-medium">
          The five color theorem is proved! Unlike Kempe&apos;s four-color attempt, a single
          Kempe chain swap always suffices when we have 5 colors available.
        </div>
      )}

      {/* Color legend */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        {FIVE_COLORS.map((c, i) => (
          <div key={i} className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c }} />
            <span className="text-xs text-muted-foreground">
              {['Red', 'Blue', 'Green', 'Yellow', 'Purple'][i]}
            </span>
          </div>
        ))}
      </div>

      {/* SVG Diagram */}
      <div className="w-full overflow-hidden rounded-lg border border-border mb-4">
        <svg viewBox="0 0 420 290" className="w-full h-auto" style={{ maxHeight: '340px' }}>
          <defs>
            <style>{`
              @keyframes five-pulse {
                0%, 100% { stroke-opacity: 1; stroke-width: 3; }
                50% { stroke-opacity: 0.4; stroke-width: 1.5; }
              }
              .five-highlight {
                animation: five-pulse 1.2s ease-in-out infinite;
              }
              @keyframes five-swap {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.2); }
              }
            `}</style>
          </defs>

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

          {/* Kempe chain indicator for step 4 */}
          {step === 4 && (
            <path
              d="M200,30 Q190,120 200,145"
              fill="none"
              stroke="#f59e0b"
              strokeWidth={4}
              strokeDasharray="6,3"
              opacity={0.6}
            />
          )}

          {/* Vertices */}
          {vertices.map((v, i) => {
            if (v.removed) return null;
            const fillColor = v.color >= 0 ? FIVE_COLORS[v.color] : UNCOLORED;
            return (
              <g key={`v-${i}`}>
                {v.highlight && (
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r={20}
                    fill="none"
                    stroke={step === STEPS.length - 1 ? '#22c55e' : '#f59e0b'}
                    strokeWidth={3}
                    className="five-highlight"
                  />
                )}
                {v.swapped && (
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r={22}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="4,2"
                    opacity={0.8}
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
          Previous
        </ActionButton>
        <ActionButton
          primary
          size="default"
          onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
          disabled={step === STEPS.length - 1}
        >
          Next
        </ActionButton>
      </div>
    </div>
  );
}
