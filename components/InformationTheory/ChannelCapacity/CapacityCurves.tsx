'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { bscCapacity, becCapacity } from '@/lib/information-theory/channel';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const CANVAS_W = 560;
const CANVAS_H = 360;
const PAD_T = 30;
const PAD_B = 50;
const PAD_L = 50;
const PAD_R = 30;

type Mode = 'both' | 'BSC' | 'BEC';

export function CapacityCurves({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [noise, setNoise] = useState(0.25);
  const [mode, setMode] = useState<Mode>('both');
  const [dragging, setDragging] = useState(false);

  const plotW = CANVAS_W - PAD_L - PAD_R;
  const plotH = CANVAS_H - PAD_T - PAD_B;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const xToScreen = (x: number) => PAD_L + x * plotW;
    const yToScreen = (y: number) => PAD_T + (1 - y) * plotH;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid
    ctx.strokeStyle = 'rgba(148,163,184,0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = xToScreen(i / 10);
      ctx.beginPath();
      ctx.moveTo(x, PAD_T);
      ctx.lineTo(x, PAD_T + plotH);
      ctx.stroke();
    }
    for (let i = 0; i <= 4; i++) {
      const y = yToScreen(i / 4);
      ctx.beginPath();
      ctx.moveTo(PAD_L, y);
      ctx.lineTo(PAD_L + plotW, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(148,163,184,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    for (let i = 0; i <= 4; i++) {
      const v = i / 4;
      const y = yToScreen(v);
      ctx.fillText(v.toFixed(2), 16, y + 4);
    }
    for (let i = 0; i <= 4; i++) {
      const v = i / 4;
      const x = xToScreen(v);
      ctx.fillText(v.toFixed(2), x - 12, PAD_T + plotH + 16);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('noise (p or ε)', xToScreen(0.5) - 36, PAD_T + plotH + 36);
    ctx.save();
    ctx.translate(14, PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('C  bits per use', -42, 0);
    ctx.restore();

    const N = 240;

    // BEC curve — straight line C = 1 − ε
    if (mode !== 'BSC') {
      ctx.strokeStyle = mode === 'BEC' ? 'rgb(250,204,21)' : 'rgba(250,204,21,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const x = i / N;
        const c = becCapacity(x, 'bits');
        const sx = xToScreen(x);
        const sy = yToScreen(c);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // BSC curve — convex, dives to 0 at p = 1/2 then back up
    if (mode !== 'BEC') {
      ctx.strokeStyle = mode === 'BSC' ? 'rgb(251,146,60)' : 'rgba(251,146,60,0.95)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const x = i / N;
        const c = bscCapacity(x, 'bits');
        const sx = xToScreen(x);
        const sy = yToScreen(c);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // Mark the dramatic point: BSC dies at p = 1/2
    if (mode !== 'BEC') {
      const px = xToScreen(0.5);
      const py = yToScreen(0);
      ctx.fillStyle = 'rgba(244,63,94,0.95)';
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = '#fda4af';
      ctx.fillText('BSC dies here: p = 1/2', px + 8, py - 8);
    }

    // Marker at the chosen noise value
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(xToScreen(noise), PAD_T);
    ctx.lineTo(xToScreen(noise), PAD_T + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    if (mode !== 'BEC') {
      const c = bscCapacity(noise, 'bits');
      const sx = xToScreen(noise);
      const sy = yToScreen(c);
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251,146,60,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (mode !== 'BSC') {
      const c = becCapacity(noise, 'bits');
      const sx = xToScreen(noise);
      const sy = yToScreen(c);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250,204,21,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Legend
    let legendY = PAD_T + 10;
    ctx.font = '11px ui-monospace, monospace';
    if (mode !== 'BEC') {
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(PAD_L + 8, legendY - 8, 12, 12);
      ctx.fillStyle = '#fb923c';
      ctx.fillText('BSC: 1 − H(p)', PAD_L + 26, legendY + 2);
      legendY += 18;
    }
    if (mode !== 'BSC') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(PAD_L + 8, legendY - 8, 12, 12);
      ctx.fillStyle = '#facc15';
      ctx.fillText('BEC: 1 − ε', PAD_L + 26, legendY + 2);
    }

    // Numerical readout
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(CANVAS_W - PAD_R - 200, PAD_T + 8, 188, 64);
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`noise = ${noise.toFixed(3)}`, CANVAS_W - PAD_R - 192, PAD_T + 26);
    if (mode !== 'BEC') {
      ctx.fillStyle = '#fb923c';
      fillMathText(ctx, `C_BSC = ${bscCapacity(noise, 'bits').toFixed(4)}`,
        CANVAS_W - PAD_R - 192,
        PAD_T + 44
      );
    }
    if (mode !== 'BSC') {
      ctx.fillStyle = '#facc15';
      fillMathText(ctx, `C_BEC = ${becCapacity(noise, 'bits').toFixed(4)}`,
        CANVAS_W - PAD_R - 192,
        PAD_T + 62
      );
    }
  }, [mode, noise, plotH, plotW]);

  useEffect(() => {
    draw();
  }, [draw]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.setPointerCapture(e.pointerId);
    setDragging(true);
    setNoiseFromEvent(e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    setNoiseFromEvent(e);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDragging(false);
  };
  function setNoiseFromEvent(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const raw = (sx - PAD_L) / plotW;
    setNoise(Math.max(0, Math.min(1, raw)));
  }

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="text-xs text-gray-400 mr-1">show:</span>
        {(['both', 'BSC', 'BEC'] as Mode[]).map((m) => (
          <ToggleButton
            pressed={mode === m}
            onPressedChange={() => setMode(m)}
            tone="orange"
            key={m}
          >
            {m === 'both' ? 'both' : m}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-ew-resize touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="mt-3 flex items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300 flex-1">
          <span className="font-mono whitespace-nowrap">noise</span>
          <RangeInput
            min={0}
            max={1}
            step={0.001}
            value={noise}
            onChange={(e) => setNoise(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-16 text-right">{noise.toFixed(3)}</span>
        </label>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The two curves tell different stories. The BEC line drops linearly to
        zero at ε = 1 — perfectly graceful degradation. The BSC curve is
        convex: it bottoms out at p = 1/2 (the channel becomes useless because
        every received bit is independent of the sent bit), then climbs back
        to 1 at p = 1 (a channel that always flips is just a noiseless channel
        with a known relabeling). Half-noise is the worst possible noise.
      </p>
    </div>
  );
}
