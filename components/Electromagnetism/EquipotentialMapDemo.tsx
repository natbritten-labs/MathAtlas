'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Charge {
  x: number;
  y: number;
  q: number;
}

const PRESETS: { label: string; charges: Charge[] }[] = [
  { label: 'Single +', charges: [{ x: 0, y: 0, q: 1 }] },
  { label: 'Dipole', charges: [{ x: -1.2, y: 0, q: 1 }, { x: 1.2, y: 0, q: -1 }] },
];

export function EquipotentialMapDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [charges, setCharges] = useState<Charge[]>(PRESETS[1].charges);
  const [placeSign, setPlaceSign] = useState<1 | -1>(1);
  const [hoverV, setHoverV] = useState<string | null>(null);

  const W = 700;
  const H = 500;
  const pad = 40;
  const xRange = [-4, 4] as const;
  const yRange = [-3, 3] as const;

  const toCanvasX = useCallback((x: number) => pad + ((x - xRange[0]) / (xRange[1] - xRange[0])) * (W - 2 * pad), []);
  const toCanvasY = useCallback((y: number) => pad + ((yRange[1] - y) / (yRange[1] - yRange[0])) * (H - 2 * pad), []);
  const fromCanvasX = useCallback((cx: number) => xRange[0] + ((cx - pad) / (W - 2 * pad)) * (xRange[1] - xRange[0]), []);
  const fromCanvasY = useCallback((cy: number) => yRange[1] - ((cy - pad) / (H - 2 * pad)) * (yRange[1] - yRange[0]), []);

  const voltage = useCallback((x: number, y: number, cs: Charge[]) => {
    let v = 0;
    for (const c of cs) {
      const r = Math.sqrt((x - c.x) ** 2 + (y - c.y) ** 2);
      if (r < 0.05) return NaN;
      v += c.q / r;
    }
    return v;
  }, []);

  const eField = useCallback((x: number, y: number, cs: Charge[]): [number, number] => {
    let ex = 0;
    let ey = 0;
    for (const c of cs) {
      const dx = x - c.x;
      const dy = y - c.y;
      const r2 = dx * dx + dy * dy;
      if (r2 < 0.002) return [0, 0];
      const r3 = Math.pow(r2, 1.5);
      ex += c.q * dx / r3;
      ey += c.q * dy / r3;
    }
    return [ex, ey];
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Compute voltage grid for contours
    const gw = 160;
    const gh = 120;
    const grid: number[][] = [];
    for (let j = 0; j < gh; j++) {
      const row: number[] = [];
      for (let i = 0; i < gw; i++) {
        const x = xRange[0] + (i / (gw - 1)) * (xRange[1] - xRange[0]);
        const y = yRange[1] - (j / (gh - 1)) * (yRange[1] - yRange[0]);
        row.push(voltage(x, y, charges));
      }
      grid.push(row);
    }

    // Draw equipotential contours via marching
    const levels = [-3, -2, -1.5, -1, -0.5, -0.2, 0, 0.2, 0.5, 1, 1.5, 2, 3];
    for (const level of levels) {
      const t = Math.max(0, Math.min(1, (level + 3) / 6));
      const r = Math.floor(60 + t * 120);
      const g = Math.floor(100 + (1 - Math.abs(t - 0.5) * 2) * 155);
      const b = Math.floor(255 - t * 195);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.6)`;
      ctx.lineWidth = level === 0 ? 1.5 : 0.8;
      for (let j = 0; j < gh - 1; j++) {
        for (let i = 0; i < gw - 1; i++) {
          const vals = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
          const above = vals.map(v => (isNaN(v) ? false : v > level));
          if (above.every(Boolean) || above.every(a => !a)) continue;
          const cx = pad + (i / (gw - 1)) * (W - 2 * pad);
          const cy = pad + (j / (gh - 1)) * (H - 2 * pad);
          const dx = (W - 2 * pad) / (gw - 1);
          const dy = (H - 2 * pad) / (gh - 1);
          // Simple threshold crossing segments
          const pts: [number, number][] = [];
          const edges: [number, number, number, number][] = [
            [cx, cy, cx + dx, cy], [cx + dx, cy, cx + dx, cy + dy],
            [cx + dx, cy + dy, cx, cy + dy], [cx, cy + dy, cx, cy],
          ];
          for (let e = 0; e < 4; e++) {
            const v0 = vals[e];
            const v1 = vals[(e + 1) % 4];
            if (isNaN(v0) || isNaN(v1)) continue;
            if ((v0 > level) !== (v1 > level)) {
              const frac = (level - v0) / (v1 - v0);
              const px = edges[e][0] + frac * (edges[e][2] - edges[e][0]);
              const py = edges[e][1] + frac * (edges[e][3] - edges[e][1]);
              pts.push([px, py]);
            }
          }
          if (pts.length >= 2) {
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            ctx.lineTo(pts[1][0], pts[1][1]);
            ctx.stroke();
          }
        }
      }
    }

    // Draw E-field arrows on a coarse grid
    const arrowStep = 0.5;
    for (let x = xRange[0] + arrowStep / 2; x <= xRange[1]; x += arrowStep) {
      for (let y = yRange[0] + arrowStep / 2; y <= yRange[1]; y += arrowStep) {
        const [ex, ey] = eField(x, y, charges);
        const mag = Math.sqrt(ex * ex + ey * ey);
        if (mag < 0.01 || mag > 50) continue;
        const len = Math.min(12, 3 + Math.log(1 + mag) * 4);
        const nx = ex / mag;
        const ny = ey / mag;
        const sx = toCanvasX(x);
        const sy = toCanvasY(y);
        const tipX = sx + nx * len;
        const tipY = sy - ny * len;
        ctx.strokeStyle = `rgba(200, 180, 255, ${Math.min(0.7, 0.15 + mag * 0.05)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        // Arrowhead
        const ax = -ny * 2.5;
        const ay = -nx * 2.5;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - nx * 4 + ax, tipY + ny * 4 + ay);
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - nx * 4 - ax, tipY + ny * 4 - ay);
        ctx.stroke();
      }
    }

    // Draw charges
    for (const c of charges) {
      const cx = toCanvasX(c.x);
      const cy = toCanvasY(c.y);
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fillStyle = c.q > 0 ? '#a855f7' : '#3b82f6';
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.q > 0 ? '+' : '\u2212', cx, cy);
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Equipotential Map with E-field Arrows', W / 2, 10);

    // Hover voltage
    if (hoverV) {
      ctx.fillStyle = '#a78bfa';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(hoverV, W - pad, 14);
    }
  }, [charges, hoverV, toCanvasX, toCanvasY, voltage, eField]);

  useEffect(() => { draw(); }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) * (W / rect.width);
    const cy = (e.clientY - rect.top) * (H / rect.height);
    const x = fromCanvasX(cx);
    const y = fromCanvasY(cy);
    setCharges(prev => [...prev, { x, y, q: placeSign }]);
  }, [fromCanvasX, fromCanvasY, placeSign]);

  const handleMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) * (W / rect.width);
    const cy = (e.clientY - rect.top) * (H / rect.height);
    const x = fromCanvasX(cx);
    const y = fromCanvasY(cy);
    const v = voltage(x, y, charges);
    setHoverV(isNaN(v) ? null : `V = ${v.toFixed(2)}`);
  }, [fromCanvasX, fromCanvasY, voltage, charges]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-crosshair"
        onClick={handleClick}
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverV(null)}
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-sm font-medium text-foreground/80">Preset:</label>
          {PRESETS.map((p, i) => (
            <ActionButton primary size="default" onClick={() => setCharges([...p.charges])} key={i}>{p.label}</ActionButton>
          ))}
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-sm text-muted-foreground">Place:</span>
            <ToggleButton
              pressed={placeSign === 1}
              onPressedChange={() => setPlaceSign(1)}
              size="default"
              className="font-bold"
            >+</ToggleButton>
            <ToggleButton
              pressed={placeSign === -1}
              onPressedChange={() => setPlaceSign(-1)}
              tone="blue"
              size="default"
              className="font-bold"
            >&minus;</ToggleButton>
          </div>
          <ActionButton onClick={() => setCharges([])} size="default">Clear</ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Click to place charges. Contour lines show equipotentials (blue = negative, white = zero, purple = positive).
          E-field arrows are always perpendicular to equipotential lines and point from high to low potential.
        </p>
      </div>
    </div>
  );
}
