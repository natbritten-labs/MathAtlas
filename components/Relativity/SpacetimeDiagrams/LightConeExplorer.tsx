'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { spacetimeInterval, classifyInterval } from '@/lib/relativity/lorentz';
import { ActionButton } from '@/components/shared/DemoControls';

interface PlacedEvent {
  t: number;  // in spacetime coords (ct)
  x: number;
  color: string;
  label: string;
}

const EVENT_COLORS = ['#f59e0b', '#06b6d4', '#f43f5e', '#a78bfa', '#34d399', '#fb923c'];
const EVENT_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

const WIDTH = 700;
const HEIGHT = 400;
const PADDING = 50;

/**
 * Interactive light cone explorer.
 * Click to place events on a 2D Minkowski diagram and visualize
 * their causal relationships via light cones.
 */
export function LightConeExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [events, setEvents] = useState<PlacedEvent[]>([]);

  // Convert canvas pixel coords to spacetime coords
  const pixelToSpacetime = useCallback((px: number, py: number) => {
    const plotW = WIDTH - 2 * PADDING;
    const plotH = HEIGHT - 2 * PADDING;
    // x axis: range [-5, 5], y axis (ct): range [-5, 5] with ct increasing upward
    const x = ((px - PADDING) / plotW) * 10 - 5;
    const ct = 5 - ((py - PADDING) / plotH) * 10;
    return { x, ct };
  }, []);

  // Convert spacetime coords to canvas pixel coords
  const spacetimeToPixel = useCallback((x: number, ct: number) => {
    const plotW = WIDTH - 2 * PADDING;
    const plotH = HEIGHT - 2 * PADDING;
    const px = PADDING + ((x + 5) / 10) * plotW;
    const py = PADDING + ((5 - ct) / 10) * plotH;
    return { px, py };
  }, []);

  const drawDiagram = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const plotW = WIDTH - 2 * PADDING;
    const plotH = HEIGHT - 2 * PADDING;

    // Clear
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw coordinate grid
    ctx.strokeStyle = 'rgba(75, 85, 99, 0.3)';
    ctx.lineWidth = 0.5;
    for (let v = -5; v <= 5; v++) {
      const { px } = spacetimeToPixel(v, 0);
      ctx.beginPath();
      ctx.moveTo(px, PADDING);
      ctx.lineTo(px, PADDING + plotH);
      ctx.stroke();

      const { py } = spacetimeToPixel(0, v);
      ctx.beginPath();
      ctx.moveTo(PADDING, py);
      ctx.lineTo(PADDING + plotW, py);
      ctx.stroke();
    }

    // Draw axes
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1.5;
    // x axis (ct=0)
    const { py: axisY } = spacetimeToPixel(0, 0);
    ctx.beginPath();
    ctx.moveTo(PADDING, axisY);
    ctx.lineTo(PADDING + plotW, axisY);
    ctx.stroke();
    // ct axis (x=0)
    const { px: axisX } = spacetimeToPixel(0, 0);
    ctx.beginPath();
    ctx.moveTo(axisX, PADDING);
    ctx.lineTo(axisX, PADDING + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x', PADDING + plotW + 20, axisY + 4);
    ctx.fillText('ct', axisX, PADDING - 12);

    // Tick labels on axes
    ctx.font = '10px monospace';
    ctx.fillStyle = '#6b7280';
    for (let v = -4; v <= 4; v += 2) {
      if (v === 0) continue;
      const { px } = spacetimeToPixel(v, 0);
      ctx.fillText(String(v), px, axisY + 14);
      const { py } = spacetimeToPixel(0, v);
      ctx.textAlign = 'right';
      ctx.fillText(String(v), axisX - 8, py + 4);
      ctx.textAlign = 'center';
    }

    // Draw light cones for each event
    for (const evt of events) {
      const { px: ex, py: ey } = spacetimeToPixel(evt.x, evt.t);

      // Future light cone fill (amber, semi-transparent)
      ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      // Future cone: lines go at 45 degrees upward
      // At top of diagram (py=PADDING), how far can we go?
      const futureReach = ey - PADDING;
      ctx.lineTo(ex - futureReach, PADDING);
      ctx.lineTo(ex + futureReach, PADDING);
      ctx.closePath();
      ctx.fill();

      // Past light cone fill (blue, semi-transparent)
      ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      const pastReach = (PADDING + plotH) - ey;
      ctx.lineTo(ex - pastReach, PADDING + plotH);
      ctx.lineTo(ex + pastReach, PADDING + plotH);
      ctx.closePath();
      ctx.fill();

      // Future light cone lines (amber)
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - futureReach, PADDING);
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex + futureReach, PADDING);
      ctx.stroke();

      // Past light cone lines (blue)
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - pastReach, PADDING + plotH);
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex + pastReach, PADDING + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw lines between pairs of events
    for (let i = 0; i < events.length; i++) {
      for (let j = i + 1; j < events.length; j++) {
        const e1 = events[i];
        const e2 = events[j];
        const ds2 = spacetimeInterval(
          { t: e1.t, x: e1.x, y: 0 },
          { t: e2.t, x: e2.x, y: 0 }
        );
        const classification = classifyInterval(ds2);

        let lineColor = '#06b6d4'; // cyan for timelike
        if (classification === 'spacelike') lineColor = '#f43f5e'; // rose
        if (classification === 'lightlike') lineColor = '#f59e0b'; // amber

        const { px: x1, py: y1 } = spacetimeToPixel(e1.x, e1.t);
        const { px: x2, py: y2 } = spacetimeToPixel(e2.x, e2.t);

        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // Draw event dots on top
    for (let i = 0; i < events.length; i++) {
      const evt = events[i];
      const { px: ex, py: ey } = spacetimeToPixel(evt.x, evt.t);

      ctx.fillStyle = evt.color;
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(evt.label, ex, ey - 12);
    }
  }, [events, spacetimeToPixel]);

  useEffect(() => {
    drawDiagram();
  }, [drawDiagram]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (events.length >= 6) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;

      // Only allow clicks inside the plot area
      if (px < PADDING || px > WIDTH - PADDING || py < PADDING || py > HEIGHT - PADDING) return;

      const { x, ct } = pixelToSpacetime(px, py);
      const idx = events.length;

      setEvents((prev) => [
        ...prev,
        {
          t: Math.round(ct * 10) / 10,
          x: Math.round(x * 10) / 10,
          color: EVENT_COLORS[idx],
          label: EVENT_LABELS[idx],
        },
      ]);
    },
    [events.length, pixelToSpacetime]
  );

  // Build pairs info
  const pairsInfo: { label: string; classification: string; color: string }[] = [];
  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const e1 = events[i];
      const e2 = events[j];
      const ds2 = spacetimeInterval(
        { t: e1.t, x: e1.x, y: 0 },
        { t: e2.t, x: e2.x, y: 0 }
      );
      const classification = classifyInterval(ds2);
      let color = '#06b6d4';
      let text = 'Causally connected (timelike)';
      if (classification === 'spacelike') {
        color = '#f43f5e';
        text = 'Causally disconnected (spacelike)';
      }
      if (classification === 'lightlike') {
        color = '#f59e0b';
        text = 'On light cone (lightlike)';
      }
      pairsInfo.push({
        label: `${e1.label}-${e2.label}`,
        classification: text,
        color,
      });
    }
  }

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        style={{ maxWidth: WIDTH }}
        onClick={handleCanvasClick}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={() => setEvents([])} size="default">
            Clear
          </ActionButton>
          <span className="text-sm text-muted-foreground">
            Click the diagram to place events ({events.length}/6)
          </span>
        </div>

        {/* Event coordinates */}
        {events.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Events
            </p>
            <div className="flex flex-wrap gap-3">
              {events.map((evt) => (
                <div
                  key={evt.label}
                  className="flex items-center gap-1.5 text-sm font-mono text-gray-300"
                >
                  <span
                    className="w-3 h-3 rounded-full inline-block"
                    style={{ backgroundColor: evt.color }}
                  />
                  <span>
                    {evt.label}: (x={evt.x}, ct={evt.t})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pair classifications */}
        {pairsInfo.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Causal Relationships
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {pairsInfo.map((pair) => (
                <span
                  key={pair.label}
                  className="text-sm font-mono"
                  style={{ color: pair.color }}
                >
                  {pair.label}: {pair.classification}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
