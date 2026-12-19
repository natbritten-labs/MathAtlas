'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

interface ZoomRegion {
  rMin: number;
  rMax: number;
  xMin: number;
  xMax: number;
}

const DEFAULT_ZOOM: ZoomRegion = { rMin: 2.5, rMax: 4.0, xMin: 0, xMax: 1 };

export function LogisticMapDemo() {
  const bifCanvasRef = useRef<HTMLCanvasElement>(null);
  const cobwebCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragEndRef = useRef<{ x: number; y: number } | null>(null);
  const isDraggingRef = useRef(false);
  const zoomStackRef = useRef<ZoomRegion[]>([DEFAULT_ZOOM]);

  const [rCobweb, setRCobweb] = useState(3.5);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [, setRedraw] = useState(0);

  const WBif = 700;
  const HBif = 500;
  const WCob = 400;
  const HCob = 400;

  // Draw bifurcation diagram
  const drawBifurcation = useCallback(() => {
    const canvas = bifCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== WBif * dpr) {
      canvas.width = WBif * dpr;
      canvas.height = HBif * dpr;
      ctx.scale(dpr, dpr);
    }

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WBif, HBif);

    const pad = { left: 50, right: 15, top: 25, bottom: 35 };
    const plotW = WBif - pad.left - pad.right;
    const plotH = HBif - pad.top - pad.bottom;

    const { rMin, rMax, xMin, xMax } = zoom;

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, HBif - pad.bottom);
    ctx.lineTo(WBif - pad.right, HBif - pad.bottom);
    ctx.stroke();

    // Axis labels and ticks
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    const rTicks = 8;
    for (let i = 0; i <= rTicks; i++) {
      const r = rMin + (i / rTicks) * (rMax - rMin);
      const px = pad.left + (i / rTicks) * plotW;
      ctx.fillText(r.toFixed(2), px, HBif - pad.bottom + 14);
      ctx.strokeStyle = '#1a1a2e';
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, HBif - pad.bottom);
      ctx.stroke();
    }
    ctx.fillText('r', WBif / 2, HBif - 4);

    ctx.textAlign = 'right';
    const xTicks = 5;
    for (let i = 0; i <= xTicks; i++) {
      const x = xMin + (i / xTicks) * (xMax - xMin);
      const py = HBif - pad.bottom - (i / xTicks) * plotH;
      ctx.fillText(x.toFixed(2), pad.left - 6, py + 3);
      ctx.strokeStyle = '#1a1a2e';
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(WBif - pad.right, py);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(12, HBif / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('x', 0, 0);
    ctx.restore();

    // Bifurcation points
    const numR = plotW * 2; // 2 samples per pixel for density
    const transient = 500;
    const keepIterations = 300;

    // Use imageData for speed
    const imgData = ctx.getImageData(0, 0, WBif * dpr, HBif * dpr);
    const pixels = imgData.data;

    for (let ri = 0; ri < numR; ri++) {
      const r = rMin + (ri / numR) * (rMax - rMin);
      let x = 0.5; // starting point
      // Transient
      for (let i = 0; i < transient; i++) {
        x = r * x * (1 - x);
      }
      // Plot
      for (let i = 0; i < keepIterations; i++) {
        x = r * x * (1 - x);
        if (x < xMin || x > xMax) continue;
        const px = Math.floor((pad.left + (ri / numR) * plotW) * dpr);
        const py = Math.floor((HBif - pad.bottom - ((x - xMin) / (xMax - xMin)) * plotH) * dpr);
        if (px >= 0 && px < WBif * dpr && py >= 0 && py < HBif * dpr) {
          const idx = (py * WBif * dpr + px) * 4;
          // Accumulate with soft cyan glow
          pixels[idx] = Math.min(255, pixels[idx] + 20);     // R
          pixels[idx + 1] = Math.min(255, pixels[idx + 1] + 50); // G
          pixels[idx + 2] = Math.min(255, pixels[idx + 2] + 60); // B
          pixels[idx + 3] = 255; // A
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);

    // r-cobweb indicator line
    if (rCobweb >= rMin && rCobweb <= rMax) {
      const rx = pad.left + ((rCobweb - rMin) / (rMax - rMin)) * plotW;
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rx, pad.top);
      ctx.lineTo(rx, HBif - pad.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fb923c';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`r=${rCobweb.toFixed(3)}`, rx, pad.top - 4);
    }

    // Draw zoom rectangle if dragging
    if (isDraggingRef.current && dragStartRef.current && dragEndRef.current) {
      const sx = dragStartRef.current.x;
      const sy = dragStartRef.current.y;
      const ex = dragEndRef.current.x;
      const ey = dragEndRef.current.y;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(
        Math.min(sx, ex),
        Math.min(sy, ey),
        Math.abs(ex - sx),
        Math.abs(ey - sy),
      );
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
      ctx.fillRect(
        Math.min(sx, ex),
        Math.min(sy, ey),
        Math.abs(ex - sx),
        Math.abs(ey - sy),
      );
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Bifurcation Diagram: Logistic Map', WBif / 2, 16);

    // Zoom hint
    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Click & drag to zoom', WBif - pad.right - 4, 16);
  }, [zoom, rCobweb]);

  // Draw cobweb diagram
  const drawCobweb = useCallback(() => {
    const canvas = cobwebCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== WCob * dpr) {
      canvas.width = WCob * dpr;
      canvas.height = HCob * dpr;
      ctx.scale(dpr, dpr);
    }

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WCob, HCob);

    const pad = { left: 40, right: 15, top: 25, bottom: 30 };
    const plotW = WCob - pad.left - pad.right;
    const plotH = HCob - pad.top - pad.bottom;

    const toX = (v: number) => pad.left + v * plotW;
    const toY = (v: number) => HCob - pad.bottom - v * plotH;

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, HCob - pad.bottom);
    ctx.lineTo(WCob - pad.right, HCob - pad.bottom);
    ctx.stroke();

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let v = 0.2; v <= 1; v += 0.2) {
      ctx.beginPath();
      ctx.moveTo(toX(v), pad.top);
      ctx.lineTo(toX(v), HCob - pad.bottom);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pad.left, toY(v));
      ctx.lineTo(WCob - pad.right, toY(v));
      ctx.stroke();
    }

    // Tick labels
    ctx.fillStyle = '#64748b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    for (let v = 0; v <= 1; v += 0.2) {
      ctx.fillText(v.toFixed(1), toX(v), HCob - pad.bottom + 12);
    }
    ctx.textAlign = 'right';
    for (let v = 0; v <= 1; v += 0.2) {
      ctx.fillText(v.toFixed(1), pad.left - 4, toY(v) + 3);
    }

    // Draw y = x
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(1), toY(1));
    ctx.stroke();

    // Draw y = r*x*(1-x)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const steps = 200;
    for (let i = 0; i <= steps; i++) {
      const xv = i / steps;
      const yv = rCobweb * xv * (1 - xv);
      const px = toX(xv);
      const py = toY(Math.min(1, Math.max(0, yv)));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Cobweb iteration
    let x = 0.2;
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(toX(x), toY(0));

    const maxIter = 80;
    for (let i = 0; i < maxIter; i++) {
      const y = rCobweb * x * (1 - x);
      const clampedY = Math.min(1, Math.max(0, y));
      // Vertical to curve
      ctx.lineTo(toX(x), toY(clampedY));
      // Horizontal to y=x
      ctx.lineTo(toX(clampedY), toY(clampedY));
      x = clampedY;
      if (x <= 0 || x >= 1) break;
    }
    ctx.stroke();

    // Starting dot
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(toX(0.2), toY(0), 3, 0, Math.PI * 2);
    ctx.fill();

    // Title and labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Cobweb Diagram (r = ${rCobweb.toFixed(3)})`, WCob / 2, 16);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('y = rx(1-x)', WCob - pad.right - 4, pad.top + 14);
    ctx.fillStyle = '#475569';
    ctx.fillText('y = x', WCob - pad.right - 4, pad.top + 28);
  }, [rCobweb]);

  useEffect(() => {
    drawBifurcation();
    drawCobweb();
  }, [drawBifurcation, drawCobweb]);

  // Zoom handling for bifurcation diagram
  const canvasToData = useCallback(
    (cx: number, cy: number) => {
      const pad = { left: 50, right: 15, top: 25, bottom: 35 };
      const plotW = WBif - pad.left - pad.right;
      const plotH = HBif - pad.top - pad.bottom;
      const { rMin, rMax, xMin, xMax } = zoom;
      const r = rMin + ((cx - pad.left) / plotW) * (rMax - rMin);
      const x = xMax - ((cy - pad.top) / plotH) * (xMax - xMin);
      return { r, x };
    },
    [zoom],
  );

  const handleBifMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = bifCanvasRef.current!.getBoundingClientRect();
      const scaleX = WBif / rect.width;
      const scaleY = HBif / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;
      dragStartRef.current = { x: cx, y: cy };
      dragEndRef.current = { x: cx, y: cy };
      isDraggingRef.current = true;
    },
    [],
  );

  const handleBifMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDraggingRef.current) return;
      const rect = bifCanvasRef.current!.getBoundingClientRect();
      const scaleX = WBif / rect.width;
      const scaleY = HBif / rect.height;
      dragEndRef.current = {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
      setRedraw((t) => t + 1);
    },
    [],
  );

  useTouchAsMouse(bifCanvasRef, { held: () => isDraggingRef.current });

  const handleBifMouseUp = useCallback(() => {
    if (!isDraggingRef.current || !dragStartRef.current || !dragEndRef.current) {
      isDraggingRef.current = false;
      return;
    }
    isDraggingRef.current = false;

    const sx = dragStartRef.current;
    const ex = dragEndRef.current;
    const minPx = Math.min(sx.x, ex.x);
    const maxPx = Math.max(sx.x, ex.x);
    const minPy = Math.min(sx.y, ex.y);
    const maxPy = Math.max(sx.y, ex.y);

    // Only zoom if dragged a minimum distance
    if (maxPx - minPx < 10 || maxPy - minPy < 10) {
      dragStartRef.current = null;
      dragEndRef.current = null;
      return;
    }

    const topLeft = canvasToData(minPx, maxPy);
    const bottomRight = canvasToData(maxPx, minPy);

    const newZoom: ZoomRegion = {
      rMin: Math.max(0, topLeft.r),
      rMax: Math.min(4, bottomRight.r),
      xMin: Math.max(0, topLeft.x),
      xMax: Math.min(1, bottomRight.x),
    };

    if (newZoom.rMax - newZoom.rMin > 0.001 && newZoom.xMax - newZoom.xMin > 0.001) {
      zoomStackRef.current.push(newZoom);
      setZoom(newZoom);
    }

    dragStartRef.current = null;
    dragEndRef.current = null;
  }, [canvasToData]);

  const resetZoom = useCallback(() => {
    zoomStackRef.current = [DEFAULT_ZOOM];
    setZoom(DEFAULT_ZOOM);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={bifCanvasRef}
        style={{ width: WBif, height: HBif, maxWidth: '100%' }}
        className="w-full cursor-crosshair"
        onMouseDown={handleBifMouseDown}
        onMouseMove={handleBifMouseMove}
        onMouseUp={handleBifMouseUp}
        onMouseLeave={handleBifMouseUp}
      />

      <div className="flex flex-col lg:flex-row border-t border-border">
        <div className="flex-shrink-0 flex justify-center p-2 border-b lg:border-b-0 lg:border-r border-border">
          <canvas
            ref={cobwebCanvasRef}
            style={{ width: WCob, height: HCob, maxWidth: '100%' }}
          />
        </div>

        <div className="flex-1 p-4 bg-muted/50 space-y-3">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              r (cobweb): {rCobweb.toFixed(3)}
            </label>
            <RangeInput
              min={2.5}
              max={4}
              step={0.001}
              value={rCobweb}
              onChange={(e) => setRCobweb(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex gap-2">
            <ActionButton primary tone="blue" size="default" onClick={resetZoom}>
              Reset Zoom
            </ActionButton>
            {zoomStackRef.current.length > 1 && (
              <ActionButton
                onClick={() => {
                  if (zoomStackRef.current.length > 1) {
                    zoomStackRef.current.pop();
                    setZoom(
                      zoomStackRef.current[zoomStackRef.current.length - 1],
                    );
                  }
                }}
                size="default"
              >
                Zoom Out
              </ActionButton>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">
              The logistic map x&#8345;&#8330;&#8321; = r x&#8345;(1 - x&#8345;) produces period-doubling cascades as r
              increases: fixed point, period 2, period 4, ... then chaos. Drag on the bifurcation
              diagram to zoom in and discover self-similar structure.
            </p>
            <p className="text-xs text-muted-foreground">
              The cobweb diagram (left) shows how iterations bounce between y = rx(1-x) and y = x.
              Adjust r to see stable fixed points, periodic orbits, and chaotic behavior.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
