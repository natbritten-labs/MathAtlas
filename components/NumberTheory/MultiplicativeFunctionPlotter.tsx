'use client';

import React, { useState, useMemo } from 'react';
import {
  eulerTotient,
  divisorSigma,
  divisorCount,
  mobiusFunction,
  liouvilleFunction,
} from '@/lib/number-theory/arithmetic-functions';
import { RangeInput } from '@/components/shared/DemoControls';

interface FnConfig {
  key: string;
  label: string;
  fn: (n: number) => number;
  color: string;
}

const FUNCTIONS: FnConfig[] = [
  { key: 'phi', label: 'φ(n)', fn: eulerTotient, color: '#f59e0b' },
  { key: 'sigma', label: 'σ(n)', fn: divisorSigma, color: '#3b82f6' },
  { key: 'tau', label: 'τ(n)', fn: divisorCount, color: '#22c55e' },
  { key: 'mu', label: 'μ(n)', fn: mobiusFunction, color: '#f43f5e' },
  { key: 'lambda', label: 'λ(n)', fn: liouvilleFunction, color: '#a855f7' },
];

export function MultiplicativeFunctionPlotter() {
  const [range, setRange] = useState(50);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({ phi: true, tau: true });
  const [hoveredPoint, setHoveredPoint] = useState<{ n: number; fn: string; val: number } | null>(null);

  const data = useMemo(() => {
    const result: Record<string, number[]> = {};
    for (const f of FUNCTIONS) {
      if (enabled[f.key]) {
        result[f.key] = [];
        for (let i = 1; i <= range; i++) {
          result[f.key].push(f.fn(i));
        }
      }
    }
    return result;
  }, [range, enabled]);

  const yMax = useMemo(() => {
    let max = 1;
    for (const vals of Object.values(data)) {
      for (const v of vals) max = Math.max(max, Math.abs(v));
    }
    return max;
  }, [data]);

  const hasNegative = useMemo(() => {
    return Object.values(data).some(vals => vals.some(v => v < 0));
  }, [data]);

  const svgW = 600;
  const svgH = 300;
  const pad = { top: 20, right: 20, bottom: 30, left: 50 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const yMin = hasNegative ? -yMax : 0;
  const scaleX = (n: number) => pad.left + ((n - 1) / Math.max(range - 1, 1)) * plotW;
  const scaleY = (v: number) => pad.top + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        {FUNCTIONS.map((f) => (
          <label key={f.key} className="flex items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              checked={!!enabled[f.key]}
              onChange={(e) => setEnabled(prev => ({ ...prev, [f.key]: e.target.checked }))}
              className="rounded"
            />
            <span style={{ color: f.color }} className="font-mono font-medium">{f.label}</span>
          </label>
        ))}
        <label className="flex items-center gap-2 ml-4 text-sm text-muted-foreground">
          Range: {range}
          <RangeInput min={10} max={100} value={range} onChange={(e) => setRange(Number(e.target.value))} className="w-24" />
        </label>
      </div>

      <div className="relative overflow-x-auto">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ minWidth: 400 }}>
          {/* Axes */}
          <line x1={pad.left} y1={scaleY(0)} x2={svgW - pad.right} y2={scaleY(0)} stroke="currentColor" opacity={0.2} strokeWidth={1} />
          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} strokeWidth={1} />

          {/* Y axis labels */}
          {[0, Math.round(yMax / 2), yMax].map(v => (
            <text key={v} x={pad.left - 8} y={scaleY(v) + 4} textAnchor="end" className="fill-gray-400 text-[10px]">{v}</text>
          ))}
          {hasNegative && (
            <text x={pad.left - 8} y={scaleY(-yMax) + 4} textAnchor="end" className="fill-gray-400 text-[10px]">{-yMax}</text>
          )}

          {/* X axis labels */}
          {[1, Math.round(range / 2), range].map(v => (
            <text key={v} x={scaleX(v)} y={svgH - pad.bottom + 16} textAnchor="middle" className="fill-gray-400 text-[10px]">{v}</text>
          ))}

          {/* Data */}
          {FUNCTIONS.filter(f => enabled[f.key] && data[f.key]).map(f => (
            <g key={f.key}>
              <polyline
                points={data[f.key].map((v, i) => `${scaleX(i + 1)},${scaleY(v)}`).join(' ')}
                fill="none"
                stroke={f.color}
                strokeWidth={1}
                opacity={0.4}
              />
              {data[f.key].map((v, i) => (
                <circle
                  key={i}
                  cx={scaleX(i + 1)}
                  cy={scaleY(v)}
                  r={range <= 50 ? 3 : 2}
                  fill={f.color}
                  opacity={0.8}
                  onMouseEnter={() => setHoveredPoint({ n: i + 1, fn: f.label, val: v })}
                  onMouseLeave={() => setHoveredPoint(null)}
                  className="cursor-pointer"
                />
              ))}
            </g>
          ))}
        </svg>

        {hoveredPoint && (
          <div className="absolute top-2 right-2 bg-gray-900 text-white text-xs px-3 py-2 rounded-lg shadow-lg">
            n = {hoveredPoint.n}, {hoveredPoint.fn} = {hoveredPoint.val}
          </div>
        )}
      </div>
    </div>
  );
}
