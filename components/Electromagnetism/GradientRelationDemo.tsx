'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

export function GradientRelationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [show3D, setShow3D] = useState(false);

  const W = 700;
  const H = 500;
  const pad = 40;
  const xRange = [-3.5, 3.5] as const;
  const yRange = [-2.5, 2.5] as const;

  // Dipole charges
  const charges = [
    { x: -1.0, y: 0, q: 1 },
    { x: 1.0, y: 0, q: -1 },
  ];

  const voltage = useCallback((x: number, y: number) => {
    let v = 0;
    for (const c of charges) {
      const r = Math.sqrt((x - c.x) ** 2 + (y - c.y) ** 2);
      if (r < 0.05) return NaN;
      v += c.q / r;
    }
    return v;
  }, []);

  const gradient = useCallback((x: number, y: number): [number, number] => {
    const h = 0.02;
    const vx = (voltage(x + h, y) - voltage(x - h, y)) / (2 * h);
    const vy = (voltage(x, y + h) - voltage(x, y - h)) / (2 * h);
    return [vx, vy];
  }, [voltage]);

  const toCanvasX = useCallback((x: number) => pad + ((x - xRange[0]) / (xRange[1] - xRange[0])) * (W - 2 * pad), []);
  const toCanvasY = useCallback((y: number) => pad + ((yRange[1] - y) / (yRange[1] - yRange[0])) * (H - 2 * pad), []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    if (show3D) {
      // Pseudo-3D surface view: project V as height
      const isoAngle = 0.6;
      const cosA = Math.cos(isoAngle);
      const sinA = Math.sin(isoAngle);
      const scaleH = 25;
      const cx = W / 2;
      const cy = H / 2 + 40;
      const gridN = 50;

      const project = (x: number, y: number, z: number): [number, number] => {
        const px = cx + x * 45 - y * 30 * cosA;
        const py = cy + y * 20 * sinA - z * scaleH;
        return [px, py];
      };

      // Draw surface as wireframe from back to front
      for (let j = gridN; j >= 0; j--) {
        const y = yRange[0] + (j / gridN) * (yRange[1] - yRange[0]);
        ctx.beginPath();
        let started = false;
        for (let i = 0; i <= gridN; i++) {
          const x = xRange[0] + (i / gridN) * (xRange[1] - xRange[0]);
          let v = voltage(x, y);
          if (isNaN(v)) { started = false; continue; }
          v = Math.max(-3, Math.min(3, v));
          const [px, py] = project(x, y, v);
          const t = (v + 3) / 6;
          const r = Math.floor(60 + t * 140);
          const g = Math.floor(100 + (1 - Math.abs(t - 0.5) * 2) * 155);
          const b = Math.floor(255 - t * 195);
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.5)`;
          if (!started) { ctx.moveTo(px, py); started = true; } else { ctx.lineTo(px, py); }
        }
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }

      // Draw E-field arrows on the surface
      const arrowStep = 0.8;
      for (let x = xRange[0] + arrowStep; x < xRange[1]; x += arrowStep) {
        for (let y = yRange[0] + arrowStep; y < yRange[1]; y += arrowStep) {
          const v = voltage(x, y);
          if (isNaN(v) || Math.abs(v) > 3) continue;
          const [gx, gy] = gradient(x, y);
          const mag = Math.sqrt(gx * gx + gy * gy);
          if (mag < 0.05 || mag > 30) continue;
          const vClamped = Math.max(-3, Math.min(3, v));
          const [sx, sy] = project(x, y, vClamped);
          // E = -grad V, so arrow goes downhill
          const ex = -gx / mag;
          const ey = -gy / mag;
          const vNext = voltage(x + ex * 0.3, y + ey * 0.3);
          const vn = isNaN(vNext) ? vClamped : Math.max(-3, Math.min(3, vNext));
          const [tx, ty] = project(x + ex * 0.3, y + ey * 0.3, vn);
          const dx = tx - sx;
          const dy = ty - sy;
          const dl = Math.sqrt(dx * dx + dy * dy);
          if (dl < 1) continue;
          const len = Math.min(15, dl);
          const ndx = (dx / dl) * len;
          const ndy = (dy / dl) * len;
          ctx.strokeStyle = 'rgba(255, 200, 80, 0.7)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + ndx, sy + ndy);
          ctx.stroke();
          // Arrowhead
          const ax = -ndy * 0.25;
          const ay = ndx * 0.25;
          ctx.beginPath();
          ctx.moveTo(sx + ndx, sy + ndy);
          ctx.lineTo(sx + ndx * 0.65 + ax, sy + ndy * 0.65 + ay);
          ctx.moveTo(sx + ndx, sy + ndy);
          ctx.lineTo(sx + ndx * 0.65 - ax, sy + ndy * 0.65 - ay);
          ctx.stroke();
        }
      }

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('3D Potential Surface: V(x,y) as height, E arrows point downhill', W / 2, 20);
    } else {
      // 2D contour + gradient arrows view
      const gw = 140;
      const gh = 100;
      const grid: number[][] = [];
      for (let j = 0; j < gh; j++) {
        const row: number[] = [];
        for (let i = 0; i < gw; i++) {
          const x = xRange[0] + (i / (gw - 1)) * (xRange[1] - xRange[0]);
          const y = yRange[1] - (j / (gh - 1)) * (yRange[1] - yRange[0]);
          row.push(voltage(x, y));
        }
        grid.push(row);
      }

      // Draw contour lines
      const levels = [-2, -1.5, -1, -0.5, -0.2, 0, 0.2, 0.5, 1, 1.5, 2];
      for (const level of levels) {
        const t = (level + 2) / 4;
        const r = Math.floor(60 + t * 140);
        const g = Math.floor(120 + (1 - Math.abs(t - 0.5) * 2) * 130);
        const b = Math.floor(255 - t * 195);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.6)`;
        ctx.lineWidth = level === 0 ? 1.5 : 0.8;
        for (let j = 0; j < gh - 1; j++) {
          for (let i = 0; i < gw - 1; i++) {
            const vals = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
            const above = vals.map(v => (isNaN(v) ? false : v > level));
            if (above.every(Boolean) || above.every(a => !a)) continue;
            const lx = pad + (i / (gw - 1)) * (W - 2 * pad);
            const ly = pad + (j / (gh - 1)) * (H - 2 * pad);
            const dx = (W - 2 * pad) / (gw - 1);
            const dy = (H - 2 * pad) / (gh - 1);
            const edges: [number, number, number, number][] = [
              [lx, ly, lx + dx, ly], [lx + dx, ly, lx + dx, ly + dy],
              [lx + dx, ly + dy, lx, ly + dy], [lx, ly + dy, lx, ly],
            ];
            const pts: [number, number][] = [];
            for (let e = 0; e < 4; e++) {
              const v0 = vals[e];
              const v1 = vals[(e + 1) % 4];
              if (isNaN(v0) || isNaN(v1)) continue;
              if ((v0 > level) !== (v1 > level)) {
                const frac = (level - v0) / (v1 - v0);
                pts.push([edges[e][0] + frac * (edges[e][2] - edges[e][0]), edges[e][1] + frac * (edges[e][3] - edges[e][1])]);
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

      // E-field arrows (E = -grad V)
      const arrowStep = 0.45;
      for (let x = xRange[0] + arrowStep; x < xRange[1]; x += arrowStep) {
        for (let y = yRange[0] + arrowStep; y < yRange[1]; y += arrowStep) {
          const [gx, gy] = gradient(x, y);
          const mag = Math.sqrt(gx * gx + gy * gy);
          if (mag < 0.05 || mag > 40) continue;
          const ex = -gx / mag;
          const ey = -gy / mag;
          const len = Math.min(14, 4 + Math.log(1 + mag) * 3);
          const sx = toCanvasX(x);
          const sy = toCanvasY(y);
          const tipX = sx + ex * len;
          const tipY = sy - ey * len;
          ctx.strokeStyle = `rgba(255, 200, 80, ${Math.min(0.8, 0.2 + mag * 0.04)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();
          const nx = -(-ey) * 2.5;
          const ny = -(ex) * 2.5;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(tipX - ex * 4 + nx, tipY + ey * 4 + ny);
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(tipX - ex * 4 - nx, tipY + ey * 4 - ny);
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

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('E = \u2212\u2207V: Arrows point from high to low potential', W / 2, 10);
    }
  }, [show3D, toCanvasX, toCanvasY, voltage, gradient]);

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

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3">
          <ToggleButton pressed={!show3D} onPressedChange={() => setShow3D(false)} size="default">
            2D Contour View
          </ToggleButton>
          <ToggleButton pressed={show3D} onPressedChange={() => setShow3D(true)} size="default">
            3D Surface View
          </ToggleButton>
        </div>
        <p className="text-xs text-muted-foreground">
          The electric field <strong>E = &minus;&nabla;V</strong> always points perpendicular to equipotential lines
          in the direction of steepest voltage decrease. Toggle 3D to see V as a height surface with E arrows pointing downhill.
        </p>
      </div>
    </div>
  );
}
