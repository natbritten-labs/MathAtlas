'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Pluck the String
// ---------------------------------------------------------------------------
// Drag the string into any shape and release. The pluck is decomposed into
// its Fourier modes (the string's harmonics), a live bar chart shows how
// much of each mode your pluck contained, and the string rings according to
// the superposition of those modes.
// ---------------------------------------------------------------------------

const N_MODES = 10;
const N_SAMPLES = 120;

type PluckState = 'idle' | 'shaping' | 'ringing';

function triangleShape(apexU: number, apexY: number, u: number): number {
  // Triangular pluck profile pinned at both ends
  if (u <= apexU) return apexU > 0 ? (u / apexU) * apexY : 0;
  return apexU < 1 ? ((1 - u) / (1 - apexU)) * apexY : 0;
}

function fourierCoefficients(shape: number[]): number[] {
  // b_n = 2 * integral_0^1 shape(u) sin(n pi u) du (trapezoid rule)
  const coeffs: number[] = [];
  for (let n = 1; n <= N_MODES; n++) {
    let sum = 0;
    for (let i = 0; i < shape.length; i++) {
      const u = i / (shape.length - 1);
      const weight = i === 0 || i === shape.length - 1 ? 0.5 : 1;
      sum += weight * shape[i] * Math.sin(n * Math.PI * u);
    }
    coeffs.push((2 * sum) / (shape.length - 1));
  }
  return coeffs;
}

