'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { spacetimeInterval, classifyInterval } from '@/lib/relativity/lorentz';
import type { SpacetimeEvent } from '@/lib/relativity/types';
import { ActionButton } from '@/components/shared/DemoControls';

interface PlacedEvent {
  t: number;
  x: number;
  screenX: number;
  screenY: number;
}

/**
 * Spacetime Interval Calculator -- Click to place two events on a Minkowski diagram.
 * Computes ds^2 = -c^2 dt^2 + dx^2. Color-coded:
 *   cyan for timelike (ds^2 < 0),
 *   rose for spacelike (ds^2 > 0),
 *   amber for lightlike (ds^2 ~ 0).
 */
export function SpacetimeIntervalCalc() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [events, setEvents] = useState<PlacedEvent[]>([]);
  const [hoveredPos, setHoveredPos] = useState<{ x: number; y: number } | null>(null);

  const WIDTH = 700;
  const HEIGHT = 500;

  // Coordinate system: origin at center of canvas
  const ORIGIN_X = WIDTH / 2;
  const ORIGIN_Y = HEIGHT / 2;
  const SCALE = 40; // pixels per unit
  const GRID_RANGE = 6; // units in each direction

  // Convert screen coords to spacetime coords
  const screenToSpacetime = useCallback(
    (sx: number, sy: number): { t: number; x: number } => ({
      x: (sx - ORIGIN_X) / SCALE,
      t: -(sy - ORIGIN_Y) / SCALE, // t increases upward
    }),
    []
  );

  // Convert spacetime coords to screen coords
  const spacetimeToScreen = useCallback(
    (t: number, x: number): { sx: number; sy: number } => ({
      sx: ORIGIN_X + x * SCALE,
      sy: ORIGIN_Y - t * SCALE, // t increases upward
    }),
    []
  );

  const getIntervalColor = (classification: string): string => {
    switch (classification) {
      case 'timelike':
        return '#22d3ee'; // cyan
      case 'spacelike':
        return '#fb7185'; // rose
      case 'lightlike':
        return '#f59e0b'; // amber
      default:
        return '#9ca3af';
    }
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // --- Grid ---
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 1;
    for (let i = -GRID_RANGE; i <= GRID_RANGE; i++) {
      // Vertical lines (constant x)
      const sx = ORIGIN_X + i * SCALE;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, HEIGHT);
      ctx.stroke();

      // Horizontal lines (constant t)
      const sy = ORIGIN_Y + i * SCALE;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(WIDTH, sy);
      ctx.stroke();
    }

    // --- Axes ---
    // x-axis
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, ORIGIN_Y);
    ctx.lineTo(WIDTH, ORIGIN_Y);
    ctx.stroke();

    // t-axis
    ctx.beginPath();
    ctx.moveTo(ORIGIN_X, 0);
    ctx.lineTo(ORIGIN_X, HEIGHT);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x', WIDTH - 15, ORIGIN_Y - 10);
    ctx.fillText('t', ORIGIN_X + 15, 15);

    // Axis tick labels
    ctx.font = '10px monospace';
    ctx.fillStyle = '#6b7280';
    for (let i = -GRID_RANGE; i <= GRID_RANGE; i++) {
      if (i === 0) continue;
      // x-axis ticks
      const sx = ORIGIN_X + i * SCALE;
      ctx.textAlign = 'center';
      ctx.fillText(String(i), sx, ORIGIN_Y + 15);
      // t-axis ticks
      const sy = ORIGIN_Y - i * SCALE;
      ctx.textAlign = 'right';
      ctx.fillText(String(i), ORIGIN_X - 8, sy + 4);
    }

    // --- Light cone from origin ---
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    // 45-degree lines (c = 1)
    const coneLen = GRID_RANGE * SCALE;
    ctx.beginPath();
    ctx.moveTo(ORIGIN_X - coneLen, ORIGIN_Y - coneLen);
    ctx.lineTo(ORIGIN_X + coneLen, ORIGIN_Y + coneLen);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ORIGIN_X + coneLen, ORIGIN_Y - coneLen);
    ctx.lineTo(ORIGIN_X - coneLen, ORIGIN_Y + coneLen);
    ctx.stroke();
    ctx.setLineDash([]);

    // Light cone label
    ctx.fillStyle = 'rgba(245, 158, 11, 0.5)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('light cone', ORIGIN_X + coneLen - 70, ORIGIN_Y - coneLen + 15);

    // --- Draw placed events ---
    events.forEach((evt, idx) => {
      const { sx, sy } = spacetimeToScreen(evt.t, evt.x);

      // Event marker
      ctx.fillStyle = idx === 0 ? '#60a5fa' : '#a78bfa';
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.fill();

      // White border
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.stroke();

      // Label
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `E${idx + 1} (t=${evt.t.toFixed(1)}, x=${evt.x.toFixed(1)})`,
        sx + 12,
        sy - 5
      );
    });

    // --- Draw interval line and information between two events ---
    if (events.length === 2) {
      const e1: SpacetimeEvent = { t: events[0].t, x: events[0].x, y: 0 };
      const e2: SpacetimeEvent = { t: events[1].t, x: events[1].x, y: 0 };
      const ds2 = spacetimeInterval(e1, e2);
      const classification = classifyInterval(ds2);
      const color = getIntervalColor(classification);

      const { sx: sx1, sy: sy1 } = spacetimeToScreen(events[0].t, events[0].x);
      const { sx: sx2, sy: sy2 } = spacetimeToScreen(events[1].t, events[1].x);

      // Connecting line
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 3]);
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Light cone from E1
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.15)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      const coneDist = GRID_RANGE * SCALE;
      ctx.beginPath();
      ctx.moveTo(sx1 - coneDist, sy1 - coneDist);
      ctx.lineTo(sx1, sy1);
      ctx.lineTo(sx1 + coneDist, sy1 - coneDist);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx1 - coneDist, sy1 + coneDist);
      ctx.lineTo(sx1, sy1);
      ctx.lineTo(sx1 + coneDist, sy1 + coneDist);
      ctx.stroke();
      ctx.setLineDash([]);

      // Info panel
      const panelX = 15;
      const panelY = 15;
      const panelW = 280;
      const panelH = 100;

      ctx.fillStyle = 'rgba(17, 24, 39, 0.9)';
      ctx.fillRect(panelX, panelY, panelW, panelH);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(panelX, panelY, panelW, panelH);

      ctx.textAlign = 'left';
      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = color;
      ctx.fillText(
        `ds\u00B2 = ${ds2.toFixed(4)}`,
        panelX + 12,
        panelY + 24
      );

      ctx.font = 'bold 12px monospace';
      ctx.fillText(
        `Classification: ${classification.toUpperCase()}`,
        panelX + 12,
        panelY + 46
      );

      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      const dt = (events[1].t - events[0].t).toFixed(2);
      const dx = (events[1].x - events[0].x).toFixed(2);
      ctx.fillText(
        `\u0394t = ${dt}   \u0394x = ${dx}`,
        panelX + 12,
        panelY + 66
      );

      ctx.fillText(
        `ds\u00B2 = -(\u0394t)\u00B2 + (\u0394x)\u00B2`,
        panelX + 12,
        panelY + 84
      );
    }

    // --- Hover crosshair ---
    if (hoveredPos && events.length < 2) {
      const { t, x } = screenToSpacetime(hoveredPos.x, hoveredPos.y);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      // Vertical
      ctx.beginPath();
      ctx.moveTo(hoveredPos.x, 0);
      ctx.lineTo(hoveredPos.x, HEIGHT);
      ctx.stroke();
      // Horizontal
      ctx.beginPath();
      ctx.moveTo(0, hoveredPos.y);
      ctx.lineTo(WIDTH, hoveredPos.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Coordinate label
      ctx.fillStyle = '#f59e0b';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `(t=${t.toFixed(1)}, x=${x.toFixed(1)})`,
        hoveredPos.x + 10,
        hoveredPos.y - 10
      );
    }

    // --- Instructions ---
    if (events.length === 0) {
      ctx.fillStyle = '#6b7280';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Click to place Event 1', WIDTH / 2, HEIGHT - 15);
    } else if (events.length === 1) {
      ctx.fillStyle = '#6b7280';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Click to place Event 2', WIDTH / 2, HEIGHT - 15);
    } else {
      ctx.fillStyle = '#6b7280';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Click Reset to try again', WIDTH / 2, HEIGHT - 15);
    }
  }, [events, hoveredPos, screenToSpacetime, spacetimeToScreen]);

  // Redraw on state changes
  useEffect(() => {
    draw();
  }, [draw]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (events.length >= 2) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const sx = (e.clientX - rect.left) * scaleX;
      const sy = (e.clientY - rect.top) * scaleY;

      const { t, x } = screenToSpacetime(sx, sy);

      setEvents((prev) => [
        ...prev,
        { t, x, screenX: sx, screenY: sy },
      ]);
    },
    [events.length, screenToSpacetime]
  );

  const handleCanvasMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      setHoveredPos({
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      });
    },
    []
  );

  const handleCanvasLeave = useCallback(() => {
    setHoveredPos(null);
  }, []);

  const reset = useCallback(() => {
    setEvents([]);
    setHoveredPos(null);
  }, []);

  // Compute result for the HTML display
  let intervalResult: { ds2: number; classification: string; color: string } | null = null;
  if (events.length === 2) {
    const e1: SpacetimeEvent = { t: events[0].t, x: events[0].x, y: 0 };
    const e2: SpacetimeEvent = { t: events[1].t, x: events[1].x, y: 0 };
    const ds2 = spacetimeInterval(e1, e2);
    const classification = classifyInterval(ds2);
    intervalResult = { ds2, classification, color: getIntervalColor(classification) };
  }

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        style={{ maxWidth: WIDTH }}
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMove}
        onMouseLeave={handleCanvasLeave}
      />

      <div className="p-4 border-t border-gray-700 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>

          {intervalResult && (
            <div className="flex items-center gap-4 text-sm font-mono">
              <span style={{ color: intervalResult.color }}>
                ds{'\u00B2'} = {intervalResult.ds2.toFixed(4)}
              </span>
              <span
                className="px-2 py-0.5 rounded text-xs font-bold uppercase"
                style={{
                  color: intervalResult.color,
                  backgroundColor: intervalResult.color + '20',
                }}
              >
                {intervalResult.classification}
              </span>
            </div>
          )}

          {events.length < 2 && (
            <span className="text-sm text-gray-500 ml-auto">
              {events.length === 0
                ? 'Click on the diagram to place Event 1'
                : 'Click to place Event 2'}
            </span>
          )}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-xs text-gray-400">
          <span>
            <span className="inline-block w-3 h-3 rounded-full mr-1" style={{ backgroundColor: '#22d3ee' }} />
            Timelike (ds{'\u00B2'} {'<'} 0)
          </span>
          <span>
            <span className="inline-block w-3 h-3 rounded-full mr-1" style={{ backgroundColor: '#fb7185' }} />
            Spacelike (ds{'\u00B2'} {'>'} 0)
          </span>
          <span>
            <span className="inline-block w-3 h-3 rounded-full mr-1" style={{ backgroundColor: '#f59e0b' }} />
            Lightlike (ds{'\u00B2'} {'\u2248'} 0)
          </span>
        </div>
      </div>
    </div>
  );
}
