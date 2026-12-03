'use client';

import React, { useState, useMemo } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/* ------------------------------------------------------------------ */
/*  Data: finite Galois extensions of Q forming a projective system    */
/* ------------------------------------------------------------------ */

interface ExtensionLevel {
  field: string;
  groupName: string;
  groupOrder: number;
  /** Elements of the Galois group (displayed as labels) */
  elements: string[];
  /** Which previous level this surjects onto (index), or null for base */
  projectsOnto: number | null;
}

const LEVELS: ExtensionLevel[] = [
  {
    field: 'Q(√2)',
    groupName: 'Z/2Z',
    groupOrder: 2,
    elements: ['id', 'σ'],
    projectsOnto: null,
  },
  {
    field: 'Q(ζ₃)',
    groupName: 'Z/2Z',
    groupOrder: 2,
    elements: ['id', 'τ'],
    projectsOnto: null,
  },
  {
    field: 'Q(ζ₅)',
    groupName: '(Z/5Z)*',
    groupOrder: 4,
    elements: ['id', 'φ', 'φ²', 'φ³'],
    projectsOnto: null,
  },
  {
    field: 'Q(√2, ζ₃)',
    groupName: 'Z/2Z x Z/2Z',
    groupOrder: 4,
    elements: ['id', 'σ', 'τ', 'σ·τ'],
    projectsOnto: 0,
  },
  {
    field: 'Q(√2, ζ₅)',
    groupName: 'Z/2Z x (Z/5Z)*',
    groupOrder: 8,
    elements: ['id', 'σ', 'φ', 'σ·φ', 'φ²', 'σ·φ²', 'φ³', 'σ·φ³'],
    projectsOnto: 3,
  },
  {
    field: 'Q(√2, ζ₃, ζ₅)',
    groupName: 'Z/2Z x Z/2Z x (Z/5Z)*',
    groupOrder: 16,
    elements: [
      'id', 'σ', 'τ', 'σ·τ',
      'φ', 'σ·φ', 'τ·φ', 'σ·τ·φ',
      'φ²', 'σ·φ²', 'τ·φ²', 'σ·τ·φ²',
      'φ³', 'σ·φ³', 'τ·φ³', 'σ·τ·φ³',
    ],
    projectsOnto: 4,
  },
  {
    field: 'Q(√2, ζ₃, ζ₅, ζ₇)',
    groupName: 'Z/2Z x Z/2Z x (Z/5Z)* x (Z/7Z)*',
    groupOrder: 96,
    elements: ['(96 elements — product of cyclic groups)'],
    projectsOnto: 5,
  },
  {
    field: 'Q(√2, ζ₃, ζ₅, ζ₇, ζ₁₁)',
    groupName: 'Z/2Z x Z/2Z x (Z/5Z)* x (Z/7Z)* x (Z/11Z)*',
    groupOrder: 960,
    elements: ['(960 elements — grows rapidly toward Gal(Q-bar/Q))'],
    projectsOnto: 6,
  },
];

/* ------------------------------------------------------------------ */
/*  SVG Diagram                                                        */
/* ------------------------------------------------------------------ */

