'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Gravitational Wave Polarization Modes
// ---------------------------------------------------------------------------
// Visualizes h+ and hx polarization by deforming a ring of test particles.
//   h+: stretches along x, compresses along y (and vice versa)
//   hx: same pattern rotated 45 degrees
// ---------------------------------------------------------------------------

type PolarizationMode = 'plus' | 'cross';

function drawPolarization(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  mode: PolarizationMode,
  phase: number,
  amplitude: number,
) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, W, H);

  const cx = W / 2;
  const cy = H * 0.45;
  const baseRadius = Math.min(W, H) * 0.28;
  const nParticles = 32;

  // Draw reference circle (undeformed ring)
  ctx.strokeStyle = 'rgba(107, 114, 128, 0.25)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Draw coordinate axes
  ctx.strokeStyle = 'rgba(107, 114, 128, 0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - baseRadius * 1.4, cy);
  ctx.lineTo(cx + baseRadius * 1.4, cy);
  ctx.moveTo(cx, cy - baseRadius * 1.4);
  ctx.lineTo(cx, cy + baseRadius * 1.4);
  ctx.stroke();

  // Axis labels
  ctx.fillStyle = '#6b7280';
  ctx.font = '11px serif';
  ctx.textAlign = 'center';
  ctx.fillText('x', cx + baseRadius * 1.45, cy + 4);
  ctx.fillText('y', cx + 4, cy - baseRadius * 1.4);

  // Compute deformed ring positions
  const h = amplitude * Math.cos(phase);

  const particles: { x: number; y: number }[] = [];

  for (let i = 0; i < nParticles; i++) {
    const theta = (2 * Math.PI * i) / nParticles;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    let dx: number, dy: number;

    if (mode === 'plus') {
      // h+ polarization: stretch along x while compressing along y
      dx = baseRadius * cosT * (1 + h / 2);
      dy = baseRadius * sinT * (1 - h / 2);
    } else {
      // hx polarization: same pattern rotated 45 degrees (dx ~ y0, dy ~ x0)
      dx = baseRadius * cosT + (h / 2) * baseRadius * sinT;
      dy = baseRadius * sinT + (h / 2) * baseRadius * cosT;
    }

    particles.push({ x: cx + dx, y: cy + dy });
  }

  // Draw connections between adjacent particles (ring outline)
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= nParticles; i++) {
    const p = particles[i % nParticles];
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  // Draw particles
  for (let i = 0; i < nParticles; i++) {
    const p = particles[i];

    // Larger dots every 4th particle
    const isKey = i % 4 === 0;
    const radius = isKey ? 4 : 2.5;

    // Color: amber with brightness modulated by deformation
    const theta = (2 * Math.PI * i) / nParticles;
    let strain: number;
    if (mode === 'plus') {
      strain = Math.abs(h * Math.cos(2 * theta));
    } else {
      strain = Math.abs(h * Math.sin(2 * theta));
    }

    const r = Math.floor(245 - strain * 40);
    const g = Math.floor(158 + strain * 50);
    const b = Math.floor(11 + strain * 80);
    const alpha = 0.8 + strain * 0.2;

    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Glow for key particles
    if (isKey) {
      ctx.fillStyle = `rgba(245, 158, 11, ${0.15 + strain * 0.2})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw arrows showing stretch/compression directions
  const arrowLen = baseRadius * 0.25 * Math.abs(h);
  ctx.strokeStyle = h > 0 ? 'rgba(34, 211, 238, 0.6)' : 'rgba(239, 68, 68, 0.6)';
  ctx.lineWidth = 1.5;

  if (mode === 'plus') {
    // Horizontal arrows (stretch or compress)
    if (Math.abs(h) > 0.02) {
      const sign = h > 0 ? 1 : -1;
      // Right arrow
      drawArrow(ctx, cx + baseRadius * 1.15, cy, cx + baseRadius * 1.15 + sign * arrowLen, cy);
      // Left arrow
      drawArrow(ctx, cx - baseRadius * 1.15, cy, cx - baseRadius * 1.15 - sign * arrowLen, cy);
      // Top arrow (opposite sign)
      drawArrow(ctx, cx, cy - baseRadius * 1.15, cx, cy - baseRadius * 1.15 + sign * arrowLen);
      // Bottom arrow (opposite sign)
      drawArrow(ctx, cx, cy + baseRadius * 1.15, cx, cy + baseRadius * 1.15 - sign * arrowLen);
    }
  } else {
    // Diagonal arrows for cross polarization
    if (Math.abs(h) > 0.02) {
      const sign = h > 0 ? 1 : -1;
      const d = baseRadius * 1.15 / Math.sqrt(2);
      const a = arrowLen / Math.sqrt(2);
      drawArrow(ctx, cx + d, cy - d, cx + d + sign * a, cy - d - sign * a);
      drawArrow(ctx, cx - d, cy + d, cx - d - sign * a, cy + d + sign * a);
      drawArrow(ctx, cx - d, cy - d, cx - d + sign * a, cy - d + sign * a);
      drawArrow(ctx, cx + d, cy + d, cx + d - sign * a, cy + d - sign * a);
    }
  }

  // Mode label
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 16px serif';
  ctx.textAlign = 'center';
  ctx.fillText(mode === 'plus' ? 'h+ (plus)' : 'h\u00D7 (cross)', cx, H * 0.86);

  // Strain readout
  ctx.fillStyle = '#9ca3af';
  ctx.font = '11px monospace';
  ctx.fillText(`h = ${h.toFixed(3)}`, cx, H * 0.92);

  // Waveform at bottom
  const waveY = H * 0.96;
  const waveW = W * 0.6;
  const waveH2 = 15;
  const waveX0 = (W - waveW) / 2;

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(waveX0, waveY);
  ctx.lineTo(waveX0 + waveW, waveY);
  ctx.stroke();

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const t = i / 200;
    const px = waveX0 + t * waveW;
    const wavePhase = t * Math.PI * 4;
    const py = waveY - amplitude * Math.cos(wavePhase) * waveH2 / amplitude;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Current phase marker
  const markerT = ((phase % (Math.PI * 4)) / (Math.PI * 4) + 1) % 1;
  const markerX = waveX0 + markerT * waveW;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(markerX, waveY - h * waveH2 / amplitude, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number, x2: number, y2: number,
) {
  const headLen = 6;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const angle = Math.atan2(dy, dx);

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle - 0.5), y2 - headLen * Math.sin(angle - 0.5));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle + 0.5), y2 - headLen * Math.sin(angle + 0.5));
  ctx.stroke();
}

export function PolarizationModes() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const phaseRef = useRef(0);

  const [mode, setMode] = useState<PolarizationMode>('plus');
  const [amplitude, setAmplitude] = useState(0.3);
  const [frequency, setFrequency] = useState(1);
  const [isRunning, setIsRunning] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 440;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    function draw() {
      animRef.current = requestAnimationFrame(draw);

      if (isRunning) {
        phaseRef.current += 0.03 * frequency;
      }

      drawPolarization(ctx!, w, h, mode, phaseRef.current, amplitude);
    }

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, [mode, amplitude, frequency, isRunning]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 440 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        {/* Mode toggle */}
        <div>
          <span className="text-sm font-medium text-foreground/80 block mb-2">
            Polarization Mode
          </span>
          <div className="flex gap-2">
            <ToggleButton
              pressed={mode === 'plus'}
              onPressedChange={() => setMode('plus')}
              size="default"
            >
              h+ (plus)
            </ToggleButton>
            <ToggleButton
              pressed={mode === 'cross'}
              onPressedChange={() => setMode('cross')}
              size="default"
            >
              h&#x00D7; (cross)
            </ToggleButton>
          </div>
        </div>

        {/* Amplitude slider */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Amplitude: {amplitude.toFixed(2)}
          </label>
          <RangeInput
            min={0.05}
            max={0.5}
            step={0.01}
            value={amplitude}
            onChange={(e) => setAmplitude(Number(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Frequency slider */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Frequency: {frequency.toFixed(1)}x
          </label>
          <RangeInput
            min={0.2}
            max={3}
            step={0.1}
            value={frequency}
            onChange={(e) => setFrequency(Number(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Play/Pause */}
        <ToggleButton
          pressed={isRunning}
          onPressedChange={() => setIsRunning((r) => !r)}
          size="default"
        >
          {isRunning ? 'Pause' : 'Play'}
        </ToggleButton>
      </div>
    </div>
  );
}
