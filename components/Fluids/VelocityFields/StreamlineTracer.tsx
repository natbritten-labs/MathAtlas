'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ChevronDown, Shuffle, Trash2 } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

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

interface StreamlinePoint {
  x: number;
  y: number;
  speed: number;
}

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
    case 'shear':
      return [strength * y, 0];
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

function rk4Step(
  preset: FieldPreset,
  x: number,
  y: number,
  dt: number,
  strength: number
): [number, number] {
  const [k1x, k1y] = velocityField(preset, x, y, strength);
  const [k2x, k2y] = velocityField(preset, x + 0.5 * dt * k1x, y + 0.5 * dt * k1y, strength);
  const [k3x, k3y] = velocityField(preset, x + 0.5 * dt * k2x, y + 0.5 * dt * k2y, strength);
  const [k4x, k4y] = velocityField(preset, x + dt * k3x, y + dt * k3y, strength);

  return [
    x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y),
  ];
}

function computeStreamline(
  preset: FieldPreset,
  x0: number,
  y0: number,
  strength: number
): StreamlinePoint[] {
  const points: StreamlinePoint[] = [];
  let x = x0;
  let y = y0;
  const dt = 0.01;
  const steps = 500;
  const bounds = 5;

  for (let i = 0; i < steps; i++) {
    const [vx, vy] = velocityField(preset, x, y, strength);
    const speed = Math.sqrt(vx * vx + vy * vy);
    points.push({ x, y, speed });

    if (Math.abs(x) > bounds || Math.abs(y) > bounds) break;
    if (speed < 1e-8) break;

    [x, y] = rk4Step(preset, x, y, dt, strength);
  }
  return points;
}

function speedToColor(speed: number, maxSpeed: number): string {
  const t = Math.min(speed / Math.max(maxSpeed, 1e-6), 1);
  const r = Math.round(t * 255);
  const b = Math.round((1 - t) * 255);
  const g = Math.round(Math.sin(t * Math.PI) * 100);
  return `rgb(${r},${g},${b})`;
}

export function StreamlineTracer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<FieldPreset>('double-vortex');
  const [strength, setStrength] = useState(1.0);
  const [streamlines, setStreamlines] = useState<StreamlinePoint[][]>([]);

  const WIDTH = 700;
  const HEIGHT = 500;
  const FIELD_SCALE = 100;

  const toCanvas = useCallback(
    (fx: number, fy: number): [number, number] => {
      return [fx * FIELD_SCALE + WIDTH / 2, -fy * FIELD_SCALE + HEIGHT / 2];
    },
    []
  );

  const toField = useCallback(
    (px: number, py: number): [number, number] => {
      return [(px - WIDTH / 2) / FIELD_SCALE, -(py - HEIGHT / 2) / FIELD_SCALE];
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Find global max speed for color normalization
    let maxSpeed = 0;
    for (const sl of streamlines) {
      for (const pt of sl) {
        if (pt.speed > maxSpeed) maxSpeed = pt.speed;
      }
    }
    if (maxSpeed === 0) maxSpeed = 1;

    // Draw each streamline
    for (const sl of streamlines) {
      if (sl.length < 2) continue;

      for (let i = 0; i < sl.length - 1; i++) {
        const [x1, y1] = toCanvas(sl[i].x, sl[i].y);
        const [x2, y2] = toCanvas(sl[i + 1].x, sl[i + 1].y);
        const avgSpeed = (sl[i].speed + sl[i + 1].speed) / 2;

        ctx.strokeStyle = speedToColor(avgSpeed, maxSpeed);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Draw arrowheads every ~60 points along the streamline
      const arrowInterval = 60;
      for (let i = arrowInterval; i < sl.length - 1; i += arrowInterval) {
        const [px, py] = toCanvas(sl[i].x, sl[i].y);
        const [prevX, prevY] = toCanvas(sl[i - 1].x, sl[i - 1].y);
        const dx = px - prevX;
        const dy = py - prevY;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 0.5) continue;

        const angle = Math.atan2(dy, dx);
        const headLen = 6;
        const headAngle = 0.45;

        ctx.fillStyle = speedToColor(sl[i].speed, maxSpeed);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(
          px - Math.cos(angle - headAngle) * headLen,
          py - Math.sin(angle - headAngle) * headLen
        );
        ctx.lineTo(
          px - Math.cos(angle + headAngle) * headLen,
          py - Math.sin(angle + headAngle) * headLen
        );
        ctx.closePath();
        ctx.fill();
      }

      // Start point marker
      if (sl.length > 0) {
        const [sx, sy] = toCanvas(sl[0].x, sl[0].y);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Instructions overlay
    if (streamlines.length === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.font = '14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Click anywhere to seed a streamline', WIDTH / 2, HEIGHT / 2);
      ctx.textAlign = 'start';
    }
  }, [streamlines, toCanvas]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Clear streamlines when preset or strength changes
  useEffect(() => {
    setStreamlines([]);
  }, [preset, strength]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;
      const [fx, fy] = toField(px, py);

      const sl = computeStreamline(preset, fx, fy, strength);
      setStreamlines((prev) => [...prev, sl]);
    },
    [preset, strength, toField]
  );

  const addRandomSeeds = useCallback(() => {
    const newStreamlines: StreamlinePoint[][] = [];
    for (let i = 0; i < 20; i++) {
      const fx = (Math.random() - 0.5) * 6;
      const fy = (Math.random() - 0.5) * 4;
      newStreamlines.push(computeStreamline(preset, fx, fy, strength));
    }
    setStreamlines((prev) => [...prev, ...newStreamlines]);
  }, [preset, strength]);

  const clearAll = useCallback(() => {
    setStreamlines([]);
  }, []);

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden border border-border bg-gray-900">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-crosshair"
          style={{ aspectRatio: `${WIDTH}/${HEIGHT}` }}
          onClick={handleClick}
        />
        <div className="absolute top-3 left-3 px-2 py-1 bg-black/50 rounded text-xs text-white/70 pointer-events-none">
          Click to seed streamlines &middot; {streamlines.length} drawn
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center bg-card rounded-xl border border-border p-4">
        {/* Preset selector */}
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

        {/* Strength slider */}
        <div className="flex-1 min-w-[160px]">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">Strength</span>
            <span className="text-gray-500 font-mono">{strength.toFixed(2)}</span>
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

        {/* Action buttons */}
        <ActionButton onClick={addRandomSeeds} size="default" className="gap-1.5">
          <Shuffle className="w-3.5 h-3.5" />
          Add 20 Random Seeds
        </ActionButton>

        <ActionButton onClick={clearAll} size="default" className="gap-1.5">
          <Trash2 className="w-3.5 h-3.5" />
          Clear
        </ActionButton>
      </div>
    </div>
  );
}
