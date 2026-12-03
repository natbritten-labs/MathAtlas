'use client';

import React, { useState, useMemo } from 'react';
import { toContinuedFraction, convergents } from '@/lib/number-theory/continued-fractions';
import { CF_PRESETS, type CfPreset } from '@/lib/number-theory/cf-presets';
import { RangeInput } from '@/components/shared/DemoControls';

type PresetKey = 'sqrt2' | 'sqrt3' | 'phi' | 'e' | 'pi' | 'custom';

const PRESETS: Record<PresetKey, CfPreset> = {
  sqrt2: CF_PRESETS.sqrt2,
  sqrt3: CF_PRESETS.sqrt3,
  phi: CF_PRESETS.phi,
  e: CF_PRESETS.e,
  pi: CF_PRESETS.pi,
  custom: CF_PRESETS.custom,
};

export function ContinuedFractionBuilder() {
  const [preset, setPreset] = useState<PresetKey>('sqrt2');
  const [customValue, setCustomValue] = useState('3.14159');
  const [maxTerms, setMaxTerms] = useState(10);

  const targetValue = preset === 'custom' ? parseFloat(customValue) || 0 : PRESETS[preset].value;

  const cf = useMemo(() => {
    const p = PRESETS[preset];
    if (p.cfFn) return p.cfFn();
    return toContinuedFraction(targetValue, maxTerms);
  }, [preset, targetValue, maxTerms]);

  const convs = useMemo(() => convergents(cf, maxTerms), [cf, maxTerms]);

  // Number line visualization
  const svgW = 500;
  const svgH = 120;
  const pad = { left: 30, right: 30, top: 20, bottom: 30 };
  const plotW = svgW - pad.left - pad.right;

  const displayConvs = convs.slice(0, maxTerms);
  const valRange = useMemo(() => {
    if (displayConvs.length === 0) return { min: targetValue - 1, max: targetValue + 1 };
    const vals = displayConvs.map(c => c.value);
    const min = Math.min(targetValue, ...vals) - 0.1;
    const max = Math.max(targetValue, ...vals) + 0.1;
    return { min, max };
  }, [displayConvs, targetValue]);

  const scaleX = (v: number) => pad.left + ((v - valRange.min) / (valRange.max - valRange.min || 1)) * plotW;

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-end">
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
        {preset === 'custom' && (
          <input
            type="text"
            value={customValue}
            onChange={(e) => setCustomValue(e.target.value)}
            className="px-3 py-2 w-32 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground"
          />
        )}
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Terms: {maxTerms}
          <RangeInput min={2} max={20} value={maxTerms} onChange={(e) => setMaxTerms(Number(e.target.value))} className="w-24" />
        </label>
      </div>

      {/* CF display */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 font-mono text-sm text-center">
        [{cf.integerPart}; {cf.coefficients.slice(0, maxTerms - 1).join(', ')}
        {cf.isRepeating && <span className="text-amber-500"> (period {cf.period})</span>}]
      </div>

      {/* Convergents */}
      <div className="overflow-x-auto">
        <div className="flex gap-2">
          {displayConvs.map((c, i) => (
            <div key={i} className={`flex-shrink-0 px-2 py-1 rounded text-xs font-mono text-center ${
              i % 2 === 0
                ? 'bg-primary/10 text-module'
                : 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
            }`}>
              <div className="border-b border-current pb-0.5 mb-0.5">{c.p}</div>
              <div>{c.q}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Number line */}
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full">
        <line x1={pad.left} y1={60} x2={svgW - pad.right} y2={60} stroke="currentColor" opacity={0.2} />

        {/* Target value */}
        <line x1={scaleX(targetValue)} y1={30} x2={scaleX(targetValue)} y2={90} stroke="#ef4444" strokeWidth={2} opacity={0.5} />
        <text x={scaleX(targetValue)} y={105} textAnchor="middle" className="fill-red-500 text-[9px] font-mono">{targetValue.toFixed(6)}</text>

        {/* Convergents */}
        {displayConvs.map((c, i) => (
          <g key={i}>
            <circle
              cx={scaleX(c.value)}
              cy={60}
              r={4}
              className={i % 2 === 0 ? 'fill-amber-500' : 'fill-blue-500'}
            />
            <text
              x={scaleX(c.value)}
              y={i % 2 === 0 ? 25 : 50}
              textAnchor="middle"
              className={`text-[8px] font-mono ${i % 2 === 0 ? 'fill-amber-600 dark:fill-amber-400' : 'fill-blue-600 dark:fill-blue-400'}`}
            >
              {c.p}/{c.q}
            </text>
          </g>
        ))}
      </svg>

      <p className="text-xs text-muted-foreground text-center">
        Convergents alternate above and below the target (red line), converging from both sides.
        Even convergents (amber) approach from below, odd (blue) from above.
      </p>
    </div>
  );
}
