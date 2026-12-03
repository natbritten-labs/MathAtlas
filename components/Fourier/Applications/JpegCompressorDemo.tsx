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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { GRAY, MAGMA, paintGrid, pointerFraction } from '@/components/Fourier/shared/kit';
import { loadImageFile } from '@/components/Fourier/TwoD/imageSource';
import { BLOCK, jpegRoundTrip, psnr } from '@/lib/fourier/dct';
import { checkerboard, phantom, scene } from '@/lib/fourier/image';

/**
 * A working JPEG-style compressor for grayscale images: cut into 8×8
 * blocks, take each block's 2D DCT, divide by the quantisation table
 * (scaled by quality) and round. Most coefficients round to zero, which
 * is where the space goes. Decoding reverses every step except the rounding.
 */

const N = 256;
const ZOOM = 32; // zoom window, in pixels

type Source = 'scene' | 'phantom' | 'checker' | 'upload';
type View = 'decoded' | 'coefficients' | 'error';

const SOURCES: { value: Source; label: string }[] = [
  { value: 'scene', label: 'Scene' },
  { value: 'phantom', label: 'Head phantom' },
  { value: 'checker', label: 'Checkerboard' },
  { value: 'upload', label: 'Upload' },
];

function sourcePixels(s: Source, uploaded: Float64Array | null): Float64Array {
  const unit = s === 'phantom' ? phantom(N) : s === 'checker' ? checkerboard(N, 6) : s === 'upload' && uploaded ? uploaded : scene(N);
  return Float64Array.from(unit, (v) => Math.round(v * 255));
}

