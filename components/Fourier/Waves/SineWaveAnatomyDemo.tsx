'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function SineWaveAnatomyDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [frequency, setFrequency] = useState(1);
  const [amplitude, setAmplitude] = useState(0.6);
  const [phase, setPhase] = useState(0);
  const [isAnimating, setIsAnimating] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  const width = 700;
  const height = 350;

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

      const centerY = height / 2;
      const scale = height / 3;
      const time = timeRef.current;

      // X-axis
      ctx.strokeStyle = '#4a4a6a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(width, centerY);
      ctx.stroke();

      // Draw the sine wave
      ctx.beginPath();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 3;

      for (let px = 0; px < width; px++) {
        const x = (px / width) * 4 * Math.PI;
        const y =
          amplitude * Math.sin(frequency * x + phase - time * frequency);
        const screenY = centerY - y * scale;

        if (px === 0) {
          ctx.moveTo(px, screenY);
        } else {
          ctx.lineTo(px, screenY);
        }
      }
      ctx.stroke();

      // Draw amplitude markers
      if (showLabels) {
        // Peak line
        ctx.strokeStyle = '#f59e0b';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, centerY - amplitude * scale);
        ctx.lineTo(width, centerY - amplitude * scale);
        ctx.stroke();

        // Trough line
        ctx.beginPath();
        ctx.moveTo(0, centerY + amplitude * scale);
        ctx.lineTo(width, centerY + amplitude * scale);
        ctx.stroke();
        ctx.setLineDash([]);

        // Amplitude label
        ctx.fillStyle = '#f59e0b';
        ctx.font = '14px sans-serif';
        ctx.fillText('Amplitude', 10, centerY - amplitude * scale - 5);

        // Draw wavelength marker
        const wavelength = (2 * Math.PI) / frequency;
        const wavelengthPx = (wavelength / (4 * Math.PI)) * width;

        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(50, centerY + amplitude * scale + 30);
        ctx.lineTo(50 + wavelengthPx, centerY + amplitude * scale + 30);
        ctx.stroke();

        // Arrows
        ctx.beginPath();
        ctx.moveTo(50, centerY + amplitude * scale + 30);
        ctx.lineTo(55, centerY + amplitude * scale + 25);
        ctx.moveTo(50, centerY + amplitude * scale + 30);
        ctx.lineTo(55, centerY + amplitude * scale + 35);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(50 + wavelengthPx, centerY + amplitude * scale + 30);
        ctx.lineTo(45 + wavelengthPx, centerY + amplitude * scale + 25);
        ctx.moveTo(50 + wavelengthPx, centerY + amplitude * scale + 30);
        ctx.lineTo(45 + wavelengthPx, centerY + amplitude * scale + 35);
        ctx.stroke();

        ctx.fillStyle = '#10b981';
        ctx.fillText('Wavelength = 2π/f', 50 + wavelengthPx / 2 - 45, centerY + amplitude * scale + 50);

        // Phase marker (show where the wave starts relative to origin)
        const phaseOffset = (phase / (4 * Math.PI)) * width;
        ctx.strokeStyle = '#3b82f6';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(50 - phaseOffset / frequency, 0);
        ctx.lineTo(50 - phaseOffset / frequency, height);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#3b82f6';
        ctx.fillText(`Phase: ${((phase * 180) / Math.PI).toFixed(0)}°`, 10, 20);
      }

      // Formula
      ctx.fillStyle = '#9ca3af';
      ctx.font = '14px monospace';
      ctx.fillText(
        `y = ${amplitude.toFixed(1)} sin(${frequency}x + ${((phase * 180) / Math.PI).toFixed(0)}°)`,
        width - 200,
        30
      );

      // Time update
      if (isAnimating) {
        timeRef.current += 0.02;
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animationRef.current);
  }, [frequency, amplitude, phase, isAnimating, showLabels]);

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
              Frequency: {frequency}
            </label>
            <RangeInput
              min={0.5}
              max={3}
              step={0.25}
              value={frequency}
              onChange={(e) => setFrequency(Number(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground mt-1">
              How many oscillations per unit
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Amplitude: {amplitude.toFixed(2)}
            </label>
            <RangeInput
              min={0.1}
              max={0.9}
              step={0.05}
              value={amplitude}
              onChange={(e) => setAmplitude(Number(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Height of the wave peaks
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Phase: {((phase * 180) / Math.PI).toFixed(0)}°
            </label>
            <RangeInput
              min={0}
              max={2 * Math.PI}
              step={Math.PI / 12}
              value={phase}
              onChange={(e) => setPhase(Number(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Horizontal shift
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <ActionButton onClick={() => setIsAnimating(!isAnimating)} size="default">
            {isAnimating ? 'Pause' : 'Play'}
          </ActionButton>

          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
              className="rounded"
            />
            Show Labels
          </label>
        </div>
      </div>
    </div>
  );
}
