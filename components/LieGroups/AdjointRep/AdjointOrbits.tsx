'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Adjoint Orbits — Trace {Ad(g)(X) : g in G} as g varies over the group.
 * For SO(3): the orbit of X is a sphere of radius |X| (circle in 2D).
 * Animated particle traces the orbit. Slider for |X|. Toggle between
 * SO(3) orbits (circles) and SL(2,R) orbits (hyperbolas).
 * Translucent surface fill + particle trail.
 */
export function AdjointOrbits() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [magnitude, setMagnitude] = useState(0.7);
  const [group, setGroup] = useState<'so3' | 'sl2r'>('so3');

  const WIDTH = 600;
  const HEIGHT = 400;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2 + 10;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const trailLength = 100;
    const trail: { x: number; y: number }[] = [];

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Adjoint Orbits', 14, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText(`{Ad(g)(X) : g in ${group === 'so3' ? 'SO(3)' : 'SL(2,R)'}}`, 14, 42);

      const pulse = 0.85 + 0.15 * Math.sin(time * 1.5);
      const scale = 150; // pixels per unit

      if (group === 'so3') {
        // SO(3) orbit: sphere of radius |X| -> circle in 2D projection
        const orbitRadius = magnitude * scale;

        // Translucent surface fill (the sphere as a shaded disc)
        const surfGrad = ctx.createRadialGradient(CX - 15, CY - 15, 0, CX, CY, orbitRadius);
        surfGrad.addColorStop(0, `rgba(96, 165, 250, ${0.12 * pulse})`);
        surfGrad.addColorStop(0.7, `rgba(96, 165, 250, ${0.06 * pulse})`);
        surfGrad.addColorStop(1, `rgba(96, 165, 250, ${0.02})`);
        ctx.fillStyle = surfGrad;
        ctx.beginPath();
        ctx.arc(CX, CY, orbitRadius, 0, 2 * Math.PI);
        ctx.fill();

        // Orbit circle outline
        ctx.strokeStyle = `rgba(96, 165, 250, ${0.35 * pulse})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(CX, CY, orbitRadius, 0, 2 * Math.PI);
        ctx.stroke();

        // "Equator" ellipse for 3D feel
        ctx.strokeStyle = `rgba(96, 165, 250, ${0.15 * pulse})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(CX, CY, orbitRadius, orbitRadius * 0.35, 0, 0, 2 * Math.PI);
        ctx.stroke();

        // Meridian
        ctx.beginPath();
        ctx.ellipse(CX, CY, orbitRadius * 0.35, orbitRadius, 0, 0, 2 * Math.PI);
        ctx.stroke();

        // Particle position on the orbit
        const particleAngle = time * 0.6;
        const px = CX + orbitRadius * Math.cos(particleAngle);
        const py = CY + orbitRadius * Math.sin(particleAngle) * 0.85; // slight 3D projection

        // Update trail
        trail.unshift({ x: px, y: py });
        if (trail.length > trailLength) trail.pop();

        // Draw trail
        for (let i = trail.length - 1; i >= 0; i--) {
          const t = trail[i];
          const fade = 1 - i / trailLength;
          const alpha = fade * 0.5;

          const grd = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, 8 * fade);
          grd.addColorStop(0, `rgba(74, 222, 128, ${alpha})`);
          grd.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(t.x, t.y, 8 * fade, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Main particle
        const particleGlow = ctx.createRadialGradient(px, py, 0, px, py, 16);
        particleGlow.addColorStop(0, `rgba(74, 222, 128, ${0.8 * pulse})`);
        particleGlow.addColorStop(0.5, `rgba(74, 222, 128, ${0.3 * pulse})`);
        particleGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
        ctx.fillStyle = particleGlow;
        ctx.beginPath();
        ctx.arc(px, py, 16, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, 2 * Math.PI);
        ctx.fill();

        // Label particle
        ctx.fillStyle = 'rgba(74, 222, 128, 0.7)';
        ctx.font = '11px monospace';
        ctx.fillText('Ad(g)(X)', px + 12, py - 8);

        // Origin and vector X
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(CX, CY, 3, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '10px monospace';
        ctx.fillText('0', CX + 6, CY + 14);

        // Show initial X vector
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(CX, CY);
        ctx.lineTo(CX + orbitRadius, CY);
        ctx.stroke();

        const ahl = 8;
        ctx.fillStyle = 'rgba(244, 63, 94, 0.7)';
        ctx.beginPath();
        ctx.moveTo(CX + orbitRadius, CY);
        ctx.lineTo(CX + orbitRadius - ahl, CY - ahl * 0.4);
        ctx.lineTo(CX + orbitRadius - ahl, CY + ahl * 0.4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(244, 63, 94, 0.7)';
        ctx.font = '12px monospace';
        ctx.fillText('X', CX + orbitRadius + 8, CY + 4);

        // Info
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '11px sans-serif';
        ctx.fillText(`|X| = ${magnitude.toFixed(2)}`, 14, HEIGHT - 46);
        fillMathText(ctx, `Orbit = S^2 of radius |X| = ${magnitude.toFixed(2)}`, 14, HEIGHT - 28);
        ctx.fillText('(sphere → circle in 2D projection)', 14, HEIGHT - 12);

      } else {
        // SL(2,R) orbits: hyperbolas (or cone for |X|=0)
        // The adjoint orbits of sl(2,R) are classified by the Killing form value
        // B(X,X) > 0: one-sheeted hyperboloid (hyperbola cross-section)
        // B(X,X) < 0: two-sheeted hyperboloid (two branches)
        // B(X,X) = 0: the nilpotent cone

        const orbitScale = magnitude * scale * 0.8;

        // Draw coordinate axes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(CX - 200, CY);
        ctx.lineTo(CX + 200, CY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(CX, CY - 180);
        ctx.lineTo(CX, CY + 180);
        ctx.stroke();

        // Draw hyperbolic orbits
        // Positive orbit (hyperbola opening left/right)
        const drawHyperbola = (a: number, color: string, filled: boolean) => {
          if (a < 5) return;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;

          // Right branch
          ctx.beginPath();
          for (let t = -2; t <= 2; t += 0.02) {
            const hx = CX + a * Math.cosh(t);
            const hy = CY + a * Math.sinh(t) * 0.8;
            if (t === -2) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.stroke();

          // Left branch
          ctx.beginPath();
          for (let t = -2; t <= 2; t += 0.02) {
            const hx = CX - a * Math.cosh(t);
            const hy = CY + a * Math.sinh(t) * 0.8;
            if (t === -2) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.stroke();

          // Translucent fill between branches
          if (filled) {
            ctx.globalAlpha = 0.05;
            ctx.fillStyle = color;
            ctx.beginPath();
            for (let t = -2; t <= 2; t += 0.02) {
              const hx = CX + a * Math.cosh(t);
              const hy = CY + a * Math.sinh(t) * 0.8;
              if (t === -2) ctx.moveTo(hx, hy);
              else ctx.lineTo(hx, hy);
            }
            for (let t = 2; t >= -2; t -= 0.02) {
              const hx = CX - a * Math.cosh(t);
              const hy = CY + a * Math.sinh(t) * 0.8;
              ctx.lineTo(hx, hy);
            }
            ctx.closePath();
            ctx.fill();
            ctx.globalAlpha = 1.0;
          }
        };

        // Draw several concentric hyperbolas for context
        for (let s = 0.2; s <= 1.2; s += 0.2) {
          const alpha = s === magnitude ? 0.5 : 0.1;
          drawHyperbola(s * scale * 0.5, `rgba(96, 165, 250, ${alpha})`, false);
        }

        // Main orbit hyperbola
        drawHyperbola(orbitScale * 0.5, `rgba(96, 165, 250, ${0.5 * pulse})`, true);

        // Light cone (nilpotent orbit) - asymptotes
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.3 * pulse})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(CX - 200, CY - 160);
        ctx.lineTo(CX, CY);
        ctx.lineTo(CX + 200, CY - 160);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(CX - 200, CY + 160);
        ctx.lineTo(CX, CY);
        ctx.lineTo(CX + 200, CY + 160);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
        ctx.font = '10px monospace';
        ctx.fillText('nilpotent cone', CX + 140, CY - 130);

        // Animated particle on the hyperbola
        const paramT = time * 0.5;
        const a = orbitScale * 0.5;
        if (a > 5) {
          const px = CX + a * Math.cosh(Math.sin(paramT) * 1.5);
          const py = CY + a * Math.sinh(Math.sin(paramT) * 1.5) * 0.8;

          // Trail
          trail.unshift({ x: px, y: py });
          if (trail.length > trailLength) trail.pop();

          for (let i = trail.length - 1; i >= 0; i--) {
            const tp = trail[i];
            const fade = 1 - i / trailLength;
            const alpha = fade * 0.4;

            const grd = ctx.createRadialGradient(tp.x, tp.y, 0, tp.x, tp.y, 6 * fade);
            grd.addColorStop(0, `rgba(74, 222, 128, ${alpha})`);
            grd.addColorStop(1, 'rgba(74, 222, 128, 0)');
            ctx.fillStyle = grd;
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, 6 * fade, 0, 2 * Math.PI);
            ctx.fill();
          }

          // Main particle
          const particleGlow = ctx.createRadialGradient(px, py, 0, px, py, 14);
          particleGlow.addColorStop(0, `rgba(74, 222, 128, ${0.8 * pulse})`);
          particleGlow.addColorStop(0.5, `rgba(74, 222, 128, ${0.3 * pulse})`);
          particleGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.fillStyle = particleGlow;
          ctx.beginPath();
          ctx.arc(px, py, 14, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = 'rgba(74, 222, 128, 0.7)';
          ctx.font = '11px monospace';
          ctx.fillText('Ad(g)(X)', px + 10, py - 8);
        } else {
          trail.length = 0;
        }

        // Origin
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(CX, CY, 3, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '10px monospace';
        ctx.fillText('0', CX + 6, CY + 14);

        // Info
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '11px sans-serif';
        ctx.fillText(`|X| = ${magnitude.toFixed(2)}`, 14, HEIGHT - 46);
        ctx.fillText('Orbit = hyperboloid (B(X,X) preserved)', 14, HEIGHT - 28);
        ctx.fillText('Dashed lines: nilpotent cone B(X,X) = 0', 14, HEIGHT - 12);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animRef.current);
      trail.length = 0;
    };
  }, [magnitude, group]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex flex-wrap items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span>|X|</span>
          <RangeInput
            min={0.05}
            max={1.2}
            step={0.01}
            value={magnitude}
            onChange={(e) => setMagnitude(parseFloat(e.target.value))}
            className="w-36"
          />
          <span className="text-gray-400 w-10 font-mono">{magnitude.toFixed(2)}</span>
        </label>
        <label className="text-gray-300 flex items-center gap-2">
          <span>Group:</span>
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value as 'so3' | 'sl2r')}
            className="bg-gray-800 text-gray-200 rounded px-2 py-1 border border-gray-600"
          >
            <option value="so3">SO(3) — spherical orbits</option>
            <option value="sl2r">SL(2,R) — hyperbolic orbits</option>
          </select>
        </label>
      </div>
    </div>
  );
}
