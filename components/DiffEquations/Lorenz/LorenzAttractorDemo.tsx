'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

interface Point3D {
  x: number;
  y: number;
  z: number;
}

export function LorenzAttractorDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const pointsRef = useRef<Point3D[]>([]);
  const currentRef = useRef<Point3D>({ x: 0.1, y: 0, z: 0 });
  const angleXRef = useRef(-0.4);
  const angleYRef = useRef(0.8);
  const draggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const timeRef = useRef(0);

  const [sigma, setSigma] = useState(10);
  const [rho, setRho] = useState(28);
  const [beta, setBeta] = useState(8 / 3);
  const [playing, setPlaying] = useState(true);
  const [trailLength, setTrailLength] = useState(4000);

  const W = 700;
  const H = 600;

  const project = useCallback(
    (p: Point3D, ax: number, ay: number): [number, number] => {
      const cosY = Math.cos(ay);
      const sinY = Math.sin(ay);
      const cosX = Math.cos(ax);
      const sinX = Math.sin(ax);

      // Rotate around Y axis
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      const y1 = p.y;

      // Rotate around X axis
      const y2 = y1 * cosX - z1 * sinX;

      // Simple perspective-ish projection
      const scale = 8;
      const cx = W / 2 + x1 * scale;
      const cy = H / 2 - y2 * scale;
      return [cx, cy];
    },
    [],
  );

  const reset = useCallback(() => {
    currentRef.current = { x: 0.1, y: 0, z: 0 };
    pointsRef.current = [];
    timeRef.current = 0;
  }, []);

  useEffect(() => {
    reset();
  }, [sigma, rho, beta, reset]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);
    }

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Integrate several steps per frame
    if (playing) {
      const dt = 0.005;
      const stepsPerFrame = 8;
      for (let s = 0; s < stepsPerFrame; s++) {
        const { x, y, z } = currentRef.current;
        const dx = sigma * (y - x);
        const dy = x * (rho - z) - y;
        const dz = x * y - beta * z;
        currentRef.current = {
          x: x + dx * dt,
          y: y + dy * dt,
          z: z + dz * dt,
        };
        pointsRef.current.push({ ...currentRef.current });
        if (pointsRef.current.length > trailLength) {
          pointsRef.current.shift();
        }
      }
    }

    // Auto-rotate when not dragging
    if (!draggingRef.current && playing) {
      timeRef.current += 0.003;
      angleYRef.current = 0.8 + timeRef.current * 0.3;
    }

    const ax = angleXRef.current;
    const ay = angleYRef.current;
    const pts = pointsRef.current;
    const len = pts.length;

    if (len < 2) return;

    // Draw trajectory with color gradient based on z-value
    // z typically ranges from ~0 to ~50 in Lorenz system
    for (let i = 1; i < len; i++) {
      const alpha = (i / len); // fade: older segments dimmer
      const z = pts[i].z;
      const zNorm = Math.min(1, Math.max(0, z / 50));

      // Blue for low z, through cyan/green, to orange/red for high z
      let r: number, g: number, b: number;
      if (zNorm < 0.33) {
        const t = zNorm / 0.33;
        r = Math.floor(30 + t * 0);
        g = Math.floor(100 + t * 155);
        b = Math.floor(255 - t * 55);
      } else if (zNorm < 0.66) {
        const t = (zNorm - 0.33) / 0.33;
        r = Math.floor(30 + t * 195);
        g = Math.floor(255 - t * 55);
        b = Math.floor(200 - t * 150);
      } else {
        const t = (zNorm - 0.66) / 0.34;
        r = Math.floor(225 + t * 30);
        g = Math.floor(200 - t * 130);
        b = Math.floor(50 - t * 30);
      }

      const fadeAlpha = 0.1 + alpha * 0.9;
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${fadeAlpha})`;
      ctx.lineWidth = 0.8 + alpha * 1.5;
      ctx.beginPath();
      const [x1, y1] = project(pts[i - 1], ax, ay);
      const [x2, y2] = project(pts[i], ax, ay);
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Draw bright head
    if (len > 0) {
      const head = pts[len - 1];
      const [hx, hy] = project(head, ax, ay);
      const grad = ctx.createRadialGradient(hx, hy, 0, hx, hy, 12);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      grad.addColorStop(0.3, 'rgba(56, 189, 248, 0.6)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hx, hy, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Lorenz Attractor', W / 2, 20);

    // Parameter display
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `\u03C3=${sigma.toFixed(1)}  \u03C1=${rho.toFixed(1)}  \u03B2=${beta.toFixed(2)}`,
      12,
      H - 10,
    );

    ctx.textAlign = 'right';
    ctx.fillText('Drag to rotate', W - 12, 20);
  }, [sigma, rho, beta, playing, trailLength, project]);

  useEffect(() => {
    let running = true;
    const animate = () => {
      if (!running) return;
      draw();
      animRef.current = requestAnimationFrame(animate);
    };
    animate();
    return () => {
      running = false;
      cancelAnimationFrame(animRef.current);
    };
  }, [draw]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    draggingRef.current = true;
    const rect = canvasRef.current!.getBoundingClientRect();
    lastMouseRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const dx = mx - lastMouseRef.current.x;
    const dy = my - lastMouseRef.current.y;
    angleYRef.current += dx * 0.005;
    angleXRef.current += dy * 0.005;
    angleXRef.current = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, angleXRef.current));
    lastMouseRef.current = { x: mx, y: my };
  }, []);

  useTouchAsMouse(canvasRef, { sideways: true });

  const handleMouseUp = useCallback(() => {
    draggingRef.current = false;
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              &sigma; (sigma): {sigma.toFixed(1)}
            </label>
            <RangeInput
              min={0}
              max={30}
              step={0.5}
              value={sigma}
              onChange={(e) => setSigma(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              &rho; (rho): {rho.toFixed(1)}
            </label>
            <RangeInput
              min={0}
              max={50}
              step={0.5}
              value={rho}
              onChange={(e) => setRho(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              &beta; (beta): {beta.toFixed(2)}
            </label>
            <RangeInput
              min={0.1}
              max={10}
              step={0.1}
              value={beta}
              onChange={(e) => setBeta(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Trail length: {trailLength}
            </label>
            <RangeInput
              min={500}
              max={10000}
              step={500}
              value={trailLength}
              onChange={(e) => setTrailLength(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ActionButton primary tone="blue" size="default" onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          The Lorenz system: dx/dt = &sigma;(y - x), dy/dt = x(&rho; - z) - y, dz/dt = xy - &beta;z.
          Drag the canvas to rotate the 3D view. Color encodes the z-coordinate: blue (low) to red (high).
        </p>
      </div>
    </div>
  );
}
