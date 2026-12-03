'use client';

import React, { useState, useRef, useEffect } from 'react';
import { squareWaveFourierTerms } from '@/lib/fourier/waveforms';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function SquareWaveBuilderDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [numTerms, setNumTerms] = useState(5);
  const [isAnimating, setIsAnimating] = useState(true);
  const [showTarget, setShowTarget] = useState(true);
  const [showIndividualTerms, setShowIndividualTerms] = useState(false);

  const width = 700;
  const height = 400;
  const sampleCount = 500;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const { terms, sum } = squareWaveFourierTerms(numTerms, sampleCount);

    const draw = () => {
      // Clear
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, width, height);

      // Grid
      ctx.strokeStyle = '#1a1a3a';
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const centerY = height / 2;
      const scale = height / 3;
      const time = timeRef.current;

      // Center line
      ctx.strokeStyle = '#3a3a5a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(width, centerY);
      ctx.stroke();

      // Draw target square wave
      if (showTarget) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(100, 100, 150, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);

        for (let i = 0; i < sampleCount; i++) {
          const x = (i / sampleCount) * width;
          const t = (i / sampleCount) * 2 * Math.PI;
          const phase = (t + time) % (2 * Math.PI);
          const value = phase < Math.PI ? 1 : -1;
          const y = centerY - value * scale;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw individual harmonic terms
      if (showIndividualTerms) {
        const colors = [
          '#3b82f6',
          '#10b981',
          '#f59e0b',
          '#ef4444',
          '#8b5cf6',
          '#ec4899',
          '#06b6d4',
        ];

        terms.forEach((term, idx) => {
          ctx.beginPath();
          ctx.strokeStyle = colors[idx % colors.length];
          ctx.lineWidth = 1;
          ctx.globalAlpha = 0.4;

          for (let i = 0; i < sampleCount; i++) {
            const x = (i / sampleCount) * width;
            const shiftedIdx = Math.floor(
              (i + (time * sampleCount) / (2 * Math.PI)) % sampleCount
            );
            const value = term[Math.abs(shiftedIdx) % sampleCount];
            const y = centerY - value * scale;

            if (i === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          }
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }

      // Draw Fourier approximation (sum)
      ctx.beginPath();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 3;

      for (let i = 0; i < sampleCount; i++) {
        const x = (i / sampleCount) * width;
        // Apply time shift
        const shiftedIdx = Math.floor(
          (i + (time * sampleCount) / (2 * Math.PI)) % sampleCount
        );
        const value = sum[Math.abs(shiftedIdx) % sampleCount];
        const y = centerY - value * scale;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // Labels
      ctx.fillStyle = '#9ca3af';
      ctx.font = '14px sans-serif';
      ctx.fillText(`${numTerms} harmonics: 1, 3, 5, ...`, width - 150, 30);

      // Time update
      if (isAnimating) {
        timeRef.current += 0.02;
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animationRef.current);
  }, [numTerms, isAnimating, showTarget, showIndividualTerms]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full"
        style={{ maxWidth: width }}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-48">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Number of Terms: {numTerms}
            </label>
            <RangeInput
              min={1}
              max={25}
              value={numTerms}
              onChange={(e) => setNumTerms(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <ActionButton onClick={() => setIsAnimating(!isAnimating)} size="default">
            {isAnimating ? 'Pause' : 'Play'}
          </ActionButton>

          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showTarget}
              onChange={(e) => setShowTarget(e.target.checked)}
              className="rounded"
            />
            Target Wave
          </label>

          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showIndividualTerms}
              onChange={(e) => setShowIndividualTerms(e.target.checked)}
              className="rounded"
            />
            Show Harmonics
          </label>
        </div>

        <div className="bg-secondary rounded-lg p-4">
          <p className="text-sm text-foreground/80 mb-2">
            <strong>Square Wave Fourier Series:</strong>
          </p>
          <code className="text-xs bg-card px-2 py-1 rounded block overflow-x-auto">
            f(x) = (4/π) [sin(x) + sin(3x)/3 + sin(5x)/5 + sin(7x)/7 + ...]
          </code>
          <p className="text-xs text-muted-foreground mt-2">
            Only odd harmonics are present. More terms = sharper corners.
          </p>
        </div>
      </div>
    </div>
  );
}
