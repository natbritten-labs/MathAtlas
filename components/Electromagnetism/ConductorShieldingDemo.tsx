'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

type Mode = 'internal' | 'external' | 'both';

const W = 700;
const H = 500;
const CX = W / 2;
const CY = H / 2;
const INNER_R = 80;
const OUTER_R = 120;
const RANGE = 4;
const LINES_PER_CHARGE = 14;
const STEP = 0.03;
const MAX_STEPS = 700;

interface Charge {
  x: number;
  y: number;
  q: number;
}

export function ConductorShieldingDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>('internal');

  const toCanvas = useCallback((x: number, y: number): [number, number] => {
    return [CX + (x / RANGE) * (W / 2), CY - (y / RANGE) * (H / 2)];
  }, []);

  const getCharges = useCallback((m: Mode): Charge[] => {
    const charges: Charge[] = [];
    if (m === 'internal' || m === 'both') {
      charges.push({ x: -0.3, y: 0.2, q: 1 });
    }
    if (m === 'external' || m === 'both') {
      charges.push({ x: 3, y: 0, q: 1 });
    }
    return charges;
  }, []);

  const inConductor = useCallback((x: number, y: number): boolean => {
    const r = Math.sqrt(x * x + y * y);
    const rInner = (INNER_R / (W / 2)) * RANGE;
    const rOuter = (OUTER_R / (W / 2)) * RANGE;
    return r >= rInner && r <= rOuter;
  }, []);

  const inCavity = useCallback((x: number, y: number): boolean => {
    const r = Math.sqrt(x * x + y * y);
    const rInner = (INNER_R / (W / 2)) * RANGE;
    return r < rInner;
  }, []);

  const eField = useCallback(
    (px: number, py: number, charges: Charge[]): [number, number] => {
      if (inConductor(px, py)) return [0, 0];

      let ex = 0;
      let ey = 0;

      for (const c of charges) {
        const dx = px - c.x;
        const dy = py - c.y;
        const r2 = dx * dx + dy * dy;
        if (r2 < 0.001) return [0, 0];
        const r = Math.sqrt(r2);
        const emag = c.q / r2;
        ex += emag * (dx / r);
        ey += emag * (dy / r);
      }

      // Induced charges on conductor surfaces (simplified model)
      // Internal charge induces -q on inner surface, +q on outer surface
      const hasInternal = charges.some((c) => inCavity(c.x, c.y));
      if (hasInternal) {
        const innerQ = -1;
        const outerQ = 1;
        const rInner = (INNER_R / (W / 2)) * RANGE;
        const rOuter = (OUTER_R / (W / 2)) * RANGE;

        // Approximate induced charge as ring of point charges
        const nInduced = 24;
        for (let i = 0; i < nInduced; i++) {
          const a = (i / nInduced) * 2 * Math.PI;
          // Inner surface induced charge
          const ix = rInner * Math.cos(a);
          const iy = rInner * Math.sin(a);
          const dxi = px - ix;
          const dyi = py - iy;
          const ri2 = dxi * dxi + dyi * dyi;
          if (ri2 > 0.001) {
            const ri = Math.sqrt(ri2);
            const eim = (innerQ / nInduced) / ri2;
            ex += eim * (dxi / ri);
            ey += eim * (dyi / ri);
          }
          // Outer surface induced charge
          const ox = rOuter * Math.cos(a);
          const oy = rOuter * Math.sin(a);
          const dxo = px - ox;
          const dyo = py - oy;
          const ro2 = dxo * dxo + dyo * dyo;
          if (ro2 > 0.001) {
            const ro = Math.sqrt(ro2);
            const eom = (outerQ / nInduced) / ro2;
            ex += eom * (dxo / ro);
            ey += eom * (dyo / ro);
          }
        }
      }

      return [ex, ey];
    },
    [inConductor, inCavity],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Draw conductor shell (gray ring)
    ctx.beginPath();
    ctx.arc(CX, CY, OUTER_R, 0, 2 * Math.PI);
    ctx.fillStyle = '#374151';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(CX, CY, INNER_R, 0, 2 * Math.PI);
    ctx.fillStyle = '#0a0a1a';
    ctx.fill();

    // Conductor border
    ctx.beginPath();
    ctx.arc(CX, CY, OUTER_R, 0, 2 * Math.PI);
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CX, CY, INNER_R, 0, 2 * Math.PI);
    ctx.stroke();

    // E = 0 label inside conductor
    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const midR = (INNER_R + OUTER_R) / 2;
    ctx.fillText('E = 0', CX + midR * 0.7, CY - midR * 0.7);

    // Induced charges on surfaces
    const charges = getCharges(mode);
    const hasInternal = charges.some((c) => inCavity(c.x, c.y));

    if (hasInternal) {
      // Induced negative on inner surface
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 2 * Math.PI;
        const ix = CX + (INNER_R - 4) * Math.cos(a);
        const iy = CY + (INNER_R - 4) * Math.sin(a);
        ctx.fillStyle = '#c4b5fd';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('\u2212', ix, iy);
      }
      // Induced positive on outer surface
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 2 * Math.PI;
        const ox = CX + (OUTER_R + 6) * Math.cos(a);
        const oy = CY + (OUTER_R + 6) * Math.sin(a);
        ctx.fillStyle = '#a855f7';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', ox, oy);
      }
    }

    // Draw field lines (only in vacuum regions)
    const positives = charges.filter((c) => c.q > 0);
    ctx.lineWidth = 1.2;

    for (const src of positives) {
      for (let i = 0; i < LINES_PER_CHARGE; i++) {
        const angle = (i / LINES_PER_CHARGE) * 2 * Math.PI;
        let lx = src.x + 0.08 * Math.cos(angle);
        let ly = src.y + 0.08 * Math.sin(angle);

        ctx.beginPath();
        const [sx, sy] = toCanvas(lx, ly);
        ctx.moveTo(sx, sy);
        ctx.strokeStyle = 'rgba(168, 130, 255, 0.55)';

        let prevInConductor = false;
        for (let s = 0; s < MAX_STEPS; s++) {
          const [efx, efy] = eField(lx, ly, charges);
          const emag = Math.sqrt(efx * efx + efy * efy);
          if (emag < 0.0005) break;
          lx += STEP * (efx / emag);
          ly += STEP * (efy / emag);
          if (Math.abs(lx) > RANGE || Math.abs(ly) > RANGE) break;

          const nowInConductor = inConductor(lx, ly);
          if (nowInConductor && !prevInConductor) {
            // entering conductor, stop this segment
            ctx.stroke();
            ctx.beginPath();
            prevInConductor = true;
            continue;
          }
          if (!nowInConductor && prevInConductor) {
            // exiting conductor, start new segment
            const [nx, ny] = toCanvas(lx, ly);
            ctx.moveTo(nx, ny);
            prevInConductor = false;
            continue;
          }
          if (nowInConductor) continue;

          const [cx2, cy2] = toCanvas(lx, ly);
          ctx.lineTo(cx2, cy2);
          prevInConductor = false;
        }
        ctx.stroke();
      }
    }

    // Draw charges
    for (const c of charges) {
      const [chx, chy] = toCanvas(c.x, c.y);
      ctx.beginPath();
      ctx.arc(chx, chy, 12, 0, 2 * Math.PI);
      ctx.fillStyle = c.q > 0 ? '#a855f7' : '#c4b5fd';
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.q > 0 ? '+' : '\u2212', chx, chy);
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Conductor Shielding (Faraday Cage)', W / 2, 10);

    // Mode label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    const modeLabel = mode === 'internal' ? 'Charge inside cavity' : mode === 'external' ? 'External charge (shielded inside)' : 'Both charges present';
    ctx.fillText(modeLabel, 14, H - 20);
  }, [mode, toCanvas, eField, getCharges, inConductor, inCavity]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-foreground/80">Mode:</span>
          {([['internal', 'Internal Charge'], ['external', 'External Charge'], ['both', 'Both']] as const).map(
            ([key, label]) => (
              <ToggleButton
                pressed={mode === key}
                onPressedChange={() => setMode(key)}
                size="default"
                key={key}
              >
                {label}
              </ToggleButton>
            ),
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          The conducting shell (gray region) has E = 0 inside the material. An internal charge induces opposite charge on the inner surface and equal charge on the outer surface. External fields cannot penetrate the cavity.
        </p>
      </div>
    </div>
  );
}
