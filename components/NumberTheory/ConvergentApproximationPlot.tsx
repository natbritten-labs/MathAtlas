'use client';

import React, { useState, useMemo } from 'react';
import { toContinuedFraction, convergents } from '@/lib/number-theory/continued-fractions';
import { CF_PRESETS, type CfPreset } from '@/lib/number-theory/cf-presets';
import { SvgMathText } from '@/components/shared/MathText';

type PresetKey = 'sqrt2' | 'sqrt5' | 'pi' | 'e';

const PRESETS: Record<PresetKey, CfPreset> = {
  sqrt2: CF_PRESETS.sqrt2,
  sqrt5: CF_PRESETS.sqrt5,
  pi: CF_PRESETS.pi,
  e: CF_PRESETS.e,
};

export function ConvergentApproximationPlot() {
  const [preset, setPreset] = useState<PresetKey>('pi');
  const [logScale, setLogScale] = useState(true);

  const cf = useMemo(() => {
    const p = PRESETS[preset];
    return p.cfFn ? p.cfFn() : toContinuedFraction(p.value, 20);
  }, [preset]);

  const convs = useMemo(() => convergents(cf, 15), [cf]);

  const svgW = 550;
  const svgH = 280;
  const pad = { top: 20, right: 20, bottom: 35, left: 60 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const errors = convs.map(c => c.error).filter(e => e > 0);
  const maxError = Math.max(...errors, 1e-15);
  const minError = Math.min(...errors.filter(e => e > 0), 1e-15);

  const scaleX = (i: number) => pad.left + (i / Math.max(convs.length - 1, 1)) * plotW;
  const scaleY = (err: number) => {
    if (!logScale) return pad.top + plotH - (err / maxError) * plotH;
    const logMax = Math.log10(maxError);
    const logMin = Math.log10(Math.max(minError, 1e-16));
    const logVal = Math.log10(Math.max(err, 1e-16));
    return pad.top + plotH - ((logVal - logMin) / (logMax - logMin || 1)) * plotH;
  };

  // 1/q^2 bound line
  const boundData = convs.map((c, i) => ({
    i,
    bound: 1 / (c.q * c.q),
  }));

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-center">
        <label className="space-y-1">
          <span className="text-sm font-medium text-foreground/80">Number</span>
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value as PresetKey)}
            className="block px-3 py-2 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground"
          >
            {Object.entries(PRESETS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} className="rounded" />
          <span className="text-muted-foreground">Log scale</span>
        </label>
      </div>

      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full">
        {/* Axes */}
        <line x1={pad.left} y1={svgH - pad.bottom} x2={svgW - pad.right} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />

        <text x={svgW / 2} y={svgH - 5} textAnchor="middle" className="fill-gray-400 text-[10px]">convergent index k</text>
        <text x={12} y={svgH / 2} textAnchor="middle" transform={`rotate(-90, 12, ${svgH / 2})`} className="fill-gray-400 text-[10px]">
          <SvgMathText>{"|α - p_k/q_k|"}</SvgMathText>{logScale ? ' (log)' : ''}
        </text>

        {/* 1/q^2 bound */}
        <polyline
          points={boundData.map(d => `${scaleX(d.i)},${scaleY(d.bound)}`).join(' ')}
          fill="none"
          stroke="#9ca3af"
          strokeWidth={1}
          strokeDasharray="4 2"
          opacity={0.5}
        />

        {/* Error data */}
        <polyline
          points={convs.filter(c => c.error > 0).map((c) => `${scaleX(c.index)},${scaleY(c.error)}`).join(' ')}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={1.5}
          opacity={0.6}
        />
        {convs.filter(c => c.error > 0).map((c) => (
          <circle
            key={c.index}
            cx={scaleX(c.index)}
            cy={scaleY(c.error)}
            r={4}
            className="fill-amber-500"
          />
        ))}

        {/* Legend */}
        <line x1={svgW - pad.right - 100} y1={pad.top + 10} x2={svgW - pad.right - 80} y2={pad.top + 10} stroke="#f59e0b" strokeWidth={1.5} />
        <text x={svgW - pad.right - 75} y={pad.top + 14} className="fill-gray-500 text-[9px]">error</text>
        <line x1={svgW - pad.right - 100} y1={pad.top + 24} x2={svgW - pad.right - 80} y2={pad.top + 24} stroke="#9ca3af" strokeWidth={1} strokeDasharray="4 2" />
        <text x={svgW - pad.right - 75} y={pad.top + 28} className="fill-gray-500 text-[9px]">1/q²</text>
      </svg>

      {/* Convergent table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border">
              <th className="px-2 py-1 text-left text-gray-500">k</th>
              <th className="px-2 py-1 text-right text-gray-500">p<sub>k</sub>/q<sub>k</sub></th>
              <th className="px-2 py-1 text-right text-gray-500">value</th>
              <th className="px-2 py-1 text-right text-gray-500">error</th>
            </tr>
          </thead>
          <tbody>
            {convs.slice(0, 10).map(c => (
              <tr key={c.index} className="border-b border-gray-100 dark:border-gray-700/50">
                <td className="px-2 py-0.5 text-muted-foreground">{c.index}</td>
                <td className="px-2 py-0.5 text-right font-mono text-module">{c.p}/{c.q}</td>
                <td className="px-2 py-0.5 text-right font-mono text-foreground/80">{c.value.toFixed(8)}</td>
                <td className="px-2 py-0.5 text-right font-mono text-gray-500">{c.error.toExponential(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
