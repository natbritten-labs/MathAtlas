'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ChevronDown } from 'lucide-react';
import { RangeInput } from '@/components/shared/DemoControls';

type FlowPreset = 'rigid-body' | 'irrotational' | 'shear' | 'rankine';

interface PresetOption {
  value: FlowPreset;
  label: string;
  description: string;
}

const PRESETS: PresetOption[] = [
  {
    value: 'rigid-body',
    label: 'Rigid Body Rotation',
    description: 'Uniform vorticity everywhere — the paddle wheel spins at a constant rate',
  },
  {
    value: 'irrotational',
    label: 'Irrotational Vortex',
    description: 'Zero vorticity everywhere except the center — the paddle wheel does NOT spin even though fluid orbits',
  },
  {
    value: 'shear',
    label: 'Shear Flow',
    description: 'Uniform vorticity from velocity gradient in one direction',
  },
  {
    value: 'rankine',
    label: 'Rankine Vortex',
    description: 'Solid-body core (rotational) with irrotational exterior — a realistic vortex model',
  },
];

/**
 * Compute velocity field for a given flow preset.
 * Returns [u, v] velocity components.
 * Coordinates are in normalized space: origin at center, scale ~1.
 */
function velocityField(
  preset: FlowPreset,
  x: number,
  y: number,
  strength: number
): [number, number] {
  const eps = 0.001;
  switch (preset) {
    case 'rigid-body': {
      // v = omega x r => u = -omega*y, v = omega*x
      const omega = strength;
      return [-omega * y, omega * x];
    }
    case 'irrotational': {
      // u = -Gamma*y / (2*pi*r^2), v = Gamma*x / (2*pi*r^2)
      const r2 = x * x + y * y + eps;
      const gamma = strength;
      return [(-y / r2) * gamma, (x / r2) * gamma];
    }
    case 'shear': {
      // u = strength * y, v = 0
      return [strength * y, 0];
    }
    case 'rankine': {
      // Inside core radius a: solid body rotation
      // Outside: irrotational vortex
      const a = 0.8; // core radius
      const r = Math.sqrt(x * x + y * y + eps * eps);
      const omega = strength;
      if (r < a) {
        // Solid body: u = -omega*y, v = omega*x
        return [-omega * y, omega * x];
      } else {
        // Irrotational: tangential velocity = omega*a^2/r
        const vTheta = (omega * a * a) / r;
        const cosTheta = x / r;
        const sinTheta = y / r;
        return [-vTheta * sinTheta, vTheta * cosTheta];
      }
    }
  }
}

/**
 * Compute vorticity (scalar in 2D): omega = dv/dx - du/dy
 * via finite differences.
 */
function computeVorticity(
  preset: FlowPreset,
  x: number,
  y: number,
  strength: number
): number {
  const h = 0.005;
  const [, vRight] = velocityField(preset, x + h, y, strength);
  const [, vLeft] = velocityField(preset, x - h, y, strength);
  const [uUp] = velocityField(preset, x, y + h, strength);
  const [uDown] = velocityField(preset, x, y - h, strength);
  const dvdx = (vRight - vLeft) / (2 * h);
  const dudy = (uUp - uDown) / (2 * h);
  return dvdx - dudy;
}

/**
 * Map vorticity to a background color.
 * Positive (CCW) = red, Negative (CW) = blue, Zero = dark neutral.
 */
function vorticityToColor(omega: number, maxOmega: number): [number, number, number] {
  const normalized = Math.max(-1, Math.min(1, omega / (maxOmega + 0.001)));
  if (normalized > 0) {
    // Positive: red tint
    const t = normalized;
    return [
      Math.round(20 + t * 200),
      Math.round(15 + t * 30),
      Math.round(25 + t * 20),
    ];
  } else {
    // Negative: blue tint
    const t = -normalized;
    return [
      Math.round(15 + t * 20),
      Math.round(20 + t * 40),
      Math.round(25 + t * 210),
    ];
  }
}

