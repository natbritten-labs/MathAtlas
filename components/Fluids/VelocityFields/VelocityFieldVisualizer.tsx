'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ChevronDown } from 'lucide-react';
import { RangeInput } from '@/components/shared/DemoControls';

type FieldPreset = 'uniform' | 'vortex' | 'source' | 'sink' | 'shear' | 'double-vortex';

interface PresetOption {
  value: FieldPreset;
  label: string;
}

const PRESETS: PresetOption[] = [
  { value: 'uniform', label: 'Uniform Flow' },
  { value: 'vortex', label: 'Vortex' },
  { value: 'source', label: 'Source' },
  { value: 'sink', label: 'Sink' },
  { value: 'shear', label: 'Shear Flow' },
  { value: 'double-vortex', label: 'Double Vortex' },
];

function velocityField(
  preset: FieldPreset,
  x: number,
  y: number,
  strength: number
): [number, number] {
  const eps = 0.01;
  switch (preset) {
    case 'uniform':
      return [strength, 0];
    case 'vortex': {
      const r2 = x * x + y * y + eps;
      const gamma = strength;
      return [(-y / r2) * gamma, (x / r2) * gamma];
    }
    case 'source': {
      const r2 = x * x + y * y + eps;
      const q = strength;
      return [(x / r2) * q, (y / r2) * q];
    }
    case 'sink': {
      const r2 = x * x + y * y + eps;
      const q = strength;
      return [(-x / r2) * q, (-y / r2) * q];
    }
    case 'shear': {
      return [strength * y, 0];
    }
    case 'double-vortex': {
      const cx1 = -0.8, cy1 = 0;
      const cx2 = 0.8, cy2 = 0;
      const dx1 = x - cx1, dy1 = y - cy1;
      const dx2 = x - cx2, dy2 = y - cy2;
      const r1sq = dx1 * dx1 + dy1 * dy1 + eps;
      const r2sq = dx2 * dx2 + dy2 * dy2 + eps;
      const gamma = strength;
      return [
        (-dy1 / r1sq) * gamma + (dy2 / r2sq) * gamma,
        (dx1 / r1sq) * gamma + (-dx2 / r2sq) * gamma,
      ];
    }
  }
}

function speedToColor(speed: number, maxSpeed: number): string {
  const t = Math.min(speed / maxSpeed, 1);
  const r = Math.round(t * 255);
  const b = Math.round((1 - t) * 255);
  const g = Math.round(Math.sin(t * Math.PI) * 100);
  return `rgb(${r},${g},${b})`;
}

export function VelocityFieldVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<FieldPreset>('vortex');
  const [strength, setStrength] = useState(1.0);
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    speed: number;
  } | null>(null);

  const WIDTH = 700;
  const HEIGHT = 500;
  const SPACING = 30;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;
    const scale = 100;

    // First pass: compute max speed for color normalization
    let maxSpeed = 0;
    const cols = Math.floor(WIDTH / SPACING);
    const rows = Math.floor(HEIGHT / SPACING);
    const arrows: { px: number; py: number; vx: number; vy: number; speed: number }[] = [];

    for (let i = 0; i <= cols; i++) {
      for (let j = 0; j <= rows; j++) {
        const px = i * SPACING + SPACING / 2;
        const py = j * SPACING + SPACING / 2;
        const x = (px - cx) / scale;
        const y = (cy - py) / scale;
        const [vx, vy] = velocityField(preset, x, y, strength);
        const speed = Math.sqrt(vx * vx + vy * vy);
        if (speed > maxSpeed) maxSpeed = speed;
        arrows.push({ px, py, vx, vy, speed });
      }
    }

    if (maxSpeed === 0) maxSpeed = 1;

    // Second pass: draw arrows
    const maxLen = SPACING * 0.85;
    for (const { px, py, vx, vy, speed } of arrows) {
      if (speed < 1e-10) continue;
      const len = (speed / maxSpeed) * maxLen;
      const angle = Math.atan2(-vy, vx);

      const ex = px + Math.cos(angle) * len;
      const ey = py + Math.sin(angle) * len;

      const color = speedToColor(speed, maxSpeed);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.2;

      // Shaft
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Arrowhead
      const headLen = Math.min(len * 0.35, 6);
      const headAngle = 0.45;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(
        ex - Math.cos(angle - headAngle) * headLen,
        ey - Math.sin(angle - headAngle) * headLen
      );
      ctx.lineTo(
        ex - Math.cos(angle + headAngle) * headLen,
        ey - Math.sin(angle + headAngle) * headLen
      );
      ctx.closePath();
      ctx.fill();
    }

    // Draw hover info
    if (hoverInfo) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      const bx = Math.min(hoverInfo.x + 12, WIDTH - 180);
      const by = Math.max(hoverInfo.y - 60, 4);
      ctx.fillRect(bx, by, 170, 52);
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, 170, 52);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(`vx = ${hoverInfo.vx.toFixed(4)}`, bx + 8, by + 16);
      ctx.fillText(`vy = ${hoverInfo.vy.toFixed(4)}`, bx + 8, by + 30);
      ctx.fillText(`|v| = ${hoverInfo.speed.toFixed(4)}`, bx + 8, by + 44);
    }
  }, [preset, strength, hoverInfo]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;
      const cx = WIDTH / 2;
      const cy = HEIGHT / 2;
      const fieldScale = 100;
      const x = (px - cx) / fieldScale;
      const y = (cy - py) / fieldScale;
      const [vx, vy] = velocityField(preset, x, y, strength);
      const speed = Math.sqrt(vx * vx + vy * vy);
      setHoverInfo({ x: px, y: py, vx, vy, speed });
    },
    [preset, strength]
  );

  const handleMouseLeave = useCallback(() => {
    setHoverInfo(null);
  }, []);

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden border border-border bg-gray-900">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full"
          style={{ aspectRatio: `${WIDTH}/${HEIGHT}` }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        />
        <div className="absolute top-3 left-3 px-2 py-1 bg-black/50 rounded text-xs text-white/70 pointer-events-none">
          Hover to inspect velocity
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-center bg-card rounded-xl border border-border p-4">
        {/* Preset selector */}
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground font-medium">
            Field Type
          </label>
          <div className="relative">
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as FieldPreset)}
              className="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-secondary text-sm text-foreground border-none cursor-pointer focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Strength slider */}
        <div className="flex-1 min-w-[200px]">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">Field Strength</span>
            <span className="text-gray-500 dark:text-gray-500 font-mono">
              {strength.toFixed(2)}
            </span>
          </div>
          <RangeInput
            min={0.1}
            max={3.0}
            step={0.05}
            value={strength}
            onChange={(e) => setStrength(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}
