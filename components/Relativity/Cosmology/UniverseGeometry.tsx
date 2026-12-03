'use client';

import React, { useRef, useEffect, useState } from 'react';

type GeometryType = 'flat' | 'spherical' | 'hyperbolic';

const GEOMETRY_INFO: Record<GeometryType, { k: number; label: string; angleSum: string; description: string; color: string }> = {
  flat: { k: 0, label: 'Flat (k = 0)', angleSum: '= 180\u00b0', description: 'Parallel lines stay parallel forever. Euclidean geometry.', color: '#f59e0b' },
  spherical: { k: 1, label: 'Spherical (k = +1)', angleSum: '> 180\u00b0', description: 'Parallel lines converge and eventually meet. Positive curvature.', color: '#06b6d4' },
  hyperbolic: { k: -1, label: 'Hyperbolic (k = -1)', angleSum: '< 180\u00b0', description: 'Parallel lines diverge from each other. Negative curvature (saddle).', color: '#a78bfa' },
};

export function UniverseGeometry() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState<GeometryType>('flat');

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

      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, h);

      const info = GEOMETRY_INFO[geometry];

      // Left panel: parallel lines
      const panelW = w / 2 - 20;
      const leftCx = panelW / 2 + 10;
      const cy = h / 2 + 10;

      // Right panel: triangle
      const rightCx = w / 2 + panelW / 2 + 10;

      // --- Draw parallel lines on left ---
      ctx.save();
      ctx.beginPath();
      ctx.rect(10, 40, panelW, h - 60);
      ctx.clip();

      const lineLen = panelW * 0.8;
      const startX = leftCx - lineLen / 2;
      const spacing = 30;
      const nLines = 5;

      for (let i = 0; i < nLines; i++) {
        const offset = (i - (nLines - 1) / 2) * spacing;
        ctx.strokeStyle = info.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.4 + 0.6 * (1 - Math.abs(i - (nLines - 1) / 2) / ((nLines - 1) / 2));
        ctx.beginPath();

        const nPts = 80;
        for (let j = 0; j <= nPts; j++) {
          const t = j / nPts;
          const x = startX + t * lineLen;
          let y: number;

          if (geometry === 'flat') {
            y = cy + offset;
          } else if (geometry === 'spherical') {
            // Lines converge
            const convergeFactor = t * t * 0.7;
            y = cy + offset * (1 - convergeFactor);
          } else {
            // Lines diverge
            const divergeFactor = t * t * 0.8;
            y = cy + offset * (1 + divergeFactor);
          }

          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Panel labels
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Parallel Lines', leftCx, h - 10);
      ctx.fillText('Triangle Angle Sum', rightCx, h - 10);

      // --- Draw triangle on right ---
      ctx.save();
      ctx.beginPath();
      ctx.rect(w / 2 + 10, 40, panelW, h - 60);
      ctx.clip();

      const triSize = Math.min(panelW, h - 100) * 0.35;
      const triCy = cy + 5;

      if (geometry === 'flat') {
        // Standard flat triangle
        const ax = rightCx - triSize;
        const ay = triCy + triSize * 0.6;
        const bx = rightCx + triSize;
        const by = triCy + triSize * 0.6;
        const cx2 = rightCx;
        const cy2 = triCy - triSize * 0.6;

        ctx.strokeStyle = info.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.lineTo(cx2, cy2);
        ctx.closePath();
        ctx.stroke();

        // Angle arcs
        drawAngleArc(ctx, ax, ay, bx, by, cx2, cy2, 20, info.color);
        drawAngleArc(ctx, bx, by, cx2, cy2, ax, ay, 20, info.color);
        drawAngleArc(ctx, cx2, cy2, ax, ay, bx, by, 20, info.color);
      } else if (geometry === 'spherical') {
        // Triangle with curved-outward sides (excess angles)
        const ax = rightCx - triSize;
        const ay = triCy + triSize * 0.6;
        const bx = rightCx + triSize;
        const by = triCy + triSize * 0.6;
        const cx2 = rightCx;
        const cy2 = triCy - triSize * 0.6;

        ctx.strokeStyle = info.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        // Curved sides (bulging outward)
        drawCurvedEdge(ctx, ax, ay, bx, by, 0.25);
        drawCurvedEdge(ctx, bx, by, cx2, cy2, 0.25);
        drawCurvedEdge(ctx, cx2, cy2, ax, ay, 0.25);
        ctx.stroke();

        // Wider angle arcs
        drawAngleArc(ctx, ax, ay, bx, by, cx2, cy2, 25, info.color);
        drawAngleArc(ctx, bx, by, cx2, cy2, ax, ay, 25, info.color);
        drawAngleArc(ctx, cx2, cy2, ax, ay, bx, by, 25, info.color);
      } else {
        // Triangle with curved-inward sides (deficit angles)
        const ax = rightCx - triSize;
        const ay = triCy + triSize * 0.6;
        const bx = rightCx + triSize;
        const by = triCy + triSize * 0.6;
        const cx2 = rightCx;
        const cy2 = triCy - triSize * 0.6;

        ctx.strokeStyle = info.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        // Curved sides (pinching inward)
        drawCurvedEdge(ctx, ax, ay, bx, by, -0.25);
        drawCurvedEdge(ctx, bx, by, cx2, cy2, -0.25);
        drawCurvedEdge(ctx, cx2, cy2, ax, ay, -0.25);
        ctx.stroke();

        // Narrower angle arcs
        drawAngleArc(ctx, ax, ay, bx, by, cx2, cy2, 15, info.color);
        drawAngleArc(ctx, bx, by, cx2, cy2, ax, ay, 15, info.color);
        drawAngleArc(ctx, cx2, cy2, ax, ay, bx, by, 15, info.color);
      }
      ctx.restore();

      // Angle sum display
      const sumY = triCy + triSize * 0.6 + 40;
      ctx.fillStyle = info.color;
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      const angleVal = geometry === 'flat' ? '180\u00b0' : geometry === 'spherical' ? '~230\u00b0' : '~130\u00b0';
      ctx.fillText(`\u03b1 + \u03b2 + \u03b3 ${info.angleSum}`, rightCx, sumY);
      ctx.font = '12px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillText(`(\u2248 ${angleVal} for this triangle)`, rightCx, sumY + 18);

      // Divider
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2, 50);
      ctx.lineTo(w / 2, h - 30);
      ctx.stroke();

      // Title
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Universe Geometry', 16, 24);

      // Current geometry label
      ctx.fillStyle = info.color;
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(info.label, w / 2, 24);

      // Curvature indicator
      const pulse = 0.5 + 0.5 * Math.sin(time * 2);
      ctx.fillStyle = `rgba(${hexToRgb(info.color)},${0.15 + 0.1 * pulse})`;
      ctx.fillRect(10, 40, panelW, h - 60);
      ctx.fillRect(w / 2 + 10, 40, panelW, h - 60);

      time += 1 / 60;
      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [geometry]);

  return (
    <div className="w-full space-y-3">
      <div ref={containerRef} className="relative w-full h-[420px] bg-gray-900 rounded-lg overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>
      <div className="flex gap-2">
        {(Object.keys(GEOMETRY_INFO) as GeometryType[]).map((g) => (
          <button
            key={g}
            onClick={() => setGeometry(g)}
            className={`flex-1 px-3 py-2 text-xs rounded-md font-medium transition-colors ${
              geometry === g
                ? `text-white border`
                : 'bg-gray-800 text-gray-400 border border-gray-700 hover:border-gray-500'
            }`}
            style={
              geometry === g
                ? { borderColor: GEOMETRY_INFO[g].color, backgroundColor: `${GEOMETRY_INFO[g].color}22`, color: GEOMETRY_INFO[g].color }
                : undefined
            }
          >
            {GEOMETRY_INFO[g].label}
          </button>
        ))}
      </div>
      <p className="text-xs text-gray-500">
        {GEOMETRY_INFO[geometry].description}
      </p>
    </div>
  );
}

function drawCurvedEdge(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, curvature: number) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  // Perpendicular offset
  const nx = -dy * curvature;
  const ny = dx * curvature;
  const cpx = mx + nx;
  const cpy = my + ny;
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cpx, cpy, x2, y2);
}

function drawAngleArc(
  ctx: CanvasRenderingContext2D,
  vx: number, vy: number,
  ax: number, ay: number,
  bx: number, by: number,
  radius: number,
  color: string,
) {
  const a1 = Math.atan2(ay - vy, ax - vx);
  const a2 = Math.atan2(by - vy, bx - vx);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  // Draw arc from a1 to a2 (shorter arc)
  const startAngle = a1;
  const endAngle = a2;
  // Ensure we draw the smaller arc
  let diff = endAngle - startAngle;
  while (diff < -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  if (diff > 0) {
    ctx.arc(vx, vy, radius, startAngle, startAngle + diff);
  } else {
    ctx.arc(vx, vy, radius, startAngle + diff, startAngle);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function hexToRgb(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${b}`;
}
