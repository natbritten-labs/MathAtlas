'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  frobeniusError,
  makeSampleImage,
  reconstructFromSvd,
  svdTopK,
} from '@/lib/machine-learning/pca';
import { RangeInput } from '@/components/shared/DemoControls';

const IMG_SIZE = 32;
const MAX_K = IMG_SIZE; // full rank
const TILE_PX = 8; // each pixel in the 32×32 image renders as TILE_PX × TILE_PX
const CANVAS_PX = IMG_SIZE * TILE_PX; // 256

function drawImageGrayscale(
  canvas: HTMLCanvasElement | null,
  matrix: number[][]
) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < IMG_SIZE; i++) {
    for (let j = 0; j < IMG_SIZE; j++) {
      const v = Math.max(0, Math.min(1, matrix[i][j]));
      const c = Math.round(v * 255);
      ctx.fillStyle = `rgb(${c},${c},${c})`;
      ctx.fillRect(j * TILE_PX, i * TILE_PX, TILE_PX, TILE_PX);
    }
  }
}

function drawScree(
  canvas: HTMLCanvasElement | null,
  S: number[],
  k: number
) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = '#050510';
  ctx.fillRect(0, 0, W, H);

  const max = S[0] || 1;
  const padL = 28;
  const padR = 8;
  const padT = 10;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const barW = plotW / S.length;

  // Axes
  ctx.strokeStyle = 'rgba(148,163,184,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + plotH);
  ctx.lineTo(padL + plotW, padT + plotH);
  ctx.stroke();

  // Bars
  for (let i = 0; i < S.length; i++) {
    const h = (S[i] / max) * plotH;
    ctx.fillStyle = i < k ? '#2dd4bf' : 'rgba(100,116,139,0.6)';
    ctx.fillRect(padL + i * barW, padT + plotH - h, Math.max(1, barW - 1), h);
  }

  // Cutoff line at k
  const xCut = padL + k * barW;
  ctx.strokeStyle = 'rgba(252,211,77,0.8)';
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(xCut, padT);
  ctx.lineTo(xCut, padT + plotH);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '10px ui-monospace, monospace';
  ctx.fillText('σₖ', 4, padT + 8);
  ctx.fillText('k', padL + plotW - 8, padT + plotH + 12);
  ctx.fillText(`k = ${k}`, xCut + 4, padT + 12);
}

export function SVDImageDemo({ className = '' }: { className?: string }) {
  const originalCanvasRef = useRef<HTMLCanvasElement>(null);
  const reconCanvasRef = useRef<HTMLCanvasElement>(null);
  const screeCanvasRef = useRef<HTMLCanvasElement>(null);

  const [k, setK] = useState(4);

  // Compute the image and full SVD once.
  const { original, U, S, Vt } = useMemo(() => {
    const original = makeSampleImage(IMG_SIZE);
    const { U, S, Vt } = svdTopK(original, MAX_K, 60);
    return { original, U, S, Vt };
  }, []);

  const recon = useMemo(
    () => reconstructFromSvd(U, S, Vt, k),
    [U, S, Vt, k]
  );

  const error = useMemo(() => frobeniusError(original, recon), [original, recon]);
  const energyKept =
    S.slice(0, k).reduce((s, x) => s + x * x, 0) /
    Math.max(1e-12, S.reduce((s, x) => s + x * x, 0));

  useEffect(() => {
    drawImageGrayscale(originalCanvasRef.current, original);
  }, [original]);

  useEffect(() => {
    drawImageGrayscale(reconCanvasRef.current, recon);
  }, [recon]);

  useEffect(() => {
    drawScree(screeCanvasRef.current, S, k);
  }, [S, k]);

  const compressionRatio = (
    (k * (IMG_SIZE + IMG_SIZE + 1)) /
    (IMG_SIZE * IMG_SIZE)
  ).toFixed(2);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        SVD on a centered data matrix is PCA. Here the &quot;data&quot; is a 32×32 grayscale
        image. Keeping only the top k singular values gives the best rank-k approximation
        in the Frobenius norm — the Eckart–Young theorem.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="text-xs uppercase tracking-wide text-gray-400">original (rank 32)</div>
          <canvas
            ref={originalCanvasRef}
            width={CANVAS_PX}
            height={CANVAS_PX}
            className="w-full rounded-md border border-gray-800"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
        <div className="space-y-2">
          <div className="text-xs uppercase tracking-wide text-gray-400">
            reconstruction (rank {k})
          </div>
          <canvas
            ref={reconCanvasRef}
            width={CANVAS_PX}
            height={CANVAS_PX}
            className="w-full rounded-md border border-gray-800"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono w-10">k = {k}</span>
          <RangeInput
            min={1}
            max={MAX_K}
            step={1}
            value={k}
            onChange={(e) => setK(parseInt(e.target.value, 10))}
            className="flex-1"
          />
        </label>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="bg-gray-800 rounded-md p-3">
          <div className="text-gray-400">Frobenius error</div>
          <div className="font-mono text-teal-300 text-base">
            {(error * 100).toFixed(1)}%
          </div>
          <div className="text-gray-500 text-[11px] mt-0.5">
            ‖A − A<sub>k</sub>‖ / ‖A‖
          </div>
        </div>
        <div className="bg-gray-800 rounded-md p-3">
          <div className="text-gray-400">variance kept</div>
          <div className="font-mono text-teal-300 text-base">
            {(energyKept * 100).toFixed(1)}%
          </div>
          <div className="text-gray-500 text-[11px] mt-0.5">
            Σᵢ₌₁ᵏ σᵢ² / Σ σᵢ²
          </div>
        </div>
        <div className="bg-gray-800 rounded-md p-3">
          <div className="text-gray-400">storage ratio</div>
          <div className="font-mono text-teal-300 text-base">
            {compressionRatio}×
          </div>
          <div className="text-gray-500 text-[11px] mt-0.5">
            k(m+n+1) / mn
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div className="text-xs uppercase tracking-wide text-gray-400">
          singular value spectrum (scree plot)
        </div>
        <canvas
          ref={screeCanvasRef}
          width={CANVAS_PX * 2}
          height={140}
          className="w-full rounded-md border border-gray-800"
        />
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The scree plot shows how singular values decay. Real-world images and datasets
        are typically low-rank in this sense — a handful of components captures most of
        the variance. PCA exploits exactly this fact: project onto the top-k right
        singular vectors and you preserve the maximum possible variance for any
        k-dimensional linear projection.
      </p>
    </div>
  );
}
