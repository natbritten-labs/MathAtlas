'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, ChevronDown, Trash2 } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type VortexPreset = 'pair' | 'dipole' | 'street' | 'leapfrog' | 'custom';

interface PresetOption {
  value: VortexPreset;
  label: string;
  description: string;
}

const PRESETS: PresetOption[] = [
  {
    value: 'pair',
    label: 'Vortex Pair',
    description: 'Two co-rotating vortices orbit their common center',
  },
  {
    value: 'dipole',
    label: 'Vortex Dipole',
    description: 'Positive + negative vortex translate together as a pair',
  },
  {
    value: 'street',
    label: 'Vortex Street',
    description: 'Alternating row of vortices (von Karman street)',
  },
  {
    value: 'leapfrog',
    label: 'Leapfrog',
    description: 'Two pairs that periodically leapfrog over each other',
  },
  {
    value: 'custom',
    label: 'Custom',
    description: 'Click to place vortices (Shift+click for negative)',
  },
];

interface Vortex {
  x: number;
  y: number;
  gamma: number; // circulation: positive = CCW, negative = CW
  trail: { x: number; y: number }[];
}

function getPresetVortices(preset: VortexPreset, cx: number, cy: number): Vortex[] {
  const makeVortex = (x: number, y: number, gamma: number): Vortex => ({
    x: cx + x,
    y: cy + y,
    gamma,
    trail: [],
  });

  switch (preset) {
    case 'pair':
      return [
        makeVortex(-60, 0, 1.5),
        makeVortex(60, 0, 1.5),
      ];
    case 'dipole':
      return [
        makeVortex(0, -40, 2.0),
        makeVortex(0, 40, -2.0),
      ];
    case 'street': {
      const vortices: Vortex[] = [];
      const spacing = 70;
      for (let i = -3; i <= 3; i++) {
        vortices.push(makeVortex(i * spacing, -25, 1.0));
        vortices.push(makeVortex(i * spacing + spacing / 2, 25, -1.0));
      }
      return vortices;
    }
    case 'leapfrog':
      return [
        makeVortex(-40, -50, 1.5),
        makeVortex(-40, 50, -1.5),
        makeVortex(40, -30, 1.5),
        makeVortex(40, 30, -1.5),
      ];
    case 'custom':
      return [];
  }
}

