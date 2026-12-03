'use client';

import React, { useRef, useEffect, useState } from 'react';

export function ObservableUniverse() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [showLabels, setShowLabels] = useState(true);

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

    let animId: number;
    let time = 0;

    const draw = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = W / dpr;
      const h = H / dpr;

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      // Conformal spacetime diagram
      // X-axis: comoving distance (chi), Y-axis: conformal time (eta)
      const padLeft = 60;
      const padRight = 30;
      const padTop = 40;
      const padBottom = 50;
      const plotW = w - padLeft - padRight;
      const plotH = h - padTop - padBottom;

      // Conformal time range: 0 (big bang) to ~3.3 (far future)
      // Comoving distance: -47 to 47 Gly (symmetric about us)
      const etaMin = 0;
      const etaMax = 3.3;
      const chiMax = 47;

      const toX = (chi: number) => padLeft + plotW / 2 + (chi / chiMax) * (plotW / 2);
      const toY = (eta: number) => padTop + plotH - ((eta - etaMin) / (etaMax - etaMin)) * plotH;

      // Current conformal time (approximately)
      const etaNow = 3.15;
      // Conformal time at CMB (recombination, z~1100)
      const etaCMB = 0.065;
      // Particle horizon: chi = eta_now (in conformal coords)
      // In comoving distance: ~46.3 Gly
      const chiParticle = 46.3;
      // Event horizon: chi = eta_max - eta_now
      const chiEvent = (etaMax - etaNow) * (chiMax / etaMax) * 3;

      // Shade observable universe region (past light cone from us at now)
      // Past light cone: chi = +/- (eta_now - eta) scaled
      ctx.fillStyle = 'rgba(245,158,11,0.04)';
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(etaNow));
      const nSteps = 100;
      for (let i = 0; i <= nSteps; i++) {
        const eta = etaNow - (i / nSteps) * etaNow;
        const chi = (etaNow - eta) * (chiParticle / etaNow);
        ctx.lineTo(toX(chi), toY(eta));
      }
      for (let i = nSteps; i >= 0; i--) {
        const eta = etaNow - (i / nSteps) * etaNow;
        const chi = -(etaNow - eta) * (chiParticle / etaNow);
        ctx.lineTo(toX(chi), toY(eta));
      }
      ctx.closePath();
      ctx.fill();

      // Shade event horizon region (future light cone to infinity)
      ctx.fillStyle = 'rgba(6,182,212,0.03)';
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(etaNow));
      for (let i = 0; i <= nSteps; i++) {
        const eta = etaNow + (i / nSteps) * (etaMax - etaNow);
        const chi = (eta - etaNow) * (chiEvent / (etaMax - etaNow));
        if (chi > chiMax) break;
        ctx.lineTo(toX(chi), toY(eta));
      }
      ctx.lineTo(toX(0), toY(etaMax));
      for (let i = nSteps; i >= 0; i--) {
        const eta = etaNow + (i / nSteps) * (etaMax - etaNow);
        const chi = -(eta - etaNow) * (chiEvent / (etaMax - etaNow));
        if (-chi > chiMax) continue;
        ctx.lineTo(toX(chi), toY(eta));
      }
      ctx.closePath();
      ctx.fill();

      // Grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let chi = -40; chi <= 40; chi += 10) {
        const x = toX(chi);
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + plotH);
        ctx.stroke();
      }
      for (let eta = 0; eta <= 3; eta += 0.5) {
        const y = toY(eta);
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();
      }

      // Our worldline (chi = 0)
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(0));
      ctx.lineTo(toX(0), toY(etaMax));
      ctx.stroke();

      // Past light cone (particle horizon boundary)
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 3]);
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(etaNow));
      for (let i = 0; i <= nSteps; i++) {
        const eta = etaNow - (i / nSteps) * etaNow;
        const chi = (etaNow - eta) * (chiParticle / etaNow);
        ctx.lineTo(toX(Math.min(chi, chiMax)), toY(eta));
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(etaNow));
      for (let i = 0; i <= nSteps; i++) {
        const eta = etaNow - (i / nSteps) * etaNow;
        const chi = -(etaNow - eta) * (chiParticle / etaNow);
        ctx.lineTo(toX(Math.max(chi, -chiMax)), toY(eta));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Future light cone (event horizon boundary)
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(etaNow));
      for (let i = 0; i <= nSteps; i++) {
        const eta = etaNow + (i / nSteps) * (etaMax - etaNow);
        const chi = (eta - etaNow) * (chiEvent / (etaMax - etaNow));
        if (chi > chiMax) break;
        ctx.lineTo(toX(chi), toY(eta));
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(etaNow));
      for (let i = 0; i <= nSteps; i++) {
        const eta = etaNow + (i / nSteps) * (etaMax - etaNow);
        const chi = -(eta - etaNow) * (chiEvent / (etaMax - etaNow));
        if (-chi > chiMax) continue;
        ctx.lineTo(toX(chi), toY(eta));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // CMB surface
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(padLeft, toY(etaCMB));
      ctx.lineTo(padLeft + plotW, toY(etaCMB));
      ctx.stroke();
      ctx.setLineDash([]);

      // "Now" line
      ctx.strokeStyle = 'rgba(245,158,11,0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(padLeft, toY(etaNow));
      ctx.lineTo(padLeft + plotW, toY(etaNow));
      ctx.stroke();
      ctx.setLineDash([]);

      // Big Bang line (eta = 0)
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padLeft, toY(0));
      ctx.lineTo(padLeft + plotW, toY(0));
      ctx.stroke();

      // Pulsing observer dot
      const pulse = 0.5 + 0.5 * Math.sin(time * 3);
      ctx.beginPath();
      ctx.arc(toX(0), toY(etaNow), 5 + pulse * 2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245,158,11,${0.7 + pulse * 0.3})`;
      ctx.fill();

      if (showLabels) {
        // Labels
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';

        // Observer
        ctx.fillStyle = '#f59e0b';
        ctx.fillText('Us (now)', toX(0) + 10, toY(etaNow) - 4);

        // Particle horizon
        ctx.fillStyle = '#f59e0b';
        ctx.fillText('Particle Horizon', toX(chiParticle * 0.45) + 4, toY(etaNow * 0.55) - 6);
        ctx.font = '9px sans-serif';
        ctx.fillStyle = 'rgba(245,158,11,0.6)';
        ctx.fillText('(past light cone)', toX(chiParticle * 0.45) + 4, toY(etaNow * 0.55) + 6);

        // Event horizon
        ctx.font = '11px sans-serif';
        ctx.fillStyle = '#06b6d4';
        ctx.textAlign = 'right';
        ctx.fillText('Event Horizon', toX(-chiEvent * 0.3) - 4, toY(etaNow + (etaMax - etaNow) * 0.4));
        ctx.font = '9px sans-serif';
        ctx.fillStyle = 'rgba(6,182,212,0.6)';
        ctx.fillText('(future light cone)', toX(-chiEvent * 0.3) - 4, toY(etaNow + (etaMax - etaNow) * 0.4) + 12);

        // CMB
        ctx.font = '11px sans-serif';
        ctx.fillStyle = '#ef4444';
        ctx.textAlign = 'right';
        ctx.fillText('CMB Surface (z \u2248 1100)', padLeft + plotW - 4, toY(etaCMB) - 6);

        // Big Bang
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.textAlign = 'left';
        ctx.fillText('Big Bang (\u03b7 = 0)', padLeft + 4, toY(0) - 6);

        // Now line
        ctx.fillStyle = 'rgba(245,158,11,0.5)';
        ctx.textAlign = 'right';
        ctx.fillText('Present', padLeft + plotW - 4, toY(etaNow) + 14);

        // Observable universe region
        ctx.font = '10px sans-serif';
        ctx.fillStyle = 'rgba(245,158,11,0.3)';
        ctx.textAlign = 'center';
        ctx.fillText('Observable', toX(0), toY(etaNow * 0.5) - 6);
        ctx.fillText('Universe', toX(0), toY(etaNow * 0.5) + 6);
      }

      // Axes
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padLeft, padTop);
      ctx.lineTo(padLeft, padTop + plotH);
      ctx.lineTo(padLeft + plotW, padTop + plotH);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      for (let chi = -40; chi <= 40; chi += 20) {
        ctx.fillText(`${chi}`, toX(chi), padTop + plotH + 18);
      }
      ctx.fillText('Comoving Distance (Gly)', padLeft + plotW / 2, h - 4);

      ctx.textAlign = 'right';
      ctx.fillText('0', padLeft - 8, toY(0) + 4);
      ctx.fillText(`${etaNow.toFixed(1)}`, padLeft - 8, toY(etaNow) + 4);

      ctx.save();
      ctx.translate(14, padTop + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('Conformal Time \u03b7', 0, 0);
      ctx.restore();

      // Title
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Observable Universe & Horizons', 16, 24);

      time += 1 / 60;
      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [showLabels]);

  return (
    <div className="w-full space-y-3">
      <div ref={containerRef} className="relative w-full h-[450px] bg-gray-900 rounded-lg overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>
      <div className="flex items-center gap-4 px-1">
        <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer">
          <input
            type="checkbox"
            checked={showLabels}
            onChange={(e) => setShowLabels(e.target.checked)}
            className="accent-primary"
          />
          Show labels
        </label>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1">
            <span className="w-3 h-0.5 bg-amber-500 inline-block" style={{ borderBottom: '2px dashed #f59e0b' }} />
            <span className="text-amber-400">Particle horizon</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-0.5 inline-block" style={{ borderBottom: '2px dashed #06b6d4' }} />
            <span className="text-cyan-400">Event horizon</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-0.5 inline-block" style={{ borderBottom: '2px dashed #ef4444' }} />
            <span className="text-red-400">CMB</span>
          </span>
        </div>
      </div>
      <p className="text-xs text-gray-500">
        Conformal spacetime diagram. The particle horizon bounds what we can see; the event horizon bounds what we can ever reach.
      </p>
    </div>
  );
}
