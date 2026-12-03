'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { gamma } from '@/lib/relativity/constants';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Light Clock Demo -- Two side-by-side panels showing time dilation.
 * Left: rest frame (photon bounces vertically between mirrors).
 * Right: moving frame (clock translates horizontally, photon follows diagonal path).
 * Moving clock ticks slower by Lorentz factor gamma.
 */
export function LightClockDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const restTicksRef = useRef<number>(0);
  const movingTicksRef = useRef<number>(0);
  const lastBounceRestRef = useRef<number>(0);
  const lastBounceMovingRef = useRef<number>(0);

  const [velocity, setVelocity] = useState(0.6);
  const [isPlaying, setIsPlaying] = useState(false);
  const [restTicks, setRestTicks] = useState(0);
  const [movingTicks, setMovingTicks] = useState(0);

  const WIDTH = 760;
  const HEIGHT = 420;
  const PANEL_WIDTH = WIDTH / 2 - 20;
  const MIRROR_GAP = 200; // vertical distance between mirrors in pixels
  const MIRROR_Y_TOP = 80;
  const MIRROR_Y_BOTTOM = MIRROR_Y_TOP + MIRROR_GAP;
  const MIRROR_WIDTH = 60;
  const BOUNCE_PERIOD = 120; // frames for one full bounce (up + down) in rest frame

  const gammaVal = gamma(velocity);

  const reset = useCallback(() => {
    setIsPlaying(false);
    timeRef.current = 0;
    restTicksRef.current = 0;
    movingTicksRef.current = 0;
    lastBounceRestRef.current = 0;
    lastBounceMovingRef.current = 0;
    setRestTicks(0);
    setMovingTicks(0);
  }, []);

  // Draw static elements helper
  const drawMirror = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number
  ) => {
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(x - w / 2, y - 3, w, 6);
    // Reflective highlight
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(x - w / 2 + 2, y - 1, w - 4, 2);
  };

  const drawPhoton = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number
  ) => {
    // Outer glow
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius * 4);
    gradient.addColorStop(0, 'rgba(245, 158, 11, 0.6)');
    gradient.addColorStop(0.5, 'rgba(245, 158, 11, 0.2)');
    gradient.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius * 4, 0, Math.PI * 2);
    ctx.fill();

    // Core
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Bright center
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
  };

  useEffect(() => {
    if (!isPlaying) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const g = gamma(velocity);
    const movingBouncePeriod = BOUNCE_PERIOD * g; // time dilation: moving clock ticks slower

    const animate = () => {
      timeRef.current += 1;
      const t = timeRef.current;

      // -- Count ticks --
      // Rest frame: one tick every half-period (each mirror hit)
      const restHalfPeriod = BOUNCE_PERIOD / 2;
      const newRestTicks = Math.floor(t / restHalfPeriod);
      if (newRestTicks !== restTicksRef.current) {
        restTicksRef.current = newRestTicks;
        setRestTicks(newRestTicks);
      }

      // Moving frame: one tick every half of dilated period
      const movingHalfPeriod = movingBouncePeriod / 2;
      const newMovingTicks = Math.floor(t / movingHalfPeriod);
      if (newMovingTicks !== movingTicksRef.current) {
        movingTicksRef.current = newMovingTicks;
        setMovingTicks(newMovingTicks);
      }

      // -- Clear canvas --
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // -- Divider line --
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2, 0);
      ctx.lineTo(WIDTH / 2, HEIGHT);
      ctx.stroke();
      ctx.setLineDash([]);

      // -- Labels --
      ctx.fillStyle = '#9ca3af';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Rest Frame', WIDTH / 4, 30);
      ctx.fillText('Moving Frame (v = ' + velocity.toFixed(2) + 'c)', (3 * WIDTH) / 4, 30);

      // -- Panel offsets --
      const leftCenterX = WIDTH / 4;
      const rightPanelStartX = WIDTH / 2 + 10;

      // ==================== LEFT PANEL (Rest Frame) ====================
      // Photon bounces vertically
      const restPhase = (t % BOUNCE_PERIOD) / BOUNCE_PERIOD;
      // 0->0.5: going down, 0.5->1.0: going up
      let restPhotonY: number;
      if (restPhase < 0.5) {
        restPhotonY = MIRROR_Y_TOP + (restPhase / 0.5) * MIRROR_GAP;
      } else {
        restPhotonY = MIRROR_Y_BOTTOM - ((restPhase - 0.5) / 0.5) * MIRROR_GAP;
      }

      // Draw mirrors
      drawMirror(ctx, leftCenterX, MIRROR_Y_TOP, MIRROR_WIDTH);
      drawMirror(ctx, leftCenterX, MIRROR_Y_BOTTOM, MIRROR_WIDTH);

      // Draw light path (vertical line)
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(leftCenterX, MIRROR_Y_TOP + 4);
      ctx.lineTo(leftCenterX, MIRROR_Y_BOTTOM - 4);
      ctx.stroke();

      // Draw photon
      drawPhoton(ctx, leftCenterX, restPhotonY, 5);

      // Mirror labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('mirror', leftCenterX, MIRROR_Y_TOP - 10);
      ctx.fillText('mirror', leftCenterX, MIRROR_Y_BOTTOM + 20);

      // ==================== RIGHT PANEL (Moving Frame) ====================
      // Clock translates horizontally; photon traces a diagonal
      const movingPhase = (t % movingBouncePeriod) / movingBouncePeriod;

      // Horizontal position of the clock (wraps across panel)
      const panelUsableWidth = PANEL_WIDTH - MIRROR_WIDTH;
      const clockBaseX = rightPanelStartX + MIRROR_WIDTH / 2;
      // The clock moves to the right over each full bounce period
      const horizontalSpeed = velocity * (MIRROR_GAP / (BOUNCE_PERIOD / 2)); // pixels per frame, proportional
      const clockX = clockBaseX + ((t * horizontalSpeed * 0.5) % panelUsableWidth);

      // Photon vertical position (same timing as rest frame for moving phase)
      let movingPhotonY: number;
      if (movingPhase < 0.5) {
        movingPhotonY = MIRROR_Y_TOP + (movingPhase / 0.5) * MIRROR_GAP;
      } else {
        movingPhotonY = MIRROR_Y_BOTTOM - ((movingPhase - 0.5) / 0.5) * MIRROR_GAP;
      }

      // Photon x follows the clock
      const movingPhotonX = clockX;

      // Draw the diagonal path the photon traces
      // Show the path for the current bounce
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (movingPhase < 0.5) {
        // Going down: show path from top mirror
        const startX = clockX - (movingPhase * movingBouncePeriod * horizontalSpeed * 0.5);
        ctx.moveTo(Math.max(rightPanelStartX, startX), MIRROR_Y_TOP + 4);
        ctx.lineTo(movingPhotonX, movingPhotonY);
      } else {
        // Going up: show path from bottom mirror
        const midX = clockX - ((movingPhase - 0.5) * movingBouncePeriod * horizontalSpeed * 0.5);
        ctx.moveTo(Math.max(rightPanelStartX, midX), MIRROR_Y_BOTTOM - 4);
        ctx.lineTo(movingPhotonX, movingPhotonY);
      }
      ctx.stroke();

      // Draw mirrors at current clock position
      drawMirror(ctx, clockX, MIRROR_Y_TOP, MIRROR_WIDTH);
      drawMirror(ctx, clockX, MIRROR_Y_BOTTOM, MIRROR_WIDTH);

      // Velocity arrow under clock
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(clockX - 20, MIRROR_Y_BOTTOM + 35);
      ctx.lineTo(clockX + 20, MIRROR_Y_BOTTOM + 35);
      ctx.stroke();
      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(clockX + 20, MIRROR_Y_BOTTOM + 35);
      ctx.lineTo(clockX + 14, MIRROR_Y_BOTTOM + 31);
      ctx.lineTo(clockX + 14, MIRROR_Y_BOTTOM + 39);
      ctx.closePath();
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('v', clockX, MIRROR_Y_BOTTOM + 50);

      // Draw photon
      drawPhoton(ctx, movingPhotonX, movingPhotonY, 5);

      // ==================== Bottom stats ====================
      const statsY = HEIGHT - 50;
      ctx.fillStyle = '#374151';
      ctx.fillRect(10, statsY - 15, WIDTH - 20, 55);

      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'left';

      // Rest frame ticks
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(`Rest ticks: ${restTicksRef.current}`, 30, statsY + 8);

      // Moving frame ticks
      ctx.fillStyle = '#60a5fa';
      ctx.fillText(`Moving ticks: ${movingTicksRef.current}`, 30, statsY + 28);

      // Gamma factor
      ctx.fillStyle = '#e5e7eb';
      ctx.textAlign = 'right';
      ctx.fillText(`\u03B3 = ${g.toFixed(4)}`, WIDTH - 30, statsY + 8);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.fillText(`Moving clock runs ${g.toFixed(2)}x slower`, WIDTH - 30, statsY + 28);

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, velocity]);

  // Draw initial state
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Divider
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(WIDTH / 2, 0);
    ctx.lineTo(WIDTH / 2, HEIGHT);
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Rest Frame', WIDTH / 4, 30);
    ctx.fillText('Moving Frame', (3 * WIDTH) / 4, 30);

    // Rest frame mirrors
    const leftCenterX = WIDTH / 4;
    drawMirror(ctx, leftCenterX, MIRROR_Y_TOP, MIRROR_WIDTH);
    drawMirror(ctx, leftCenterX, MIRROR_Y_BOTTOM, MIRROR_WIDTH);
    drawPhoton(ctx, leftCenterX, MIRROR_Y_TOP + 5, 5);

    // Moving frame mirrors
    const rightCenterX = (3 * WIDTH) / 4;
    drawMirror(ctx, rightCenterX, MIRROR_Y_TOP, MIRROR_WIDTH);
    drawMirror(ctx, rightCenterX, MIRROR_Y_BOTTOM, MIRROR_WIDTH);
    drawPhoton(ctx, rightCenterX, MIRROR_Y_TOP + 5, 5);

    // Instruction
    ctx.fillStyle = '#6b7280';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Press Play to start the light clock', WIDTH / 2, HEIGHT - 20);
  }, []);

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-gray-700 space-y-4">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isPlaying}
            onPressedChange={() => setIsPlaying(!isPlaying)}
            tone="rose"
            size="default"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </ToggleButton>

          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>

          <div className="flex items-center gap-2 ml-auto text-sm text-gray-400">
            <span className="text-amber-400 font-mono">
              Rest: {restTicks}
            </span>
            <span className="text-gray-600">|</span>
            <span className="text-blue-400 font-mono">
              Moving: {movingTicks}
            </span>
            <span className="text-gray-600">|</span>
            <span className="text-gray-300 font-mono">
              {'\u03B3'} = {gammaVal.toFixed(4)}
            </span>
          </div>
        </div>

        {/* Velocity slider */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Velocity: {velocity.toFixed(2)}c
          </label>
          <RangeInput
            min={0}
            max={0.95}
            step={0.01}
            value={velocity}
            onChange={(e) => {
              setVelocity(Number(e.target.value));
              reset();
            }}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0c</span>
            <span>0.95c</span>
          </div>
        </div>
      </div>
    </div>
  );
}
