'use client';

import React, { useRef, useEffect, useState } from 'react';
import { gravitationalTimeDilation, RS_EARTH, R_EARTH } from '@/lib/relativity/constants';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

// RS_EARTH is the Schwarzschild radius of Earth (~8.87mm)

export function GravTimeDilationMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [altitude, setAltitude] = useState(20200); // km (GPS orbit ~20,200 km altitude)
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

      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, h);

      // Layout: vertical column on left showing altitude, clock faces on right
      const colX = 80;
      const colW = 40;
      const colTop = 60;
      const colBot = h - 50;
      const colH = colBot - colTop;

      // Altitude range: 0 (sea level) to maxAlt km
      const maxAlt = Math.max(altitude * 1.3, 500);

      const altToY = (alt: number) => colBot - (alt / maxAlt) * colH;

      // Draw altitude column gradient (gravity strength)
      for (let py = colTop; py <= colBot; py++) {
        const alt = ((colBot - py) / colH) * maxAlt;
        const r = R_EARTH + alt * 1000; // m
        const dilation = gravitationalTimeDilation(r, RS_EARTH);
        // Map dilation difference from sea level
        const seaLevelDilation = gravitationalTimeDilation(R_EARTH, RS_EARTH);
        const diff = dilation - seaLevelDilation;
        // Color: more amber = faster clock
        const intensity = Math.min(1, diff * 1e9 * 0.5);
        ctx.fillStyle = `rgba(245,158,11,${0.05 + intensity * 0.3})`;
        ctx.fillRect(colX, py, colW, 1);
      }

      // Column border
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(colX, colTop, colW, colH);

      // Sea level label
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('Sea Level', colX - 6, colBot + 4);

      // Altitude ticks
      const tickStep = maxAlt > 5000 ? 5000 : maxAlt > 1000 ? 1000 : 100;
      ctx.font = '9px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      for (let alt = 0; alt <= maxAlt; alt += tickStep) {
        const y = altToY(alt);
        ctx.beginPath();
        ctx.moveTo(colX - 4, y);
        ctx.lineTo(colX, y);
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.stroke();
        ctx.textAlign = 'right';
        ctx.fillText(`${(alt).toFixed(0)} km`, colX - 8, y + 3);
      }

      // Selected altitude marker
      const selY = altToY(altitude);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(colX + colW, selY);
      ctx.lineTo(colX + colW + 10, selY - 6);
      ctx.lineTo(colX + colW + 10, selY + 6);
      ctx.closePath();
      ctx.fill();

      // Dashed line from column to clock area
      ctx.strokeStyle = 'rgba(245,158,11,0.3)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(colX + colW + 10, selY);
      ctx.lineTo(w * 0.4, selY);
      ctx.stroke();
      ctx.setLineDash([]);

      // --- Clock faces at different altitudes ---
      const clocksX = w * 0.45;

      // Clock altitudes to show
      const clockAlts = [0, altitude * 0.25, altitude * 0.5, altitude * 0.75, altitude];
      const clockR = Math.min(28, (colH / (clockAlts.length + 1)) * 0.4);
      const seaLevelDilation = gravitationalTimeDilation(R_EARTH, RS_EARTH);

      for (let i = 0; i < clockAlts.length; i++) {
        const alt = clockAlts[i];
        const cy = altToY(alt);
        const cx = clocksX + clockR + 10;

        const r = R_EARTH + alt * 1000;
        const dilation = gravitationalTimeDilation(r, RS_EARTH);
        const diffFromSea = dilation - seaLevelDilation;
        const nsPerDay = diffFromSea * 86400 * 1e9; // nanoseconds per day

        // Clock face
        ctx.beginPath();
        ctx.arc(cx, cy, clockR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fill();
        ctx.strokeStyle = i === clockAlts.length - 1 ? '#f59e0b' : 'rgba(255,255,255,0.2)';
        ctx.lineWidth = i === clockAlts.length - 1 ? 2 : 1;
        ctx.stroke();

        // Clock ticks
        for (let j = 0; j < 12; j++) {
          const angle = (j / 12) * Math.PI * 2 - Math.PI / 2;
          const innerR = clockR * 0.8;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
          ctx.lineTo(cx + Math.cos(angle) * clockR * 0.9, cy + Math.sin(angle) * clockR * 0.9);
          ctx.strokeStyle = 'rgba(255,255,255,0.3)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Hands - higher clocks tick slightly faster
        // Rate factor: base speed + relative dilation
        const speedFactor = 1 + diffFromSea * 1e8; // exaggerated for visualization
        const hourAngle = (t * speedFactor * 0.1) * Math.PI * 2 / 12 - Math.PI / 2;
        const minAngle = (t * speedFactor * 0.1) * Math.PI * 2 - Math.PI / 2;

        // Hour hand
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(hourAngle) * clockR * 0.5, cy + Math.sin(hourAngle) * clockR * 0.5);
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Minute hand
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(minAngle) * clockR * 0.7, cy + Math.sin(minAngle) * clockR * 0.7);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Center dot
        ctx.beginPath();
        ctx.arc(cx, cy, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();

        // Info labels
        const labelX = cx + clockR + 14;
        ctx.textAlign = 'left';
        ctx.fillStyle = i === clockAlts.length - 1 ? '#f59e0b' : 'rgba(255,255,255,0.6)';
        ctx.font = '11px sans-serif';
        ctx.fillText(`${alt.toFixed(0)} km`, labelX, cy - 8);

        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '10px monospace';
        if (alt === 0) {
          ctx.fillText('Reference (sea level)', labelX, cy + 6);
        } else {
          const sign = nsPerDay >= 0 ? '+' : '';
          if (Math.abs(nsPerDay) >= 1000) {
            ctx.fillText(`${sign}${(nsPerDay / 1000).toFixed(2)} \u03bcs/day faster`, labelX, cy + 6);
          } else {
            ctx.fillText(`${sign}${nsPerDay.toFixed(1)} ns/day faster`, labelX, cy + 6);
          }
        }

        // Dilation factor
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.font = '9px monospace';
        ctx.fillText(`d\u03c4/dt = ${dilation.toFixed(12)}`, labelX, cy + 20);
      }

      // Gravity arrow
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      const arrowX = colX - 30;
      ctx.beginPath();
      ctx.moveTo(arrowX, colTop + 20);
      ctx.lineTo(arrowX, colBot - 10);
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(arrowX, colBot - 10);
      ctx.lineTo(arrowX - 4, colBot - 18);
      ctx.lineTo(arrowX + 4, colBot - 18);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fill();
      ctx.save();
      ctx.translate(arrowX - 8, colTop + colH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.font = '9px sans-serif';
      ctx.fillText('Stronger gravity', 0, 0);
      ctx.restore();

      // Title
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Gravitational Time Dilation Map', 16, 24);

      // Formula
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      fillMathText(ctx, 'd\u03c4/dt = \u221a(1 \u2212 r_s/r)', w - 16, 24);

      state.time += 1 / 60;
      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      state.running = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [altitude]);

  return (
    <div className="w-full space-y-3">
      <div ref={containerRef} className="relative w-full h-[440px] bg-gray-900 rounded-lg overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>
      <div className="flex items-center gap-4 px-1">
        <label className="text-xs text-gray-400 whitespace-nowrap">Altitude (km)</label>
        <RangeInput
          min={100}
          max={36000}
          step={100}
          value={altitude}
          onChange={(e) => setAltitude(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="text-xs text-amber-400 font-mono w-20 text-right">{altitude.toLocaleString()} km</span>
      </div>
      <p className="text-xs text-gray-500">
        Clocks at higher altitudes experience weaker gravity and tick faster. GPS orbit is at ~20,200 km.
      </p>
    </div>
  );
}
