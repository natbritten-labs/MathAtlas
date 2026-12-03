'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function CircleToWaveDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [speed, setSpeed] = useState(1);
  const [isAnimating, setIsAnimating] = useState(true);
  const [showProjection, setShowProjection] = useState(true);
  const [trailLength, setTrailLength] = useState(200);

  const trailRef = useRef<number[]>([]);

  const width = 700;
  const height = 350;
  const circleX = 150;
  const circleY = height / 2;
  const radius = 100;
  const waveStartX = 280;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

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

      const time = timeRef.current;
      const angle = time;

      // Point on circle
      const pointX = circleX + radius * Math.cos(angle);
      const pointY = circleY - radius * Math.sin(angle);

      // Draw circle
      ctx.strokeStyle = '#4a4a6a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(circleX, circleY, radius, 0, 2 * Math.PI);
      ctx.stroke();

      // Draw radius line to point
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(circleX, circleY);
      ctx.lineTo(pointX, pointY);
      ctx.stroke();

      // Draw the rotating point
      ctx.beginPath();
      ctx.fillStyle = '#a855f7';
      ctx.arc(pointX, pointY, 8, 0, 2 * Math.PI);
      ctx.fill();

      // Glow
      const gradient = ctx.createRadialGradient(
        pointX,
        pointY,
        0,
        pointX,
        pointY,
        20
      );
      gradient.addColorStop(0, 'rgba(168, 85, 247, 0.5)');
      gradient.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = gradient;
      ctx.arc(pointX, pointY, 20, 0, 2 * Math.PI);
      ctx.fill();

      // Projection line from point to wave
      if (showProjection) {
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.3)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(pointX, pointY);
        ctx.lineTo(waveStartX, pointY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Update trail
      trailRef.current.unshift(pointY);
      if (trailRef.current.length > trailLength) {
        trailRef.current.pop();
      }

      // Draw wave from trail
      ctx.beginPath();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;

      for (let i = 0; i < trailRef.current.length; i++) {
        const x = waveStartX + i * ((width - waveStartX - 20) / trailLength);
        const y = trailRef.current[i];

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // Draw the point where wave starts
      ctx.beginPath();
      ctx.fillStyle = '#a855f7';
      ctx.arc(waveStartX, pointY, 6, 0, 2 * Math.PI);
      ctx.fill();

      // Labels
      ctx.fillStyle = '#9ca3af';
      ctx.font = '14px sans-serif';
      ctx.fillText('Circular Motion', circleX - 50, height - 20);
      ctx.fillText('Sine Wave', waveStartX + 150, height - 20);

      // Angle indicator
      ctx.fillStyle = '#10b981';
      ctx.font = '12px monospace';
      ctx.fillText(
        `θ = ${((angle * 180) / Math.PI).toFixed(0)}°`,
        circleX - 20,
        circleY + radius + 30
      );

      // y = sin(θ) label
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(
        `y = sin(θ) = ${Math.sin(angle).toFixed(2)}`,
        waveStartX,
        30
      );

      // Time update
      if (isAnimating) {
        timeRef.current += 0.03 * speed;
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animationRef.current);
  }, [speed, isAnimating, showProjection, trailLength, circleY]);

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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Speed: {speed.toFixed(1)}x
            </label>
            <RangeInput
              min={0.2}
              max={3}
              step={0.2}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Trail Length: {trailLength}
            </label>
            <RangeInput
              min={50}
              max={400}
              step={25}
              value={trailLength}
              onChange={(e) => {
                setTrailLength(Number(e.target.value));
                trailRef.current = [];
              }}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-4">
            <ActionButton onClick={() => setIsAnimating(!isAnimating)} size="default">
              {isAnimating ? 'Pause' : 'Play'}
            </ActionButton>

            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showProjection}
                onChange={(e) => setShowProjection(e.target.checked)}
                className="rounded"
              />
              Projection
            </label>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          A sine wave is simply the <strong>vertical projection</strong> of
          circular motion. As the point rotates around the circle, its height
          traces out a perfect sine wave.
        </p>
      </div>
    </div>
  );
}
