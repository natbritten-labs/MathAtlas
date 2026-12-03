'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Open vs Closed Strings
// ---------------------------------------------------------------------------
// Side-by-side comparison of boundary conditions. Open strings obey Neumann
// conditions: the endpoints are free antinodes that slide along dashed guide
// rails at the speed of light (no momentum flows off the end). Closed strings
// have no endpoints at all — waves must fit around the loop, and left-movers
// must balance right-movers (level matching).
// ---------------------------------------------------------------------------

function drawStrings(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  n: number,
  showArrows: boolean,
  showMovers: boolean,
) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, W, H);

  const halfW = W / 2;
  const cy = H / 2 + 10;
  const omega = n * 1.8;

  // Divider + titles
  ctx.strokeStyle = '#1e1e3a';
  ctx.beginPath();
  ctx.moveTo(halfW, 12);
  ctx.lineTo(halfW, H - 12);
  ctx.stroke();

  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a5b4fc';
  ctx.fillText('Open string — Neumann endpoints', halfW / 2, 26);
  ctx.fillText('Closed string — a loop', halfW + halfW / 2, 26);

  // -------------------------------------------------------------------------
  // LEFT: open string, y = A cos(nπx/L) cos(ωt)  (free-end antinodes)
  // -------------------------------------------------------------------------
  const span = halfW * 0.66;
  const x0 = halfW / 2 - span / 2;
  const A = 40;

  // Guide rails at the endpoints
  ctx.strokeStyle = '#334155';
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  for (const xr of [x0, x0 + span]) {
    ctx.beginPath();
    ctx.moveTo(xr, cy - A - 16);
    ctx.lineTo(xr, cy + A + 16);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const openY = (u: number) => A * Math.cos(n * Math.PI * u) * Math.cos(omega * t);

  ctx.strokeStyle = '#a5b4fc';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#6366f1';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  const nPts = 100;
  for (let i = 0; i <= nPts; i++) {
    const u = i / nPts;
    const px = x0 + u * span;
    const py = cy + openY(u);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Endpoint dots
  ctx.fillStyle = '#e0e7ff';
  for (const u of [0, 1]) {
    ctx.beginPath();
    ctx.arc(x0 + u * span, cy + openY(u), 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Endpoint velocity arrows
  if (showArrows) {
    const vSign = -Math.sin(omega * t);
    ctx.strokeStyle = '#f0abfc';
    ctx.fillStyle = '#f0abfc';
    ctx.lineWidth = 2;
    for (const u of [0, 1]) {
      const ex = x0 + u * span;
      const ey = cy + openY(u);
      const dir = vSign * Math.cos(n * Math.PI * u) > 0 ? 1 : -1;
      const len = 22 * Math.abs(Math.sin(omega * t)) + 4;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex, ey + dir * len);
      ctx.stroke();
      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(ex, ey + dir * (len + 6));
      ctx.lineTo(ex - 4, ey + dir * len);
      ctx.lineTo(ex + 4, ey + dir * len);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.fillStyle = '#6b7280';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('endpoints are free ANTINODES — they slide on the rails', halfW / 2, H - 34);
  ctx.fillText('slope = 0 at each end, so no momentum escapes', halfW / 2, H - 20);

  // -------------------------------------------------------------------------
  // RIGHT: closed string loop
  // -------------------------------------------------------------------------
  const cx2 = halfW + halfW / 2;
  const R = Math.min(halfW * 0.26, 92);

  if (showMovers) {
    // Show left- and right-moving traveling waves separately
    const drawMover = (sign: 1 | -1, color: string, alpha: number) => {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const th = (i / 120) * Math.PI * 2;
        const r = R + 14 * Math.cos(n * th - sign * omega * t);
        const px = cx2 + r * Math.cos(th);
        const py = cy + r * Math.sin(th);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    drawMover(1, '#f472b6', 0.55);
    drawMover(-1, '#34d399', 0.55);
  }

  // The actual standing wave = sum of the two movers
  ctx.strokeStyle = '#a5b4fc';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#6366f1';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  for (let i = 0; i <= 140; i++) {
    const th = (i / 140) * Math.PI * 2;
    const r = R + 28 * Math.cos(n * th) * Math.cos(omega * t);
    const px = cx2 + r * Math.cos(th);
    const py = cy + r * Math.sin(th);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  if (showMovers) {
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f472b6';
    ctx.fillText('→ right-mover', halfW + 16, 46);
    ctx.fillStyle = '#34d399';
    ctx.fillText('← left-mover', halfW + 16, 60);
  }

  ctx.fillStyle = '#6b7280';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('no endpoints: waves must fit around the loop exactly', cx2, H - 34);
  ctx.fillText('left- and right-movers must carry equal energy (level matching)', cx2, H - 20);
}

export function OpenClosedStrings() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [mode, setMode] = useState(2);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showArrows, setShowArrows] = useState(true);
  const [showMovers, setShowMovers] = useState(false);

  const modeRef = useRef(mode);
  const isPlayingRef = useRef(isPlaying);
  const showArrowsRef = useRef(showArrows);
  const showMoversRef = useRef(showMovers);

  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { showArrowsRef.current = showArrows; }, [showArrows]);
  useEffect(() => { showMoversRef.current = showMovers; }, [showMovers]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 380;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    let simTime = 0;
    let lastFrame = performance.now();

    const draw = (now: number) => {
      animRef.current = requestAnimationFrame(draw);
      const dt = Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;
      if (isPlayingRef.current) simTime += dt;
      drawStrings(ctx, w, h, simTime, modeRef.current, showArrowsRef.current, showMoversRef.current);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 380 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Mode number n: {mode}
          </label>
          <RangeInput
            min={1}
            max={6}
            step={1}
            value={mode}
            onChange={(e) => setMode(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isPlaying}
            onPressedChange={() => setIsPlaying(!isPlaying)}
            size="default"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </ToggleButton>

          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={showArrows}
              onChange={(e) => setShowArrows(e.target.checked)}
              className="rounded accent-primary"
            />
            Endpoint velocity arrows
          </label>

          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={showMovers}
              onChange={(e) => setShowMovers(e.target.checked)}
              className="rounded accent-primary"
            />
            Show left/right movers
          </label>
        </div>

        <p className="text-xs text-gray-500">
          An open string&apos;s endpoints obey <em>Neumann boundary conditions</em>: the string
          meets each guide rail at right angles (zero slope), so the ends are antinodes that
          whip back and forth freely — in the full theory they move at the speed of light.
          A closed string has no ends: any disturbance splits into a left-moving and a
          right-moving wave circling the loop forever, and consistency demands the two
          families carry equal energy — the <em>level-matching</em> condition.
        </p>
      </div>
    </div>
  );
}
