'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 500;

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

const COMPONENT_COLORS = [
  '#22d3ee', // cyan-400
  '#f472b6', // pink-400
  '#a78bfa', // violet-400
  '#34d399', // emerald-400
  '#fbbf24', // amber-400
  '#fb923c', // orange-400
  '#818cf8', // indigo-400
  '#f87171', // red-400
  '#2dd4bf', // teal-400
  '#c084fc', // purple-400
  '#a3e635', // lime-400
  '#38bdf8', // sky-400
];

/**
 * Star Polygons {n/k}
 * Interactive explorer for star polygon notation. Users adjust n (vertices)
 * and k (step) to see different star polygons and their component structure.
 */
export function StarPolygonDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const angleRef = useRef(0);

  const [n, setN] = useState(8);
  const [k, setK] = useState(3);
  const [rotating, setRotating] = useState(true);

  const maxK = Math.floor(n / 2);

  // Clamp k when n changes
  useEffect(() => {
    if (k > Math.floor(n / 2)) {
      setK(Math.floor(n / 2));
    }
    if (k < 1) {
      setK(1);
    }
  }, [n, k]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Title
    ctx.font = 'bold 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#e0f7fa';
    ctx.textAlign = 'center';
    ctx.fillText('Star Polygons {n/k}', WIDTH / 2, 30);

    const cx = WIDTH / 2;
    const cy = HEIGHT / 2 + 10;
    const radius = 170;
    const angle = angleRef.current;

    const d = gcd(n, k);
    const components = d;
    const isSinglePath = d === 1;

    // Compute vertex positions
    const vertices: { x: number; y: number }[] = [];
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n - Math.PI / 2 + angle;
      vertices.push({
        x: cx + radius * Math.cos(a),
        y: cy + radius * Math.sin(a),
      });
    }

    // Draw circumscribed circle
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw star polygon edges, grouped by component
    for (let c = 0; c < components; c++) {
      const color = components === 1 ? '#22d3ee' : COMPONENT_COLORS[c % COMPONENT_COLORS.length];

      // Glow pass
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 6;
      ctx.beginPath();
      let idx = c;
      ctx.moveTo(vertices[idx].x, vertices[idx].y);
      const stepsPerComponent = n / components;
      for (let s = 0; s < stepsPerComponent; s++) {
        idx = (idx + k) % n;
        ctx.lineTo(vertices[idx].x, vertices[idx].y);
      }
      ctx.stroke();

      // Main pass
      ctx.globalAlpha = 1.0;
      ctx.lineWidth = 2;
      ctx.beginPath();
      idx = c;
      ctx.moveTo(vertices[idx].x, vertices[idx].y);
      for (let s = 0; s < stepsPerComponent; s++) {
        idx = (idx + k) % n;
        ctx.lineTo(vertices[idx].x, vertices[idx].y);
      }
      ctx.stroke();
    }

    // Draw vertices
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.arc(vertices[i].x, vertices[i].y, 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(vertices[i].x, vertices[i].y, 4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34,211,238,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Info display
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillStyle = '#22d3ee';
    ctx.fillText(`{${n}/${k}}`, 20, 70);

    ctx.font = '13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(`GCD(${n}, ${k}) = ${d}`, 20, 92);

    if (isSinglePath) {
      ctx.fillStyle = '#22d3ee';
      ctx.fillText('Single continuous path', 20, 112);
    } else {
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`${components} disconnected ${n / components}-gons`, 20, 112);
    }

    // Notation explanation
    ctx.textAlign = 'right';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText(`${n} vertices, connect every ${k}${k === 1 ? 'st' : k === 2 ? 'nd' : k === 3 ? 'rd' : 'th'}`, WIDTH - 20, 70);

    ctx.restore();
  }, [n, k]);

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

  // Animation loop
  useEffect(() => {
    let running = true;

    const animate = () => {
      if (!running) return;
      if (rotating) {
        angleRef.current += 0.003;
      }
      draw();
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    return () => {
      running = false;
      cancelAnimationFrame(animRef.current);
    };
  }, [draw, rotating]);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Star Polygons &#123;n/k&#125;
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          A star polygon &#123;n/k&#125; is formed by placing n points on a circle and connecting every k-th point.
          When GCD(n, k) &gt; 1 the figure splits into multiple separate polygons.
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
              n (vertices):
            </label>
            <RangeInput
              min={5}
              max={24}
              value={n}
              onChange={(e) => setN(Number(e.target.value))}
              className="w-32"
            />
            <span className="text-sm font-mono text-muted-foreground w-6 text-center">
              {n}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              k (step):
            </label>
            <RangeInput
              min={1}
              max={maxK}
              value={Math.min(k, maxK)}
              onChange={(e) => setK(Number(e.target.value))}
              className="w-32"
            />
            <span className="text-sm font-mono text-muted-foreground w-6 text-center">
              {Math.min(k, maxK)}
            </span>
          </div>

          <ActionButton primary size="default" onClick={() => setRotating(!rotating)}>
            {rotating ? 'Pause Rotation' : 'Rotate'}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
