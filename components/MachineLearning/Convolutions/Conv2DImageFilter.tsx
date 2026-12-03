'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  conv2dValid,
  KERNELS_2D,
  makeTestImage,
  arrayRange,
  type Kernel2D,
} from '@/lib/machine-learning/convolution';
import { ToggleButton } from '@/components/shared/DemoControls';

const IMG_SIZE = 48;
const TILE_PX = 6; // each pixel renders 6x6 on screen
const CANVAS_PX = IMG_SIZE * TILE_PX; // 288

/**
 * Render a Float32Array as a grayscale image into a canvas. Values are
 * normalized into [0, 1] using min/max of the array.
 */
function renderArrayToCanvas(
  ctx: CanvasRenderingContext2D,
  data: Float32Array,
  width: number,
  height: number,
  signed: boolean
) {
  const canvasW = ctx.canvas.width;
  const canvasH = ctx.canvas.height;
  const tileW = canvasW / width;
  const tileH = canvasH / height;
  const img = ctx.createImageData(canvasW, canvasH);
  const buf = img.data;
  const { min, max } = arrayRange(data);
  // Two color modes:
  //   - unsigned [min, max] -> grayscale
  //   - signed -> blue (negative) … black (zero) … cyan (positive)
  const range = Math.max(1e-9, signed ? Math.max(Math.abs(min), Math.abs(max)) : max - min);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = data[y * width + x];
      let r: number, g: number, b: number;
      if (signed) {
        const t = v / range; // in [-1, 1]
        if (t >= 0) {
          r = Math.floor(20 + 60 * t);
          g = Math.floor(20 + 200 * t);
          b = Math.floor(40 + 220 * t);
        } else {
          r = Math.floor(80 + 120 * -t);
          g = Math.floor(20 + 30 * -t);
          b = Math.floor(80 + 100 * -t);
        }
      } else {
        const t = (v - min) / Math.max(1e-9, max - min);
        const c = Math.floor(t * 255);
        r = c;
        g = c;
        b = c;
      }
      const sx0 = Math.floor(x * tileW);
      const sy0 = Math.floor(y * tileH);
      const sx1 = Math.floor((x + 1) * tileW);
      const sy1 = Math.floor((y + 1) * tileH);
      for (let py = sy0; py < sy1; py++) {
        for (let px = sx0; px < sx1; px++) {
          const idx = (py * canvasW + px) * 4;
          buf[idx] = r;
          buf[idx + 1] = g;
          buf[idx + 2] = b;
          buf[idx + 3] = 255;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function Conv2DImageFilter({ className = '' }: { className?: string }) {
  const inputRef = useRef<HTMLCanvasElement>(null);
  const outputRef = useRef<HTMLCanvasElement>(null);
  const [kernelKey, setKernelKey] = useState(KERNELS_2D[1].key);

  const image = useMemo(() => makeTestImage(IMG_SIZE, IMG_SIZE, 7), []);

  const kernelEntry = KERNELS_2D.find((k) => k.key === kernelKey)!;
  const kernel: Kernel2D = kernelEntry.kernel;

  const output = useMemo(
    () => conv2dValid(image, IMG_SIZE, IMG_SIZE, kernel),
    [image, kernel]
  );

  const draw = useCallback(() => {
    const inCtx = inputRef.current?.getContext('2d');
    const outCtx = outputRef.current?.getContext('2d');
    if (!inCtx || !outCtx) return;
    renderArrayToCanvas(inCtx, image, IMG_SIZE, IMG_SIZE, false);
    // Edge / sharpen / laplacian outputs can be negative — render signed.
    const isSigned = ['edge-h', 'edge-v', 'sharpen', 'laplacian'].includes(kernelKey);
    renderArrayToCanvas(outCtx, output.data, output.width, output.height, isSigned);
  }, [image, output, kernelKey]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Render the kernel matrix as a small color-coded grid
  const kernelCellPx = 38;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {KERNELS_2D.map((k) => (
          <ToggleButton
            pressed={kernelKey === k.key}
            onPressedChange={() => setKernelKey(k.key)}
            tone="cyan"
            key={k.key}
          >
            {k.label}
          </ToggleButton>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        <div>
          <p className="text-xs text-gray-400 mb-2 font-mono">input ({IMG_SIZE}&times;{IMG_SIZE})</p>
          <canvas
            ref={inputRef}
            width={CANVAS_PX}
            height={CANVAS_PX}
            className="w-full rounded-md border border-gray-800 image-pixelated"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        <div>
          <p className="text-xs text-gray-400 mb-2 font-mono">
            kernel ({kernel.size}&times;{kernel.size})
          </p>
          <div
            className="grid bg-gray-950 rounded-md p-2 mx-auto"
            style={{
              gridTemplateColumns: `repeat(${kernel.size}, ${kernelCellPx}px)`,
              gridTemplateRows: `repeat(${kernel.size}, ${kernelCellPx}px)`,
              width: kernel.size * kernelCellPx + 16,
            }}
          >
            {kernel.values.map((v, i) => {
              const sign = v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero';
              const bg =
                sign === 'pos'
                  ? 'rgba(34,211,238,0.4)'
                  : sign === 'neg'
                  ? 'rgba(244,114,182,0.4)'
                  : 'rgba(255,255,255,0.05)';
              return (
                <div
                  key={i}
                  className="flex items-center justify-center text-xs font-mono text-white border border-gray-800"
                  style={{ background: bg }}
                >
                  {Number.isInteger(v) ? v : v.toFixed(2)}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-gray-500 mt-3 leading-relaxed">
            Cyan cells are positive weights (this pixel adds to the output), magenta are
            negative (this pixel subtracts). Edge kernels arrange positive and negative on
            opposite sides — the filter responds maximally to brightness changes in that
            direction.
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-400 mb-2 font-mono">
            output ({output.width}&times;{output.height})
          </p>
          <canvas
            ref={outputRef}
            width={CANVAS_PX}
            height={CANVAS_PX}
            className="w-full rounded-md border border-gray-800"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500 leading-relaxed">
        The same dot product as in 1D, just slid over a 2D grid. The output is smaller
        because the kernel cannot extend past the edges (we use &apos;valid&apos; padding).
        Stack many 2D convolutions and you get a CNN — every layer is just the same
        translation-equivariant linear operation, with learned kernels.
      </p>
    </div>
  );
}
