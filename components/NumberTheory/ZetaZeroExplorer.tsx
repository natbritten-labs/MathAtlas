'use client';

import React, { useState, useMemo } from 'react';
import { hardyZFunction, ZETA_ZEROS } from '@/lib/number-theory/zeta';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

export function ZetaZeroExplorer() {
  const [tMin, setTMin] = useState(0);
  const [tMax, setTMax] = useState(60);
  const [selectedZero, setSelectedZero] = useState<number | null>(null);

  const plotData = useMemo(() => {
    const points: Array<{ t: number; z: number }> = [];
    const steps = 500;
    const dt = (tMax - tMin) / steps;
    for (let i = 0; i <= steps; i++) {
      const t = tMin + i * dt;
      if (t < 1) { points.push({ t, z: 0 }); continue; }
      points.push({ t, z: hardyZFunction(t) });
    }
    return points;
  }, [tMin, tMax]);

  const zerosInRange = useMemo(
    () => ZETA_ZEROS.filter(t => t >= tMin && t <= tMax),
    [tMin, tMax]
  );

  const svgW = 600;
  const svgH = 280;
  const pad = { top: 20, right: 20, bottom: 30, left: 50 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const yAbsMax = useMemo(() => {
    let max = 1;
    for (const p of plotData) max = Math.max(max, Math.abs(p.z));
    return max * 1.1;
  }, [plotData]);

  const scaleX = (t: number) => pad.left + ((t - tMin) / (tMax - tMin || 1)) * plotW;
  const scaleY = (z: number) => pad.top + plotH / 2 - (z / yAbsMax) * (plotH / 2);

  const pathD = plotData
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${scaleX(p.t)},${scaleY(p.z)}`)
    .join(' ');

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          Range: [{tMin.toFixed(0)}, {tMax.toFixed(0)}]
        </label>
        <div className="flex gap-2">
          <ActionButton onClick={() => { setTMin(0); setTMax(60); }} size="default">
            0–60
          </ActionButton>
          <ActionButton onClick={() => { setTMin(0); setTMax(30); }} size="default">
            0–30
          </ActionButton>
          <ActionButton onClick={() => { setTMin(50); setTMax(100); }} size="default">
            50–100
          </ActionButton>
        </div>
      </div>

      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ minWidth: 400 }}>
        {/* Axes */}
        <line x1={pad.left} y1={scaleY(0)} x2={svgW - pad.right} y2={scaleY(0)} stroke="currentColor" opacity={0.3} strokeWidth={1} />
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} strokeWidth={1} />

        {/* X labels */}
        <text x={scaleX(tMin)} y={svgH - pad.bottom + 16} textAnchor="start" className="fill-gray-400 text-[10px]">{tMin.toFixed(0)}</text>
        <text x={scaleX(tMax)} y={svgH - pad.bottom + 16} textAnchor="end" className="fill-gray-400 text-[10px]">{tMax.toFixed(0)}</text>
        <text x={svgW / 2} y={svgH - 4} textAnchor="middle" className="fill-gray-400 text-[10px]">t</text>

        {/* Z(t) curve */}
        <path d={pathD} fill="none" stroke="#f59e0b" strokeWidth={1.5} />

        {/* Zero markers */}
        {zerosInRange.map((t, i) => (
          <g key={i}>
            <line x1={scaleX(t)} y1={pad.top} x2={scaleX(t)} y2={svgH - pad.bottom} stroke="#ef4444" strokeWidth={0.5} opacity={0.3} strokeDasharray="2 2" />
            <circle
              cx={scaleX(t)}
              cy={scaleY(0)}
              r={selectedZero === i ? 6 : 4}
              className={selectedZero === i ? 'fill-red-500' : 'fill-red-400'}
              opacity={0.8}
              onClick={() => setSelectedZero(selectedZero === i ? null : i)}
              cursor="pointer"
            />
          </g>
        ))}
      </svg>

      {/* Zero list */}
      <div className="flex flex-wrap gap-1.5">
        {zerosInRange.map((t, i) => (
          <ToggleButton
            pressed={selectedZero === i}
            onPressedChange={() => setSelectedZero(selectedZero === i ? null : i)}
            tone="rose"
            key={i}
            className="font-mono"
          >
            t ≈ {t.toFixed(2)}
          </ToggleButton>
        ))}
      </div>

      <p className="text-xs text-muted-foreground text-center">
        The Hardy Z-function: sign changes (red dots) correspond to zeros of ζ(1/2 + it).
        The Riemann Hypothesis asserts that <em>all</em> non-trivial zeros lie on Re(s) = 1/2.
      </p>
    </div>
  );
}