export function PluckTheString() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [pluckState, setPluckState] = useState<PluckState>('idle');
  const [damping, setDamping] = useState(true);

  const stateRef = useRef<PluckState>('idle');
  const dampingRef = useRef(damping);
  useEffect(() => { dampingRef.current = damping; }, [damping]);

  // Simulation data (refs — read in the animation loop)
  const shapeRef = useRef<number[]>(new Array<number>(N_SAMPLES).fill(0));
  const coeffsRef = useRef<number[]>(new Array<number>(N_MODES).fill(0));
  const ringTimeRef = useRef(0);
  const apexRef = useRef<{ u: number; y: number }>({ u: 0.5, y: 0 });

  const layoutRef = useRef({ w: 700, stringH: 260, barH: 150, pad: 48 });

  const setStateBoth = useCallback((s: PluckState) => {
    stateRef.current = s;
    setPluckState(s);
  }, []);

  const releasePluck = useCallback(() => {
    if (stateRef.current !== 'shaping') return;
    coeffsRef.current = fourierCoefficients(shapeRef.current);
    ringTimeRef.current = 0;
    setStateBoth('ringing');
  }, [setStateBoth]);

  const applyPreset = useCallback((apexU: number) => {
    const amp = 0.8;
    apexRef.current = { u: apexU, y: amp };
    const shape = shapeRef.current;
    for (let i = 0; i < N_SAMPLES; i++) {
      shape[i] = triangleShape(apexU, amp, i / (N_SAMPLES - 1));
    }
    coeffsRef.current = fourierCoefficients(shape);
    ringTimeRef.current = 0;
    setStateBoth('ringing');
  }, [setStateBoth]);

  const resetString = useCallback(() => {
    shapeRef.current.fill(0);
    coeffsRef.current.fill(0);
    ringTimeRef.current = 0;
    setStateBoth('idle');
  }, [setStateBoth]);

  // ---- Pointer handling ----
  const pointerToUY = useCallback((e: PointerEvent, canvas: HTMLCanvasElement): { u: number; y: number } => {
    const rect = canvas.getBoundingClientRect();
    const { w, stringH, pad } = layoutRef.current;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const u = Math.min(Math.max((px - pad) / (w - pad * 2), 0.02), 0.98);
    const midY = stringH / 2;
    const y = Math.min(Math.max((midY - py) / (stringH * 0.38), -1), 1);
    return { u, y };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const stringH = 260;
    const barH = 150;
    const h = stringH + barH;
    layoutRef.current = { w, stringH, barH, pad: 48 };

    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // ---- Pointer events ----
    const onPointerDown = (e: PointerEvent) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      const { u, y } = pointerToUY(e, canvas);
      apexRef.current = { u, y };
      const shape = shapeRef.current;
      for (let i = 0; i < N_SAMPLES; i++) {
        shape[i] = triangleShape(u, y, i / (N_SAMPLES - 1));
      }
      stateRef.current = 'shaping';
      setPluckState('shaping');
    };
    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current !== 'shaping') return;
      const { u, y } = pointerToUY(e, canvas);
      apexRef.current = { u, y };
      const shape = shapeRef.current;
      for (let i = 0; i < N_SAMPLES; i++) {
        shape[i] = triangleShape(u, y, i / (N_SAMPLES - 1));
      }
    };
    const onPointerUp = () => {
      releasePluck();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    // ---- Draw loop ----
    let lastFrame = performance.now();

    const draw = (now: number) => {
      animRef.current = requestAnimationFrame(draw);
      const dt = Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;

      if (stateRef.current === 'ringing') {
        ringTimeRef.current += dt;
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, w, h);

      const pad = layoutRef.current.pad;
      const midY = stringH / 2;
      const ampPx = stringH * 0.38;
      const t = ringTimeRef.current;
      const gamma = dampingRef.current ? 0.22 : 0;

      // Mode amplitude at time t (damped)
      const modeAmp = (n: number): number =>
        coeffsRef.current[n - 1] * Math.exp(-gamma * n * t);

      // Displacement
      const displacement = (u: number): number => {
        if (stateRef.current === 'shaping') {
          const idx = Math.round(u * (N_SAMPLES - 1));
          return shapeRef.current[idx];
        }
        if (stateRef.current === 'ringing') {
          let y = 0;
          for (let n = 1; n <= N_MODES; n++) {
            y += modeAmp(n) * Math.sin(n * Math.PI * u) * Math.cos(n * 2.4 * t);
          }
          return y;
        }
        return 0;
      };

      // Anchors
      ctx.fillStyle = '#4b5563';
      ctx.beginPath();
      ctx.arc(pad, midY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w - pad, midY, 6, 0, Math.PI * 2);
      ctx.fill();

      // Rest line
      ctx.strokeStyle = '#1e293b';
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(pad, midY);
      ctx.lineTo(w - pad, midY);
      ctx.stroke();
      ctx.setLineDash([]);

      // String
      ctx.strokeStyle = stateRef.current === 'shaping' ? '#f0abfc' : '#a5b4fc';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#6366f1';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const u = i / 140;
        const px = pad + u * (w - pad * 2);
        const py = midY - displacement(u) * ampPx;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Hint text
      ctx.fillStyle = '#6b7280';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      if (stateRef.current === 'idle') {
        ctx.fillText('drag the string to pluck it', w / 2, 24);
      } else if (stateRef.current === 'shaping') {
        ctx.fillText('release to let it ring', w / 2, 24);
      }

      // ---- Bar chart of mode amplitudes ----
      const chartTop = stringH + 26;
      const chartH = barH - 48;
      const barSlot = (w - pad * 2) / N_MODES;
      const barW = barSlot * 0.55;

      ctx.strokeStyle = '#1e1e3a';
      ctx.beginPath();
      ctx.moveTo(pad, chartTop + chartH);
      ctx.lineTo(w - pad, chartTop + chartH);
      ctx.stroke();

      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('mode content of your pluck  |bₙ|', pad, chartTop - 8);

      for (let n = 1; n <= N_MODES; n++) {
        const raw = stateRef.current === 'ringing'
          ? Math.abs(modeAmp(n))
          : Math.abs(
              stateRef.current === 'shaping'
                ? fourierCoefficientSingle(shapeRef.current, n)
                : 0,
            );
        const hBar = Math.min(raw * 1.6, 1) * chartH;
        const bx = pad + (n - 1) * barSlot + (barSlot - barW) / 2;

        ctx.fillStyle = n === 1 ? '#818cf8' : `rgba(129, 140, 248, ${Math.max(1 - (n - 1) * 0.08, 0.35)})`;
        ctx.fillRect(bx, chartTop + chartH - hBar, barW, hBar);

        ctx.fillStyle = '#6b7280';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${n}`, bx + barW / 2, chartTop + chartH + 14);
      }
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('harmonic n', w / 2, h - 6);
    };

    animRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animRef.current);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, [pointerToUY, releasePluck]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas
          ref={canvasRef}
          className="w-full cursor-crosshair touch-none"
          style={{ height: 410 }}
        />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary size="default" onClick={() => applyPreset(0.5)}>
            Pluck center
          </ActionButton>
          <ActionButton primary size="default" onClick={() => applyPreset(0.15)}>
            Pluck near edge
          </ActionButton>
          <ActionButton onClick={resetString} size="default">
            Reset
          </ActionButton>

          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={damping}
              onChange={(e) => setDamping(e.target.checked)}
              className="rounded accent-primary"
            />
            Damping
          </label>

          <span className="text-xs font-mono text-gray-500">
            {pluckState === 'idle' && 'string at rest'}
            {pluckState === 'shaping' && 'shaping pluck…'}
            {pluckState === 'ringing' && 'ringing'}
          </span>
        </div>

        <p className="text-xs text-gray-500">
          Any shape you pluck decomposes into a unique recipe of harmonics — the bar chart
          shows how much |bₙ| of each mode n your pluck contains. A center pluck excites only
          odd modes; plucking near an edge spreads energy into many harmonics. A quantum
          string works the same way, except each unit of each harmonic comes in discrete
          quanta — and the recipe of quanta determines which particle you observe.
        </p>
      </div>
    </div>
  );
}

// Single Fourier coefficient (used live while shaping)
function fourierCoefficientSingle(shape: number[], n: number): number {
  let sum = 0;
  for (let i = 0; i < shape.length; i++) {
    const u = i / (shape.length - 1);
    const weight = i === 0 || i === shape.length - 1 ? 0.5 : 1;
    sum += weight * shape[i] * Math.sin(n * Math.PI * u);
  }
  return (2 * sum) / (shape.length - 1);
}
