'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 500;
const TILE_SIZE = 70;

/**
 * Metamorphosis
 * Animated morph between regular square tiles and Escher-like shapes.
 * Uses sine/cosine edge deformations that change with a morph parameter.
 */
export function TileMorphDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [morph, setMorph] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const getEdgeDeformation = useCallback((t: number, morphVal: number): { dx: number; dy: number } => {
    // As morphVal increases, we blend between different shape profiles
    // Phase 1 (0-0.5): square -> fish-like (sine bumps)
    // Phase 2 (0.5-1): fish-like -> bird-like (complex sine/cosine)

    const amplitude = TILE_SIZE * 0.25 * morphVal;

    if (morphVal <= 0.5) {
      const m = morphVal * 2; // normalize to 0-1
      // Fish-like: single sine bump that grows
      const bump = Math.sin(t * Math.PI) * amplitude;
      const tailKick = Math.sin(t * Math.PI * 3) * amplitude * 0.3 * m;
      return { dx: 0, dy: bump + tailKick };
    } else {
      const m = (morphVal - 0.5) * 2; // normalize to 0-1
      // Bird-like: more complex deformation with wing-like bumps
      const wing = Math.sin(t * Math.PI) * amplitude;
      const feather = Math.sin(t * Math.PI * 2) * amplitude * 0.4 * m;
      const beak = Math.pow(Math.sin(t * Math.PI * 0.5), 3) * amplitude * 0.6 * m;
      return { dx: feather * 0.3, dy: wing + beak };
    }
  }, []);

  const getVerticalEdgeDeformation = useCallback((t: number, morphVal: number): { dx: number; dy: number } => {
    const amplitude = TILE_SIZE * 0.2 * morphVal;

    if (morphVal <= 0.5) {
      const m = morphVal * 2;
      const curve = Math.sin(t * Math.PI * 2) * amplitude * m;
      return { dx: curve, dy: 0 };
    } else {
      const m = (morphVal - 0.5) * 2;
      const curve = Math.sin(t * Math.PI * 2) * amplitude;
      const extra = Math.cos(t * Math.PI * 3) * amplitude * 0.3 * m;
      return { dx: curve + extra, dy: 0 };
    }
  }, []);

  const draw = useCallback((morphVal: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const cols = Math.ceil(WIDTH / TILE_SIZE) + 2;
    const rows = Math.ceil(HEIGHT / TILE_SIZE) + 2;
    const offsetX = -TILE_SIZE;
    const offsetY = -TILE_SIZE;
    const steps = 16;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const tileX = offsetX + col * TILE_SIZE;
        const tileY = offsetY + row * TILE_SIZE;

        // Color based on position - gradient across the canvas
        const hue = 170 + (col / cols) * 40 + (row / rows) * 20;
        const lightness = 35 + ((row + col) % 2) * 15;
        const saturation = 60 + morphVal * 30;

        ctx.beginPath();

        // Top edge
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const d = getEdgeDeformation(t, morphVal);
          const px = tileX + TILE_SIZE * t + d.dx;
          const py = tileY + d.dy;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }

        // Right edge
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const d = getVerticalEdgeDeformation(t, morphVal);
          const px = tileX + TILE_SIZE + d.dx;
          const py = tileY + TILE_SIZE * t + d.dy;
          ctx.lineTo(px, py);
        }

        // Bottom edge (reversed, same deformation as top)
        for (let s = steps - 1; s >= 0; s--) {
          const t = s / steps;
          const d = getEdgeDeformation(t, morphVal);
          const px = tileX + TILE_SIZE * t + d.dx;
          const py = tileY + TILE_SIZE + d.dy;
          ctx.lineTo(px, py);
        }

        // Left edge (reversed, same deformation as right)
        for (let s = steps - 1; s > 0; s--) {
          const t = s / steps;
          const d = getVerticalEdgeDeformation(t, morphVal);
          const px = tileX + d.dx;
          const py = tileY + TILE_SIZE * t + d.dy;
          ctx.lineTo(px, py);
        }

        ctx.closePath();

        ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
        ctx.fill();
        ctx.strokeStyle = `hsla(${hue + 30}, 80%, 70%, 0.6)`;
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // At high morph, add a small "eye" detail to suggest a creature
        if (morphVal > 0.3) {
          const eyeAlpha = Math.min(1, (morphVal - 0.3) * 2);
          const eyeX = tileX + TILE_SIZE * 0.3;
          const eyeY = tileY + TILE_SIZE * 0.35;
          ctx.beginPath();
          ctx.arc(eyeX, eyeY, 2 * morphVal, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${eyeAlpha * 0.7})`;
          ctx.fill();
        }
      }
    }

    // Morph stage label
    ctx.font = 'bold 13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.textAlign = 'left';
    let label = 'Regular squares';
    if (morphVal > 0.05 && morphVal <= 0.45) label = 'Morphing to fish...';
    else if (morphVal > 0.45 && morphVal <= 0.55) label = 'Fish tessellation';
    else if (morphVal > 0.55 && morphVal <= 0.9) label = 'Morphing to birds...';
    else if (morphVal > 0.9) label = 'Bird tessellation';
    ctx.fillText(label, 12, HEIGHT - 12);

    ctx.restore();
  }, [getEdgeDeformation, getVerticalEdgeDeformation]);

  // DPR setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  // Draw on morph change
  useEffect(() => {
    draw(morph);
  }, [draw, morph]);

  // Auto-play animation
  useEffect(() => {
    if (!autoPlay) {
      cancelAnimationFrame(animRef.current);
      return;
    }

    const animate = () => {
      timeRef.current += 0.004;
      const val = (Math.sin(timeRef.current * Math.PI) + 1) / 2; // oscillate 0-1
      setMorph(val);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [autoPlay]);

  const handleSliderChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setAutoPlay(false);
    setMorph(Number(e.target.value));
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Metamorphosis
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Watch a regular square tiling smoothly morph into Escher-like creature tessellations.
          The key insight: opposite edges always deform identically, preserving the tessellation.
        </p>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            className="rounded-lg border border-gray-700"
            style={{ width: WIDTH, height: HEIGHT, maxWidth: '100%' }}
          />
        </div>
      </div>

      <div className="border-t border-border bg-muted/50 p-4 rounded-b-lg">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Morph:
            </label>
            <RangeInput
              min={0}
              max={1}
              step={0.01}
              value={morph}
              onChange={handleSliderChange}
              className="w-40"
            />
            <span className="text-sm font-mono text-muted-foreground w-10 text-right">
              {(morph * 100).toFixed(0)}%
            </span>
          </div>

          <ActionButton primary size="default" onClick={() => setAutoPlay(prev => !prev)}>
            {autoPlay ? 'Pause' : 'Auto-play'}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
