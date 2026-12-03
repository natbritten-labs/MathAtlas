'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Penrose Diagram for a Schwarzschild Black Hole
// ---------------------------------------------------------------------------
// The conformal diagram is a diamond. In Kruskal-Szekeres coordinates
// compactified to finite range, the regions are:
//   I   = exterior (right)
//   II  = black hole interior (future, top)
//   III = white hole interior (past, bottom)
//   IV  = parallel exterior (left)
//
// Boundaries:
//   - Future singularity: wavy line at top
//   - Past singularity: wavy line at bottom
//   - Event horizon: diagonal lines connecting top/bottom to left/right vertices
//   - Future/past null infinity (scri+, scri-): upper-right/lower-right edges
//   - Spatial infinity (i0): right vertex
//   - Future/past timelike infinity (i+, i-): top-right / bottom-right
// ---------------------------------------------------------------------------

interface ClickEvent {
  x: number;
  y: number;
}

function drawDiagram(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  clickEvent: ClickEvent | null,
) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, W, H);

  const cx = W / 2;
  const cy = H / 2;
  const size = Math.min(W, H) * 0.38;

  // Diamond vertices: top, right, bottom, left
  const top = { x: cx, y: cy - size };
  const right = { x: cx + size, y: cy };
  const bottom = { x: cx, y: cy + size };
  const left = { x: cx - size, y: cy };

  // ---------------------------------------------------------------------------
  // Helper: draw a wavy line between two points
  // ---------------------------------------------------------------------------
  function wavyLine(
    x1: number, y1: number, x2: number, y2: number,
    amplitude: number, waves: number, color: string, lineWidth: number,
  ) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    const segments = 80;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const bx = x1 + (x2 - x1) * t;
      const by = y1 + (y2 - y1) * t;
      // Perpendicular direction
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.sqrt(dx * dx + dy * dy);
      const nx = -dy / len;
      const ny = dx / len;
      const offset = amplitude * Math.sin(t * Math.PI * 2 * waves);
      const px = bx + nx * offset;
      const py = by + ny * offset;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // ---------------------------------------------------------------------------
  // Fill regions with subtle colors
  // ---------------------------------------------------------------------------
  // Region I (right triangle): right, top-right midpoint to bottom-right
  ctx.fillStyle = 'rgba(245, 158, 11, 0.06)'; // amber tint
  ctx.beginPath();
  ctx.moveTo(right.x, right.y);
  ctx.lineTo(top.x, top.y);
  ctx.lineTo(cx, cy);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.closePath();
  ctx.fill();

  // Region II (top triangle - black hole interior)
  ctx.fillStyle = 'rgba(239, 68, 68, 0.08)'; // red tint
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(right.x, right.y);
  ctx.lineTo(cx, cy);
  ctx.lineTo(left.x, left.y);
  ctx.closePath();
  ctx.fill();

  // Region III (bottom triangle - white hole)
  ctx.fillStyle = 'rgba(34, 211, 238, 0.05)'; // cyan tint
  ctx.beginPath();
  ctx.moveTo(bottom.x, bottom.y);
  ctx.lineTo(right.x, right.y);
  ctx.lineTo(cx, cy);
  ctx.lineTo(left.x, left.y);
  ctx.closePath();
  ctx.fill();

  // Region IV (left triangle - parallel universe)
  ctx.fillStyle = 'rgba(148, 163, 184, 0.04)';
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(top.x, top.y);
  ctx.lineTo(cx, cy);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.closePath();
  ctx.fill();

  // ---------------------------------------------------------------------------
  // Diamond outline
  // ---------------------------------------------------------------------------
  ctx.strokeStyle = '#6b7280';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(right.x, right.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineTo(left.x, left.y);
  ctx.closePath();
  ctx.stroke();

  // ---------------------------------------------------------------------------
  // Singularities (wavy lines)
  // ---------------------------------------------------------------------------
  // Future singularity: top edge from left to right, but inward (top of BH interior)
  wavyLine(left.x, left.y, top.x, top.y, 4, 6, '#ef4444', 2.5);
  wavyLine(top.x, top.y, right.x, right.y, 4, 6, '#ef4444', 2.5);
  // Past singularity (white hole)
  wavyLine(left.x, left.y, bottom.x, bottom.y, 4, 6, '#94a3b8', 1.5);
  wavyLine(bottom.x, bottom.y, right.x, right.y, 4, 6, '#94a3b8', 1.5);

  // ---------------------------------------------------------------------------
  // Event horizons (diagonal lines through center)
  // ---------------------------------------------------------------------------
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 4]);
  // Top-left to bottom-right
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.stroke();
  // Top-right to bottom-left (actually left to right through center)
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(right.x, right.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // ---------------------------------------------------------------------------
  // Region labels
  // ---------------------------------------------------------------------------
  ctx.font = 'bold 16px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#f59e0b';
  ctx.fillText('I', cx + size * 0.45, cy);
  ctx.fillStyle = '#ef4444';
  ctx.fillText('II', cx, cy - size * 0.45);
  ctx.fillStyle = '#22d3ee';
  ctx.fillText('III', cx, cy + size * 0.45);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('IV', cx - size * 0.45, cy);

  // Boundary labels
  ctx.font = '11px serif';
  ctx.fillStyle = '#9ca3af';

  // Null infinity labels (right side)
  ctx.save();
  ctx.translate(cx + size * 0.8, cy - size * 0.35);
  ctx.rotate(-Math.PI / 4);
  ctx.fillText('\u2110\u207A (scri+)', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(cx + size * 0.8, cy + size * 0.35);
  ctx.rotate(Math.PI / 4);
  ctx.fillText('\u2110\u207B (scri\u207B)', 0, 0);
  ctx.restore();

  // Spatial infinity
  ctx.fillStyle = '#d1d5db';
  ctx.font = '10px serif';
  ctx.fillText('i\u2070', right.x + 16, right.y);
  ctx.fillText('i\u207A', top.x + 16, top.y - 6);
  ctx.fillText('i\u207B', bottom.x + 16, bottom.y + 10);

  // Singularity labels
  ctx.fillStyle = '#ef4444';
  ctx.font = '11px serif';
  ctx.fillText('singularity (r = 0)', cx, top.y - 14);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('past singularity', cx, bottom.y + 16);

  // Event horizon label
  ctx.fillStyle = '#f59e0b';
  ctx.font = '10px serif';
  ctx.save();
  ctx.translate(cx + size * 0.15, cy - size * 0.22);
  ctx.rotate(-Math.PI / 4);
  ctx.fillText('event horizon', 0, 0);
  ctx.restore();

  // ---------------------------------------------------------------------------
  // Sample worldlines
  // ---------------------------------------------------------------------------

  // 1) Infalling observer (timelike, from Region I into Region II)
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.setLineDash([]);
  ctx.beginPath();
  // Parametric curve: starts at right edge, curves up and left into singularity
  const infallSteps = 60;
  for (let i = 0; i <= infallSteps; i++) {
    const t = i / infallSteps;
    // Start from i- (bottom-right) and curve toward singularity
    const startX = right.x - size * 0.1;
    const startY = right.y + size * 0.15;
    const endX = cx + size * 0.15;
    const endY = top.y + size * 0.1;

    // Quadratic bezier-like interpolation curving through Region I then II
    const midX = cx + size * 0.35;
    const midY = cy - size * 0.1;

    const px = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * midX + t * t * endX;
    const py = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * midY + t * t * endY;

    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Arrow for infalling observer
  ctx.fillStyle = '#f59e0b';
  ctx.font = '10px sans-serif';
  ctx.fillText('infalling', cx + size * 0.42, cy + size * 0.05);

  // 2) Hovering observer (timelike, stays in Region I at constant r)
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const hoverSteps = 50;
  for (let i = 0; i <= hoverSteps; i++) {
    const t = i / hoverSteps;
    // Vertical-ish line in Region I (constant r means curving between i- and i+)
    const xOff = size * 0.55;
    const startY2 = cy + size * 0.6;
    const endY2 = cy - size * 0.6;
    const px = cx + xOff - size * 0.08 * Math.sin(t * Math.PI);
    const py = startY2 + (endY2 - startY2) * t;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = '#22d3ee';
  ctx.fillText('hovering', cx + size * 0.62, cy);

  // 3) Outgoing photon (null, 45-degree line going to scri+)
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  const photonStartX = cx + size * 0.1;
  const photonStartY = cy + size * 0.3;
  // 45-degree line to upper-right
  const photonEndX = cx + size * 0.7;
  const photonEndY = cy - size * 0.3;
  ctx.moveTo(photonStartX, photonStartY);
  ctx.lineTo(photonEndX, photonEndY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#a855f7';
  ctx.fillText('photon', cx + size * 0.55, cy + size * 0.2);

  // ---------------------------------------------------------------------------
  // Interactive causal future cone from click
  // ---------------------------------------------------------------------------
  if (clickEvent) {
    const ex = clickEvent.x;
    const ey = clickEvent.y;

    // Draw the event point
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, ey, 4, 0, Math.PI * 2);
    ctx.fill();

    // Future light cone: two 45-degree lines going up-right and up-left
    // In the Penrose diagram, null rays travel at 45 degrees
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
    ctx.lineWidth = 1.5;

    // Future light cone boundaries
    const coneLen = size * 1.5;

    // Right-going null ray (45 deg up-right)
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + coneLen, ey - coneLen);
    ctx.stroke();

    // Left-going null ray (45 deg up-left)
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - coneLen, ey - coneLen);
    ctx.stroke();

    // Fill the causal future region (between the two null rays, clipped to diamond)
    ctx.save();
    // Clip to diamond
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(right.x, right.y);
    ctx.lineTo(bottom.x, bottom.y);
    ctx.lineTo(left.x, left.y);
    ctx.closePath();
    ctx.clip();

    // Fill future light cone
    ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + coneLen, ey - coneLen);
    ctx.lineTo(ex - coneLen, ey - coneLen);
    ctx.closePath();
    ctx.fill();

    // Cone border
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(ex + coneLen, ey - coneLen);
    ctx.lineTo(ex - coneLen, ey - coneLen);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();

    ctx.fillStyle = '#f59e0b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('causal future', ex + 8, ey - 8);
    ctx.textAlign = 'center';
  }
}

