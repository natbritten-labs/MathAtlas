'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

type SurfaceType = 'sphere' | 'torus';

interface Loop {
  points: { x: number; y: number }[];
  progress: number; // 0 = full size, 1 = fully contracted
  color: string;
  canContract: boolean;
  contracting: boolean;
  stuck: boolean;
}

const LOOP_COLORS = ['#f97316', '#fb923c', '#fbbf24', '#f59e0b', '#d97706'];

export function SimplyConnectedDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const canvasSizeRef = useRef({ width: 600, height: 400 });

  const [surface, setSurface] = useState<SurfaceType>('sphere');
  const [loops, setLoops] = useState<Loop[]>([]);
  const loopsRef = useRef<Loop[]>([]);

  loopsRef.current = loops;

  // Handle resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.min(Math.floor(rect.width), 700);
        canvasSizeRef.current = { width: w, height: 400 };
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = w;
          canvas.height = 400;
        }
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Reset loops when surface changes
  useEffect(() => {
    setLoops([]);
  }, [surface]);

  const addLoop = useCallback(() => {
    const { width, height } = canvasSizeRef.current;
    const cx = width / 2;
    const cy = height / 2;
    const colorIdx = loopsRef.current.length % LOOP_COLORS.length;

    if (surface === 'sphere') {
      // Loop on sphere — can always contract
      const numPts = 48;
      const radius = 40 + Math.random() * 40;
      const offsetX = (Math.random() - 0.5) * 60;
      const offsetY = (Math.random() - 0.5) * 40;
      const points: { x: number; y: number }[] = [];
      for (let i = 0; i < numPts; i++) {
        const angle = (i / numPts) * Math.PI * 2;
        const wobble = 1 + 0.15 * Math.sin(angle * 3 + Math.random() * 2);
        points.push({
          x: cx + offsetX + Math.cos(angle) * radius * wobble,
          y: cy + offsetY + Math.sin(angle) * radius * wobble,
        });
      }
      setLoops((prev) => [
        ...prev,
        { points, progress: 0, color: LOOP_COLORS[colorIdx], canContract: true, contracting: false, stuck: false },
      ]);
    } else {
      // Torus — randomly create contractible or non-contractible loop
      const isContractible = Math.random() > 0.5;
      const numPts = 48;
      const points: { x: number; y: number }[] = [];

      if (isContractible) {
        // Small loop on the surface of the torus (doesn't go around the hole)
        const angle0 = Math.random() * Math.PI * 2;
        const torusR = 90;
        const loopCx = cx + Math.cos(angle0) * torusR;
        const loopCy = cy + Math.sin(angle0) * 15 - 10;
        const loopRadius = 15 + Math.random() * 15;
        for (let i = 0; i < numPts; i++) {
          const a = (i / numPts) * Math.PI * 2;
          points.push({
            x: loopCx + Math.cos(a) * loopRadius,
            y: loopCy + Math.sin(a) * loopRadius * 0.7,
          });
        }
        setLoops((prev) => [
          ...prev,
          { points, progress: 0, color: '#22c55e', canContract: true, contracting: false, stuck: false },
        ]);
      } else {
        // Non-contractible loop — goes around the hole of the torus
        const torusR = 90;
        for (let i = 0; i < numPts; i++) {
          const a = (i / numPts) * Math.PI * 2;
          const wobble = 1 + 0.08 * Math.sin(a * 5);
          points.push({
            x: cx + Math.cos(a) * torusR * wobble,
            y: cy + Math.sin(a) * 30 * wobble - 10,
          });
        }
        setLoops((prev) => [
          ...prev,
          { points, progress: 0, color: '#ef4444', canContract: false, contracting: false, stuck: false },
        ]);
      }
    }
  }, [surface]);

  const contractAll = useCallback(() => {
    setLoops((prev) =>
      prev.map((l) => ({
        ...l,
        contracting: true,
        stuck: !l.canContract,
      }))
    );
  }, []);

  const clearLoops = useCallback(() => {
    setLoops([]);
  }, []);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const draw = () => {
      const { width, height } = canvasSizeRef.current;
      const cx = width / 2;
      const cy = height / 2;

      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, width, height);

      if (surface === 'sphere') {
        drawSphere(ctx, cx, cy, width, height);
      } else {
        drawTorus(ctx, cx, cy, width, height);
      }

      // Update and draw loops
      const currentLoops = loopsRef.current;
      let needsUpdate = false;

      for (const loop of currentLoops) {
        if (loop.contracting && loop.canContract && loop.progress < 1) {
          loop.progress = Math.min(1, loop.progress + 0.008);
          needsUpdate = true;
        }

        // Draw loop
        const pts = loop.points;
        if (pts.length < 2) continue;

        const scale = loop.canContract ? 1 - loop.progress * 0.95 : 1;
        const centerX = pts.reduce((s, p) => s + p.x, 0) / pts.length;
        const centerY = pts.reduce((s, p) => s + p.y, 0) / pts.length;

        ctx.beginPath();
        ctx.strokeStyle = loop.color;
        ctx.lineWidth = 3;
        ctx.shadowColor = loop.color;
        ctx.shadowBlur = loop.contracting ? 8 : 4;

        // If stuck, add a shake effect
        const shakeX = loop.stuck && loop.contracting ? Math.sin(Date.now() * 0.02) * 3 : 0;
        const shakeY = loop.stuck && loop.contracting ? Math.cos(Date.now() * 0.025) * 3 : 0;

        for (let i = 0; i <= pts.length; i++) {
          const p = pts[i % pts.length];
          const x = centerX + (p.x - centerX) * scale + shakeX;
          const y = centerY + (p.y - centerY) * scale + shakeY;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Trail effect for contracting loops
        if (loop.contracting && loop.canContract && loop.progress > 0 && loop.progress < 1) {
          for (let trail = 1; trail <= 3; trail++) {
            const trailScale = 1 - (loop.progress - trail * 0.03) * 0.95;
            if (trailScale <= 0) continue;
            ctx.beginPath();
            ctx.strokeStyle = loop.color;
            ctx.globalAlpha = 0.15 / trail;
            ctx.lineWidth = 2;
            for (let i = 0; i <= pts.length; i++) {
              const p = pts[i % pts.length];
              const x = centerX + (p.x - centerX) * trailScale;
              const y = centerY + (p.y - centerY) * trailScale;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }

        // Draw point at center when fully contracted
        if (loop.canContract && loop.progress >= 0.95) {
          ctx.beginPath();
          ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
          ctx.fillStyle = loop.color;
          ctx.fill();
        }
      }

      // Labels
      ctx.fillStyle = '#9ca3af';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      if (surface === 'sphere') {
        ctx.fillText('Sphere (S\u00b2) \u2014 Simply Connected', cx, height - 12);
      } else {
        ctx.fillText('Torus (T\u00b2) \u2014 Not Simply Connected', cx, height - 12);
      }

      // Legend for torus
      if (surface === 'torus' && currentLoops.length > 0) {
        ctx.textAlign = 'left';
        ctx.font = '11px sans-serif';
        ctx.fillStyle = '#22c55e';
        ctx.fillText('\u25cf Contractible loop', 10, height - 30);
        ctx.fillStyle = '#ef4444';
        ctx.fillText('\u25cf Non-contractible loop (goes around the hole)', 10, height - 14);
      }

      if (needsUpdate) {
        setLoops([...currentLoops]);
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationRef.current);
  }, [surface, loops]);

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div ref={containerRef} className="w-full">
        <canvas
          ref={canvasRef}
          width={600}
          height={400}
          className="w-full rounded"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-4">
        <div className="flex gap-2">
          <ToggleButton
            pressed={surface === 'sphere'}
            onPressedChange={() => setSurface('sphere')}
            size="default"
          >
            Sphere
          </ToggleButton>
          <ToggleButton
            pressed={surface === 'torus'}
            onPressedChange={() => setSurface('torus')}
            size="default"
          >
            Torus
          </ToggleButton>
        </div>

        <ActionButton primary tone="amber" size="default" onClick={addLoop}>
          Add Loop
        </ActionButton>

        <ActionButton primary size="default" onClick={contractAll}>
          Contract All
        </ActionButton>

        <ActionButton onClick={clearLoops} size="default">
          Clear
        </ActionButton>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Add loops to the surface and contract them. On the sphere, every loop shrinks to a point.
        On the torus, loops that go around the hole cannot be contracted.
      </p>
    </div>
  );
}

