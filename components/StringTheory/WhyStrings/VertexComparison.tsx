'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Vertex Comparison
// ---------------------------------------------------------------------------
// Side-by-side: a point-particle interaction (worldlines meeting at a sharp,
// singular vertex) versus a string interaction (two tubes merging smoothly
// into one — the "pair of pants" diagram). A time slider sweeps a horizontal
// slice upward, showing the instantaneous state of each interaction.
// ---------------------------------------------------------------------------

function drawScene(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number, // 0..1 time progress
  highlight: boolean,
) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, W, H);

  const halfW = W / 2;
  const pad = 30;
  const top = 46;
  const bottom = H - 56;
  const plotH = bottom - top;

  // Time axis position for the sweeping slice (time flows upward)
  const sliceY = bottom - t * plotH;

  // Divider
  ctx.strokeStyle = '#1e1e3a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(halfW, 12);
  ctx.lineTo(halfW, H - 12);
  ctx.stroke();

  // Titles
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f87171';
  ctx.fillText('Point particles', halfW / 2, 24);
  ctx.fillStyle = '#818cf8';
  ctx.fillText('Strings', halfW + halfW / 2, 24);

  ctx.font = '10px sans-serif';
  ctx.fillStyle = '#6b7280';
  ctx.fillText('time flows upward ↑', halfW / 2, 38);
  ctx.fillText('time flows upward ↑', halfW + halfW / 2, 38);

  // -------------------------------------------------------------------------
  // LEFT: point-particle worldlines meeting at a vertex
  // -------------------------------------------------------------------------
  const cxL = halfW / 2;
  const vertexY = top + plotH * 0.5;
  const inA = { x: cxL - halfW * 0.28, y: bottom };
  const inB = { x: cxL + halfW * 0.28, y: bottom };
  const vertex = { x: cxL, y: vertexY };
  const out = { x: cxL, y: top };

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(inA.x, inA.y);
  ctx.lineTo(vertex.x, vertex.y);
  ctx.moveTo(inB.x, inB.y);
  ctx.lineTo(vertex.x, vertex.y);
  ctx.moveTo(vertex.x, vertex.y);
  ctx.lineTo(out.x, out.y);
  ctx.stroke();

  // Particle dots at the current time slice
  const lerp = (a: number, b: number, s: number) => a + (b - a) * s;
  const mergeT = (bottom - vertexY) / plotH; // t at which lines meet

  ctx.fillStyle = '#f8fafc';
  if (t < mergeT) {
    const s = t / mergeT;
    const p1x = lerp(inA.x, vertex.x, s);
    const p2x = lerp(inB.x, vertex.x, s);
    ctx.beginPath();
    ctx.arc(p1x, sliceY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p2x, sliceY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(vertex.x, sliceY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Singular vertex marker
  if (highlight) {
    const pulse = 0.6 + 0.4 * Math.sin(Date.now() * 0.006);
    const grad = ctx.createRadialGradient(vertex.x, vertex.y, 0, vertex.x, vertex.y, 22);
    grad.addColorStop(0, `rgba(239, 68, 68, ${0.55 * pulse})`);
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(vertex.x, vertex.y, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(vertex.x, vertex.y, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('singular vertex', vertex.x + 14, vertex.y - 10);
    ctx.fillText('(infinities live here)', vertex.x + 14, vertex.y + 3);
  }

  // -------------------------------------------------------------------------
  // RIGHT: pair-of-pants string diagram
  // -------------------------------------------------------------------------
  const cxR = halfW + halfW / 2;
  const tubeR = halfW * 0.11; // half-width of each incoming tube
  const legSep = halfW * 0.19; // center offset of incoming tubes
  const mergeStart = 0.38; // t where legs begin merging
  const mergeEnd = 0.62; // t where a single tube exists

  // Center positions of the two legs as functions of t (0..1)
  const legCenter = (side: -1 | 1, tt: number): number => {
    if (tt <= mergeStart) return cxR + side * legSep;
    if (tt >= mergeEnd) return cxR;
    const s = (tt - mergeStart) / (mergeEnd - mergeStart);
    const smooth = s * s * (3 - 2 * s);
    return cxR + side * legSep * (1 - smooth);
  };
  // Tube half-width as a function of t (widens slightly after merging)
  const tubeWidth = (tt: number): number => {
    if (tt <= mergeStart) return tubeR;
    if (tt >= mergeEnd) return tubeR * 1.45;
    const s = (tt - mergeStart) / (mergeEnd - mergeStart);
    const smooth = s * s * (3 - 2 * s);
    return tubeR * (1 + 0.45 * smooth);
  };
  const yOf = (tt: number) => bottom - tt * plotH;

  // Smeared interaction region shading
  if (highlight) {
    ctx.fillStyle = 'rgba(129, 140, 248, 0.10)';
    ctx.fillRect(halfW + pad * 0.4, yOf(mergeEnd), halfW - pad * 0.8, yOf(mergeStart) - yOf(mergeEnd));
    ctx.fillStyle = '#a5b4fc';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('smooth transition —', halfW + pad * 0.6, yOf(mergeEnd) - 6);
    ctx.fillText('no single interaction point', halfW + pad * 0.6, yOf(mergeEnd) + 6);
  }

  // Draw pants outline by sampling t
  const steps = 60;
  ctx.strokeStyle = '#6366f1';
  ctx.lineWidth = 1.5;
  for (const side of [-1, 1] as const) {
    // Outer edge
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const tt = i / steps;
      const x = legCenter(side, tt) + side * tubeWidth(tt);
      const y = yOf(tt);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Inner edge (only below the merge; the two inner edges join)
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= steps; i++) {
      const tt = i / steps;
      const x = legCenter(side, tt) - side * tubeWidth(tt);
      // stop drawing inner edge once the tubes have fully merged
      if (side === 1 && x <= cxR - tubeWidth(tt) + 0.5 && tt > mergeStart) break;
      if (side === -1 && x >= cxR + tubeWidth(tt) - 0.5 && tt > mergeStart) break;
      const y = yOf(tt);
      if (!started) { ctx.moveTo(x, y); started = true; }
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Cross-section at the current slice: circle(s) = the string itself
  const wNow = tubeWidth(t);
  ctx.strokeStyle = '#a5b4fc';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#818cf8';
  ctx.shadowBlur = 8;
  if (t < mergeStart + (mergeEnd - mergeStart) * 0.5) {
    for (const side of [-1, 1] as const) {
      const c = legCenter(side, t);
      ctx.beginPath();
      ctx.ellipse(c, sliceY, wNow, wNow * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(cxR, sliceY, wNow, wNow * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;

  // Sweeping time slice line (both panels)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(pad * 0.4, sliceY);
  ctx.lineTo(W - pad * 0.4, sliceY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Bottom captions
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText('two particles → one particle', halfW / 2, H - 32);
  ctx.fillText('two loops → one loop', halfW + halfW / 2, H - 32);
  ctx.fillStyle = '#6b7280';
  ctx.font = '10px sans-serif';
  ctx.fillText('the collision happens at an exact point', halfW / 2, H - 18);
  ctx.fillText('the joining is smeared over spacetime', halfW + halfW / 2, H - 18);
}

export function VertexComparison() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [time, setTime] = useState(0);
  const [highlight, setHighlight] = useState(true);

  const isPlayingRef = useRef(isPlaying);
  const timeRef = useRef(time);
  const highlightRef = useRef(highlight);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { timeRef.current = time; }, [time]);
  useEffect(() => { highlightRef.current = highlight; }, [highlight]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 420;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    let lastFrame = performance.now();
    let lastSync = 0;

    const draw = (now: number) => {
      animRef.current = requestAnimationFrame(draw);
      const dt = Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;

      if (isPlayingRef.current) {
        timeRef.current = (timeRef.current + dt * 0.22) % 1;
        // Sync the slider ~10x/sec
        if (now - lastSync > 100) {
          lastSync = now;
          setTime(Math.round(timeRef.current * 200) / 200);
        }
      }

      drawScene(ctx, w, h, timeRef.current, highlightRef.current);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 420 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Time slice: {(time * 100).toFixed(0)}%
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.005}
            value={time}
            onChange={(e) => { setIsPlaying(false); setTime(Number(e.target.value)); }}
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
              checked={highlight}
              onChange={(e) => setHighlight(e.target.checked)}
              className="rounded accent-primary"
            />
            Highlight interaction region
          </label>
        </div>

        <p className="text-xs text-gray-500">
          Left: two point particles collide at a mathematically exact spacetime point — the
          sharp vertex where quantum field theory calculations blow up. Right: two closed
          strings merge like the legs of a pair of pants joining into a waist. Slide the time
          slice: at every instant the strings are smooth loops, and no observer can point to
          a single moment or place where &quot;the interaction&quot; happened.
        </p>
      </div>
    </div>
  );
}
