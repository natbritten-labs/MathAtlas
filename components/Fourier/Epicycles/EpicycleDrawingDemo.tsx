'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Point2D, point2d, FourierCoefficient } from '@/lib/fourier/types';
import { computePathFourierCoefficients, getEpicycleChain } from '@/lib/fourier/transform';
import { SAMPLE_PATHS } from '@/lib/fourier/waveforms';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface EpicycleDrawingDemoProps {
  initialPath?: 'heart' | 'star' | 'trefoil' | 'pi' | 'square';
}

export function EpicycleDrawingDemo({ initialPath = 'heart' }: EpicycleDrawingDemoProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawnPath, setDrawnPath] = useState<Point2D[]>([]);
  const [coefficients, setCoefficients] = useState<FourierCoefficient[]>([]);
  const [numCircles, setNumCircles] = useState(50);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showCircles, setShowCircles] = useState(true);
  const [showTrace, setShowTrace] = useState(true);

  const animationRef = useRef<number>(0);
  const timeRef = useRef(0);
  const traceRef = useRef<Point2D[]>([]);

  // Canvas dimensions
  const width = 600;
  const height = 500;
  const centerX = width / 2;
  const centerY = height / 2;
  const scale = 150;

  // Load initial sample path
  useEffect(() => {
    const pathFunc = SAMPLE_PATHS[initialPath] || SAMPLE_PATHS.heart;
    const path = pathFunc(200);
    setDrawnPath(path);
    const coeffs = computePathFourierCoefficients(path, numCircles * 2 + 1);
    setCoefficients(coeffs.slice(0, numCircles));
    setIsAnimating(true);
  }, [initialPath, numCircles]);

  // Handle drawing
  const startDrawing = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    setIsAnimating(false);
    setDrawnPath([]);
    traceRef.current = [];

    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const x = (e.clientX - rect.left - centerX) / scale;
      const y = (e.clientY - rect.top - centerY) / scale;
      setDrawnPath([{ x, y }]);
    }
  }, [centerX, centerY, scale]);

  const draw = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const x = (e.clientX - rect.left - centerX) / scale;
      const y = (e.clientY - rect.top - centerY) / scale;
      setDrawnPath((prev) => [...prev, { x, y }]);
    }
  }, [isDrawing, centerX, centerY, scale]);

  const endDrawing = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (drawnPath.length > 10) {
      // Compute Fourier coefficients
      const coeffs = computePathFourierCoefficients(drawnPath, numCircles * 2 + 1);
      setCoefficients(coeffs.slice(0, numCircles));
      traceRef.current = [];
      timeRef.current = 0;
      setIsAnimating(true);
    }
  }, [isDrawing, drawnPath, numCircles]);

  // Load preset
  const loadPreset = useCallback((presetName: keyof typeof SAMPLE_PATHS) => {
    const pathFunc = SAMPLE_PATHS[presetName];
    if (pathFunc) {
      const path = pathFunc(200);
      setDrawnPath(path);
      const coeffs = computePathFourierCoefficients(path, numCircles * 2 + 1);
      setCoefficients(coeffs.slice(0, numCircles));
      traceRef.current = [];
      timeRef.current = 0;
      setIsAnimating(true);
    }
  }, [numCircles]);

  // Animation loop
  useEffect(() => {
    if (!isAnimating || coefficients.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const animate = () => {
      // Clear canvas
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, width, height);

      // Draw grid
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

      // Draw original path faintly
      if (drawnPath.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(100, 100, 150, 0.3)';
        ctx.lineWidth = 2;
        const first = drawnPath[0];
        ctx.moveTo(centerX + first.x * scale, centerY + first.y * scale);
        for (let i = 1; i < drawnPath.length; i++) {
          const p = drawnPath[i];
          ctx.lineTo(centerX + p.x * scale, centerY + p.y * scale);
        }
        ctx.stroke();
      }

      // Get epicycle chain at current time
      const t = timeRef.current;
      const chain = getEpicycleChain(coefficients, t);

      // Draw circles
      if (showCircles) {
        for (let i = 0; i < chain.length - 1; i++) {
          const current = chain[i];
          const next = chain[i + 1];
          const radius = point2d.distance(current, next);

          const cx = centerX + current.x * scale;
          const cy = centerY + current.y * scale;

          // Draw circle
          ctx.beginPath();
          ctx.strokeStyle = `hsla(${260 + i * 10}, 70%, 60%, ${0.5 - i * 0.01})`;
          ctx.lineWidth = 1;
          ctx.arc(cx, cy, radius * scale, 0, 2 * Math.PI);
          ctx.stroke();

          // Draw radius line
          ctx.beginPath();
          ctx.strokeStyle = `hsla(${260 + i * 10}, 80%, 70%, ${0.8 - i * 0.02})`;
          ctx.lineWidth = 1.5;
          ctx.moveTo(cx, cy);
          ctx.lineTo(centerX + next.x * scale, centerY + next.y * scale);
          ctx.stroke();
        }
      }

      // Final point
      const finalPoint = chain[chain.length - 1];
      const finalX = centerX + finalPoint.x * scale;
      const finalY = centerY + finalPoint.y * scale;

      // Add to trace
      traceRef.current.push({ x: finalPoint.x, y: finalPoint.y });
      if (traceRef.current.length > 3000) {
        traceRef.current.shift();
      }

      // Draw trace
      if (showTrace && traceRef.current.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = '#ff6b9d';
        ctx.lineWidth = 2;
        const first = traceRef.current[0];
        ctx.moveTo(centerX + first.x * scale, centerY + first.y * scale);
        for (let i = 1; i < traceRef.current.length; i++) {
          const p = traceRef.current[i];
          ctx.lineTo(centerX + p.x * scale, centerY + p.y * scale);
        }
        ctx.stroke();
      }

      // Draw final point
      ctx.beginPath();
      ctx.fillStyle = '#ff6b9d';
      ctx.arc(finalX, finalY, 5, 0, 2 * Math.PI);
      ctx.fill();

      // Glow effect
      ctx.beginPath();
      const gradient = ctx.createRadialGradient(finalX, finalY, 0, finalX, finalY, 15);
      gradient.addColorStop(0, 'rgba(255, 107, 157, 0.5)');
      gradient.addColorStop(1, 'rgba(255, 107, 157, 0)');
      ctx.fillStyle = gradient;
      ctx.arc(finalX, finalY, 15, 0, 2 * Math.PI);
      ctx.fill();

      // Update time
      timeRef.current += 0.002 * speed;
      if (timeRef.current >= 1) {
        timeRef.current = 0;
        traceRef.current = [];
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [isAnimating, coefficients, drawnPath, showCircles, showTrace, speed, centerX, centerY, scale, width, height]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={endDrawing}
        onMouseLeave={endDrawing}
        className="w-full cursor-crosshair"
        style={{ maxWidth: width }}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Presets */}
        <div>
          <div className="text-sm font-medium text-foreground/80 mb-2">
            Preset Shapes (or draw your own!)
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.keys(SAMPLE_PATHS).map((name) => (
              <ActionButton
                onClick={() => loadPreset(name as keyof typeof SAMPLE_PATHS)}
                size="default"
                key={name}
              >
                {name}
              </ActionButton>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Circles: {numCircles}
            </label>
            <RangeInput
              min={5}
              max={150}
              value={numCircles}
              onChange={(e) => {
                setNumCircles(Number(e.target.value));
                if (drawnPath.length > 0) {
                  const coeffs = computePathFourierCoefficients(drawnPath, Number(e.target.value) * 2 + 1);
                  setCoefficients(coeffs.slice(0, Number(e.target.value)));
                }
              }}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Speed: {speed.toFixed(1)}x
            </label>
            <RangeInput
              min={0.1}
              max={3}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showCircles}
                onChange={(e) => setShowCircles(e.target.checked)}
                className="rounded"
              />
              Circles
            </label>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showTrace}
                onChange={(e) => setShowTrace(e.target.checked)}
                className="rounded"
              />
              Trace
            </label>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          <strong>Draw on the canvas</strong> to create your own shape, or choose a preset.
          Watch as rotating circles (<strong>epicycles</strong>) recreate your drawing through
          the magic of Fourier series!
        </p>
      </div>
    </div>
  );
}