function drawSphere(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  height: number
) {
  const r = Math.min(width, height) * 0.3;

  // Sphere gradient
  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.05, cx, cy, r);
  grad.addColorStop(0, 'rgba(251, 191, 36, 0.4)');
  grad.addColorStop(0.5, 'rgba(249, 115, 22, 0.2)');
  grad.addColorStop(1, 'rgba(217, 119, 6, 0.08)');

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Latitude lines
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.15)';
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    const latY = cy + (i / 3) * r;
    const latR = Math.sqrt(Math.max(0, r * r - (latY - cy) * (latY - cy)));
    ctx.beginPath();
    ctx.ellipse(cx, latY, latR, latR * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Longitude line
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.15, r, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawTorus(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  _width: number,
  _height: number
) {
  const R = 90; // Major radius
  const rr = 40; // Minor radius

  // Draw torus as an oblique view
  // Outer ellipse
  ctx.beginPath();
  ctx.ellipse(cx, cy - 10, R + rr, (R + rr) * 0.35, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(249, 115, 22, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner hole ellipse
  ctx.beginPath();
  ctx.ellipse(cx, cy - 10, R - rr, (R - rr) * 0.35, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#111827';
  ctx.fill();
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top tube highlight
  const tubeGrad = ctx.createLinearGradient(cx - R, cy - 50, cx + R, cy + 20);
  tubeGrad.addColorStop(0, 'rgba(251, 191, 36, 0.15)');
  tubeGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.25)');
  tubeGrad.addColorStop(1, 'rgba(217, 119, 6, 0.1)');

  // Draw tube cross-sections for depth
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const tubeX = cx + Math.cos(angle) * R;
    const tubeY = cy - 10 + Math.sin(angle) * R * 0.35;
    ctx.beginPath();
    ctx.ellipse(tubeX, tubeY, rr * 0.3, rr * 0.8, angle * 0.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Label the hole
  ctx.fillStyle = 'rgba(156, 163, 175, 0.5)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('hole', cx, cy - 6);
}
