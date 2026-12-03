'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  conv2dValid,
  translate2d,
  KERNELS_2D,
  makeAsymmetricImage,
  arrayRange,
} from '@/lib/machine-learning/convolution';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const IMG_W = 64;
const IMG_H = 48;
const TILE_PX = 5;
const CANVAS_W = IMG_W * TILE_PX;
const CANVAS_H = IMG_H * TILE_PX;

function renderArray(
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
  const range = Math.max(1e-9, signed ? Math.max(Math.abs(min), Math.abs(max)) : max - min);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = data[y * width + x];
      let r: number, g: number, b: number;
      if (signed) {
        const t = v / range;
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

/**
 * Compare residual (max abs diff) between two arrays of the same length.
 */
function maxAbsDiff(a: Float32Array, b: Float32Array): number {
  if (a.length !== b.length) return NaN;
  let m = 0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i]);
    if (d > m) m = d;
  }
  return m;
}

export function EquivarianceDemo({ className = '' }: { className?: string }) {
  const inA = useRef<HTMLCanvasElement>(null);
  const inB = useRef<HTMLCanvasElement>(null);
  const outA = useRef<HTMLCanvasElement>(null);
  const outB = useRef<HTMLCanvasElement>(null);

  const [shiftX, setShiftX] = useState(8);
  const [shiftY, setShiftY] = useState(0);
  const [kernelKey, setKernelKey] = useState('edge-h');

  const original = useMemo(() => makeAsymmetricImage(IMG_W, IMG_H), []);
  const kernel = KERNELS_2D.find((k) => k.key === kernelKey)!.kernel;

  // Pipeline A: translate, then convolve
  const translated = useMemo(
    () => translate2d(original, IMG_W, IMG_H, shiftX, shiftY),
    [original, shiftX, shiftY]
  );
  const convOfTranslated = useMemo(
    () => conv2dValid(translated, IMG_W, IMG_H, kernel),
    [translated, kernel]
  );

  // Pipeline B: convolve, then translate
  const convOfOriginal = useMemo(
    () => conv2dValid(original, IMG_W, IMG_H, kernel),
    [original, kernel]
  );
  const translatedConv = useMemo(
    () => translate2d(convOfOriginal.data, convOfOriginal.width, convOfOriginal.height, shiftX, shiftY),
    [convOfOriginal, shiftX, shiftY]
  );

  // For 'valid' convolution the equivariance equation T_s(f * k) == (T_s f) * k
  // holds inside the region where neither shift NOR kernel-window slid past
  // the boundary. We compute the diff to make this concrete: it is zero on
  // the interior, and on edges we get boundary effects from the translation
  // itself (which is naturally NOT equivariant with respect to the boundary).
  const diff = useMemo(() => {
    const a = convOfTranslated.data;
    const b = translatedConv;
    if (a.length !== b.length) return { residual: NaN, signed: new Float32Array(0), w: 0, h: 0 };
    const out = new Float32Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = a[i] - b[i];
    return { residual: maxAbsDiff(a, b), signed: out, w: convOfTranslated.width, h: convOfTranslated.height };
  }, [convOfTranslated, translatedConv]);

  const isSigned = ['edge-h', 'edge-v', 'sharpen', 'laplacian'].includes(kernelKey);

  const draw = useCallback(() => {
    const ctxA = inA.current?.getContext('2d');
    const ctxB = inB.current?.getContext('2d');
    const ctxOA = outA.current?.getContext('2d');
    const ctxOB = outB.current?.getContext('2d');
    if (!ctxA || !ctxB || !ctxOA || !ctxOB) return;
    renderArray(ctxA, translated, IMG_W, IMG_H, false);
    renderArray(ctxB, original, IMG_W, IMG_H, false);
    renderArray(ctxOA, convOfTranslated.data, convOfTranslated.width, convOfTranslated.height, isSigned);
    renderArray(ctxOB, translatedConv, convOfTranslated.width, convOfTranslated.height, isSigned);
  }, [original, translated, convOfTranslated, translatedConv, isSigned]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {KERNELS_2D.filter((k) => k.key !== 'identity').map((k) => (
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gray-950/50 rounded-lg p-3 border border-cyan-900/40">
          <p className="text-xs font-mono text-cyan-300 mb-2">Pipeline A &nbsp;→&nbsp; translate, then convolve</p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-[10px] text-gray-500 mb-1">translated input</p>
              <canvas
                ref={inA}
                width={CANVAS_W}
                height={CANVAS_H}
                className="w-full rounded border border-gray-800"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
            <div>
              <p className="text-[10px] text-gray-500 mb-1">conv(translated)</p>
              <canvas
                ref={outA}
                width={CANVAS_W}
                height={CANVAS_H}
                className="w-full rounded border border-gray-800"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          </div>
        </div>

        <div className="bg-gray-950/50 rounded-lg p-3 border border-fuchsia-900/40">
          <p className="text-xs font-mono text-fuchsia-300 mb-2">Pipeline B &nbsp;→&nbsp; convolve, then translate</p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-[10px] text-gray-500 mb-1">original input</p>
              <canvas
                ref={inB}
                width={CANVAS_W}
                height={CANVAS_H}
                className="w-full rounded border border-gray-800"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
            <div>
              <p className="text-[10px] text-gray-500 mb-1">translate(conv)</p>
              <canvas
                ref={outB}
                width={CANVAS_W}
                height={CANVAS_H}
                className="w-full rounded border border-gray-800"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-12">shift x</span>
          <RangeInput
            min={-12}
            max={12}
            step={1}
            value={shiftX}
            onChange={(e) => setShiftX(parseInt(e.target.value, 10))}
            className="flex-1"
          />
          <span className="font-mono w-8 text-right">{shiftX}</span>
        </label>

        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-12">shift y</span>
          <RangeInput
            min={-12}
            max={12}
            step={1}
            value={shiftY}
            onChange={(e) => setShiftY(parseInt(e.target.value, 10))}
            className="flex-1"
          />
          <span className="font-mono w-8 text-right">{shiftY}</span>
        </label>

        <div className="text-xs font-mono text-gray-300 text-right">
          interior residual: <span className={diff.residual < 1e-4 ? 'text-emerald-300' : 'text-amber-300'}>
            {diff.residual.toExponential(2)}
          </span>
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500 leading-relaxed">
        Move the shift sliders. The two pipelines give pixel-identical outputs in the interior
        (any tiny residual is from boundary clipping when the translation pushes content off
        the visible canvas). That is <strong>translation equivariance</strong>:
        <span className="font-mono text-gray-300"> T<sub>s</sub>(f ∗ k) = (T<sub>s</sub>f) ∗ k</span>.
        It is the defining property of a CNN layer — and the reason convolution shows up in physics,
        signal processing, and ML wherever translations are a symmetry. See{' '}
        <a href="/representation-theory" className="text-cyan-300 hover:underline">Representation Theory</a> for the full algebraic picture.
      </p>
    </div>
  );
}
