'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { GRAY, MAGMA, extent, paintGrid, pointerFraction } from '@/components/Fourier/shared/kit';
import { brushStroke, loadImageFile } from './imageSource';
import {
  checkerboard,
  energyFraction,
  imageSpectrum,
  logMagnitudeCentered,
  mirrorIndex2d,
  reconstruct,
  scene,
  shiftedToNatural,
  stripes,
} from '@/lib/fourier/image';

/**
 * Image Spectrum Lab: an image, its centred log-magnitude spectrum, and the
 * image rebuilt from whatever part of the spectrum you leave switched on.
 * Painting on the spectrum erases (or restores) frequencies; each stroke is
 * mirrored through the centre so the rebuilt image stays real.
 */

const N = 256;

type Source = 'stripes' | 'checker' | 'scene' | 'draw' | 'upload';

const SOURCES: { value: Source; label: string }[] = [
  { value: 'stripes', label: 'Stripes' },
  { value: 'checker', label: 'Checkerboard' },
  { value: 'scene', label: 'Scene' },
  { value: 'draw', label: 'Draw' },
  { value: 'upload', label: 'Upload' },
];

type Brush = 'erase' | 'keep';

function blankDrawing(): Float64Array {
  const g = new Float64Array(N * N);
  // a starter doodle: a circle and a diagonal line
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const r = Math.hypot(x - 100, y - 110);
      if (Math.abs(r - 48) < 4) g[y * N + x] = 1;
      if (Math.abs(x - y - 40) < 3 && x > 130 && x < 230) g[y * N + x] = 1;
    }
  }
  return g;
}

