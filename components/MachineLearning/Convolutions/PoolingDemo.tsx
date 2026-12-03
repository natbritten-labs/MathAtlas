'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  pool2d,
  translate2d,
  makeFeatureMap,
  arrayRange,
  type PoolMode,
} from '@/lib/machine-learning/convolution';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const MAP_SIZE = 8;
const TILE_PX = 36;
const CANVAS_PX = MAP_SIZE * TILE_PX;

function colorRamp(t: number): [number, number, number] {
  // viridis-ish ramp
  const c = Math.max(0, Math.min(1, t));
  const r = Math.floor(40 + 215 * c * c);
  const g = Math.floor(60 + 180 * c);
  const b = Math.floor(120 + 80 * (1 - c));
  return [r, g, b];
}

function renderCells(
  ctx: CanvasRenderingContext2D,
  data: Float32Array,
  width: number,
  height: number,
  options: {
    showValues?: boolean;
    highlight?: { x: number; y: number; w: number; h: number } | null;
    highlightColor?: string;
  } = {}
) {
  const canvasW = ctx.canvas.width;
  const canvasH = ctx.canvas.height;
  const tileW = canvasW / width;
  const tileH = canvasH / height;
  ctx.clearRect(0, 0, canvasW, canvasH);
  const { min, max } = arrayRange(data);
  const range = Math.max(1e-9, max - min);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = (data[y * width + x] - min) / range;
      const [r, g, b] = colorRamp(t);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(x * tileW, y * tileH, tileW, tileH);
      if (options.showValues) {
        ctx.fillStyle = t > 0.55 ? '#0a0a1a' : '#f1f5f9';
        ctx.font = '11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          data[y * width + x].toFixed(2),
          x * tileW + tileW / 2,
          y * tileH + tileH / 2
        );
      }
      // grid lines
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x * tileW, y * tileH, tileW, tileH);
    }
  }
  if (options.highlight) {
    const { x, y, w, h } = options.highlight;
    ctx.strokeStyle = options.highlightColor ?? 'rgba(250,204,21,0.95)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x * tileW + 1, y * tileH + 1, w * tileW - 2, h * tileH - 2);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function PoolingDemo({ className = '' }: { className?: string }) {
  const inputRef = useRef<HTMLCanvasElement>(null);
  const outputRef = useRef<HTMLCanvasElement>(null);
  const inputShiftedRef = useRef<HTMLCanvasElement>(null);
  const outputShiftedRef = useRef<HTMLCanvasElement>(null);

  const [mode, setMode] = useState<PoolMode>('max');
  const [poolSize, setPoolSize] = useState(2);
  const [stride, setStride] = useState(2);
  const [shift, setShift] = useState(1);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);

  const featureMap = useMemo(() => makeFeatureMap(MAP_SIZE, MAP_SIZE), []);
  const shiftedMap = useMemo(
    () => translate2d(featureMap, MAP_SIZE, MAP_SIZE, shift, 0),
    [featureMap, shift]
  );

  const pooled = useMemo(
    () => pool2d(featureMap, MAP_SIZE, MAP_SIZE, poolSize, stride, mode),
    [featureMap, poolSize, stride, mode]
  );
  const pooledShifted = useMemo(
    () => pool2d(shiftedMap, MAP_SIZE, MAP_SIZE, poolSize, stride, mode),
    [shiftedMap, poolSize, stride, mode]
  );

  const outCanvasPx = pooled.width * TILE_PX;

  // The pooling output has dimensions ow * oh; canvases need to be sized to match.
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.width = MAP_SIZE * TILE_PX;
      inputRef.current.height = MAP_SIZE * TILE_PX;
    }
    if (inputShiftedRef.current) {
      inputShiftedRef.current.width = MAP_SIZE * TILE_PX;
      inputShiftedRef.current.height = MAP_SIZE * TILE_PX;
    }
    if (outputRef.current) {
      outputRef.current.width = pooled.width * TILE_PX;
      outputRef.current.height = pooled.height * TILE_PX;
    }
    if (outputShiftedRef.current) {
      outputShiftedRef.current.width = pooled.width * TILE_PX;
      outputShiftedRef.current.height = pooled.height * TILE_PX;
    }
  }, [pooled.width, pooled.height]);

  const draw = useCallback(() => {
    const inCtx = inputRef.current?.getContext('2d');
    const outCtx = outputRef.current?.getContext('2d');
    const inSCtx = inputShiftedRef.current?.getContext('2d');
    const outSCtx = outputShiftedRef.current?.getContext('2d');
    if (!inCtx || !outCtx || !inSCtx || !outSCtx) return;

    // Highlight box: the pool window for the hovered cell
    let inputHighlight = null;
    let outputHighlight = null;
    if (hover) {
      const ox = Math.min(pooled.width - 1, hover.x);
      const oy = Math.min(pooled.height - 1, hover.y);
      inputHighlight = { x: ox * stride, y: oy * stride, w: poolSize, h: poolSize };
      outputHighlight = { x: ox, y: oy, w: 1, h: 1 };
    }

    renderCells(inCtx, featureMap, MAP_SIZE, MAP_SIZE, {
      showValues: true,
      highlight: inputHighlight,
    });
    renderCells(outCtx, pooled.data, pooled.width, pooled.height, {
      showValues: true,
      highlight: outputHighlight,
    });
    renderCells(inSCtx, shiftedMap, MAP_SIZE, MAP_SIZE, { showValues: true });
    renderCells(outSCtx, pooledShifted.data, pooledShifted.width, pooledShifted.height, { showValues: true });
  }, [featureMap, pooled, shiftedMap, pooledShifted, hover, poolSize, stride]);

  useEffect(() => {
    draw();
  }, [draw]);

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = outputRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * outCanvasPx;
    const sy = ((e.clientY - rect.top) / rect.height) * outCanvasPx;
    setHover({ x: Math.floor(sx / TILE_PX), y: Math.floor(sy / TILE_PX) });
  };

  // Compute how much the pooled output changes under the input shift —
  // this is the empirical "invariance gap": small for max pool, large
  // for the raw feature map.
  const invarianceGap = useMemo(() => {
    if (pooled.data.length !== pooledShifted.data.length) return NaN;
    let sum = 0;
    for (let i = 0; i < pooled.data.length; i++) {
      sum += Math.abs(pooled.data[i] - pooledShifted.data[i]);
    }
    return sum / pooled.data.length;
  }, [pooled, pooledShifted]);

  const rawGap = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < featureMap.length; i++) {
      sum += Math.abs(featureMap[i] - shiftedMap[i]);
    }
    return sum / featureMap.length;
  }, [featureMap, shiftedMap]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {(['max', 'avg'] as PoolMode[]).map((m) => (
          <ToggleButton pressed={mode === m} onPressedChange={() => setMode(m)} tone="cyan" key={m}>
            {m === 'max' ? 'Max pool' : 'Average pool'}
          </ToggleButton>
        ))}

        <label className="ml-2 flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono">size</span>
          <RangeInput
            min={2}
            max={4}
            step={1}
            value={poolSize}
            onChange={(e) => setPoolSize(parseInt(e.target.value, 10))}
            className="w-20"
          />
          <span className="font-mono w-4 text-right">{poolSize}</span>
        </label>

        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono">stride</span>
          <RangeInput
            min={1}
            max={4}
            step={1}
            value={stride}
            onChange={(e) => setStride(parseInt(e.target.value, 10))}
            className="w-20"
          />
          <span className="font-mono w-4 text-right">{stride}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-xs font-mono text-gray-400 mb-2">feature map ({MAP_SIZE}&times;{MAP_SIZE})</p>
          <canvas
            ref={inputRef}
            width={CANVAS_PX}
            height={CANVAS_PX}
            className="w-full max-w-sm rounded-md border border-gray-800"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
        <div>
          <p className="text-xs font-mono text-gray-400 mb-2">
            {mode} pool ({pooled.width}&times;{pooled.height})
          </p>
          <canvas
            ref={outputRef}
            width={pooled.width * TILE_PX}
            height={pooled.height * TILE_PX}
            onPointerMove={onPointerMove}
            onPointerLeave={() => setHover(null)}
            className="w-full max-w-sm rounded-md border border-gray-800 cursor-crosshair"
            style={{ imageRendering: 'pixelated' }}
          />
          <p className="text-[11px] text-gray-500 mt-2">
            Hover an output cell to see which input window it came from.
          </p>
        </div>
      </div>

      <div className="mt-6 bg-gray-950/50 rounded-lg p-3 border border-cyan-900/40">
        <p className="text-xs font-mono text-cyan-300 mb-3">
          Invariance check &nbsp;→&nbsp; shift the input and re-pool
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-mono text-gray-400 mb-2">shifted feature map</p>
            <canvas
              ref={inputShiftedRef}
              width={CANVAS_PX}
              height={CANVAS_PX}
              className="w-full max-w-sm rounded-md border border-gray-800"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
          <div>
            <p className="text-xs font-mono text-gray-400 mb-2">{mode} pool of shifted</p>
            <canvas
              ref={outputShiftedRef}
              width={pooled.width * TILE_PX}
              height={pooled.height * TILE_PX}
              className="w-full max-w-sm rounded-md border border-gray-800"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <span className="font-mono w-12">shift x</span>
            <RangeInput
              min={-3}
              max={3}
              step={1}
              value={shift}
              onChange={(e) => setShift(parseInt(e.target.value, 10))}
              className="flex-1"
            />
            <span className="font-mono w-6 text-right">{shift}</span>
          </label>
          <div className="text-[11px] font-mono text-gray-300">
            raw mean |diff|:{' '}
            <span className="text-amber-300">{rawGap.toFixed(3)}</span>
          </div>
          <div className="text-[11px] font-mono text-gray-300">
            pooled mean |diff|:{' '}
            <span className="text-emerald-300">{invarianceGap.toFixed(3)}</span>
          </div>
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500 leading-relaxed">
        Convolution is <em>equivariant</em> to translation — translate the input, the output
        translates the same way. Pooling adds a controlled amount of <em>invariance</em>:
        small input shifts often leave the pooled output (almost) unchanged, because the max
        in a 2&times;2 window doesn&apos;t care which of those 4 cells produced it. Equivariance
        preserves structure across layers; invariance discards what the network has decided
        not to care about. CNNs interleave both.
      </p>
    </div>
  );
}