function ProjectiveLimitDiagram({ visibleCount }: { visibleCount: number }) {
  const visible = LEVELS.slice(0, visibleCount);
  const W = 700;
  const rowH = 80;
  const H = visible.length * rowH + 40;
  const boxW = 180;
  const groupBoxW = 140;

  // Layout: each level gets a row; field on the left, group on the right
  const rows = visible.map((lvl, i) => ({
    y: H - 40 - i * rowH,
    lvl,
    idx: i,
  }));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ minHeight: Math.max(300, H) }}>
      <defs>
        <marker
          id="arrowPurple"
          markerWidth="8"
          markerHeight="6"
          refX="8"
          refY="3"
          orient="auto"
        >
          <path d="M0,0 L8,3 L0,6 Z" className="fill-purple-500 dark:fill-purple-400" />
        </marker>
      </defs>

      {/* Surjective arrows between levels */}
      {rows.map(({ y, lvl, idx }) => {
        if (lvl.projectsOnto === null) return null;
        const targetRow = rows.find((r) => r.idx === lvl.projectsOnto);
        if (!targetRow) return null;
        const fromX = W / 2 + boxW / 2 + 40 + groupBoxW / 2;
        const fromY = y;
        const toY = targetRow.y - 16;
        return (
          <g key={`arrow-${idx}`}>
            <line
              x1={fromX}
              y1={fromY + 4}
              x2={fromX}
              y2={toY}
              className="stroke-purple-500 dark:stroke-purple-400"
              strokeWidth={1.5}
              markerEnd="url(#arrowPurple)"
              strokeDasharray="4 2"
            />
            <text
              x={fromX + 8}
              y={(fromY + toY) / 2}
              className="fill-purple-400 dark:fill-purple-500 text-[8px] font-mono"
            >
              surj
            </text>
          </g>
        );
      })}

      {/* Level rows */}
      {rows.map(({ y, lvl, idx }) => {
        const fieldX = W / 2 - boxW / 2 - 40 - boxW / 2;
        const groupX = W / 2 + boxW / 2 + 40 - groupBoxW / 2;

        return (
          <g key={idx}>
            {/* Field box */}
            <rect
              x={fieldX}
              y={y - 20}
              width={boxW}
              height={36}
              rx={8}
              className="fill-purple-50 dark:fill-purple-900/30 stroke-purple-300 dark:stroke-purple-600"
              strokeWidth={1}
            />
            <text
              x={fieldX + boxW / 2}
              y={y + 2}
              textAnchor="middle"
              className="fill-purple-700 dark:fill-purple-300 text-[11px] font-mono font-semibold"
            >
              {lvl.field}
            </text>

            {/* Arrow from field to group */}
            <line
              x1={fieldX + boxW + 4}
              y1={y}
              x2={groupX - 4}
              y2={y}
              className="stroke-gray-400 dark:stroke-gray-500"
              strokeWidth={1}
              strokeDasharray="3 2"
            />

            {/* Group box */}
            <rect
              x={groupX}
              y={y - 20}
              width={groupBoxW}
              height={36}
              rx={8}
              className="fill-white dark:fill-gray-700 stroke-purple-400 dark:stroke-purple-500"
              strokeWidth={1.5}
            />
            <text
              x={groupX + groupBoxW / 2}
              y={y - 4}
              textAnchor="middle"
              className="fill-gray-700 dark:fill-gray-200 text-[10px] font-mono font-semibold"
            >
              {lvl.groupName}
            </text>
            <text
              x={groupX + groupBoxW / 2}
              y={y + 10}
              textAnchor="middle"
              className="fill-gray-400 dark:fill-gray-500 text-[9px] font-mono"
            >
              |G| = {lvl.groupOrder}
            </text>

            {/* Level number */}
            <text
              x={12}
              y={y + 2}
              className="fill-gray-300 dark:fill-gray-600 text-[9px] font-mono"
            >
              L{idx}
            </text>
          </g>
        );
      })}

      {/* Limit label at top */}
      {visibleCount >= 3 && (
        <text
          x={W / 2}
          y={16}
          textAnchor="middle"
          className="fill-purple-600 dark:fill-purple-400 text-[10px] font-semibold"
        >
          Approximating Gal(Q-bar / Q) = lim_{'<--'} Gal(K/Q)
        </text>
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export function AbsoluteGaloisPreview() {
  const [visibleCount, setVisibleCount] = useState(3);

  const currentOrder = useMemo(() => {
    // The largest group order visible
    let maxOrd = 1;
    for (let i = 0; i < visibleCount; i++) {
      if (LEVELS[i].groupOrder > maxOrd) maxOrd = LEVELS[i].groupOrder;
    }
    return maxOrd;
  }, [visibleCount]);

  const canZoomIn = visibleCount < LEVELS.length;
  const canZoomOut = visibleCount > 1;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-module mb-1">
          Absolute Galois Group Preview
        </h3>
        <p className="text-xs text-muted-foreground">
          Gal(Q-bar/Q) is a profinite group — the projective (inverse) limit of
          all finite Galois groups over Q. Add levels to watch the approximating
          group grow.
        </p>
      </div>

      {/* Diagram */}
      <div className="p-4 overflow-x-auto">
        <ProjectiveLimitDiagram visibleCount={visibleCount} />
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-border flex flex-wrap items-center gap-3">
        <ActionButton
          primary
          onClick={() => setVisibleCount((v) => Math.min(v + 1, LEVELS.length))}
          disabled={!canZoomIn}
        >
          Zoom In (Add Level)
        </ActionButton>
        <ActionButton
          onClick={() => setVisibleCount((v) => Math.max(v - 1, 1))}
          disabled={!canZoomOut}
        >
          Zoom Out
        </ActionButton>
        <ActionButton onClick={() => setVisibleCount(3)}>
          Reset
        </ActionButton>

        <div className="ml-auto flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            Levels: {visibleCount} / {LEVELS.length}
          </span>
          <span className="text-xs font-mono text-module bg-primary/10 px-2 py-1 rounded">
            |G| = {currentOrder.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Group elements panel */}
      <div className="p-4 border-t border-border">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          Elements of the Top-Level Group
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {LEVELS[visibleCount - 1].elements.map((el, i) => (
            <span
              key={i}
              className="inline-block text-[10px] font-mono px-2 py-1 rounded bg-secondary text-foreground/80"
            >
              {el}
            </span>
          ))}
        </div>
        {visibleCount >= 5 && (
          <p className="mt-2 text-[10px] text-muted-foreground">
            As we add more extensions, the group order grows without bound.
            The full absolute Galois group Gal(Q-bar/Q) is uncountably infinite
            and encodes essentially all of algebraic number theory.
          </p>
        )}
      </div>
    </div>
  );
}