export function VorticityIntro() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const mouseRef = useRef<{ x: number; y: number } | null>(null);
  const paddleAngleRef = useRef(0);
  const timeRef = useRef(0);

  const [preset, setPreset] = useState<FlowPreset>('rigid-body');
  const [strength, setStrength] = useState(1.0);

  const WIDTH = 700;
  const HEIGHT = 450;
  const FIELD_SCALE = 150; // pixels per unit in field space

  const currentPreset = PRESETS.find((p) => p.value === preset)!;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dt = 0.016;
    timeRef.current += dt;

    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;

    // --- Draw vorticity background ---
    const cellSize = 8;
    const cols = Math.ceil(WIDTH / cellSize);
    const rows = Math.ceil(HEIGHT / cellSize);

    // First pass: compute max vorticity for normalization
    let maxOmega = 0.01;
    const vorticityGrid: number[][] = [];

    for (let r = 0; r < rows; r++) {
      vorticityGrid[r] = [];
      for (let c = 0; c < cols; c++) {
        const px = c * cellSize + cellSize / 2;
        const py = r * cellSize + cellSize / 2;
        const x = (px - cx) / FIELD_SCALE;
        const y = (cy - py) / FIELD_SCALE;
        const omega = computeVorticity(preset, x, y, strength);
        vorticityGrid[r][c] = omega;
        const absOmega = Math.abs(omega);
        if (absOmega > maxOmega && absOmega < 1000) maxOmega = absOmega;
      }
    }

    // Create ImageData for fast pixel rendering
    const imageData = ctx.createImageData(WIDTH, HEIGHT);
    const data = imageData.data;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const omega = vorticityGrid[r][c];
        const [cr_, cg, cb] = vorticityToColor(omega, maxOmega);
        const startX = c * cellSize;
        const startY = r * cellSize;
        const endX = Math.min(startX + cellSize, WIDTH);
        const endY = Math.min(startY + cellSize, HEIGHT);
        for (let py = startY; py < endY; py++) {
          for (let px = startX; px < endX; px++) {
            const idx = (py * WIDTH + px) * 4;
            data[idx] = cr_;
            data[idx + 1] = cg;
            data[idx + 2] = cb;
            data[idx + 3] = 255;
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // --- Draw velocity arrows ---
    const arrowSpacing = 40;
    const arrowCols = Math.floor(WIDTH / arrowSpacing);
    const arrowRows = Math.floor(HEIGHT / arrowSpacing);

    // Compute max speed for normalization
    let maxSpeed = 0.01;
    const arrows: { px: number; py: number; vx: number; vy: number; speed: number }[] = [];

    for (let r = 0; r <= arrowRows; r++) {
      for (let c = 0; c <= arrowCols; c++) {
        const px = c * arrowSpacing + arrowSpacing / 2;
        const py = r * arrowSpacing + arrowSpacing / 2;
        const x = (px - cx) / FIELD_SCALE;
        const y = (cy - py) / FIELD_SCALE;
        const [vx, vy] = velocityField(preset, x, y, strength);
        const speed = Math.sqrt(vx * vx + vy * vy);
        if (speed > maxSpeed && speed < 100) maxSpeed = speed;
        arrows.push({ px, py, vx, vy, speed });
      }
    }

    const maxLen = arrowSpacing * 0.75;
    ctx.lineWidth = 1;

    for (const { px, py, vx, vy, speed } of arrows) {
      if (speed < 1e-6) continue;
      const len = Math.min((speed / maxSpeed) * maxLen, maxLen);
      const angle = Math.atan2(-vy, vx);

      const ex = px + Math.cos(angle) * len * 0.5;
      const ey = py + Math.sin(angle) * len * 0.5;
      const sx = px - Math.cos(angle) * len * 0.5;
      const sy = py - Math.sin(angle) * len * 0.5;

      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Arrowhead
      const headLen = Math.min(len * 0.3, 5);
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

    // --- Draw paddle wheel at mouse position ---
    const mouse = mouseRef.current;
    if (mouse) {
      const mx = mouse.x;
      const my = mouse.y;
      const fieldX = (mx - cx) / FIELD_SCALE;
      const fieldY = (cy - my) / FIELD_SCALE;
      const omega = computeVorticity(preset, fieldX, fieldY, strength);

      // Update paddle angle based on local vorticity
      paddleAngleRef.current += omega * dt * 3;
      const angle = paddleAngleRef.current;

      const paddleRadius = 14;
      const numPaddles = 4;

      // Draw paddle wheel hub
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 100, 0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 100, 0.9)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw paddles
      ctx.lineWidth = 2.5;
      for (let i = 0; i < numPaddles; i++) {
        const paddleAngle = angle + (i * Math.PI * 2) / numPaddles;
        const tipX = mx + Math.cos(paddleAngle) * paddleRadius;
        const tipY = my + Math.sin(paddleAngle) * paddleRadius;

        ctx.strokeStyle = 'rgba(255, 255, 100, 0.9)';
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        // Small paddle blade at the tip (perpendicular)
        const bladeLen = 5;
        const perpAngle = paddleAngle + Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(
          tipX - Math.cos(perpAngle) * bladeLen,
          tipY - Math.sin(perpAngle) * bladeLen
        );
        ctx.lineTo(
          tipX + Math.cos(perpAngle) * bladeLen,
          tipY + Math.sin(perpAngle) * bladeLen
        );
        ctx.stroke();
      }

      // Draw circle outline
      ctx.beginPath();
      ctx.arc(mx, my, paddleRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 100, 0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Vorticity label near paddle
      ctx.fillStyle = 'rgba(255, 255, 100, 0.9)';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'left';
      const labelX = mx + paddleRadius + 6;
      const labelY = my - 4;
      ctx.fillText(`\u03C9 = ${omega.toFixed(2)}`, labelX, labelY);
    }

    // --- Legend overlay ---
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(8, 8, 210, 44);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, 210, 44);

    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ef4444';
    ctx.fillText('\u25CF Positive \u03C9 (counterclockwise)', 16, 26);
    ctx.fillStyle = '#3b82f6';
    ctx.fillText('\u25CF Negative \u03C9 (clockwise)', 16, 44);

    animRef.current = requestAnimationFrame(draw);
  }, [preset, strength]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      mouseRef.current = {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    },
    []
  );

  const handleMouseLeave = useCallback(() => {
    mouseRef.current = null;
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
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        />
        <div className="absolute top-3 right-3 px-2 py-1 bg-black/50 rounded text-xs text-white/70 pointer-events-none">
          Move cursor to test paddle wheel
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-start bg-card rounded-xl border border-border p-4">
        {/* Preset selector */}
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground font-medium">
            Flow Type
          </label>
          <div className="relative">
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as FlowPreset)}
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

        {/* Preset description */}
        <div className="w-full">
          <p className="text-xs text-muted-foreground italic">
            {currentPreset.description}
          </p>
        </div>
      </div>
    </div>
  );
}
