'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 500;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const MAX_RINGS = 14;

export function HyperbolicCrochetSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [growthFactor, setGrowthFactor] = useState(1.4);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    const handler = () => {
      setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    };
    mql.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const baseRadius = 20;
    const ringSpacing = 16;

    for (let ring = 0; ring < MAX_RINGS; ring++) {
      const radius = baseRadius + ring * ringSpacing;
      if (radius > Math.min(CX, CY) - 10) break;

      // Stitch count grows by growthFactor each ring
      const stitchCount = Math.round(12 * Math.pow(growthFactor, ring));
      const flatStitchCount = Math.round(12 * Math.pow(1.0, ring));
      const excess = Math.max(0, stitchCount - flatStitchCount);

      // Ruffling amplitude is proportional to excess stitches relative to flat
      const ruffleAmplitude = (excess / Math.max(1, flatStitchCount)) * ringSpacing * 0.5;

      // Number of ruffle oscillations is proportional to excess
      const ruffleFrequency = Math.max(1, Math.round(excess * 0.3));

      // Color gradient: warm center to cool edge
      const t = ring / MAX_RINGS;
      const r = Math.round(139 + (59 - 139) * t);   // coral -> blue
      const g = Math.round(92 + (130 - 92) * t);
      const b = Math.round(246 + (246 - 246) * t);

      ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();

      const steps = 360;
      for (let s = 0; s <= steps; s++) {
        const angle = (s / steps) * 2 * Math.PI;
        const ruffleOffset =
          ruffleAmplitude * Math.sin(ruffleFrequency * angle);
        const currentR = radius + ruffleOffset;
        const x = CX + currentR * Math.cos(angle);
        const y = CY + currentR * Math.sin(angle);

        if (s === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }

    // Center dot
    ctx.beginPath();
    ctx.arc(CX, CY, 4, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#e2e8f0' : '#374151';
    ctx.fill();

    // Labels
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `Growth factor: ${growthFactor.toFixed(2)}` +
        (growthFactor <= 1.01
          ? ' (flat)'
          : growthFactor < 1.3
            ? ' (mild ruffling)'
            : ' (strong ruffling)'),
      12,
      HEIGHT - 12
    );
  }, [growthFactor, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full"
          style={{ imageRendering: 'auto' }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="text-xs font-medium text-foreground/80">
          Growth Factor
        </label>
        <RangeInput
          min={1.0}
          max={2.0}
          step={0.01}
          value={growthFactor}
          onChange={(e) => setGrowthFactor(parseFloat(e.target.value))}
          className="w-48"
        />
        <span className="text-xs tabular-nums text-muted-foreground">
          {growthFactor.toFixed(2)}
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        Each concentric ring represents a row of crochet stitches. At growth
        factor 1.0 the stitches fit a flat disk. Above 1.0, each row has more
        stitches than would fit flat, forcing the surface to ruffle &mdash; the
        physical signature of negative curvature.
      </p>
    </div>
  );
}
