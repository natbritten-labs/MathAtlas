'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface WaveParams {
  frequency: number;
  amplitude: number;
  phase: number;
  color: string;
  enabled: boolean;
}

export function WaveSuperpositionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [waves, setWaves] = useState<WaveParams[]>([
    { frequency: 1, amplitude: 0.5, phase: 0, color: '#3b82f6', enabled: true },
    { frequency: 2, amplitude: 0.3, phase: 0, color: '#10b981', enabled: true },
    { frequency: 3, amplitude: 0.2, phase: 0, color: '#f59e0b', enabled: false },
  ]);

  const [showSum, setShowSum] = useState(true);
  const [isAnimating, setIsAnimating] = useState(true);
  const [animationSpeed, setAnimationSpeed] = useState(1);

  const width = 700;
  const height = 400;

  const updateWave = useCallback(
    (index: number, updates: Partial<WaveParams>) => {
      setWaves((prev) =>
        prev.map((wave, i) => (i === index ? { ...wave, ...updates } : wave))
      );
    },
    []
  );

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

      // Center line
      ctx.strokeStyle = '#3a3a5a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      const enabledWaves = waves.filter((w) => w.enabled);
      const time = timeRef.current;
      const scale = height / 3;

      // Draw individual waves
      for (const wave of enabledWaves) {
        ctx.beginPath();
        ctx.strokeStyle = wave.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6;

        for (let px = 0; px < width; px++) {
          const x = (px / width) * 4 * Math.PI;
          const y =
            wave.amplitude *
            Math.sin(wave.frequency * x - time * wave.frequency + wave.phase);
          const screenY = height / 2 - y * scale;

          if (px === 0) {
            ctx.moveTo(px, screenY);
          } else {
            ctx.lineTo(px, screenY);
          }
        }
        ctx.stroke();
      }

      // Draw sum
      if (showSum && enabledWaves.length > 0) {
        ctx.beginPath();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1;

        for (let px = 0; px < width; px++) {
          const x = (px / width) * 4 * Math.PI;
          let sum = 0;
          for (const wave of enabledWaves) {
            sum +=
              wave.amplitude *
              Math.sin(wave.frequency * x - time * wave.frequency + wave.phase);
          }
          const screenY = height / 2 - sum * scale;

          if (px === 0) {
            ctx.moveTo(px, screenY);
          } else {
            ctx.lineTo(px, screenY);
          }
        }
        ctx.stroke();
      }

      ctx.globalAlpha = 1;

      // Time update
      if (isAnimating) {
        timeRef.current += 0.02 * animationSpeed;
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animationRef.current);
  }, [waves, showSum, isAnimating, animationSpeed]);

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
        {/* Wave controls */}
        <div className="space-y-3">
          {waves.map((wave, index) => (
            <div
              key={index}
              className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg"
            >
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={wave.enabled}
                  onChange={(e) =>
                    updateWave(index, { enabled: e.target.checked })
                  }
                  className="rounded"
                />
                <span
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: wave.color }}
                />
              </label>

              <div className="flex-1 grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground">
                    Freq: {wave.frequency}
                  </label>
                  <RangeInput
                    min={0.5}
                    max={5}
                    step={0.5}
                    value={wave.frequency}
                    onChange={(e) =>
                      updateWave(index, { frequency: Number(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">
                    Amp: {wave.amplitude.toFixed(2)}
                  </label>
                  <RangeInput
                    min={0}
                    max={1}
                    step={0.05}
                    value={wave.amplitude}
                    onChange={(e) =>
                      updateWave(index, { amplitude: Number(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">
                    Phase: {((wave.phase * 180) / Math.PI).toFixed(0)}°
                  </label>
                  <RangeInput
                    min={0}
                    max={2 * Math.PI}
                    step={Math.PI / 12}
                    value={wave.phase}
                    onChange={(e) =>
                      updateWave(index, { phase: Number(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Global controls */}
        <div className="flex items-center gap-4 flex-wrap">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showSum}
              onChange={(e) => setShowSum(e.target.checked)}
              className="rounded"
            />
            Show Sum (Purple)
          </label>

          <ActionButton onClick={() => setIsAnimating(!isAnimating)} size="default">
            {isAnimating ? 'Pause' : 'Play'}
          </ActionButton>

          <div className="flex items-center gap-2">
            <label className="text-sm text-muted-foreground">
              Speed:
            </label>
            <RangeInput
              min={0.2}
              max={3}
              step={0.2}
              value={animationSpeed}
              onChange={(e) => setAnimationSpeed(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-sm text-muted-foreground">
              {animationSpeed.toFixed(1)}x
            </span>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Add waves together to see how different frequencies combine. The purple
          line shows the superposition of all enabled waves.
        </p>
      </div>
    </div>
  );
}