export function PenroseDiagramBH() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [clickEvent, setClickEvent] = useState<ClickEvent | null>(null);
  const [canvasSize, setCanvasSize] = useState({ w: 600, h: 500 });

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      setClickEvent({ x, y });
    },
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const w = parent.clientWidth;
    const dpr = Math.min(window.devicePixelRatio, 2);
    const canvasW = Math.floor(w * dpr);
    const canvasH = Math.floor(500 * dpr);
    canvas.width = canvasW;
    canvas.height = canvasH;
    setCanvasSize({ w: canvasW, h: canvasH });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawDiagram(ctx, canvas.width, canvas.height, clickEvent);
  }, [clickEvent, canvasSize]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a] relative">
        <canvas
          ref={canvasRef}
          className="w-full cursor-crosshair"
          style={{ height: 500 }}
          onClick={handleClick}
        />

        {/* Instruction overlay */}
        <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs text-gray-400 pointer-events-none">
          Click anywhere on the diagram to place an event and see its causal future
        </div>
      </div>

      {/* Legend */}
      <div className="p-4 border-t border-border bg-muted/50">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-amber-500 rounded" />
            <span className="text-foreground/80">Event horizon</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-0.5 bg-red-500 rounded" style={{ borderBottom: '2px wavy' }} />
            <span className="text-foreground/80">Singularity</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-amber-500 rounded" />
            <span className="text-foreground/80">Infalling observer</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-cyan-400 rounded" />
            <span className="text-foreground/80">Hovering observer</span>
          </div>
        </div>
        <div className="mt-3 text-xs text-muted-foreground">
          <strong>Regions:</strong>{' '}
          <span className="text-amber-400">I</span> = our exterior,{' '}
          <span className="text-red-400">II</span> = black hole interior (future singularity),{' '}
          <span className="text-cyan-400">III</span> = white hole (past singularity),{' '}
          <span className="text-gray-400">IV</span> = parallel exterior.
          Null rays travel at 45 degrees in this diagram.
        </div>

        {clickEvent && (
          <ActionButton onClick={() => setClickEvent(null)} className="mt-2">
            Clear Event
          </ActionButton>
        )}
      </div>
    </div>
  );
}
