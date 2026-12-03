'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Triangle {
  vertices: [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
  orientation: 'direct' | 'indirect';
  generation: number;
  reflectedEdge: number; // which edge was reflected across to create this
}

/**
 * Reflection Groups & Fundamental Domains
 * Shows how repeated reflections in the edges of a triangle tile a region.
 */
export function ReflectionGroupDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [triangles, setTriangles] = useState<Triangle[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [maxGeneration, setMaxGeneration] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animFrameRef = useRef<number>(0);

  const WIDTH = 700;
  const HEIGHT = 400;

  // Initial equilateral-ish triangle (fundamental domain) near center
  const initTriangle = useCallback((): Triangle => {
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;
    const size = 70;
    return {
      vertices: [
        { x: cx, y: cy - size },
        { x: cx - size * Math.cos(Math.PI / 6), y: cy + size * Math.sin(Math.PI / 6) },
        { x: cx + size * Math.cos(Math.PI / 6), y: cy + size * Math.sin(Math.PI / 6) },
      ],
      orientation: 'direct',
      generation: 0,
      reflectedEdge: -1,
    };
  }, []);

  // Reflect a point across a line defined by two points
  const reflectPoint = useCallback(
    (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1e-10) return { x: p.x, y: p.y };
      const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
      const projX = a.x + t * dx;
      const projY = a.y + t * dy;
      return {
        x: 2 * projX - p.x,
        y: 2 * projY - p.y,
      };
    },
    []
  );

  // Reflect a triangle across one of its edges
  const reflectTriangle = useCallback(
    (tri: Triangle, edgeIndex: number, gen: number): Triangle | null => {
      const i0 = edgeIndex;
      const i1 = (edgeIndex + 1) % 3;
      const i2 = (edgeIndex + 2) % 3; // vertex opposite to the edge

      const a = tri.vertices[i0];
      const b = tri.vertices[i1];
      const reflected = reflectPoint(tri.vertices[i2], a, b);

      // Check bounds
      if (reflected.x < -50 || reflected.x > WIDTH + 50 || reflected.y < -50 || reflected.y > HEIGHT + 50) {
        return null;
      }

      const newVertices: [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }] = [
        { x: a.x, y: a.y },
        { x: b.x, y: b.y },
        { x: reflected.x, y: reflected.y },
      ];

      return {
        vertices: newVertices,
        orientation: tri.orientation === 'direct' ? 'indirect' : 'direct',
        generation: gen,
        reflectedEdge: edgeIndex,
      };
    },
    [reflectPoint]
  );

  // Check if a triangle overlaps significantly with any existing one
  const overlaps = useCallback((tri: Triangle, existing: Triangle[]): boolean => {
    const cx = (tri.vertices[0].x + tri.vertices[1].x + tri.vertices[2].x) / 3;
    const cy = (tri.vertices[0].y + tri.vertices[1].y + tri.vertices[2].y) / 3;

    for (const e of existing) {
      const ecx = (e.vertices[0].x + e.vertices[1].x + e.vertices[2].x) / 3;
      const ecy = (e.vertices[0].y + e.vertices[1].y + e.vertices[2].y) / 3;
      const dist = Math.sqrt((cx - ecx) ** 2 + (cy - ecy) ** 2);
      if (dist < 5) return true;
    }
    return false;
  }, []);

  // Generate next generation of reflections
  const addNextGeneration = useCallback(() => {
    setTriangles((prev) => {
      const currentGen = prev.length === 0 ? -1 : Math.max(...prev.map((t) => t.generation));
      if (prev.length === 0) {
        return [initTriangle()];
      }

      const frontier = prev.filter((t) => t.generation === currentGen);
      const newTriangles: Triangle[] = [];
      const nextGen = currentGen + 1;

      for (const tri of frontier) {
        for (let edge = 0; edge < 3; edge++) {
          const reflected = reflectTriangle(tri, edge, nextGen);
          if (reflected && !overlaps(reflected, [...prev, ...newTriangles])) {
            newTriangles.push(reflected);
          }
        }
      }

      if (newTriangles.length === 0) {
        return prev; // No new triangles possible
      }

      setMaxGeneration(nextGen);
      return [...prev, ...newTriangles];
    });
  }, [initTriangle, reflectTriangle, overlaps]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw all triangles
    for (const tri of triangles) {
      const alpha = Math.max(0.3, 1 - tri.generation * 0.08);
      const [v0, v1, v2] = tri.vertices;

      // Fill based on orientation
      if (tri.orientation === 'direct') {
        ctx.fillStyle = `rgba(0, 229, 255, ${alpha * 0.25})`;
      } else {
        ctx.fillStyle = `rgba(255, 107, 107, ${alpha * 0.25})`;
      }

      ctx.beginPath();
      ctx.moveTo(v0.x, v0.y);
      ctx.lineTo(v1.x, v1.y);
      ctx.lineTo(v2.x, v2.y);
      ctx.closePath();
      ctx.fill();

      // Stroke
      ctx.strokeStyle = tri.orientation === 'direct'
        ? `rgba(0, 229, 255, ${alpha * 0.6})`
        : `rgba(255, 107, 107, ${alpha * 0.6})`;
      ctx.lineWidth = tri.generation === 0 ? 2.5 : 1.2;
      ctx.stroke();
    }

    // Mark the fundamental domain
    if (triangles.length > 0) {
      const fund = triangles[0];
      const [v0, v1, v2] = fund.vertices;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(v0.x, v0.y);
      ctx.lineTo(v1.x, v1.y);
      ctx.lineTo(v2.x, v2.y);
      ctx.closePath();
      ctx.stroke();

      // Label
      const fcx = (v0.x + v1.x + v2.x) / 3;
      const fcy = (v0.y + v1.y + v2.y) / 3;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('F', fcx, fcy);
    }

    // Info overlay
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '12px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText(`Copies: ${triangles.length}`, 15, 25);
    ctx.fillText(`Generations: ${maxGeneration}`, 15, 42);

    // Legend
    ctx.fillStyle = 'rgba(0, 229, 255, 0.7)';
    ctx.fillRect(15, 55, 12, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '11px system-ui';
    ctx.fillText('Direct (even reflections)', 32, 65);

    ctx.fillStyle = 'rgba(255, 107, 107, 0.7)';
    ctx.fillRect(15, 72, 12, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('Indirect (odd reflections)', 32, 82);

    ctx.restore();
  }, [triangles, maxGeneration]);

  // DPR scaling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  // Initialize with fundamental domain
  useEffect(() => {
    setTriangles([initTriangle()]);
    setMaxGeneration(0);
  }, [initTriangle]);

  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(() => draw());
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [draw]);

  // Auto-play
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        addNextGeneration();
      }, 500);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, addNextGeneration]);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setTriangles([initTriangle()]);
    setMaxGeneration(0);
  }, [initTriangle]);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Reflection Groups &amp; Fundamental Domains
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Start from a single triangle (the fundamental domain F) and reflect across its edges
          to tile the plane. Each color indicates orientation: cyan for even numbers of reflections,
          red for odd.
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
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary size="default" onClick={addNextGeneration}>
            Step
          </ActionButton>
          <ActionButton
            primary
            tone={isPlaying ? 'amber' : undefined}
            size="default"
            onClick={() => setIsPlaying((p) => !p)}
          >
            {isPlaying ? 'Pause' : 'Auto-play'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
          <span className="text-sm text-muted-foreground ml-2">
            {triangles.length} {triangles.length === 1 ? 'copy' : 'copies'} | Generation {maxGeneration}
          </span>
        </div>
      </div>
    </div>
  );
}
