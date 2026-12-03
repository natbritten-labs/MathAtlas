'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

interface Example {
  label: string;
  srcN: number;
  srcLabel: string;
  tgtN: number;
  tgtLabel: string;
  f: (a: number) => number;
  kernelLabel: string;
}

const EXAMPLES: Example[] = [
  {
    label: 'Z/6Z \u2192 Z/3Z',
    srcN: 6, srcLabel: 'Z/6Z', tgtN: 3, tgtLabel: 'Z/3Z',
    f: (a: number) => mod(a, 3),
    kernelLabel: '{0, 3}',
  },
  {
    label: 'Z/6Z \u2192 Z/2Z',
    srcN: 6, srcLabel: 'Z/6Z', tgtN: 2, tgtLabel: 'Z/2Z',
    f: (a: number) => mod(a, 2),
    kernelLabel: '{0, 2, 4}',
  },
  {
    label: 'Z/4Z \u2192 Z/2Z',
    srcN: 4, srcLabel: 'Z/4Z', tgtN: 2, tgtLabel: 'Z/2Z',
    f: (a: number) => mod(a, 2),
    kernelLabel: '{0, 2}',
  },
];

const COLORS = ['#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#ef4444'];

export function FirstIsomorphismDemo() {
  const [exIdx, setExIdx] = useState(0);
  const ex = EXAMPLES[exIdx];

  const srcElements = useMemo(() => Array.from({ length: ex.srcN }, (_, i) => i), [ex.srcN]);
  const kernel = useMemo(() => srcElements.filter(a => ex.f(a) === 0), [srcElements, ex]);
  const cosets = useMemo(() => {
    const seen = new Set<string>();
    const result: { rep: number; members: number[]; image: number; color: string }[] = [];
    for (const a of srcElements) {
      const coset = kernel.map(k => mod(a + k, ex.srcN)).sort((x, y) => x - y);
      const key = coset.join(',');
      if (!seen.has(key)) {
        seen.add(key);
        result.push({ rep: a, members: coset, image: ex.f(a), color: COLORS[result.length % COLORS.length] });
      }
    }
    return result;
  }, [srcElements, kernel, ex]);


  const W = 700;
  const H = 320;
  const colR = W / 3;
  const col1 = colR * 0.5;
  const col2 = colR * 1.5;
  const col3 = colR * 2.5;
  const topY = 60;
  const rowH = Math.min(50, (H - 100) / Math.max(cosets.length, 1));

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: W }}>
        <rect width={W} height={H} fill="transparent" />
        {/* Column headers */}
        <text x={col1} y={26} textAnchor="middle" fill="#10b981" fontSize={13} fontWeight="bold">
          R = {ex.srcLabel}
        </text>
        <text x={col2} y={26} textAnchor="middle" fill="#10b981" fontSize={13} fontWeight="bold">
          R / ker(f)
        </text>
        <text x={col3} y={26} textAnchor="middle" fill="#10b981" fontSize={13} fontWeight="bold">
          im(f) = {ex.tgtLabel}
        </text>
        <line x1={colR} y1={10} x2={colR} y2={H - 30} stroke="#374151" strokeWidth={1} strokeDasharray="4 4" />
        <line x1={colR * 2} y1={10} x2={colR * 2} y2={H - 30} stroke="#374151" strokeWidth={1} strokeDasharray="4 4" />

        {/* Source elements grouped by coset */}
        {cosets.map((coset, ci) => {
          const y = topY + ci * rowH;
          return (
            <g key={`coset-${ci}`}>
              {/* Source column: show members */}
              <rect x={10} y={y - 14} width={colR - 20} height={rowH - 4} rx={6}
                fill={coset.color + '20'} stroke={coset.color} strokeWidth={1.5} />
              <text x={col1} y={y + 2} textAnchor="middle" fill="#e5e7eb" fontSize={12}>
                {'{' + coset.members.join(', ') + '}'}
              </text>

              {/* Arrow from source to quotient */}
              <line x1={colR - 8} y1={y - 2} x2={colR + 8} y2={y - 2}
                stroke={coset.color} strokeWidth={1.5} markerEnd={`url(#ah-${ci})`} />
              <defs>
                <marker id={`ah-${ci}`} markerWidth="6" markerHeight="5" refX="6" refY="2.5" orient="auto">
                  <polygon points="0 0, 6 2.5, 0 5" fill={coset.color} />
                </marker>
              </defs>

              {/* Quotient column: coset as single element */}
              <rect x={colR + 10} y={y - 14} width={colR - 20} height={rowH - 4} rx={6}
                fill={coset.color + '30'} stroke={coset.color} strokeWidth={2} />
              <text x={col2} y={y + 2} textAnchor="middle" fill="#e5e7eb" fontSize={12} fontWeight="bold">
                [{coset.rep}] = {'{' + coset.members.join(', ') + '}'}
              </text>

              {/* Arrow from quotient to image */}
              <line x1={colR * 2 - 8} y1={y - 2} x2={colR * 2 + 8} y2={y - 2}
                stroke={coset.color} strokeWidth={1.5} markerEnd={`url(#bh-${ci})`} />
              <defs>
                <marker id={`bh-${ci}`} markerWidth="6" markerHeight="5" refX="6" refY="2.5" orient="auto">
                  <polygon points="0 0, 6 2.5, 0 5" fill={coset.color} />
                </marker>
              </defs>

              {/* Image column */}
              <rect x={colR * 2 + 10} y={y - 14} width={colR - 20} height={rowH - 4} rx={6}
                fill={coset.color + '30'} stroke={coset.color} strokeWidth={2} />
              <text x={col3} y={y + 2} textAnchor="middle" fill="#e5e7eb" fontSize={12} fontWeight="bold">
                {coset.image}
              </text>
            </g>
          );
        })}

        {/* Isomorphism label */}
        <text x={W / 2} y={H - 10} textAnchor="middle" fill="#10b981" fontSize={12} fontWeight="bold">
          {ex.srcLabel} / ker(f) ≅ im(f) = {ex.tgtLabel} &nbsp;&nbsp;(ker(f) = {ex.kernelLabel})
        </text>
        {/* Bijection symbol */}
        <text x={col2 + colR / 2} y={topY + cosets.length * rowH + 8} textAnchor="middle" fill="#9ca3af" fontSize={11}>
          ≅ bijection
        </text>
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e, i) => (
            <ToggleButton
              pressed={i === exIdx}
              onPressedChange={() => setExIdx(i)}
              size="default"
              key={e.label}
            >{e.label}</ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          The First Isomorphism Theorem: for a ring homomorphism f: R → S, we have R/ker(f) ≅ im(f).
          The cosets of the kernel collapse into single elements that biject onto the image.
        </p>
      </div>
    </div>
  );
}