export function JpegCompressorDemo() {
  const [source, setSource] = useState<Source>('scene');
  const [uploaded, setUploaded] = useState<Float64Array | null>(null);
  const [quality, setQuality] = useState(25);
  const [view, setView] = useState<View>('decoded');
  const [grid, setGrid] = useState(false);
  const [focus, setFocus] = useState<[number, number]>([0.36, 0.6]); // centre of the zoom window, as fractions
  const fileRef = useRef<HTMLInputElement>(null);

  const mainCanvas = useRef<HTMLCanvasElement>(null);
  const zoomOrig = useRef<HTMLCanvasElement>(null);
  const zoomComp = useRef<HTMLCanvasElement>(null);

  const original = useMemo(() => sourcePixels(source, uploaded), [source, uploaded]);
  const result = useMemo(() => jpegRoundTrip(original, N, N, quality), [original, quality]);

  // zoom window, snapped to the block grid so blocks line up with the cells
  const zx = Math.max(0, Math.min(N - ZOOM, Math.round((focus[0] * N - ZOOM / 2) / BLOCK) * BLOCK));
  const zy = Math.max(0, Math.min(N - ZOOM, Math.round((focus[1] * N - ZOOM / 2) / BLOCK) * BLOCK));
  // the block under the focus point, for the coefficient table
  const bx = Math.min(N / BLOCK - 1, Math.floor((focus[0] * N) / BLOCK));
  const by = Math.min(N / BLOCK - 1, Math.floor((focus[1] * N) / BLOCK));
  const blockIndex = by * (N / BLOCK) + bx;
  const blockCoeffs = result.quantized.subarray(blockIndex * 64, blockIndex * 64 + 64);

  useEffect(() => {
    if (view === 'decoded') {
      paintGrid(mainCanvas.current, result.pixels, N, N, { lut: GRAY, lo: 0, hi: 255 });
    } else if (view === 'error') {
      const err = Float64Array.from(result.pixels, (v, i) => Math.abs(v - original[i]));
      paintGrid(mainCanvas.current, err, N, N, { lut: MAGMA, lo: 0, hi: 40 });
    } else {
      // each block shows its own quantised coefficients: DC top-left, highest frequencies bottom-right
      const map = new Float64Array(N * N);
      const per = N / BLOCK;
      for (let j = 0; j < per; j++) {
        for (let i = 0; i < per; i++) {
          const base = (j * per + i) * 64;
          for (let v = 0; v < BLOCK; v++) {
            for (let u = 0; u < BLOCK; u++) {
              const q = result.quantized[base + v * BLOCK + u];
              map[(j * BLOCK + v) * N + i * BLOCK + u] = q === 0 ? 0 : 0.25 + Math.log2(1 + Math.abs(q)) / 8;
            }
          }
        }
      }
      paintGrid(mainCanvas.current, map, N, N, { lut: MAGMA, lo: 0, hi: 1 });
    }
  }, [result, original, view]);

  useEffect(() => {
    const crop = (src: Float64Array) => {
      const out = new Float64Array(ZOOM * ZOOM);
      for (let y = 0; y < ZOOM; y++) for (let x = 0; x < ZOOM; x++) out[y * ZOOM + x] = src[(zy + y) * N + zx + x];
      return out;
    };
    paintGrid(zoomOrig.current, crop(original), ZOOM, ZOOM, { lut: GRAY, lo: 0, hi: 255 });
    paintGrid(zoomComp.current, crop(result.pixels), ZOOM, ZOOM, { lut: GRAY, lo: 0, hi: 255 });
  }, [result, original, zx, zy]);

  const kb = result.bits / 8 / 1024;
  const rawKb = (N * N) / 1024;
  const quality_ = psnr(original, result.pixels);
  const zeroShare = 1 - result.nonzero / (N * N);

  const onUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      setUploaded(await loadImageFile(file, N));
      setSource('upload');
    } catch {
      /* keep the current image */
    }
  };

  const pickFocus = (e: React.PointerEvent<HTMLElement>) => {
    const [fx, fy] = pointerFraction(e);
    setFocus([Math.min(1, Math.max(0, fx)), Math.min(1, Math.max(0, fy))]);
  };

  const pct = (v: number) => `${(v / N) * 100}%`;

  return (
    <DemoFrame>
      <div className="grid gap-3 bg-[#0a0a1a] p-3 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <figure>
          <div
            className="relative aspect-square w-full cursor-crosshair touch-none overflow-hidden rounded-md"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              pickFocus(e);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) pickFocus(e);
            }}
          >
            <canvas ref={mainCanvas} className="h-full w-full [image-rendering:pixelated]" role="img" aria-label="Compressed image" />
            {grid && (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(56,189,248,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.35) 1px, transparent 1px)',
                  backgroundSize: `${(BLOCK / N) * 100}% ${(BLOCK / N) * 100}%`,
                }}
              />
            )}
            <div
              className="pointer-events-none absolute border-2 border-amber-300 shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
              style={{ left: pct(zx), top: pct(zy), width: pct(ZOOM), height: pct(ZOOM) }}
            />
            <div
              className="pointer-events-none absolute border border-emerald-300"
              style={{ left: pct(bx * BLOCK), top: pct(by * BLOCK), width: pct(BLOCK), height: pct(BLOCK) }}
            />
          </div>
          <figcaption className="mt-1 text-xs text-slate-400">
            {view === 'decoded'
              ? 'Decoded image: tap to move the zoom'
              : view === 'error'
                ? 'Error |decoded − original|, bright = wrong'
                : 'Quantised coefficients of every block (dark = zero)'}
          </figcaption>
        </figure>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <figure>
              <canvas ref={zoomOrig} className="aspect-square w-full rounded-md [image-rendering:pixelated]" role="img" aria-label="Zoom on the original" />
              <figcaption className="mt-1 text-xs text-slate-400">Original, ×{Math.round(N / ZOOM)}</figcaption>
            </figure>
            <figure>
              <canvas ref={zoomComp} className="aspect-square w-full rounded-md [image-rendering:pixelated]" role="img" aria-label="Zoom on the compressed image" />
              <figcaption className="mt-1 text-xs text-slate-400">Compressed, ×{Math.round(N / ZOOM)}</figcaption>
            </figure>
          </div>
          <div>
            <div className="mb-1 text-xs text-slate-300">
              Quantised DCT coefficients of the <span className="text-emerald-300">green block</span> (DC top-left)
            </div>
            <div className="grid grid-cols-8 gap-px overflow-hidden rounded-md bg-white/10 font-mono text-[10px] tabular-nums sm:text-[11px]">
              {Array.from(blockCoeffs).map((q, k) => (
                <div
                  key={k}
                  className={`flex aspect-[1.4] items-center justify-center ${q === 0 ? 'bg-[#0d0d20] text-slate-600' : 'bg-violet-500/30 text-slate-100'}`}
                  title={`(${k % 8}, ${Math.floor(k / 8)}) step ${result.table[k]}`}
                >
                  {q}
                </div>
              ))}
            </div>
          </div>
        </div>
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
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void onUpload(e.target.files?.[0])} />
          {source === 'upload' && <ActionButton onClick={() => fileRef.current?.click()}>Choose another image</ActionButton>}
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <LabeledSlider className="min-w-[200px] flex-1" label="Quality" value={quality} min={1} max={100} onValueChange={setQuality} />
          <OptionGroup
            aria-label="View"
            options={[
              { value: 'decoded' as const, label: 'Decoded' },
              { value: 'coefficients' as const, label: 'Coefficients' },
              { value: 'error' as const, label: 'Error' },
            ]}
            value={view}
            onValueChange={setView}
          />
          <ToggleButton pressed={grid} onPressedChange={setGrid}>
            8×8 grid
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`≈ ${kb.toFixed(1)} KB`} label={`estimated size (raw ${rawKb} KB)`} />
          <DemoStat value={`${(rawKb / kb).toFixed(1)} : 1`} label="compression ratio" />
          <DemoStat value={`${(zeroShare * 100).toFixed(1)}%`} label="coefficients rounded to zero" />
          <DemoStat value={`${Number.isFinite(quality_) ? quality_.toFixed(1) : '∞'} dB`} label="PSNR (higher = closer)" />
        </div>
        <DemoNote>
          Grayscale baseline JPEG: the standard luminance table, scaled by quality the way libjpeg does it. The size is an
          estimate of the entropy-coded data, counted the way baseline JPEG spends bits (with typical Huffman code lengths
          and no headers), so treat it as a guide to how size moves with quality rather than an exact file size.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
