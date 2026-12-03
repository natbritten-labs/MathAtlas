'use client';

import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Preset {
  label: string;
  primal: (t: number) => number;
  dual: (t: number) => number;
  steps: number;
}

const PRESETS: Preset[] = [
  {
    label: 'Fast Convergence',
    primal: (t: number) => 10 * Math.exp(-0.35 * t) + 3,
    dual: (t: number) => 3 - 10 * Math.exp(-0.35 * t),
    steps: 20,
  },
  {
    label: 'Moderate Convergence',
    primal: (t: number) => 8 / (1 + 0.4 * t) + 3,
    dual: (t: number) => 3 - 8 / (1 + 0.4 * t),
    steps: 30,
  },
  {
    label: 'Slow Convergence',
    primal: (t: number) => 12 * Math.exp(-0.12 * t) + 3,
    dual: (t: number) => 3 - 12 * Math.exp(-0.12 * t),
    steps: 40,
  },
];

const SVG_W = 600;
const SVG_H = 360;
const PAD = { top: 30, right: 30, bottom: 40, left: 55 };
const PLOT_W = SVG_W - PAD.left - PAD.right;
const PLOT_H = SVG_H - PAD.top - PAD.bottom;

export function DualityGapDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const preset = PRESETS[presetIdx];

  const data = useMemo(() => {
    const pts: { t: number; primal: number; dual: number }[] = [];
    for (let i = 0; i <= preset.steps; i++) {
      pts.push({ t: i, primal: preset.primal(i), dual: preset.dual(i) });
    }
    return pts;
  }, [preset]);

  const yMin = useMemo(() => Math.floor(Math.min(...data.map((d) => d.dual)) - 1), [data]);
  const yMax = useMemo(() => Math.ceil(Math.max(...data.map((d) => d.primal)) + 1), [data]);

  const scaleX = useCallback(
    (t: number) => PAD.left + (t / preset.steps) * PLOT_W,
    [preset.steps],
  );
  const scaleY = useCallback(
    (v: number) => PAD.top + ((yMax - v) / (yMax - yMin)) * PLOT_H,
    [yMax, yMin],
  );

  const primalPath = useMemo(() => {
    const visible = data.slice(0, step + 1);
    return visible.map((d, i) => `${i === 0 ? 'M' : 'L'}${scaleX(d.t).toFixed(1)},${scaleY(d.primal).toFixed(1)}`).join(' ');
  }, [data, step, scaleX, scaleY]);

  const dualPath = useMemo(() => {
    const visible = data.slice(0, step + 1);
    return visible.map((d, i) => `${i === 0 ? 'M' : 'L'}${scaleX(d.t).toFixed(1)},${scaleY(d.dual).toFixed(1)}`).join(' ');
  }, [data, step, scaleX, scaleY]);

  const currentGap = useMemo(() => {
    const d = data[step];
    return Math.max(0, d.primal - d.dual);
  }, [data, step]);

  const converged = currentGap < 0.15;

  useEffect(() => {
    if (playing) {
      timerRef.current = setInterval(() => {
        setStep((prev) => {
          if (prev >= preset.steps) {
            setPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 200);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [playing, preset.steps]);

  const handlePresetChange = useCallback((idx: number) => {
    setPresetIdx(idx);
    setStep(0);
    setPlaying(false);
  }, []);

  const yTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let v = Math.ceil(yMin); v <= Math.floor(yMax); v += 2) {
      ticks.push(v);
    }
    return ticks;
  }, [yMin, yMax]);

  const xTicks = useMemo(() => {
    const interval = preset.steps <= 20 ? 5 : 10;
    const ticks: number[] = [];
    for (let t = 0; t <= preset.steps; t += interval) {
      ticks.push(t);
    }
    return ticks;
  }, [preset.steps]);

  const cur = data[step];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full" style={{ maxWidth: SVG_W }}>
        <rect width={SVG_W} height={SVG_H} fill="#0a0a1a" />

        {/* Grid */}
        {yTicks.map((v) => (
          <g key={`y-${v}`}>
            <line x1={PAD.left} x2={SVG_W - PAD.right} y1={scaleY(v)} y2={scaleY(v)} stroke="#1e293b" strokeWidth={0.5} />
            <text x={PAD.left - 8} y={scaleY(v) + 4} fill="#64748b" fontSize={10} textAnchor="end">{v}</text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={`x-${t}`}>
            <line x1={scaleX(t)} x2={scaleX(t)} y1={PAD.top} y2={SVG_H - PAD.bottom} stroke="#1e293b" strokeWidth={0.5} />
            <text x={scaleX(t)} y={SVG_H - PAD.bottom + 16} fill="#64748b" fontSize={10} textAnchor="middle">{t}</text>
          </g>
        ))}

        {/* Axis labels */}
        <text x={SVG_W / 2} y={SVG_H - 6} fill="#94a3b8" fontSize={11} textAnchor="middle">Iteration</text>
        <text x={14} y={SVG_H / 2} fill="#94a3b8" fontSize={11} textAnchor="middle" transform={`rotate(-90, 14, ${SVG_H / 2})`}>Objective Value</text>

        {/* Gap fill */}
        {step > 0 && (
          <rect
            x={scaleX(cur.t) - 10}
            y={scaleY(cur.primal)}
            width={20}
            height={Math.max(0, scaleY(cur.dual) - scaleY(cur.primal))}
            fill="rgba(129, 140, 248, 0.15)"
            stroke="#818cf8"
            strokeWidth={0.5}
            strokeDasharray="3,2"
          />
        )}

        {/* Primal line */}
        <path d={primalPath} fill="none" stroke="#818cf8" strokeWidth={2.5} />
        {/* Dual line */}
        <path d={dualPath} fill="none" stroke="#a78bfa" strokeWidth={2.5} />

        {/* Current dots */}
        <circle cx={scaleX(cur.t)} cy={scaleY(cur.primal)} r={5} fill="#818cf8" stroke="#fff" strokeWidth={1.5} />
        <circle cx={scaleX(cur.t)} cy={scaleY(cur.dual)} r={5} fill="#a78bfa" stroke="#fff" strokeWidth={1.5} />

        {/* Labels on lines */}
        <text x={scaleX(cur.t) + 12} y={scaleY(cur.primal) - 6} fill="#818cf8" fontSize={11} fontWeight="bold">Primal</text>
        <text x={scaleX(cur.t) + 12} y={scaleY(cur.dual) + 14} fill="#a78bfa" fontSize={11} fontWeight="bold">Dual</text>

        {/* Weak / Strong duality label */}
        <text x={PAD.left + 6} y={PAD.top + 16} fill={converged ? '#4ade80' : '#e2e8f0'} fontSize={12} fontWeight="bold">
          {converged ? 'Strong duality: gap = 0 \u2713' : 'Weak duality: gap \u2265 0'}
        </text>
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        {/* Gap display */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground/80">
            Step {step}/{preset.steps}
          </span>
          <span className={`text-sm font-bold ${converged ? 'text-green-500' : 'text-indigo-400'}`}>
            Gap: {currentGap.toFixed(3)}
          </span>
        </div>

        {/* Preset selector */}
        <div className="flex items-center gap-2 flex-wrap">
          {PRESETS.map((p, i) => (
            <ToggleButton
              pressed={presetIdx === i}
              onPressedChange={() => handlePresetChange(i)}
              key={i}
            >
              {p.label}
            </ToggleButton>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <ActionButton primary size="default" onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause' : step >= preset.steps ? 'Replay' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => { setStep(0); setPlaying(false); }} size="default">
            Reset
          </ActionButton>
          <RangeInput
            min={0}
            max={preset.steps}
            value={step}
            onChange={(e) => { setStep(Number(e.target.value)); setPlaying(false); }}
            className="flex-1"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          The primal objective decreases while the dual objective increases. The gap between them is always non-negative (weak duality) and converges to zero (strong duality).
        </p>
      </div>
    </div>
  );
}
