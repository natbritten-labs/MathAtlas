'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { isColorNeutral, GLUON_TYPES } from '@/lib/particle-physics/qcd';
import { COLOR_CHARGE_COLORS } from '@/lib/particle-physics/constants';
import { ColorCharge } from '@/lib/particle-physics/types';
import { ToggleButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 500;

interface QuarkNode {
  x: number;
  y: number;
  color: ColorCharge;
  label: string;
}

interface GluonParticle {
  fromIdx: number;
  toIdx: number;
  t: number;          // 0..1 progress
  speed: number;
  color1: string;
  color2: string;
}

/**
 * ColorChargeVisualizer -- GPU-style RGB color charge visualisation.
 * Drag quarks around. When they overlap their colour fields blend
 * additively. Toggle between baryon (3-quark) and meson (quark + antiquark) mode.
 * Animated gluon exchange dots travel between the quarks.
 */
export function ColorChargeVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const dragRef = useRef<number | null>(null);

  const [mode, setMode] = useState<'baryon' | 'meson'>('baryon');

  // Quark state stored in a ref for animation performance
  const quarksRef = useRef<QuarkNode[]>([]);
  const gluonsRef = useRef<GluonParticle[]>([]);
  const timeRef = useRef(0);

  // Initialise quarks whenever mode changes
  useEffect(() => {
    if (mode === 'baryon') {
      const cx = WIDTH / 2;
      const cy = HEIGHT / 2;
      const r = 120;
      quarksRef.current = [
        { x: cx + r * Math.cos(-Math.PI / 2), y: cy + r * Math.sin(-Math.PI / 2), color: 'red', label: 'R' },
        { x: cx + r * Math.cos(Math.PI / 6), y: cy + r * Math.sin(Math.PI / 6), color: 'green', label: 'G' },
        { x: cx + r * Math.cos(5 * Math.PI / 6), y: cy + r * Math.sin(5 * Math.PI / 6), color: 'blue', label: 'B' },
      ];
    } else {
      quarksRef.current = [
        { x: WIDTH / 2 - 80, y: HEIGHT / 2, color: 'red', label: 'R' },
        { x: WIDTH / 2 + 80, y: HEIGHT / 2, color: 'anti-red', label: 'R\u0304' },
      ];
    }
    gluonsRef.current = [];
  }, [mode]);

  // ---- helpers ----

  const colorToRGB = (c: ColorCharge): [number, number, number] => {
    switch (c) {
      case 'red': return [1, 0, 0];
      case 'green': return [0, 1, 0];
      case 'blue': return [0, 0, 1];
      case 'anti-red': return [0, 1, 1];   // cyan
      case 'anti-green': return [1, 0, 1]; // magenta
      case 'anti-blue': return [1, 1, 0];  // yellow
      default: return [0.5, 0.5, 0.5];
    }
  };

  const getCanvasCoords = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (WIDTH / rect.width),
      y: (e.clientY - rect.top) * (HEIGHT / rect.height),
    };
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    for (let i = 0; i < quarksRef.current.length; i++) {
      const q = quarksRef.current[i];
      if (Math.hypot(q.x - x, q.y - y) < 28) {
        dragRef.current = i;
        return;
      }
    }
  }, [getCanvasCoords]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (dragRef.current === null) return;
    const { x, y } = getCanvasCoords(e);
    const q = quarksRef.current[dragRef.current];
    if (q) { q.x = x; q.y = y; }
  }, [getCanvasCoords]);

  useTouchAsMouse(canvasRef, { held: () => dragRef.current !== null });

  const handleMouseUp = useCallback(() => { dragRef.current = null; }, []);

  // ---- animation ----

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const dt = 0.016;
      timeRef.current += dt;
      const quarks = quarksRef.current;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // --- Background colour field (additive blending with radial gradients) ---
      ctx.globalCompositeOperation = 'lighter';
      for (const q of quarks) {
        const [r, g, b] = colorToRGB(q.color);
        const fieldR = 220;
        const grad = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, fieldR);
        const alpha = 0.18;
        grad.addColorStop(0, `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${alpha})`);
        grad.addColorStop(0.5, `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${alpha * 0.35})`);
        grad.addColorStop(1, `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(q.x, q.y, fieldR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // --- Color field lines between quarks ---
      for (let i = 0; i < quarks.length; i++) {
        for (let j = i + 1; j < quarks.length; j++) {
          const a = quarks[i];
          const b = quarks[j];
          const dist = Math.hypot(b.x - a.x, b.y - a.y);
          if (dist < 1) continue;
          const lineGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          lineGrad.addColorStop(0, COLOR_CHARGE_COLORS[a.color] + '80');
          lineGrad.addColorStop(1, COLOR_CHARGE_COLORS[b.color] + '80');
          ctx.strokeStyle = lineGrad;
          ctx.lineWidth = Math.max(1, 4 - dist / 80);
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // --- Spawn gluons periodically ---
      if (quarks.length >= 2 && Math.random() < 0.04) {
        const fromIdx = Math.floor(Math.random() * quarks.length);
        let toIdx = Math.floor(Math.random() * quarks.length);
        if (toIdx === fromIdx) toIdx = (toIdx + 1) % quarks.length;
        const gType = GLUON_TYPES[Math.floor(Math.random() * GLUON_TYPES.length)];
        gluonsRef.current.push({
          fromIdx,
          toIdx,
          t: 0,
          speed: 0.6 + Math.random() * 0.6,
          color1: COLOR_CHARGE_COLORS[gType.color] || '#fff',
          color2: COLOR_CHARGE_COLORS[gType.antiColor] || '#fff',
        });
      }

      // --- Update & draw gluon exchange dots ---
      const alive: GluonParticle[] = [];
      for (const g of gluonsRef.current) {
        g.t += g.speed * dt;
        if (g.t > 1) continue; // done
        alive.push(g);
        const from = quarks[g.fromIdx];
        const to = quarks[g.toIdx];
        if (!from || !to) continue;
        const gx = from.x + (to.x - from.x) * g.t;
        const gy = from.y + (to.y - from.y) * g.t;

        // Two-colour dot
        const dotR = 5;
        ctx.beginPath();
        ctx.arc(gx, gy, dotR, 0, Math.PI);
        ctx.fillStyle = g.color1;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(gx, gy, dotR, Math.PI, Math.PI * 2);
        ctx.fillStyle = g.color2;
        ctx.fill();

        // Glow
        const glowGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, dotR * 3);
        glowGrad.addColorStop(0, g.color1 + '40');
        glowGrad.addColorStop(1, g.color1 + '00');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(gx, gy, dotR * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      gluonsRef.current = alive;

      // --- Draw quarks ---
      for (const q of quarks) {
        const hex = COLOR_CHARGE_COLORS[q.color];
        const [r, g, b] = colorToRGB(q.color);

        // Outer glow
        const glow = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, 40);
        glow.addColorStop(0, hex + '55');
        glow.addColorStop(1, hex + '00');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 40, 0, Math.PI * 2);
        ctx.fill();

        // Circle
        const sphereGrad = ctx.createRadialGradient(q.x - 6, q.y - 6, 2, q.x, q.y, 22);
        sphereGrad.addColorStop(0, '#ffffff');
        sphereGrad.addColorStop(0.3, hex);
        sphereGrad.addColorStop(1, `rgba(${Math.round(r * 100)},${Math.round(g * 100)},${Math.round(b * 100)},1)`);
        ctx.fillStyle = sphereGrad;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 22, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(q.label, q.x, q.y);
      }

      // --- Check if color-neutral and show indicator ---
      const colors = quarks.map((q) => q.color) as ColorCharge[];
      const neutral = isColorNeutral(colors);

      // Average position
      const avgX = quarks.reduce((s, q) => s + q.x, 0) / quarks.length;
      const avgY = quarks.reduce((s, q) => s + q.y, 0) / quarks.length;
      const maxDist = Math.max(...quarks.map((q) => Math.hypot(q.x - avgX, q.y - avgY)));

      if (neutral && maxDist < 60) {
        // White glow at centroid
        const whiteGlow = ctx.createRadialGradient(avgX, avgY, 0, avgX, avgY, 70);
        whiteGlow.addColorStop(0, 'rgba(255,255,255,0.5)');
        whiteGlow.addColorStop(0.5, 'rgba(255,255,255,0.15)');
        whiteGlow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = whiteGlow;
        ctx.beginPath();
        ctx.arc(avgX, avgY, 70, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('Color Neutral (White)', avgX, avgY - 50);
      }

      // --- Title & info ---
      ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('Color Charge Visualizer', 16, 28);

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText(
        mode === 'baryon'
          ? 'Drag R + G + B quarks together to form a color-neutral baryon'
          : 'Drag quark + antiquark together to form a color-neutral meson',
        16,
        48,
      );

      // Neutral status
      ctx.fillStyle = neutral ? '#22c55e' : 'rgba(255,255,255,0.3)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(
        neutral
          ? (maxDist < 60 ? 'Color Neutral' : 'Correct colors -- bring them closer!')
          : 'Not color neutral',
        WIDTH - 16,
        28,
      );

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [mode]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div className="p-3 flex items-center gap-3">
        <span className="text-gray-400 text-xs mr-1">Mode:</span>
        {(['baryon', 'meson'] as const).map((m) => (
          <ToggleButton pressed={mode === m} onPressedChange={() => setMode(m)} key={m}>
            {m === 'baryon' ? 'Baryon (RGB)' : 'Meson (q + q\u0304)'}
          </ToggleButton>
        ))}
        <div className="flex-1" />
        <span className="text-gray-500 text-xs">Drag quarks to explore colour mixing</span>
      </div>
    </div>
  );
}
