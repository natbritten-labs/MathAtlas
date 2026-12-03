'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Kaluza–Klein Tower
// ---------------------------------------------------------------------------
// Left: a field mode wrapping the compact circle with n full wavelengths.
// Right: the resulting mass tower m_n = n / R. Shrink the circle and watch
// the tower stretch — the ladder of "new particles" gets heavier.
// ---------------------------------------------------------------------------

const MAX_N = 6;

function drawScene(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  R: number,
  n: number,
  time: number,
) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, W, H);

  // ---------------------------------------------------------------------
  // Left panel: the compact circle with a mode of n wavelengths
  // ---------------------------------------------------------------------
  const leftW = W * 0.44;
  const cx = leftW / 2;
  const cy = H / 2;
  const rPx = 36 + R * 52; // circle radius in pixels

  // Base circle
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
  ctx.stroke();

  // Wave: radial displacement proportional to cos(n theta - omega t)
  const amp = n === 0 ? 0 : Math.min(16, 26 / Math.max(1, n * 0.7));
  ctx.strokeStyle = '#818cf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const steps = 240;
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * Math.PI * 2;
    const disp = amp * Math.cos(n * th - time * (1 + n * 0.6));
    const rr = rPx + disp;
    const px = cx + rr * Math.cos(th);
    const py = cy + rr * Math.sin(th);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  if (n === 0) {
    // Constant mode: fill hint
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Labels
  ctx.fillStyle = '#9ca3af';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`compact circle, radius R = ${R.toFixed(2)}`, cx, H - 16);
  ctx.fillStyle = '#a5b4fc';
  ctx.font = '13px monospace';
  ctx.fillText(`mode n = ${n}`, cx, 24);

  // Divider
  ctx.strokeStyle = '#1e1e3a';
  ctx.beginPath();
  ctx.moveTo(leftW + 8, 16);
  ctx.lineTo(leftW + 8, H - 16);
  ctx.stroke();

  // ---------------------------------------------------------------------
  // Right panel: mass tower m_n = n / R
  // ---------------------------------------------------------------------
  const pad = { top: 40, bottom: 44, left: leftW + 60, right: 30 };
  const plotH = H - pad.top - pad.bottom;
  const plotW = W - pad.left - pad.right;

  // Fixed mass scale so changing R visibly moves the levels
  const mMax = MAX_N / 0.4; // mass at n = MAX_N when R = 0.4 (slider min)
  const toY = (m: number) => pad.top + plotH - (m / mMax) * plotH;

  // Axis
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.left - 10, pad.top - 10);
  ctx.lineTo(pad.left - 10, pad.top + plotH);
  ctx.lineTo(W - pad.right, pad.top + plotH);
  ctx.stroke();

  ctx.fillStyle = '#9ca3af';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('mass', pad.left - 34, pad.top - 18);
  ctx.textAlign = 'center';
  ctx.fillText('mₙ = n / R', pad.left + plotW / 2, H - 14);

  // Levels
  for (let k = 0; k <= MAX_N; k++) {
    const m = k / R;
    const y = toY(m);
    if (y < pad.top - 4) continue;
    const highlighted = k === n;
    ctx.strokeStyle = highlighted ? '#a5b4fc' : '#4b5563';
    ctx.lineWidth = highlighted ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW * 0.7, y);
    ctx.stroke();

    ctx.fillStyle = highlighted ? '#c7d2fe' : '#6b7280';
    ctx.font = highlighted ? 'bold 11px monospace' : '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `n=${k}  m=${m.toFixed(2)}`,
      pad.left + plotW * 0.7 + 8,
      y + 4,
    );
  }

  // Pulse marker on the highlighted level
  const mSel = n / R;
  const ySel = toY(mSel);
  if (ySel >= pad.top - 4) {
    const pulse = 4 + 1.5 * Math.sin(time * 3);
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(pad.left + plotW * 0.35, ySel, pulse, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function KKTower() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [R, setR] = useState(1.0);
  const [n, setN] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);

  const RRef = useRef(R);
  const nRef = useRef(n);
  const isPlayingRef = useRef(isPlaying);
  useEffect(() => { RRef.current = R; }, [R]);
  useEffect(() => { nRef.current = n; }, [n]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);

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

    const draw = () => {
      animRef.current = requestAnimationFrame(draw);
      if (isPlayingRef.current) {
        timeRef.current += 1 / 60;
      }
      drawScene(ctx, w, h, RRef.current, nRef.current, timeRef.current);
    };
    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 380 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Circle radius R: {R.toFixed(2)}
            </label>
            <RangeInput
              min={0.4}
              max={2.5}
              step={0.01}
              value={R}
              onChange={(e) => setR(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Mode number n: {n}
            </label>
            <div className="flex items-center gap-2">
              <ActionButton onClick={() => setN(Math.max(0, n - 1))} size="default">
                &minus;
              </ActionButton>
              <span className="w-8 text-center font-mono text-foreground">{n}</span>
              <ActionButton onClick={() => setN(Math.min(MAX_N, n + 1))} size="default">
                +
              </ActionButton>
            </div>
          </div>
        </div>

        <div className="flex gap-3 items-center">
          <ToggleButton
            pressed={isPlaying}
            onPressedChange={() => setIsPlaying(!isPlaying)}
            size="default"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </ToggleButton>
          <span className="text-xs font-mono text-muted-foreground">
            selected mass: m = {(n / R).toFixed(2)} (units of 1/R&#8320;)
          </span>
        </div>

        <p className="text-xs text-gray-500">
          A field living on a compact circle must return to itself after one trip around,
          so its momentum along the circle is quantized: p = n / R. From the large
          dimensions each allowed n looks like a separate particle of mass m&#8345; = n / R —
          the Kaluza&ndash;Klein tower. Shrink R and the tower stretches upward: the
          smaller the hidden circle, the heavier its first excitation, and the harder it
          is to detect.
        </p>
      </div>
    </div>
  );
}
