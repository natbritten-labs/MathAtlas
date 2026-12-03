'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ChevronDown } from 'lucide-react';
import { RangeInput } from '@/components/shared/DemoControls';

type FlowElement = 'uniform' | 'source' | 'sink' | 'vortex' | 'doublet';

interface ElementOption {
  value: FlowElement;
  label: string;
}

const ELEMENTS: ElementOption[] = [
  { value: 'uniform', label: 'Uniform Stream' },
  { value: 'source', label: 'Source' },
  { value: 'sink', label: 'Sink' },
  { value: 'vortex', label: 'Vortex' },
  { value: 'doublet', label: 'Doublet / Dipole' },
];

/**
 * FlowElementsGallery - Gallery of fundamental potential flow elements.
 *
 * Draws streamlines (solid blue) and equipotential lines (dashed orange)
 * for each canonical element: uniform stream, source, sink, vortex, doublet.
 * Optionally shows velocity arrows on the field.
 */
export function FlowElementsGallery() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [element, setElement] = useState<FlowElement>('source');
  const [strength, setStrength] = useState(2.0);
  const [showStreamlines, setShowStreamlines] = useState(true);
  const [showEquipotentials, setShowEquipotentials] = useState(true);
  const [showVelocity, setShowVelocity] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 500;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;
    const scale = 80; // pixels per unit

    // Draw origin marker
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();

    // Streamlines
    if (showStreamlines) {
      ctx.strokeStyle = '#60a5fa'; // blue
      ctx.lineWidth = 1.2;
      ctx.setLineDash([]);
      drawStreamlines(ctx, element, cx, cy, scale);
    }

    // Equipotential lines
    if (showEquipotentials) {
      ctx.strokeStyle = '#fb923c'; // orange
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 4]);
      drawEquipotentials(ctx, element, cx, cy, scale);
      ctx.setLineDash([]);
    }

    // Velocity arrows
    if (showVelocity) {
      drawVelocityArrows(ctx, element, strength, cx, cy, scale);
    }

    // Label
    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    const labels: Record<FlowElement, string> = {
      uniform: 'Uniform Stream',
      source: `Source (Q = ${strength.toFixed(1)})`,
      sink: `Sink (Q = ${strength.toFixed(1)})`,
      vortex: `Vortex (\u0393 = ${strength.toFixed(1)})`,
      doublet: `Doublet (\u03BA = ${strength.toFixed(1)})`,
    };
    ctx.fillText(labels[element], 12, 24);
  }, [element, strength, showStreamlines, showEquipotentials, showVelocity]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden border border-border bg-gray-900">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full"
          style={{ aspectRatio: `${WIDTH}/${HEIGHT}` }}
        />
      </div>

      <div className="flex flex-wrap gap-4 items-start bg-card rounded-xl border border-border p-4">
        {/* Element selector */}
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground font-medium">
            Flow Element
          </label>
          <div className="relative">
            <select
              value={element}
              onChange={(e) => setElement(e.target.value as FlowElement)}
              className="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-secondary text-sm text-foreground border-none cursor-pointer focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {ELEMENTS.map((el) => (
                <option key={el.value} value={el.value}>
                  {el.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Strength slider */}
        <div className="flex-1 min-w-[200px]">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">
              Strength
            </span>
            <span className="text-gray-500 dark:text-gray-500 font-mono">
              {strength.toFixed(2)}
            </span>
          </div>
          <RangeInput
            min={0.5}
            max={5.0}
            step={0.1}
            value={strength}
            onChange={(e) => setStrength(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Toggles */}
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={showStreamlines}
              onChange={(e) => setShowStreamlines(e.target.checked)}
              className="rounded accent-primary"
            />
            <span className="text-blue-400">Streamlines</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={showEquipotentials}
              onChange={(e) => setShowEquipotentials(e.target.checked)}
              className="rounded accent-orange-500"
            />
            <span className="text-orange-400">Equipotentials</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={showVelocity}
              onChange={(e) => setShowVelocity(e.target.checked)}
              className="rounded accent-green-500"
            />
            <span className="text-green-400">Velocity Arrows</span>
          </label>
        </div>
      </div>
    </div>
  );
}

/* ---------- Drawing Helpers ---------- */

