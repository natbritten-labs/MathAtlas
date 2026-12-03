'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

// Corrections in microseconds per day
const GRAV_CORRECTION = 45.85; // clocks faster due to less gravity
const VELOCITY_CORRECTION = -7.21; // clocks slower due to orbital speed
const NET_CORRECTION = GRAV_CORRECTION + VELOCITY_CORRECTION; // ~38.6 us/day
const DRIFT_PER_DAY_KM = 10; // approximate position drift without correction

export function GPSRelativityCorrection() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [correctionEnabled, setCorrectionEnabled] = useState(false);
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

      // Layout
      const earthCx = w * 0.35;
      const earthCy = h * 0.50;
      const earthR = Math.min(w, h) * 0.13;
      const orbitR = earthR * 2.6;

      // Stars
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 137 + 50) % w);
        const sy = ((i * 251 + 30) % h);
        const sz = 0.5 + (i % 3) * 0.5;
        const flicker = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.5 + i));
        ctx.globalAlpha = flicker * 0.4;
        ctx.beginPath();
        ctx.arc(sx, sy, sz, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Earth
      const earthGrad = ctx.createRadialGradient(earthCx - earthR * 0.3, earthCy - earthR * 0.3, 0, earthCx, earthCy, earthR);
      earthGrad.addColorStop(0, '#1e40af');
      earthGrad.addColorStop(0.5, '#1e3a5f');
      earthGrad.addColorStop(1, '#0f172a');
      ctx.beginPath();
      ctx.arc(earthCx, earthCy, earthR, 0, Math.PI * 2);
      ctx.fillStyle = earthGrad;
      ctx.fill();

      // Earth outline
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Continents hint
      ctx.fillStyle = 'rgba(34,197,94,0.25)';
      ctx.beginPath();
      ctx.arc(earthCx - earthR * 0.2, earthCy - earthR * 0.1, earthR * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(earthCx + earthR * 0.2, earthCy + earthR * 0.2, earthR * 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Earth', earthCx, earthCy + earthR + 14);

      // Orbit ring
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(earthCx, earthCy, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // GPS Satellites (4)
      const nSats = 4;
      for (let i = 0; i < nSats; i++) {
        const angle = (t * 0.3) + (i * Math.PI * 2) / nSats;
        const sx = earthCx + Math.cos(angle) * orbitR;
        const sy = earthCy + Math.sin(angle) * orbitR;

        // Satellite body
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx - 4, sy - 3, 8, 6);
        // Solar panels
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(sx - 14, sy - 2, 10, 4);
        ctx.fillRect(sx + 4, sy - 2, 10, 4);

        // Signal lines to ground
        if (i === 0) {
          ctx.strokeStyle = correctionEnabled ? 'rgba(52,211,153,0.3)' : 'rgba(239,68,68,0.3)';
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 4]);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(earthCx, earthCy);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // --- Right panel: time comparison ---
      const panelX = w * 0.62;
      const panelW = w * 0.35;
      const panelY = 50;

      // Days elapsed (cycles every ~10 simulated days)
      const daysElapsed = (t * 0.5) % 10;

      // Clock comparison bars
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Clock Rate Comparison', panelX, panelY);

      // Gravitational effect
      const barY1 = panelY + 24;
      const barW = panelW - 10;
      const barH = 20;

      // A bar's value goes after the bar, or inside its end when there is no
      // room left before the canvas edge. Returns where a trailing note starts.
      const drawBarValue = (label: string, barEnd: number, y: number): number => {
        const labelW = ctx.measureText(label).width;
        if (barEnd + 6 + labelW <= w - 4) {
          ctx.fillText(label, barEnd + 6, y);
          return barEnd + 6 + labelW + 8;
        }
        ctx.fillStyle = '#0a0a1a';
        ctx.textAlign = 'right';
        ctx.fillText(label, barEnd - 6, y);
        ctx.textAlign = 'left';
        return barEnd + 6;
      };

      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '10px sans-serif';
      ctx.fillText('Gravitational (weaker gravity at altitude):', panelX, barY1);
      ctx.fillStyle = '#34d399';
      const gravBarW = (GRAV_CORRECTION / 50) * barW;
      ctx.fillRect(panelX, barY1 + 4, gravBarW, barH);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px monospace';
      const gravNoteX = drawBarValue(`+${GRAV_CORRECTION.toFixed(1)} \u03bcs/day`, panelX + gravBarW, barY1 + 17);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '9px sans-serif';
      ctx.fillText('(faster)', gravNoteX, barY1 + 17);

      // Velocity effect
      const barY2 = barY1 + barH + 22;
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '10px sans-serif';
      ctx.fillText('Velocity (orbital speed, special relativity):', panelX, barY2);
      ctx.fillStyle = '#f87171';
      const velBarW = Math.abs(VELOCITY_CORRECTION / 50) * barW;
      ctx.fillRect(panelX, barY2 + 4, velBarW, barH);
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 11px monospace';
      const velNoteX = drawBarValue(`${VELOCITY_CORRECTION.toFixed(1)} \u03bcs/day`, panelX + velBarW, barY2 + 17);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '9px sans-serif';
      ctx.fillText('(slower)', velNoteX, barY2 + 17);

      // Net effect
      const barY3 = barY2 + barH + 22;
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '10px sans-serif';
      ctx.fillText('Net relativistic effect:', panelX, barY3);
      ctx.fillStyle = '#f59e0b';
      const netBarW = (NET_CORRECTION / 50) * barW;
      ctx.fillRect(panelX, barY3 + 4, netBarW, barH);
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 11px monospace';
      drawBarValue(`+${NET_CORRECTION.toFixed(1)} \u03bcs/day`, panelX + netBarW, barY3 + 17);

      // Position drift
      const driftY = barY3 + barH + 36;
      const drift = correctionEnabled ? 0 : daysElapsed * DRIFT_PER_DAY_KM;

      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('Position Error Accumulation', panelX, driftY);

      // Drift bar / gauge
      const driftBarY = driftY + 16;
      const maxDrift = 100; // km for full bar
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(panelX, driftBarY, barW, 24);
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1;
      ctx.strokeRect(panelX, driftBarY, barW, 24);

      const driftFrac = Math.min(1, drift / maxDrift);
      const driftColor = correctionEnabled ? '#34d399' : (driftFrac > 0.5 ? '#ef4444' : '#f59e0b');
      ctx.fillStyle = driftColor;
      ctx.fillRect(panelX + 1, driftBarY + 1, (barW - 2) * driftFrac, 22);

      ctx.fillStyle = correctionEnabled ? '#34d399' : '#fff';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        correctionEnabled ? '~0 m error' : `~${drift.toFixed(1)} km error`,
        panelX + barW / 2,
        driftBarY + 16,
      );
      ctx.textAlign = 'left';

      // Days elapsed
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '11px sans-serif';
      ctx.fillText(`Day ${daysElapsed.toFixed(1)} / 10`, panelX, driftBarY + 42);

      // Scale markers
      ctx.font = '9px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.textAlign = 'center';
      for (let km = 0; km <= maxDrift; km += 25) {
        const xm = panelX + (km / maxDrift) * barW;
        ctx.fillText(`${km}km`, xm, driftBarY + 54);
      }
      ctx.textAlign = 'left';

      // Status indicator
      const statusY = driftBarY + 72;
      ctx.fillStyle = correctionEnabled ? 'rgba(52,211,153,0.15)' : 'rgba(239,68,68,0.15)';
      ctx.fillRect(panelX, statusY, barW, 28);
      ctx.fillStyle = correctionEnabled ? '#34d399' : '#ef4444';
      ctx.font = 'bold 12px sans-serif';
      const statusPulse = 0.7 + 0.3 * Math.sin(t * 4);
      ctx.globalAlpha = statusPulse;
      ctx.fillText(
        correctionEnabled ? '\u2713 Relativistic Correction: ON' : '\u2717 Relativistic Correction: OFF',
        panelX + 8,
        statusY + 18,
      );
      ctx.globalAlpha = 1;

      // Drift circle on Earth (when correction off)
      if (!correctionEnabled && drift > 0) {
        const driftR = Math.min(orbitR * 0.8, (drift / 100) * earthR * 3);
        ctx.strokeStyle = `rgba(239,68,68,${0.3 + 0.2 * Math.sin(t * 3)})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(earthCx, earthCy, earthR + driftR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#ef4444';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`\u00b1${drift.toFixed(0)} km`, earthCx, earthCy - earthR - driftR - 6);
      }

      // Title
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('GPS Relativity Correction', 16, 24);

      state.time += 1 / 60;
      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      state.running = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [correctionEnabled]);

  return (
    <div className="w-full space-y-3">
      <div ref={containerRef} className="relative w-full h-[440px] bg-gray-900 rounded-lg overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>
      <div className="flex items-center gap-4 px-1">
        <ToggleButton
          pressed={correctionEnabled}
          onPressedChange={() => setCorrectionEnabled(!correctionEnabled)}
          tone="emerald"
        >
          {correctionEnabled ? 'Correction ON' : 'Correction OFF'}
        </ToggleButton>
        <span className="text-xs text-gray-500">
          Toggle to see the ~10 km/day position drift without relativistic corrections.
        </span>
      </div>
      <p className="text-xs text-gray-500">
        GPS satellites experience +45.85 us/day (gravity) and -7.21 us/day (velocity), net +38.64 us/day correction needed.
      </p>
    </div>
  );
}
