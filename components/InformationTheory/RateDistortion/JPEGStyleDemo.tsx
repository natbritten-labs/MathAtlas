'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  syntheticImage,
  transformBitsPerPixel,
  transformCodeImage,
} from '@/lib/information-theory/rate_distortion';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const IMG_W = 64;
const IMG_H = 64;
const TILE = 4; // each pixel rendered as a 4×4 square so the 64×64 image is visible

function drawImage(
  canvas: HTMLCanvasElement,
  pixels: number[],
  w: number,
  h: number,
  mode: 'gray' | 'distortion'
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, w * TILE, h * TILE);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = pixels[y * w + x];
      if (mode === 'gray') {
        const g = Math.max(0, Math.min(255, Math.round(v)));
        ctx.fillStyle = `rgb(${g},${g},${g})`;
      } else {
        // Visualise the per-pixel squared error on a heat scale (amber).
        const t = Math.min(1, Math.abs(v) / 60);
        const r = Math.round(20 + 230 * t);
        const g = Math.round(20 + 160 * t);
        const b = Math.round(20 + 50 * (1 - t));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
      }
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  }
}

export function JPEGStyleDemo({ className = '' }: { className?: string }) {
  // Quality slider drives the number of DCT coefficients kept per 8×8 block:
  //   quality = 1   -> keep 1 coefficient (DC only)
  //   quality = 100 -> keep 64 coefficients (lossless w.r.t. our toy model)
  const [quality, setQuality] = useState(20);
  const [seed, setSeed] = useState(1);

  const original = useMemo(() => syntheticImage(IMG_W, IMG_H, seed), [seed]);
  const coefficientsKept = useMemo(
    () => Math.max(1, Math.min(64, Math.round((quality / 100) * 64))),
    [quality]
  );

  const { reconstructed, distortion } = useMemo(
    () => transformCodeImage(original, IMG_W, IMG_H, coefficientsKept),
    [original, coefficientsKept]
  );

  const errorImage = useMemo(
    () => original.map((v, i) => v - reconstructed[i]),
    [original, reconstructed]
  );

  const bpp = transformBitsPerPixel(coefficientsKept);
  // Toy compression ratio against an 8 bpp grayscale baseline.
  const ratio = bpp > 0 ? 8 / bpp : Infinity;
  const psnr =
    distortion > 0 ? 10 * Math.log10((255 * 255) / distortion) : Infinity;

  const refOrig = useRef<HTMLCanvasElement>(null);
  const refRecon = useRef<HTMLCanvasElement>(null);
  const refError = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (refOrig.current) drawImage(refOrig.current, original, IMG_W, IMG_H, 'gray');
  }, [original]);
  useEffect(() => {
    if (refRecon.current)
      drawImage(refRecon.current, reconstructed, IMG_W, IMG_H, 'gray');
  }, [reconstructed]);
  useEffect(() => {
    if (refError.current)
      drawImage(refError.current, errorImage, IMG_W, IMG_H, 'distortion');
  }, [errorImage]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        A small grayscale image is split into 8×8 blocks. Each block is run
        through a 2D DCT, then only the lowest-frequency coefficients are kept
        (in zig-zag order, as JPEG does). Drop the quality and you save bits at
        the cost of distortion — exactly rate-distortion in practice.
      </p>

      <div className="grid grid-cols-3 gap-3">
        <ImagePane title="Original" canvasRef={refOrig} />
        <ImagePane
          title="Reconstructed"
          canvasRef={refRecon}
          subtitle={`${coefficientsKept} / 64 coefficients`}
        />
        <ImagePane
          title="Distortion (per pixel)"
          canvasRef={refError}
          subtitle="error magnitude"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300 flex-1">
          <span className="font-mono">quality</span>
          <RangeInput
            min={1}
            max={100}
            step={1}
            value={quality}
            onChange={(e) => setQuality(parseInt(e.target.value, 10))}
            className="flex-1"
          />
          <span className="font-mono w-10 text-right">{quality}</span>
        </label>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>
          New image
        </ActionButton>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">coeffs kept</div>
          <div className="font-mono text-amber-300 text-base">
            {coefficientsKept} / 64
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">rate</div>
          <div className="font-mono text-amber-300 text-base">
            {bpp.toFixed(2)} bits / pixel
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">distortion (MSE)</div>
          <div className="font-mono text-gray-200 text-base">
            {distortion.toFixed(1)}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">PSNR</div>
          <div className="font-mono text-gray-200 text-base">
            {isFinite(psnr) ? psnr.toFixed(1) + ' dB' : '∞'}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">vs 8-bit raw</div>
          <div className="font-mono text-gray-200 text-base">
            {isFinite(ratio) ? ratio.toFixed(1) + '× smaller' : '—'}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">block size</div>
          <div className="font-mono text-gray-200 text-base">8 × 8 DCT</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The DCT concentrates the energy of natural images in a few low-frequency
        coefficients — the upper-left of each 8×8 block. Dropping the rest
        barely changes the picture but slashes the bit budget. The error map on
        the right shows where the distortion lives: edges and texture, where
        the high-frequency content was. JPEG, MP3, and most modern codecs are
        elaborate variations on this single move.
      </p>
    </div>
  );
}

function ImagePane({
  title,
  subtitle,
  canvasRef,
}: {
  title: string;
  subtitle?: string;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}) {
  return (
    <div className="bg-gray-950 rounded-md p-2 border border-gray-800">
      <div className="text-[10px] text-gray-400 uppercase mb-1 text-center">
        {title}
      </div>
      <canvas
        ref={canvasRef}
        width={IMG_W * TILE}
        height={IMG_H * TILE}
        className="w-full rounded-sm"
        style={{ imageRendering: 'pixelated' }}
      />
      {subtitle && (
        <div className="text-[10px] text-gray-500 mt-1 text-center font-mono">
          {subtitle}
        </div>
      )}
    </div>
  );
}