function drawStreamlines(
  ctx: CanvasRenderingContext2D,
  element: FlowElement,
  cx: number,
  cy: number,
  scale: number
) {
  const N = 28;

  switch (element) {
    case 'uniform': {
      // Horizontal lines at equally spaced y
      for (let i = 0; i < N; i++) {
        const y = -3 + (6 * i) / (N - 1);
        ctx.beginPath();
        ctx.moveTo(cx - 350, cy - y * scale);
        ctx.lineTo(cx + 350, cy - y * scale);
        ctx.stroke();
      }
      break;
    }
    case 'source': {
      // Radial lines from origin
      for (let i = 0; i < N; i++) {
        const theta = (2 * Math.PI * i) / N;
        const r = 350;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(theta) * r, cy - Math.sin(theta) * r);
        ctx.stroke();
      }
      break;
    }
    case 'sink': {
      // Same as source but with arrows pointing inward (lines are the same)
      for (let i = 0; i < N; i++) {
        const theta = (2 * Math.PI * i) / N;
        const r = 350;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(theta) * r, cy - Math.sin(theta) * r);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      }
      break;
    }
    case 'vortex': {
      // Concentric circles
      for (let i = 1; i <= N; i++) {
        const r = (i * 350) / N;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'doublet': {
      // Stream function: psi = -kappa * sin(theta) / r
      // Streamlines are circles tangent to origin: x^2 + (y - a)^2 = a^2
      // where a = kappa / (2*pi*psi)
      for (let i = 1; i <= N / 2; i++) {
        const a = (i * 2.5) / (N / 2);
        const rPixels = a * scale;
        if (rPixels < 3) continue;
        // Upper circle: center at (cx, cy - rPixels)
        ctx.beginPath();
        ctx.arc(cx, cy - rPixels, rPixels, 0, Math.PI * 2);
        ctx.stroke();
        // Lower circle: center at (cx, cy + rPixels)
        ctx.beginPath();
        ctx.arc(cx, cy + rPixels, rPixels, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
  }
}

function drawEquipotentials(
  ctx: CanvasRenderingContext2D,
  element: FlowElement,
  cx: number,
  cy: number,
  scale: number
) {
  const N = 24;

  switch (element) {
    case 'uniform': {
      // Vertical lines at equally spaced x
      for (let i = 0; i < N; i++) {
        const x = -3 + (6 * i) / (N - 1);
        ctx.beginPath();
        ctx.moveTo(cx + x * scale, cy - 250);
        ctx.lineTo(cx + x * scale, cy + 250);
        ctx.stroke();
      }
      break;
    }
    case 'source':
    case 'sink': {
      // Concentric circles (equipotentials of a source/sink)
      for (let i = 1; i <= N; i++) {
        const r = (i * 350) / N;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'vortex': {
      // Radial lines (equipotentials of a vortex)
      for (let i = 0; i < N; i++) {
        const theta = (2 * Math.PI * i) / N;
        const r = 350;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(theta) * r, cy - Math.sin(theta) * r);
        ctx.stroke();
      }
      break;
    }
    case 'doublet': {
      // Equipotentials: circles tangent to origin along the x-axis
      // phi = kappa * cos(theta) / r
      // (x - a)^2 + y^2 = a^2
      for (let i = 1; i <= N / 2; i++) {
        const a = (i * 2.5) / (N / 2);
        const rPixels = a * scale;
        if (rPixels < 3) continue;
        // Right circle
        ctx.beginPath();
        ctx.arc(cx + rPixels, cy, rPixels, 0, Math.PI * 2);
        ctx.stroke();
        // Left circle
        ctx.beginPath();
        ctx.arc(cx - rPixels, cy, rPixels, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
  }
}

function velocityAt(
  element: FlowElement,
  Q: number,
  x: number,
  y: number
): [number, number] {
  const eps = 0.02;
  const r2 = x * x + y * y + eps;

  switch (element) {
    case 'uniform':
      return [Q, 0];
    case 'source':
      return [(Q * x) / (2 * Math.PI * r2), (Q * y) / (2 * Math.PI * r2)];
    case 'sink':
      return [(-Q * x) / (2 * Math.PI * r2), (-Q * y) / (2 * Math.PI * r2)];
    case 'vortex':
      return [(-Q * y) / (2 * Math.PI * r2), (Q * x) / (2 * Math.PI * r2)];
    case 'doublet':
      return [
        (Q * (y * y - x * x)) / (2 * Math.PI * r2 * r2),
        (-Q * 2 * x * y) / (2 * Math.PI * r2 * r2),
      ];
  }
}

function drawVelocityArrows(
  ctx: CanvasRenderingContext2D,
  element: FlowElement,
  Q: number,
  cx: number,
  cy: number,
  scale: number
) {
  const spacing = 40;
  const cols = Math.floor(700 / spacing);
  const rows = Math.floor(500 / spacing);
  const maxLen = spacing * 0.75;

  // First pass: find max speed
  let maxSpeed = 0;
  const data: { px: number; py: number; vx: number; vy: number; speed: number }[] = [];

  for (let i = 0; i <= cols; i++) {
    for (let j = 0; j <= rows; j++) {
      const px = i * spacing + spacing / 2;
      const py = j * spacing + spacing / 2;
      const x = (px - cx) / scale;
      const y = (cy - py) / scale;
      const [vx, vy] = velocityAt(element, Q, x, y);
      const speed = Math.sqrt(vx * vx + vy * vy);
      if (speed > maxSpeed) maxSpeed = speed;
      data.push({ px, py, vx, vy, speed });
    }
  }

  if (maxSpeed === 0) maxSpeed = 1;

  for (const { px, py, vx, vy, speed } of data) {
    if (speed < 1e-8) continue;
    const len = Math.min((speed / maxSpeed) * maxLen, maxLen);
    const angle = Math.atan2(-vy, vx);

    const t = Math.min(speed / maxSpeed, 1);
    const r = Math.round(50 + t * 200);
    const g = Math.round(200 * (1 - t));
    const b = Math.round(50 + (1 - t) * 200);
    const color = `rgba(${r},${g},${b},0.7)`;

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(angle) * len, py + Math.sin(angle) * len);
    ctx.stroke();

    // Arrowhead
    const tipX = px + Math.cos(angle) * len;
    const tipY = py + Math.sin(angle) * len;
    const headLen = Math.min(len * 0.35, 5);
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(
      tipX - Math.cos(angle - 0.45) * headLen,
      tipY - Math.sin(angle - 0.45) * headLen
    );
    ctx.lineTo(
      tipX - Math.cos(angle + 0.45) * headLen,
      tipY - Math.sin(angle + 0.45) * headLen
    );
    ctx.closePath();
    ctx.fill();
  }
}
