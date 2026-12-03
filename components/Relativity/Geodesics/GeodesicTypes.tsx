'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

// ---------------------------------------------------------------------------
// Geodesic Types
//
// On a Schwarzschild spacetime diagram, show three types of geodesics:
//   - Timelike (massive particles, inside light cone): ds² < 0
//   - Null (photons, on light cone): ds² = 0
//   - Spacelike (outside light cone): ds² > 0
//
// Toggle each type on/off. Dark bg with color coding.
// ---------------------------------------------------------------------------

interface GeodesicTypeInfo {
  label: string;
  color: string;
  dsLabel: string;
  description: string;
}

const GEODESIC_TYPES: Record<string, GeodesicTypeInfo> = {
  timelike: {
    label: 'Timelike',
    color: '#f59e0b',
    dsLabel: 'ds\u00B2 < 0',
    description: 'Massive particles. World lines inside the light cone.',
  },
  null: {
    label: 'Null',
    color: '#22d3ee',
    dsLabel: 'ds\u00B2 = 0',
    description: 'Photons. World lines on the light cone boundary.',
  },
  spacelike: {
    label: 'Spacelike',
    color: '#ef4444',
    dsLabel: 'ds\u00B2 > 0',
    description: 'Tachyonic / forbidden. World lines outside the light cone.',
  },
};

const TYPE_KEYS = ['timelike', 'null', 'spacelike'] as const;

