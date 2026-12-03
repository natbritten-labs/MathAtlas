'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  conv1dValid,
  conv1dAt,
  KERNELS_1D,
  type Kernel1D,
} from '@/lib/machine-learning/convolution';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const SIGNAL_LEN = 48;
const CANVAS_W = 720;
const CANVAS_H = 320;
const SIGNAL_BAND_TOP = 30;
const SIGNAL_BAND_HEIGHT = 110;
const OUTPUT_BAND_TOP = 180;
const OUTPUT_BAND_HEIGHT = 110;

function makeInitialSignal(): number[] {
  // Two bumps + flat region — interesting under both blur and edge kernels.
  const sig = new Array(SIGNAL_LEN).fill(0.05);
  for (let i = 8; i < 18; i++) sig[i] = 0.55;
  for (let i = 26; i < 34; i++) sig[i] = 0.85;
  for (let i = 38; i < 44; i++) sig[i] = 0.35;
  return sig;
}

export function Conv1DSlidingWindow({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [signal, setSignal] = useState<number[]>(makeInitialSignal);
  const [kernelKey, setKernelKey] = useState(KERNELS_1D[0].key);
  const [position, setPosition] = useState(0);
  const [running, setRunning] = useState(false);
  const [drawingMode, setDrawingMode] = useState<'set' | 'clear' | null>(null);

  const kernelEntry = KERNELS_1D.find((k) => k.key === kernelKey)!;
  const kernel: Kernel1D = kernelEntry.values;
  const maxPosition = SIGNAL_LEN - kernel.length;

  const output = useMemo(() => conv1dValid(signal, kernel), [signal, kernel]);

  // Animate the sliding window.
  useEffect(() => {
    if (!running) return;
    let id: number;
    let last = performance.now();
    const tick = (now: number) => {
      if (now - last > 120) {
        last = now;
        setPosition((p) => {
          const next = p + 1;
          if (next > maxPosition) {
            setRunning(false);
            return 0;
          }
          return next;
        });
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, maxPosition]);

  // Clamp position when kernel size changes
  useEffect(() => {
    setPosition((p) => Math.min(p, maxPosition));
  }, [maxPosition]);

  const cellW = CANVAS_W / SIGNAL_LEN;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    // background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText('input signal', 10, 18);
    ctx.fillText('output (running)', 10, 168);

    // baseline lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, SIGNAL_BAND_TOP + SIGNAL_BAND_HEIGHT / 2);
    ctx.lineTo(CANVAS_W, SIGNAL_BAND_TOP + SIGNAL_BAND_HEIGHT / 2);
    ctx.moveTo(0, OUTPUT_BAND_TOP + OUTPUT_BAND_HEIGHT / 2);
    ctx.lineTo(CANVAS_W, OUTPUT_BAND_TOP + OUTPUT_BAND_HEIGHT / 2);
    ctx.stroke();

    // input bars
    for (let i = 0; i < SIGNAL_LEN; i++) {
      const v = signal[i];
      const h = (Math.abs(v) / 1) * (SIGNAL_BAND_HEIGHT / 2 - 4);
      const baseY = SIGNAL_BAND_TOP + SIGNAL_BAND_HEIGHT / 2;
      const y = v >= 0 ? baseY - h : baseY;
      ctx.fillStyle = 'rgba(34,211,238,0.85)';
      ctx.fillRect(i * cellW + 1, y, cellW - 2, h);
    }

    // Highlight kernel window over the input
    const winX = position * cellW;
    const winW = kernel.length * cellW;
    ctx.fillStyle = 'rgba(34,211,238,0.10)';
    ctx.fillRect(winX, SIGNAL_BAND_TOP - 6, winW, SIGNAL_BAND_HEIGHT + 12);
    ctx.strokeStyle = 'rgba(250,204,21,0.95)';
    ctx.lineWidth = 2;
    ctx.strokeRect(winX, SIGNAL_BAND_TOP - 6, winW, SIGNAL_BAND_HEIGHT + 12);

    // Kernel weights overlaid on the window
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    for (let j = 0; j < kernel.length; j++) {
      const cx = winX + j * cellW + cellW / 2;
      ctx.fillText(kernel[j].toString(), cx, SIGNAL_BAND_TOP - 10);
    }
    ctx.textAlign = 'left';

    // Output bars (only those computed up to current position highlighted)
    const outMin = Math.min(0, ...output);
    const outMax = Math.max(0, ...output, 0.001);
    const outRange = Math.max(Math.abs(outMin), Math.abs(outMax), 0.5);
    for (let i = 0; i < output.length; i++) {
      const v = output[i];
      const baseY = OUTPUT_BAND_TOP + OUTPUT_BAND_HEIGHT / 2;
      const h = (Math.abs(v) / outRange) * (OUTPUT_BAND_HEIGHT / 2 - 4);
      const y = v >= 0 ? baseY - h : baseY;
      const isCurrent = i === position;
      const isPast = i < position;
      const alpha = isCurrent ? 1 : isPast ? 0.85 : 0.18;
      ctx.fillStyle = `rgba(167,139,250,${alpha})`;
      ctx.fillRect(i * cellW + 1, y, cellW - 2, h);
    }

    // Draw a connector from the window center to the current output bar
    const connectorX = winX + winW / 2;
    const outBarX = position * cellW + cellW / 2;
    ctx.strokeStyle = 'rgba(250,204,21,0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(connectorX, SIGNAL_BAND_TOP + SIGNAL_BAND_HEIGHT + 8);
    ctx.lineTo(outBarX, OUTPUT_BAND_TOP - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Caption with current dot product
    if (position >= 0 && position < output.length) {
      const v = conv1dAt(signal, kernel, position);
      ctx.fillStyle = '#facc15';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(`output[${position}] = ${v.toFixed(3)}`, 10, CANVAS_H - 8);
    }
  }, [signal, kernel, position, output, cellW]);

  useEffect(() => {
    draw();
  }, [draw]);

  const setSignalAt = (sx: number, value: number) => {
    const i = Math.max(0, Math.min(SIGNAL_LEN - 1, Math.floor(sx / cellW)));
    setSignal((prev) => {
      if (prev[i] === value) return prev;
      const next = prev.slice();
      next[i] = value;
      return next;
    });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    if (sy < SIGNAL_BAND_TOP || sy > SIGNAL_BAND_TOP + SIGNAL_BAND_HEIGHT) return;
    // Clicking a tall bar clears it; a short one raises it.
    const i = Math.max(0, Math.min(SIGNAL_LEN - 1, Math.floor(sx / cellW)));
    const mode: 'set' | 'clear' = signal[i] > 0.4 ? 'clear' : 'set';
    setDrawingMode(mode);
    setSignalAt(sx, mode === 'clear' ? 0.05 : 0.85);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    setSignalAt(sx, drawingMode === 'clear' ? 0.05 : 0.85);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDrawingMode(null);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {KERNELS_1D.map((k) => (
          <ToggleButton
            pressed={kernelKey === k.key}
            onPressedChange={() => {
              setKernelKey(k.key);
              setPosition(0);
            }}
            tone="cyan"
            key={k.key}
          >
            {k.label}
          </ToggleButton>
        ))}
      </div>
      <p className="text-xs text-gray-400 mb-3 italic">
        Click and drag on the input row to draw your own signal. The yellow window slides one
        position at a time, computing a dot product with the kernel.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-crosshair touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ActionButton
          primary
          tone="cyan"
          size="default"
          onClick={() => {
            if (position >= maxPosition) setPosition(0);
            setRunning((r) => !r);
          }}
        >
          {running ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            setRunning(false);
            setPosition(0);
          }}
          size="default"
        >
          Reset
        </ActionButton>
        <ActionButton
          onClick={() => {
            setRunning(false);
            setSignal(makeInitialSignal());
            setPosition(0);
          }}
          size="default"
        >
          Restore signal
        </ActionButton>

        <label className="flex items-center gap-2 text-xs text-gray-300 ml-auto">
          <span className="font-mono">pos</span>
          <RangeInput
            min={0}
            max={maxPosition}
            step={1}
            value={position}
            onChange={(e) => {
              setRunning(false);
              setPosition(parseInt(e.target.value, 10));
            }}
            className="w-40"
          />
          <span className="font-mono w-10 text-right">{position}</span>
        </label>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        At every position p, the kernel computes <span className="font-mono text-gray-300">output[p] = Σₖ input[p+k] · kernel[k]</span>.
        The derivative kernel <span className="font-mono">[-1, 0, 1]</span> spikes wherever the input
        changes — it is a discrete approximation of a first derivative. The blur kernel averages
        nearby values. Every CNN filter is one of these dot products, repeated at every position.
      </p>
    </div>
  );
}
