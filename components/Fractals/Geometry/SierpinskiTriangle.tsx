'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

export function SierpinskiTriangle() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [depth, setDepth] = useState(6);
  const [method, setMethod] = useState<'recursive' | 'chaos'>('recursive');
  const [isAnimating, setIsAnimating] = useState(false);
  const [chaosPoints, setChaosPoints] = useState(0);
  const animationRef = useRef<number>(0);
  const chaosStateRef = useRef({ x: 0.5, y: 0.5, count: 0 });

  const size = 600;
  const padding = 20;

  const drawRecursive = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, size, size);

    const triangleSize = size - 2 * padding;
    const h = (triangleSize * Math.sqrt(3)) / 2;

    const drawTriangle = (
      x: number,
      y: number,
      size: number,
      currentDepth: number
    ) => {
      if (currentDepth === 0) {
        const h = (size * Math.sqrt(3)) / 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + size, y);
        ctx.lineTo(x + size / 2, y - h);
        ctx.closePath();

        // Color based on position
        const hue = 160 + (x / size) * 40;
        ctx.fillStyle = `hsl(${hue}, 70%, 50%)`;
        ctx.fill();
        return;
      }

      const newSize = size / 2;
      const h = (newSize * Math.sqrt(3)) / 2;

      // Bottom left
      drawTriangle(x, y, newSize, currentDepth - 1);
      // Bottom right
      drawTriangle(x + newSize, y, newSize, currentDepth - 1);
      // Top
      drawTriangle(x + newSize / 2, y - h, newSize, currentDepth - 1);
    };

    const startX = padding;
    const startY = padding + h;
    drawTriangle(startX, startY, triangleSize, depth);

    // Label
    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Depth: ${depth} (${Math.pow(3, depth)} triangles)`, 10, size - 10);
  }, [depth]);

  const drawChaos = useCallback((ctx: CanvasRenderingContext2D) => {
    // Don't clear - accumulate points
    if (chaosStateRef.current.count === 0) {
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, size, size);
    }

    const triangleSize = size - 2 * padding;
    const h = (triangleSize * Math.sqrt(3)) / 2;

    // Triangle vertices
    const vertices = [
      { x: padding + triangleSize / 2, y: padding },
      { x: padding, y: padding + h },
      { x: padding + triangleSize, y: padding + h },
    ];

    // Draw new points
    const pointsPerFrame = 500;
    for (let i = 0; i < pointsPerFrame; i++) {
      // Pick random vertex
      const vertex = vertices[Math.floor(Math.random() * 3)];

      // Move halfway to vertex
      chaosStateRef.current.x = (chaosStateRef.current.x + vertex.x) / 2;
      chaosStateRef.current.y = (chaosStateRef.current.y + vertex.y) / 2;

      // Draw point
      if (chaosStateRef.current.count > 10) {
        const hue = 160 + (chaosStateRef.current.x / size) * 40;
        ctx.fillStyle = `hsla(${hue}, 70%, 50%, 0.8)`;
        ctx.fillRect(chaosStateRef.current.x, chaosStateRef.current.y, 1, 1);
      }

      chaosStateRef.current.count++;
    }

    setChaosPoints(chaosStateRef.current.count);
  }, []);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    if (method === 'recursive') {
      drawRecursive(ctx);
    } else {
      drawChaos(ctx);
    }
  }, [method, drawRecursive, drawChaos]);

  useEffect(() => {
    if (method === 'recursive') {
      render();
    }
  }, [render, method]);

  useEffect(() => {
    if (method !== 'chaos' || !isAnimating) return;

    const animate = () => {
      render();
      if (chaosStateRef.current.count < 100000) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setIsAnimating(false);
      }
    };

    animate();

    return () => cancelAnimationFrame(animationRef.current);
  }, [isAnimating, method, render]);

  const resetChaos = () => {
    chaosStateRef.current = { x: Math.random() * size, y: Math.random() * size, count: 0 };
    setChaosPoints(0);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, size, size);
    }
    setIsAnimating(true);
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="w-full"
        style={{ maxWidth: size }}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Method selector */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Construction Method
          </label>
          <div className="flex gap-2">
            <ToggleButton
              pressed={method === 'recursive'}
              onPressedChange={() => {
                setMethod('recursive');
                setIsAnimating(false);
              }}
              tone="emerald"
              size="default"
            >
              Recursive
            </ToggleButton>
            <ToggleButton
              pressed={method === 'chaos'}
              onPressedChange={() => {
                setMethod('chaos');
                resetChaos();
              }}
              tone="emerald"
              size="default"
            >
              Chaos Game
            </ToggleButton>
          </div>
        </div>

        {/* Controls */}
        {method === 'recursive' ? (
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Recursion Depth: {depth}
            </label>
            <RangeInput
              min={0}
              max={8}
              value={depth}
              onChange={(e) => setDepth(Number(e.target.value))}
              className="w-full"
            />
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <ActionButton primary tone="emerald" size="default" onClick={resetChaos}>
              Restart
            </ActionButton>
            <span className="text-sm font-mono text-muted-foreground">
              Points: {chaosPoints.toLocaleString()}
            </span>
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          {method === 'recursive'
            ? 'Each triangle is divided into 3 smaller triangles. The fractal dimension is log(3)/log(2) ≈ 1.585.'
            : 'The Chaos Game: start anywhere, pick a random vertex, move halfway there, repeat. The Sierpinski triangle emerges!'}
        </p>
      </div>
    </div>
  );
}