export function GeodesicTypes() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState<Record<string, boolean>>({
    timelike: true,
    null: true,
    spacelike: true,
  });
  const animRef = useRef(0);
  const progressRef = useRef(0);
  const lastTimeRef = useRef(0);

  const toggleType = useCallback((key: string) => {
    setVisible((v) => ({ ...v, [key]: !v[key] }));
  }, []);

  const draw = useCallback(
    (timestamp: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = canvas.width;
      const H = canvas.height;

      // Advance animation
      if (lastTimeRef.current > 0) {
        const dt = (timestamp - lastTimeRef.current) / 1000;
        progressRef.current += dt * 0.4;
        if (progressRef.current > 6) progressRef.current = 0;
      }
      lastTimeRef.current = timestamp;

      const t = progressRef.current;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      const pad = { left: 60, right: 190, top: 40, bottom: 50 };
      const plotW = W - pad.left - pad.right;
      const plotH = H - pad.top - pad.bottom;

      // Coordinate ranges: r from 0 to 20M, t from 0 to 20M
      const rRange = 20;
      const tRange = 20;

      const toX = (r: number) => pad.left + (r / rRange) * plotW;
      const toY = (ct: number) => pad.top + plotH - (ct / tRange) * plotH;

      // --- Draw Schwarzschild coordinate grid ---
      ctx.strokeStyle = '#1e1e3a';
      ctx.lineWidth = 0.5;
      for (let r = 0; r <= rRange; r += 2) {
        const x = toX(r);
        ctx.beginPath();
        ctx.moveTo(x, pad.top);
        ctx.lineTo(x, pad.top + plotH);
        ctx.stroke();
      }
      for (let ct = 0; ct <= tRange; ct += 2) {
        const y = toY(ct);
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();
      }

      // Event horizon at r = 2M
      const ehX = toX(2);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(ehX, pad.top);
      ctx.lineTo(ehX, pad.top + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ef4444';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('r = 2M', ehX, pad.top - 8);

      // --- Draw light cones at several points ---
      const conePoints = [
        [6, 4],
        [10, 8],
        [14, 12],
        [8, 14],
        [12, 6],
      ];
      for (const [r, ct] of conePoints) {
        const cx = toX(r);
        const cy = toY(ct);
        // Light cone opening angle in Schwarzschild coords
        // dt/dr = +/- 1/(1 - 2M/r) for radial null geodesics
        const factor = r > 2 ? 1 / (1 - 2 / r) : 3; // clamp inside horizon
        const coneSize = 15;

        ctx.strokeStyle = 'rgba(34, 211, 238, 0.15)';
        ctx.lineWidth = 1;

        // Future light cone
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + coneSize, cy - coneSize * factor);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - coneSize, cy - coneSize * factor);
        ctx.stroke();

        // Fill the cone region (very faint)
        ctx.fillStyle = 'rgba(34, 211, 238, 0.03)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + coneSize, cy - coneSize * factor);
        ctx.lineTo(cx - coneSize, cy - coneSize * factor);
        ctx.closePath();
        ctx.fill();
      }

      // --- Draw geodesics ---
      const nPts = 200;

      // Null geodesics (photon paths): ds² = 0
      // Radial null: dr/dt = ±(1 - 2M/r)
      if (visible.null) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;

        // Outgoing photon from r=3
        ctx.beginPath();
        let rr = 3;
        for (let i = 0; i <= nPts; i++) {
          const ct = (i / nPts) * tRange;
          const x = toX(rr);
          const y = toY(ct);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          const dr = (1 - 2 / Math.max(rr, 2.01)) * (tRange / nPts);
          rr += dr;
          if (rr > rRange) break;
        }
        ctx.stroke();

        // Ingoing photon from r=18
        ctx.beginPath();
        rr = 18;
        for (let i = 0; i <= nPts; i++) {
          const ct = (i / nPts) * tRange;
          const x = toX(rr);
          const y = toY(ct);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          const dr = -(1 - 2 / Math.max(rr, 2.01)) * (tRange / nPts);
          rr += dr;
          if (rr < 2.01) break;
        }
        ctx.stroke();

        // Orbiting photon at r=3M (circular null geodesic)
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(3), pad.top);
        ctx.lineTo(toX(3), pad.top + plotH);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Timelike geodesics (massive particles): ds² < 0
      if (visible.timelike) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;

        // Bound orbit: oscillating between rmin and rmax
        ctx.beginPath();
        for (let i = 0; i <= nPts; i++) {
          const ct = (i / nPts) * tRange;
          const rr = 10 + 4 * Math.sin(ct * 0.5);
          const x = toX(rr);
          const y = toY(ct);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Radial infall: starts at rest at r=15
        ctx.beginPath();
        let rrFall = 15;
        let vel = 0;
        for (let i = 0; i <= nPts; i++) {
          const ct = (i / nPts) * tRange;
          const x = toX(rrFall);
          const y = toY(ct);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          // Approximate radial infall in Schwarzschild coords
          const accel = -1 / (rrFall * rrFall) * (1 - 2 / Math.max(rrFall, 2.01));
          vel += accel * (tRange / nPts);
          rrFall += vel * (tRange / nPts);
          if (rrFall < 2.01) break;
        }
        ctx.stroke();

        // Stable circular orbit at r = 8M
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(8), pad.top);
        ctx.lineTo(toX(8), pad.top + plotH);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.5)';
        ctx.font = '8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('r = 8M', toX(8), pad.top + plotH + 12);
      }

      // Spacelike geodesics: ds² > 0
      if (visible.spacelike) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;

        // Nearly horizontal lines (large dr, small dt)
        ctx.beginPath();
        for (let i = 0; i <= nPts; i++) {
          const rr = 3 + (i / nPts) * 15;
          const ct = 5 + 0.3 * Math.sin(rr * 0.3);
          const x = toX(rr);
          const y = toY(ct);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Another spacelike curve
        ctx.beginPath();
        for (let i = 0; i <= nPts; i++) {
          const rr = 4 + (i / nPts) * 14;
          const ct = 14 + 0.5 * Math.cos(rr * 0.4);
          const x = toX(rr);
          const y = toY(ct);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // --- Animated particles ---
      const particleFrac = (t % 6) / 6;

      if (visible.timelike) {
        // Particle on bound orbit
        const ct1 = particleFrac * tRange;
        const r1 = 10 + 4 * Math.sin(ct1 * 0.5);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(toX(r1), toY(ct1), 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.3)';
        ctx.beginPath();
        ctx.arc(toX(r1), toY(ct1), 9, 0, Math.PI * 2);
        ctx.fill();
      }

      if (visible.null) {
        // Particle on outgoing null
        let rr2 = 3;
        const targetCt = particleFrac * tRange;
        for (let i = 0; i < nPts; i++) {
          const ct = (i / nPts) * tRange;
          if (ct >= targetCt) break;
          const dr = (1 - 2 / Math.max(rr2, 2.01)) * (tRange / nPts);
          rr2 += dr;
        }
        if (rr2 < rRange) {
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.arc(toX(rr2), toY(targetCt), 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(34, 211, 238, 0.3)';
          ctx.beginPath();
          ctx.arc(toX(rr2), toY(targetCt), 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // --- Axes ---
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, pad.top);
      ctx.lineTo(pad.left, pad.top + plotH);
      ctx.lineTo(pad.left + plotW, pad.top + plotH);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      for (let r = 0; r <= rRange; r += 4) {
        ctx.fillText(String(r), toX(r), pad.top + plotH + 16);
      }
      ctx.textAlign = 'right';
      for (let ct = 0; ct <= tRange; ct += 4) {
        ctx.fillText(String(ct), pad.left - 6, toY(ct) + 3);
      }

      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('r / M', pad.left + plotW / 2, H - pad.bottom + 30);

      ctx.save();
      ctx.translate(18, pad.top + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('ct / M', 0, 0);
      ctx.restore();

      // --- Info panel (right side) ---
      const infoX = W - pad.right + 16;
      let infoY = pad.top + 10;

      ctx.fillStyle = '#d4d4d8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Geodesic Types', infoX, infoY);

      infoY += 24;
      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px sans-serif';
      ctx.fillText('Schwarzschild Spacetime', infoX, infoY);

      infoY += 28;
      for (const key of TYPE_KEYS) {
        const info = GEODESIC_TYPES[key];
        const isOn = visible[key];

        // Color swatch
        ctx.fillStyle = isOn ? info.color : '#374151';
        ctx.fillRect(infoX, infoY - 8, 14, 14);

        // Check mark
        if (isOn) {
          ctx.fillStyle = '#0a0a1a';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('\u2713', infoX + 7, infoY + 2);
        }

        // Label
        ctx.fillStyle = isOn ? info.color : '#6b7280';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(info.label, infoX + 20, infoY + 2);

        // ds² label
        ctx.fillStyle = isOn ? '#d4d4d8' : '#4b5563';
        ctx.font = '10px monospace';
        ctx.fillText(info.dsLabel, infoX + 20, infoY + 16);

        // Description
        ctx.fillStyle = '#6b7280';
        ctx.font = '9px sans-serif';
        const words = info.description.split(' ');
        let line = '';
        let ly = infoY + 30;
        for (const word of words) {
          if ((line + word).length > 28) {
            ctx.fillText(line, infoX + 20, ly);
            ly += 12;
            line = word + ' ';
          } else {
            line += word + ' ';
          }
        }
        if (line) ctx.fillText(line, infoX + 20, ly);

        infoY = ly + 20;
      }

      // Metric signature reminder
      infoY += 8;
      ctx.fillStyle = '#4b5563';
      ctx.font = '9px monospace';
      ctx.fillText('ds\u00B2 = -(1-2M/r)dt\u00B2', infoX, infoY);
      infoY += 12;
      ctx.fillText('  + (1-2M/r)\u207B\u00B9dr\u00B2', infoX, infoY);
      infoY += 12;
      ctx.fillText('  + r\u00B2d\u03A9\u00B2', infoX, infoY);

      animRef.current = requestAnimationFrame(draw);
    },
    [visible],
  );

  useEffect(() => {
    lastTimeRef.current = 0;
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  // Canvas sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * 2;
      canvas.height = rect.height * 2;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.scale(2, 2);
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ height: 450 }}
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-foreground/80">
            Show:
          </span>
          {TYPE_KEYS.map((key) => {
            const info = GEODESIC_TYPES[key];
            const isOn = visible[key];
            return (
              <button
                key={key}
                onClick={() => toggleType(key)}
                className={`px-3 py-1.5 rounded-md text-sm transition-colors flex items-center gap-2 ${
                  isOn
                    ? 'border'
                    : 'bg-secondary text-gray-500 border border-transparent'
                }`}
                style={
                  isOn
                    ? {
                        backgroundColor: info.color + '20',
                        color: info.color,
                        borderColor: info.color + '60',
                      }
                    : undefined
                }
              >
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{ backgroundColor: isOn ? info.color : '#6b7280' }}
                />
                {info.label}
                <span className="text-xs opacity-60">({info.dsLabel})</span>
              </button>
            );
          })}
        </div>

        <div className="bg-gray-100 dark:bg-gray-900/60 rounded p-3 font-mono text-xs text-gray-300 space-y-1">
          <div>
            ds{'\u00B2'} = -( 1 - 2M/r )c{'\u00B2'}dt{'\u00B2'} + ( 1 - 2M/r ){'\u207B'}{'\u00B9'}dr{'\u00B2'} + r{'\u00B2'}d{'\u03A9'}{'\u00B2'}
          </div>
          <div className="text-gray-500">
            The sign of ds{'\u00B2'} along a worldline determines its causal character:
            timelike (inside light cone), null (on light cone), or spacelike (outside).
          </div>
        </div>
      </div>
    </div>
  );
}