export function VortexDynamics() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const vorticesRef = useRef<Vortex[]>([]);

  const [preset, setPreset] = useState<VortexPreset>('pair');
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [, setTick] = useState(0); // force re-render for UI

  const WIDTH = 700;
  const HEIGHT = 500;
  const MAX_TRAIL = 300;

  const currentPresetInfo = PRESETS.find((p) => p.value === preset)!;

  // Initialize vortices for a preset
  const initPreset = useCallback(
    (p: VortexPreset) => {
      vorticesRef.current = getPresetVortices(p, WIDTH / 2, HEIGHT / 2);
      setTick((t) => t + 1);
    },
    []
  );

  useEffect(() => {
    initPreset(preset);
  }, [preset, initPreset]);

  /**
   * Step the vortex simulation: each vortex is advected by the velocity
   * induced by all other vortices (Biot-Savart in 2D).
   *
   * v_j = sum over i != j of:
   *   Gamma_i / (2*pi) * (-dy, dx) / r^2
   * where dx = xj - xi, dy = yj - yi, r^2 = dx^2 + dy^2
   */
  const step = useCallback(
    (dt: number) => {
      const vortices = vorticesRef.current;
      const n = vortices.length;
      if (n === 0) return;

      // Regularization to prevent singularity
      const eps2 = 400; // softening radius squared (~20px)

      // Compute velocities
      const velX = new Float64Array(n);
      const velY = new Float64Array(n);

      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
          if (i === j) continue;
          const dx = vortices[j].x - vortices[i].x;
          const dy = vortices[j].y - vortices[i].y;
          const r2 = dx * dx + dy * dy + eps2;
          const factor = vortices[i].gamma / (2 * Math.PI * r2);
          // Velocity induced perpendicular to displacement
          velX[j] += -dy * factor;
          velY[j] += dx * factor;
        }
      }

      // Euler integration — scale velocity to pixel coordinates
      // gamma is in "pixel-circulation" so velocity is already in px/s
      const pixelScale = 5000; // scaling factor for visible motion
      for (let j = 0; j < n; j++) {
        vortices[j].x += velX[j] * pixelScale * dt;
        vortices[j].y += velY[j] * pixelScale * dt;

        // Store trail
        vortices[j].trail.push({ x: vortices[j].x, y: vortices[j].y });
        if (vortices[j].trail.length > MAX_TRAIL) {
          vortices[j].trail.shift();
        }
      }
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const vortices = vorticesRef.current;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Grid dots for reference
    ctx.fillStyle = 'rgba(100, 116, 139, 0.15)';
    const gridSpacing = 40;
    for (let x = gridSpacing; x < WIDTH; x += gridSpacing) {
      for (let y = gridSpacing; y < HEIGHT; y += gridSpacing) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw trails
    for (const v of vortices) {
      if (v.trail.length < 2) continue;
      const isPositive = v.gamma > 0;

      for (let i = 1; i < v.trail.length; i++) {
        const alpha = (i / v.trail.length) * 0.6;
        ctx.strokeStyle = isPositive
          ? `rgba(239, 68, 68, ${alpha})`
          : `rgba(59, 130, 246, ${alpha})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(v.trail[i - 1].x, v.trail[i - 1].y);
        ctx.lineTo(v.trail[i].x, v.trail[i].y);
        ctx.stroke();
      }
    }

    // Draw vortices
    for (const v of vortices) {
      const isPositive = v.gamma > 0;
      const radius = 10 + Math.abs(v.gamma) * 2;

      // Outer glow
      const gradient = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, radius * 2);
      gradient.addColorStop(
        0,
        isPositive ? 'rgba(239, 68, 68, 0.3)' : 'rgba(59, 130, 246, 0.3)'
      );
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(v.x, v.y, radius * 2, 0, Math.PI * 2);
      ctx.fill();

      // Circle
      ctx.beginPath();
      ctx.arc(v.x, v.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = isPositive
        ? 'rgba(239, 68, 68, 0.8)'
        : 'rgba(59, 130, 246, 0.8)';
      ctx.fill();
      ctx.strokeStyle = isPositive
        ? 'rgba(252, 165, 165, 0.9)'
        : 'rgba(147, 197, 253, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // + or - sign
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.round(radius * 1.2)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isPositive ? '+' : '\u2212', v.x, v.y + 1);
    }

    // Vortex count label
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(8, 8, 130, 24);
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(`Vortices: ${vortices.length}`, 14, 14);
  }, []);

  // Animation loop
  useEffect(() => {
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05); // cap at 50ms
      lastTime = now;

      if (playing) {
        step(dt * speed);
      }
      draw();
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw, step, playing, speed]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (preset !== 'custom') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      const gamma = e.shiftKey ? -1.5 : 1.5;

      vorticesRef.current = [
        ...vorticesRef.current,
        { x, y, gamma, trail: [] },
      ];
      setTick((t) => t + 1);
    },
    [preset]
  );

  const handleClear = useCallback(() => {
    vorticesRef.current = [];
    setTick((t) => t + 1);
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
        {preset === 'custom' && (
          <div className="absolute top-3 right-3 px-2 py-1 bg-black/50 rounded text-xs text-white/70 pointer-events-none">
            Click = positive vortex &middot; Shift+Click = negative
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-4 items-center bg-card rounded-xl border border-border p-4">
        {/* Preset selector */}
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground font-medium">
            Configuration
          </label>
          <div className="relative">
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as VortexPreset)}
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

        {/* Play/Pause */}
        <ActionButton onClick={() => setPlaying((p) => !p)} size="default" className="gap-1.5">
          {playing ? (
            <Pause className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5" />
          )}
          {playing ? 'Pause' : 'Play'}
        </ActionButton>

        {/* Speed slider */}
        <div className="flex-1 min-w-[160px]">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">Speed</span>
            <span className="text-gray-500 dark:text-gray-500 font-mono">
              {speed.toFixed(1)}x
            </span>
          </div>
          <RangeInput
            min={0.1}
            max={3.0}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Clear button */}
        <ActionButton onClick={handleClear} size="default" className="gap-1.5">
          <Trash2 className="w-3.5 h-3.5" />
          Clear
        </ActionButton>
      </div>

      {/* Preset description */}
      <p className="text-xs text-muted-foreground italic px-1">
        {currentPresetInfo.description}
      </p>
    </div>
  );
}