export function ImageSpectrumLab() {
  const [source, setSource] = useState<Source>('stripes');
  const [angle, setAngle] = useState(30);
  const [cycles, setCycles] = useState(14);
  const [squares, setSquares] = useState(8);
  const [uploaded, setUploaded] = useState<Float64Array | null>(null);
  const [drawVersion, setDrawVersion] = useState(0);
  const drawingRef = useRef<Float64Array>(blankDrawing());
  const [brush, setBrush] = useState<Brush>('erase');
  const [radius, setRadius] = useState(10);
  const maskRef = useRef<Float64Array>(new Float64Array(N * N).fill(1));
  const [maskVersion, setMaskVersion] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const imageCanvas = useRef<HTMLCanvasElement>(null);
  const specCanvas = useRef<HTMLCanvasElement>(null);
  const rebuiltCanvas = useRef<HTMLCanvasElement>(null);

  const pixels = useMemo(() => {
    switch (source) {
      case 'stripes':
        return stripes(N, (angle * Math.PI) / 180, cycles);
      case 'checker':
        return checkerboard(N, squares);
      case 'draw':
        return Float64Array.from(drawingRef.current);
      case 'upload':
        return uploaded ?? scene(N);
      default:
        return scene(N);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, angle, cycles, squares, uploaded, drawVersion]);

  const spec = useMemo(() => imageSpectrum(pixels, N), [pixels]);
  const logMag = useMemo(() => logMagnitudeCentered(spec), [spec]);

  // rebuilt image, at most once per frame
  const [rebuilt, setRebuilt] = useState<Float64Array>(() => new Float64Array(N * N));
  useEffect(() => {
    const id = requestAnimationFrame(() => setRebuilt(reconstruct(spec, maskRef.current)));
    return () => cancelAnimationFrame(id);
  }, [spec, maskVersion]);

  useEffect(() => paintGrid(imageCanvas.current, pixels, N, N, { lut: GRAY }), [pixels]);

  useEffect(() => {
    const mask = maskRef.current;
    const gamma = new Float64Array(N * N);
    for (let i = 0; i < N * N; i++) gamma[i] = Math.pow(logMag[i], 1.6);
    paintGrid(specCanvas.current, gamma, N, N, {
      lut: MAGMA,
      tint: (i, rgb) => {
        const dx = i % N;
        const dy = Math.floor(i / N);
        if (mask[shiftedToNatural(dx, dy, N)] < 0.5) {
          rgb[0] = rgb[0] * 0.25 + 14;
          rgb[1] = rgb[1] * 0.25 + 30;
          rgb[2] = rgb[2] * 0.25 + 52;
        }
      },
    });
  }, [logMag, maskVersion]);

  const dcKept = maskRef.current[0] > 0.5;
  useEffect(() => {
    const [lo, hi] = dcKept ? [0, 1] : extent(rebuilt);
    paintGrid(rebuiltCanvas.current, rebuilt, N, N, { lut: GRAY, lo, hi });
  }, [rebuilt, dcKept]);

  // ---- painting the mask on the spectrum ----
  const lastSpec = useRef<[number, number] | null>(null);
  const paintMask = (fx: number, fy: number) => {
    const p: [number, number] = [fx * N, fy * N];
    const from = lastSpec.current ?? p;
    // paint into a centred scratch grid, then copy into natural order with mirrors
    const scratch = new Float64Array(N * N).fill(-1);
    brushStroke(scratch, N, from, p, radius, 2);
    const mask = maskRef.current;
    const value = brush === 'erase' ? 0 : 1;
    for (let i = 0; i < N * N; i++) {
      if (scratch[i] <= -1) continue;
      const nat = shiftedToNatural(i % N, Math.floor(i / N), N);
      mask[nat] = value;
      mask[mirrorIndex2d(nat, N)] = value;
    }
    lastSpec.current = p;
    setMaskVersion((v) => v + 1);
  };

  const setMaskPreset = (kind: 'all' | 'low' | 'high' | 'invert') => {
    const mask = maskRef.current;
    const r0 = N / 10;
    for (let dy = 0; dy < N; dy++) {
      for (let dx = 0; dx < N; dx++) {
        const nat = shiftedToNatural(dx, dy, N);
        const r = Math.hypot(dx - N / 2, dy - N / 2);
        if (kind === 'all') mask[nat] = 1;
        else if (kind === 'low') mask[nat] = r <= r0 ? 1 : 0;
        else if (kind === 'high') mask[nat] = r > r0 ? 1 : 0;
      }
    }
    if (kind === 'invert') for (let i = 0; i < N * N; i++) mask[i] = 1 - mask[i];
    setMaskVersion((v) => v + 1);
  };

  // ---- drawing on the image ----
  const lastDraw = useRef<[number, number] | null>(null);
  const drawAt = (fx: number, fy: number) => {
    const p: [number, number] = [fx * N, fy * N];
    brushStroke(drawingRef.current, N, lastDraw.current ?? p, p, 4, 1);
    lastDraw.current = p;
    setDrawVersion((v) => v + 1);
  };

  const onUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      setUploaded(await loadImageFile(file, N));
      setSource('upload');
    } catch {
      /* unreadable file: keep the current image */
    }
  };

  const kept = useMemo(() => {
    let k = 0;
    for (let i = 0; i < N * N; i++) k += maskRef.current[i];
    return k / (N * N);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maskVersion]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const energy = useMemo(() => energyFraction(spec, maskRef.current), [spec, maskVersion]);

  // marks on the strongest non-DC peaks, so single-pixel stripe dots are easy to see
  const peaks = useMemo(() => {
    if (source !== 'stripes') return [];
    const out: [number, number][] = [];
    for (let i = 1; i < N * N; i++) {
      if (logMag[i] > 0.5 && !(i % N === N / 2 && Math.floor(i / N) === N / 2)) out.push([i % N, Math.floor(i / N)]);
    }
    return out.slice(0, 4);
  }, [logMag, source]);

  const panel = 'relative aspect-square w-full overflow-hidden rounded-md bg-[#0a0a1a]';

  return (
    <DemoFrame>
      <div className="grid gap-3 bg-[#0a0a1a] p-3 sm:grid-cols-3">
        <figure>
          <div className={panel}>
            <canvas
              ref={imageCanvas}
              className={`h-full w-full touch-none ${source === 'draw' ? 'cursor-crosshair' : ''}`}
              onPointerDown={(e) => {
                if (source !== 'draw') return;
                e.currentTarget.setPointerCapture(e.pointerId);
                lastDraw.current = null;
                drawAt(...pointerFraction(e));
              }}
              onPointerMove={(e) => {
                if (source === 'draw' && e.currentTarget.hasPointerCapture(e.pointerId)) drawAt(...pointerFraction(e));
              }}
              onPointerUp={() => (lastDraw.current = null)}
              role="img"
              aria-label="Source image"
            />
          </div>
          <figcaption className="mt-1 text-xs text-slate-400">{source === 'draw' ? 'Image (draw on it)' : 'Image'}</figcaption>
        </figure>
        <figure>
          <div className={panel}>
            <canvas
              ref={specCanvas}
              className="h-full w-full cursor-crosshair touch-none [image-rendering:pixelated]"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                lastSpec.current = null;
                paintMask(...pointerFraction(e));
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) paintMask(...pointerFraction(e));
              }}
              onPointerUp={() => (lastSpec.current = null)}
              role="img"
              aria-label="Log-magnitude spectrum; paint to erase or keep frequencies"
            />
            {peaks.map(([x, y]) => (
              <span
                key={`${x}-${y}`}
                className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-300/80"
                style={{ left: `${((x + 0.5) / N) * 100}%`, top: `${((y + 0.5) / N) * 100}%` }}
              />
            ))}
          </div>
          <figcaption className="mt-1 text-xs text-slate-400">Spectrum (paint to {brush}; centre = average brightness)</figcaption>
        </figure>
        <figure>
          <div className={panel}>
            <canvas ref={rebuiltCanvas} className="h-full w-full" role="img" aria-label="Image rebuilt from the kept frequencies" />
          </div>
          <figcaption className="mt-1 text-xs text-slate-400">Rebuilt from the kept frequencies</figcaption>
        </figure>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Image"
            options={SOURCES}
            value={source}
            onValueChange={(s) => {
              if (s === 'upload' && !uploaded) fileRef.current?.click();
              else setSource(s);
            }}
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void onUpload(e.target.files?.[0])}
          />
          {source === 'upload' && (
            <ActionButton onClick={() => fileRef.current?.click()}>Choose another image</ActionButton>
          )}
          {source === 'draw' && (
            <ActionButton
              onClick={() => {
                drawingRef.current = new Float64Array(N * N);
                setDrawVersion((v) => v + 1);
              }}
            >
              Clear drawing
            </ActionButton>
          )}
        </div>
        {source === 'stripes' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="Stripe angle" value={angle} displayValue={`${angle}°`} min={0} max={180} onValueChange={setAngle} />
            <LabeledSlider label="Stripes across" value={cycles} min={2} max={60} onValueChange={setCycles} />
          </div>
        )}
        {source === 'checker' && (
          <LabeledSlider label="Squares across" value={squares} min={2} max={32} step={2} onValueChange={setSquares} />
        )}
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup
            aria-label="Brush"
            options={[
              { value: 'erase' as const, label: 'Erase', tone: 'rose' },
              { value: 'keep' as const, label: 'Restore', tone: 'emerald' },
            ]}
            value={brush}
            onValueChange={setBrush}
          />
          <LabeledSlider className="min-w-[140px] flex-1" label="Brush size" value={radius} min={2} max={40} onValueChange={setRadius} />
          <ActionButton onClick={() => setMaskPreset('all')}>Keep all</ActionButton>
          <ActionButton onClick={() => setMaskPreset('low')}>Low-pass</ActionButton>
          <ActionButton onClick={() => setMaskPreset('high')}>High-pass</ActionButton>
          <ActionButton onClick={() => setMaskPreset('invert')}>Invert</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${(kept * 100).toFixed(1)}%`} label="frequencies kept" />
          <DemoStat value={`${(energy * 100).toFixed(2)}%`} label="of the image's energy kept (Parseval)" />
        </div>
        <DemoNote>
          {N}×{N} pixels, so {(N * N).toLocaleString()} complex frequencies, shown with the zero frequency in the middle and on
          a log scale (otherwise only the centre would be visible). The rebuilt image is one inverse 2D FFT of the masked
          spectrum, recomputed as you paint.
          {!dcKept && ' With the centre erased, the average is gone, so the rebuilt image is contrast-stretched.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
