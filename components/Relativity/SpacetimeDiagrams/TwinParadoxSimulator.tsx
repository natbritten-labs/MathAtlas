'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { properTime } from '@/lib/relativity/lorentz';
import { gamma } from '@/lib/relativity/constants';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 500;
const PADDING = 60;

// Spacetime units: ct on vertical axis, x on horizontal axis
// The trip: travel twin goes out at speed v for coordinate time T/2,
// turns around, returns at speed v for coordinate time T/2.
// Total coordinate time T. Natural units c = 1.
const TOTAL_COORD_TIME = 10; // total coordinate time of the journey
const X_RANGE = 6; // spatial range [-X_RANGE, X_RANGE]

/**
 * Twin Paradox Simulator
 *
 * Animate two worldlines on a spacetime diagram. The "stay" twin has a
 * vertical worldline at x = 0. The "travel" twin departs at velocity v,
 * turns around at the midpoint, and returns. Proper time accumulates on
 * each worldline, and the traveling twin ages less due to time dilation.
 */
export function TwinParadoxSimulator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [velocity, setVelocity] = useState(0.6); // v/c
  const [animating, setAnimating] = useState(false);
  const [progress, setProgress] = useState(1.0); // 0 to 1, fraction of journey complete

  // Convert spacetime coords to canvas pixel coords
  const spacetimeToPixel = useCallback((x: number, ct: number) => {
    const plotW = WIDTH - 2 * PADDING;
    const plotH = HEIGHT - 2 * PADDING;
    const px = PADDING + ((x + X_RANGE) / (2 * X_RANGE)) * plotW;
    const py = PADDING + ((TOTAL_COORD_TIME - ct) / TOTAL_COORD_TIME) * plotH;
    return { px, py };
  }, []);

  // Compute the traveling twin's worldline vertices
  const getTravelWorldline = useCallback(
    (v: number) => {
      const halfT = TOTAL_COORD_TIME / 2;
      const xTurn = v * halfT; // distance traveled before turnaround
      return {
        start: { x: 0, ct: 0 },
        turnaround: { x: xTurn, ct: halfT },
        end: { x: 0, ct: TOTAL_COORD_TIME },
      };
    },
    []
  );

  // Compute proper times
  const computeProperTimes = useCallback(
    (v: number) => {
      const wl = getTravelWorldline(v);

      // Stay twin: straight vertical worldline, dt = TOTAL_COORD_TIME, dx = 0
      const stayProper = properTime(
        { t: 0, x: 0, y: 0 },
        { t: TOTAL_COORD_TIME, x: 0, y: 0 }
      );

      // Travel twin: two legs
      const leg1Proper = properTime(
        { t: wl.start.ct, x: wl.start.x, y: 0 },
        { t: wl.turnaround.ct, x: wl.turnaround.x, y: 0 }
      );
      const leg2Proper = properTime(
        { t: wl.turnaround.ct, x: wl.turnaround.x, y: 0 },
        { t: wl.end.ct, x: wl.end.x, y: 0 }
      );
      const travelProper = leg1Proper + leg2Proper;

      // Cross-check: travelProper should equal TOTAL_COORD_TIME / gamma(v)
      // since each leg has coordinate time halfT and proper time halfT/gamma
      return { stayProper, travelProper, gamma: gamma(v) };
    },
    [getTravelWorldline]
  );

  const drawDiagram = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const plotW = WIDTH - 2 * PADDING;
    const plotH = HEIGHT - 2 * PADDING;
    const v = velocity;
    const wl = getTravelWorldline(v);
    const times = computeProperTimes(v);

    // Clear
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Grid
    ctx.strokeStyle = 'rgba(75, 85, 99, 0.25)';
    ctx.lineWidth = 0.5;
    for (let xv = -X_RANGE; xv <= X_RANGE; xv++) {
      const { px } = spacetimeToPixel(xv, 0);
      ctx.beginPath();
      ctx.moveTo(px, PADDING);
      ctx.lineTo(px, PADDING + plotH);
      ctx.stroke();
    }
    for (let tv = 0; tv <= TOTAL_COORD_TIME; tv++) {
      const { py } = spacetimeToPixel(0, tv);
      ctx.beginPath();
      ctx.moveTo(PADDING, py);
      ctx.lineTo(PADDING + plotW, py);
      ctx.stroke();
    }

    // Light cone lines at 45 degrees from origin
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.2)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    const { px: ox, py: oy } = spacetimeToPixel(0, 0);
    // Future light cone
    const { px: lx1, py: ly1 } = spacetimeToPixel(TOTAL_COORD_TIME, TOTAL_COORD_TIME);
    const { px: lx2, py: ly2 } = spacetimeToPixel(-TOTAL_COORD_TIME, TOTAL_COORD_TIME);
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(lx1, ly1);
    ctx.moveTo(ox, oy);
    ctx.lineTo(lx2, ly2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Axes
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1.5;
    // x-axis (ct = 0)
    const { py: xAxisY } = spacetimeToPixel(0, 0);
    ctx.beginPath();
    ctx.moveTo(PADDING, xAxisY);
    ctx.lineTo(PADDING + plotW, xAxisY);
    ctx.stroke();
    // ct-axis (x = 0)
    const { px: ctAxisX } = spacetimeToPixel(0, 0);
    ctx.beginPath();
    ctx.moveTo(ctAxisX, PADDING);
    ctx.lineTo(ctAxisX, PADDING + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x', PADDING + plotW + 20, xAxisY + 5);
    ctx.fillText('ct', ctAxisX, PADDING - 14);

    // Tick labels
    ctx.font = '10px monospace';
    ctx.fillStyle = '#6b7280';
    for (let xv = -X_RANGE; xv <= X_RANGE; xv += 2) {
      if (xv === 0) continue;
      const { px } = spacetimeToPixel(xv, 0);
      ctx.textAlign = 'center';
      ctx.fillText(String(xv), px, xAxisY + 16);
    }
    for (let tv = 0; tv <= TOTAL_COORD_TIME; tv += 2) {
      if (tv === 0) continue;
      const { py } = spacetimeToPixel(0, tv);
      ctx.textAlign = 'right';
      ctx.fillText(String(tv), ctAxisX - 10, py + 4);
    }

    // Current animation time
    const currentCT = progress * TOTAL_COORD_TIME;

    // --- Stay twin worldline (cyan) ---
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const { px: s0x, py: s0y } = spacetimeToPixel(0, 0);
    ctx.moveTo(s0x, s0y);
    const stayEndCT = Math.min(currentCT, TOTAL_COORD_TIME);
    const { px: s1x, py: s1y } = spacetimeToPixel(0, stayEndCT);
    ctx.lineTo(s1x, s1y);
    ctx.stroke();

    // Stay twin dot at current position
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.arc(s1x, s1y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // --- Travel twin worldline (amber) ---
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const { px: t0x, py: t0y } = spacetimeToPixel(wl.start.x, wl.start.ct);
    ctx.moveTo(t0x, t0y);

    const halfT = TOTAL_COORD_TIME / 2;
    let travelDotX: number, travelDotY: number;

    if (currentCT <= halfT) {
      // Outbound leg
      const xNow = v * currentCT;
      const { px: tpx, py: tpy } = spacetimeToPixel(xNow, currentCT);
      ctx.lineTo(tpx, tpy);
      travelDotX = tpx;
      travelDotY = tpy;
    } else {
      // Draw full outbound leg
      const { px: turnX, py: turnY } = spacetimeToPixel(
        wl.turnaround.x,
        wl.turnaround.ct
      );
      ctx.lineTo(turnX, turnY);

      // Return leg
      const returnTime = currentCT - halfT;
      const xNow = wl.turnaround.x - v * returnTime;
      const { px: tpx, py: tpy } = spacetimeToPixel(xNow, currentCT);
      ctx.lineTo(tpx, tpy);
      travelDotX = tpx;
      travelDotY = tpy;
    }
    ctx.stroke();

    // Travel twin dot
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(travelDotX!, travelDotY!, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // If journey complete, draw full faded worldlines for reference
    if (progress >= 1) {
      // Faded travel worldline
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.15)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      const { px: fpx0, py: fpy0 } = spacetimeToPixel(0, 0);
      ctx.moveTo(fpx0, fpy0);
      const { px: fpx1, py: fpy1 } = spacetimeToPixel(
        wl.turnaround.x,
        wl.turnaround.ct
      );
      ctx.lineTo(fpx1, fpy1);
      const { px: fpx2, py: fpy2 } = spacetimeToPixel(0, TOTAL_COORD_TIME);
      ctx.lineTo(fpx2, fpy2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Turnaround marker if past halfway
    if (currentCT >= halfT) {
      const { px: tux, py: tuy } = spacetimeToPixel(
        wl.turnaround.x,
        wl.turnaround.ct
      );
      ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
      ctx.beginPath();
      ctx.arc(tux, tuy, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(245, 158, 11, 0.7)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('turnaround', tux + 8, tuy - 4);
    }

    // Proper time labels on the canvas
    const stayProperNow =
      progress >= 1
        ? times.stayProper
        : progress * TOTAL_COORD_TIME; // stay twin: tau = coordinate time

    const travelProperNow =
      progress >= 1
        ? times.travelProper
        : progress <= 0.5
          ? progress * TOTAL_COORD_TIME / gamma(v)
          : (0.5 * TOTAL_COORD_TIME / gamma(v)) +
            ((progress - 0.5) * TOTAL_COORD_TIME / gamma(v));

    // Stay twin label
    ctx.fillStyle = '#06b6d4';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      `Stay: tau = ${stayProperNow.toFixed(2)}`,
      s1x - 14,
      s1y - 10
    );

    // Travel twin label
    ctx.fillStyle = '#f59e0b';
    ctx.textAlign = 'left';
    ctx.fillText(
      `Travel: tau = ${travelProperNow.toFixed(2)}`,
      travelDotX! + 14,
      travelDotY! - 10
    );

    // Title
    ctx.fillStyle = '#d1d5db';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Twin Paradox', WIDTH / 2, 20);

    // Legend
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(WIDTH - 180, 12, 10, 10);
    ctx.fillText('Stay twin', WIDTH - 166, 21);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(WIDTH - 180, 28, 10, 10);
    ctx.fillText('Travel twin', WIDTH - 166, 37);
  }, [velocity, progress, spacetimeToPixel, getTravelWorldline, computeProperTimes]);

  // Draw on state change
  useEffect(() => {
    drawDiagram();
  }, [drawDiagram]);

  // Animation loop
  useEffect(() => {
    if (!animating) return;

    let startTime: number | null = null;
    const duration = 4000; // 4 seconds for full journey

    const animate = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const p = Math.min(elapsed / duration, 1.0);
      setProgress(p);

      if (p < 1.0) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        setAnimating(false);
      }
    };

    animRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, [animating]);

  const handleAnimate = () => {
    setProgress(0);
    setAnimating(true);
  };

  const handleReset = () => {
    cancelAnimationFrame(animRef.current);
    setAnimating(false);
    setProgress(1.0);
  };

  const times = computeProperTimes(velocity);
  const agingDiff = times.stayProper - times.travelProper;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Velocity slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-300">
              Velocity (v/c)
            </label>
            <span className="text-sm font-mono text-amber-400">
              {velocity.toFixed(2)}c
            </span>
          </div>
          <RangeInput
            min={0.1}
            max={0.95}
            step={0.01}
            value={velocity}
            onChange={(e) => {
              setVelocity(parseFloat(e.target.value));
              if (!animating) setProgress(1.0);
            }}
            className="w-full"
            disabled={animating}
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>0.10c</span>
            <span>0.95c</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary size="default" onClick={handleAnimate} disabled={animating}>
            {animating ? 'Animating...' : 'Animate'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
        </div>

        {/* Results */}
        <div className="space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Proper Times (at journey&apos;s end)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-gray-800 rounded-md p-3">
              <p className="text-xs text-cyan-400 font-medium">Stay Twin</p>
              <p className="text-lg font-mono text-cyan-300">
                {times.stayProper.toFixed(2)}
              </p>
            </div>
            <div className="bg-gray-800 rounded-md p-3">
              <p className="text-xs text-amber-400 font-medium">Travel Twin</p>
              <p className="text-lg font-mono text-amber-300">
                {times.travelProper.toFixed(2)}
              </p>
            </div>
            <div className="bg-gray-800 rounded-md p-3">
              <p className="text-xs text-gray-400 font-medium">Age Difference</p>
              <p className="text-lg font-mono text-white">
                {agingDiff.toFixed(2)}
              </p>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Lorentz factor gamma = {times.gamma.toFixed(4)} | Travel twin ages{' '}
            {((1 - times.travelProper / times.stayProper) * 100).toFixed(1)}%
            less
          </p>
        </div>
      </div>
    </div>
  );
}
