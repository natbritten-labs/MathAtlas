'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

// Shapiro delay: dt = (4GM/c^3) * ln(4*r1*r2 / b^2)
// For the Sun: 4GM/c^3 ~ 19.7 microseconds

export function ShapiroTimeDelay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [impactParam, setImpactParam] = useState(0.3); // b/R_sun ratio (normalized)
  const animRef = useRef({ time: 0, running: true });

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const state = animRef.current;
    state.running = true;

    let animId: number;

    const draw = () => {
      if (!state.running) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = W / dpr;
      const h = H / dpr;

      const t = state.time;

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      // Layout
      const cx = w * 0.5;
      const cy = h * 0.45;
      const sunR = 30;

      // Earth and Venus positions
      const earthX = w * 0.12;
      const earthY = cy;
      const venusX = w * 0.88;
      const venusY = cy;

      // Impact parameter (closest approach to Sun center)
      const bPixels = sunR * (1 + impactParam * 5); // from just grazing to ~6 solar radii
      const bSolarRadii = bPixels / sunR;

      // Stars background
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      for (let i = 0; i < 50; i++) {
        const sx = ((i * 173 + 20) % w);
        const sy = ((i * 271 + 40) % h);
        const sz = 0.5 + (i % 3) * 0.3;
        ctx.globalAlpha = 0.2 + 0.15 * Math.abs(Math.sin(t * 0.3 + i));
        ctx.beginPath();
        ctx.arc(sx, sy, sz, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Sun glow
      const sunGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, sunR * 4);
      sunGlow.addColorStop(0, 'rgba(245,158,11,0.15)');
      sunGlow.addColorStop(0.3, 'rgba(245,158,11,0.06)');
      sunGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(cx - sunR * 4, cy - sunR * 4, sunR * 8, sunR * 8);

      // Sun
      const sunGrad = ctx.createRadialGradient(cx - sunR * 0.2, cy - sunR * 0.2, 0, cx, cy, sunR);
      sunGrad.addColorStop(0, '#fde68a');
      sunGrad.addColorStop(0.6, '#f59e0b');
      sunGrad.addColorStop(1, '#d97706');
      ctx.beginPath();
      ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
      ctx.fillStyle = sunGrad;
      ctx.fill();

      // Sun label
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sun', cx, cy + sunR + 14);

      // Earth
      ctx.beginPath();
      ctx.arc(earthX, earthY, 10, 0, Math.PI * 2);
      const earthGrad = ctx.createRadialGradient(earthX - 3, earthY - 3, 0, earthX, earthY, 10);
      earthGrad.addColorStop(0, '#3b82f6');
      earthGrad.addColorStop(1, '#1e3a5f');
      ctx.fillStyle = earthGrad;
      ctx.fill();
      ctx.fillStyle = 'rgba(34,197,94,0.3)';
      ctx.beginPath();
      ctx.arc(earthX - 2, earthY - 1, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#60a5fa';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Earth', earthX, earthY + 22);

      // Venus
      ctx.beginPath();
      ctx.arc(venusX, venusY, 8, 0, Math.PI * 2);
      const venusGrad = ctx.createRadialGradient(venusX - 2, venusY - 2, 0, venusX, venusY, 8);
      venusGrad.addColorStop(0, '#fbbf24');
      venusGrad.addColorStop(1, '#92400e');
      ctx.fillStyle = venusGrad;
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Venus', venusX, venusY + 22);

      // Straight-line path (no GR)
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(earthX + 12, earthY);
      ctx.lineTo(venusX - 10, venusY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Curved path (with GR)
      // The signal bends around the Sun
      const curveOffset = bPixels;
      const pathY = cy - curveOffset; // Path passes above Sun at distance b

      ctx.strokeStyle = 'rgba(245,158,11,0.25)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 3]);
      ctx.beginPath();
      ctx.moveTo(earthX + 12, earthY);
      // Quadratic curve bending around Sun
      ctx.quadraticCurveTo(cx, pathY, venusX - 10, venusY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Animated radar signal
      const tripDuration = 4; // seconds for one round trip
      const cycleTime = t % (tripDuration * 2);
      const outbound = cycleTime < tripDuration;
      const progress = outbound
        ? cycleTime / tripDuration
        : (cycleTime - tripDuration) / tripDuration;

      // Signal position along curve
      let sigX: number, sigY: number;
      if (outbound) {
        // Earth to Venus along curve
        const tt = progress;
        sigX = earthX + 12 + tt * (venusX - 10 - earthX - 12);
        // Quadratic bezier interpolation
        const p0y = earthY;
        const p1y = pathY;
        const p2y = venusY;
        sigY = (1 - tt) * (1 - tt) * p0y + 2 * (1 - tt) * tt * p1y + tt * tt * p2y;
      } else {
        // Venus to Earth (return)
        const tt = progress;
        sigX = venusX - 10 - tt * (venusX - 10 - earthX - 12);
        const p0y = venusY;
        const p1y = pathY;
        const p2y = earthY;
        sigY = (1 - tt) * (1 - tt) * p0y + 2 * (1 - tt) * tt * p1y + tt * tt * p2y;
      }

      // Signal beam trail
      const trailLen = 40;
      const dir = outbound ? 1 : -1;
      const gradient = ctx.createLinearGradient(
        sigX - dir * trailLen, sigY, sigX, sigY
      );
      gradient.addColorStop(0, 'rgba(245,158,11,0)');
      gradient.addColorStop(1, 'rgba(245,158,11,0.8)');
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sigX - dir * trailLen, sigY);
      ctx.lineTo(sigX, sigY);
      ctx.stroke();

      // Signal head glow
      const sigGlow = ctx.createRadialGradient(sigX, sigY, 0, sigX, sigY, 12);
      sigGlow.addColorStop(0, 'rgba(245,158,11,0.8)');
      sigGlow.addColorStop(0.5, 'rgba(245,158,11,0.3)');
      sigGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = sigGlow;
      ctx.fillRect(sigX - 12, sigY - 12, 24, 24);

      // Signal dot
      ctx.beginPath();
      ctx.arc(sigX, sigY, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();

      // Direction label
      ctx.fillStyle = 'rgba(245,158,11,0.5)';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(outbound ? 'Outbound' : 'Return', sigX, sigY - 14);

      // Impact parameter indicator
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, pathY);
      ctx.stroke();
      ctx.setLineDash([]);

      // b label
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`b = ${bSolarRadii.toFixed(1)} R\u2609`, cx + 6, (cy + pathY) / 2);

      // Spacetime curvature visualization (concentric rings around Sun)
      ctx.strokeStyle = 'rgba(245,158,11,0.06)';
      ctx.lineWidth = 1;
      for (let r = sunR + 10; r < sunR * 5; r += 12) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // --- Info panel ---
      const infoY = h * 0.72;
      const infoX = w * 0.08;

      // Formula
      ctx.fillStyle = 'rgba(245,158,11,0.12)';
      ctx.fillRect(infoX, infoY, w * 0.84, 80);

      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('\u0394t = (4GM/c\u00b3) \u00d7 ln(4r\u2081r\u2082 / b\u00b2)', infoX + 10, infoY + 22);

      // Explanation
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '11px sans-serif';
      ctx.fillText(
        'r\u2081 = Earth-Sun dist, r\u2082 = Venus-Sun dist, b = closest approach',
        infoX + 10,
        infoY + 42
      );

      // Calculated delay (approximate)
      // 4GM_sun/c^3 ~ 19.7 us
      const r1_au = 1.0; // Earth in AU
      const r2_au = 0.72; // Venus in AU
      const b_au = bSolarRadii * 0.00465; // Solar radius in AU
      const delayUs = 19.7 * Math.log(4 * r1_au * r2_au / (b_au * b_au));

      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(
        `\u0394t \u2248 ${delayUs.toFixed(0)} \u03bcs (${(delayUs / 1000).toFixed(2)} ms)`,
        infoX + 10,
        infoY + 64
      );

      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(
        'First measured by Irwin Shapiro (1964)',
        infoX + w * 0.84 - 10,
        infoY + 64
      );

      // Title
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Shapiro Time Delay', 16, 24);

      // Subtitle
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('Radar signal delayed by spacetime curvature near the Sun', w - 16, 24);

      state.time += 1 / 60;
      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      state.running = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [impactParam]);

  return (
    <div className="w-full space-y-3">
      <div ref={containerRef} className="relative w-full h-[440px] bg-gray-900 rounded-lg overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>
      <div className="flex items-center gap-4 px-1">
        <label className="text-xs text-gray-400 whitespace-nowrap">Closest Approach (b)</label>
        <RangeInput
          min={0.05}
          max={1.5}
          step={0.05}
          value={impactParam}
          onChange={(e) => setImpactParam(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="text-xs text-amber-400 font-mono w-16 text-right">
          {(1 + impactParam * 5).toFixed(1)} R<sub>sun</sub>
        </span>
      </div>
      <p className="text-xs text-gray-500">
        Radar signals passing near the Sun are delayed. Closer approach = larger delay. This was the fourth classical test of GR.
      </p>
    </div>
  );
}
