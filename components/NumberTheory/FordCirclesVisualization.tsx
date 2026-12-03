'use client';

import React, { useState, useMemo } from 'react';
import { fareySequence, fordCircle } from '@/lib/number-theory/continued-fractions';
import type { FordCircle } from '@/lib/number-theory/types';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function FordCirclesVisualization() {
  const [maxDenom, setMaxDenom] = useState(8);
  const [viewMin, setViewMin] = useState(0);
  const [viewMax, setViewMax] = useState(1);
  const [selected, setSelected] = useState<FordCircle | null>(null);

  const circles = useMemo(() => {
    const fracs = fareySequence(maxDenom);
    return fracs.map(f => fordCircle(f.p, f.q));
  }, [maxDenom]);

  const svgW = 600;
  const svgH = 300;
  const pad = { top: 10, right: 20, bottom: 30, left: 20 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  // Scale: x maps [viewMin, viewMax] to [pad.left, svgW - pad.right]
  // y maps [0, maxR] to [svgH - pad.bottom, pad.top]
  const maxR = 0.5; // Biggest circle is at 0/1 or 1/1 with r = 0.5

  const toSvgX = (x: number) => pad.left + ((x - viewMin) / (viewMax - viewMin)) * plotW;
  const toSvgY = (y: number) => svgH - pad.bottom - (y / maxR) * plotH;
  const toSvgR = (r: number) => (r / maxR) * plotH;

  const visibleCircles = circles.filter(c => {
    const x = c.cx;
    const r = c.r;
    return x + r >= viewMin && x - r <= viewMax;
  });

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          Max denominator: {maxDenom}
          <RangeInput min={3} max={20} value={maxDenom} onChange={(e) => setMaxDenom(Number(e.target.value))} className="w-28" />
        </label>
        <div className="flex gap-2 text-sm">
          <ActionButton onClick={() => { setViewMin(0); setViewMax(1); }}>
            [0, 1]
          </ActionButton>
          <ActionButton onClick={() => { setViewMin(0); setViewMax(0.5); }}>
            [0, 1/2]
          </ActionButton>
          <ActionButton onClick={() => { setViewMin(0.25); setViewMax(0.75); }}>
            [1/4, 3/4]
          </ActionButton>
        </div>
      </div>

      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ minWidth: 400 }}>
        {/* Base line */}
        <line x1={pad.left} y1={svgH - pad.bottom} x2={svgW - pad.right} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.3} />

        {/* Circles */}
        {visibleCircles.map((c, i) => {
          const isSelected = selected?.p === c.p && selected?.q === c.q;
          const svgR = toSvgR(c.r);
          if (svgR < 0.5) return null; // Too small to render

          // Color by denominator
          const hue = (c.q * 47) % 360;

          return (
            <g key={i}>
              <circle
                cx={toSvgX(c.cx)}
                cy={toSvgY(c.cy)}
                r={svgR}
                fill={`hsla(${hue}, 60%, 55%, ${isSelected ? 0.4 : 0.15})`}
                stroke={`hsl(${hue}, 60%, 45%)`}
                strokeWidth={isSelected ? 2 : 0.5}
                onClick={() => setSelected(isSelected ? null : c)}
                className="cursor-pointer"
              />
              {svgR > 8 && (
                <text
                  x={toSvgX(c.cx)}
                  y={toSvgY(c.cy)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-gray-700 dark:fill-gray-300 pointer-events-none"
                  fontSize={Math.min(svgR * 0.7, 12)}
                >
                  {c.p}/{c.q}
                </text>
              )}
            </g>
          );
        })}

        {/* Tick marks on base line */}
        {[0, 0.25, 0.5, 0.75, 1].filter(v => v >= viewMin && v <= viewMax).map(v => (
          <g key={v}>
            <line x1={toSvgX(v)} y1={svgH - pad.bottom - 3} x2={toSvgX(v)} y2={svgH - pad.bottom + 3} stroke="currentColor" opacity={0.3} />
            <text x={toSvgX(v)} y={svgH - pad.bottom + 16} textAnchor="middle" className="fill-gray-400 text-[10px]">
              {v === 0 ? '0' : v === 0.25 ? '1/4' : v === 0.5 ? '1/2' : v === 0.75 ? '3/4' : '1'}
            </text>
          </g>
        ))}
      </svg>

      {selected && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-sm font-mono">
          <span className="font-bold">{selected.p}/{selected.q}</span>
          <span className="mx-2 text-gray-400">|</span>
          center = ({selected.cx.toFixed(4)}, {selected.cy.toFixed(6)})
          <span className="mx-2 text-gray-400">|</span>
          radius = 1/(2 × {selected.q}²) = {selected.r.toFixed(6)}
        </div>
      )}

      <p className="text-xs text-muted-foreground text-center">
        Ford circles are tangent to the x-axis at each fraction p/q (in lowest terms) with radius 1/(2q²).
        Two Ford circles are tangent to each other iff their fractions are Farey neighbors.
      </p>
    </div>
  );
}
