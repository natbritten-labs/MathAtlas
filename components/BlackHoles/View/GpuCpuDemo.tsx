'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { compareImages, renderRows, type Comparison } from '@/lib/black-holes/raytrace';
import { createGpuTracer, type GpuTracer } from '../shared/gpuTracer';
import { viewerCamera, viewerShade, type ViewerState } from '../shared/BlackHoleViewer';
import { fmt, useRedraw, useSimLoop } from '../shared/kit';

/**
 * The same picture traced twice: by the GLSL shader on the GPU (32-bit floats) and by the
 * TypeScript tracer on the CPU (64-bit floats), then compared pixel by pixel. The difference image
 * is amplified eight times.
 */

const W = 160;
const H = 100;
const BUDGET_MS = 10;

export function GpuCpuDemo() {
  const [state, setState] = useState<ViewerState>({ r: 30, inclinationDeg: 80, yawDeg: 0, pitchDeg: 0, fovDeg: 45, disk: true, beaming: true, sky: 'grid', peakT: 4500 });
  const [gpuOk, setGpuOk] = useState<boolean | null>(null);
  const [result, setResult] = useState<Comparison | null>(null);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const glCanvas = useRef<HTMLCanvasElement>(null);
  const gpuView = useRef<HTMLCanvasElement>(null);
  const cpuView = useRef<HTMLCanvasElement>(null);
  const diffView = useRef<HTMLCanvasElement>(null);
  const tracer = useRef<GpuTracer | null>(null);
  const job = useRef({ row: 0, cpu: new Uint8ClampedArray(W * H * 4), gpu: null as Uint8ClampedArray | null, running: false });

  useEffect(() => {
    if (!glCanvas.current) return;
    const t = createGpuTracer(glCanvas.current);
    tracer.current = t;
    setGpuOk(Boolean(t));
    return () => {
      t?.dispose();
      tracer.current = null;
    };
  }, []);

  // Start a new comparison whenever the view changes.
  useEffect(() => {
    const j = job.current;
    j.row = 0;
    j.running = true;
    j.gpu = null;
    setResult(null);
    if (tracer.current) {
      tracer.current.render(viewerCamera(state), viewerShade(state, 0), W, H);
      j.gpu = tracer.current.read(W, H);
      put(gpuView.current, j.gpu);
    }
    redraw();
  }, [state, gpuOk, redraw]);

  useSimLoop(
    () => {
      const j = job.current;
      if (!j.running) return;
      const cam = viewerCamera(state);
      const shade = viewerShade(state, 0);
      const start = performance.now();
      while (j.row < H && performance.now() - start < BUDGET_MS) {
        renderRows(cam, shade, W, H, j.row, j.row + 1, j.cpu);
        j.row++;
      }
      put(cpuView.current, j.cpu);
      if (j.row >= H) {
        j.running = false;
        if (j.gpu) {
          setResult(compareImages(j.gpu, j.cpu));
          const diff = new Uint8ClampedArray(W * H * 4);
          for (let p = 0; p < W * H; p++) {
            for (let c = 0; c < 3; c++) diff[4 * p + c] = Math.min(255, 8 * Math.abs(j.gpu[4 * p + c] - j.cpu[4 * p + c]));
            diff[4 * p + 3] = 255;
          }
          put(diffView.current, diff);
        }
      }
      redraw();
    },
    gpuOk !== null,
    box,
  );

  const progress = job.current.row / H;
  const update = (patch: Partial<ViewerState>) => setState((s) => ({ ...s, ...patch }));

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-2 bg-[#0a0a1a] p-3 sm:grid-cols-3" data-tick={tick}>
        <canvas ref={glCanvas} width={W} height={H} className="hidden" />
        {[
          { ref: gpuView, label: gpuOk ? 'GPU (GLSL, 32-bit)' : 'GPU: not available here' },
          { ref: cpuView, label: `CPU (TypeScript, 64-bit)${progress < 1 ? `: ${fmt(progress * 100, 0)}%` : ''}` },
          { ref: diffView, label: 'difference × 8' },
        ].map((p) => (
          <figure key={p.label.slice(0, 3)} className="m-0">
            <canvas ref={p.ref} width={W} height={H} className="w-full rounded" style={{ aspectRatio: `${W} / ${H}`, background: '#000', imageRendering: 'pixelated' }} />
            <figcaption className="mt-1 text-xs text-slate-400">{p.label}</figcaption>
          </figure>
        ))}
      </div>
      <DemoControls>
        <LabeledSlider label="Distance" value={state.r} displayValue={`${fmt(state.r, 1)} M`} min={4} max={60} step={0.5} onValueChange={(v) => update({ r: v })} />
        <LabeledSlider label="Angle from the disk’s axis" value={state.inclinationDeg} displayValue={`${fmt(state.inclinationDeg, 0)}°`} min={1} max={90} step={1} onValueChange={(v) => update({ inclinationDeg: v })} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={state.disk} onPressedChange={(v) => update({ disk: v })}>
            Disk
          </ToggleButton>
          <ToggleButton pressed={state.sky === 'grid'} onPressedChange={(v) => update({ sky: v ? 'grid' : 'stars' })}>
            Grid sky
          </ToggleButton>
          <ActionButton onClick={() => update({})}>Trace again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={result ? `${result.maxDiff} / 255` : '…'} label="largest difference in any pixel" tone="amber" />
          <DemoStat value={result ? fmt(result.meanDiff, 2) : '…'} label="mean difference per channel" tone="teal" />
          <DemoStat value={result ? `${fmt(result.visible * 100, 2)}%` : '…'} label="pixels off by more than 8 levels" />
        </div>
        <DemoCallout>
          {gpuOk === false ? (
            <>This browser gave the page no WebGL 2, so only the CPU picture can be drawn. On a device with WebGL 2 the two are traced side by side and compared.</>
          ) : !result ? (
            <>Tracing {W * H} rays on the CPU, a few rows per frame…</>
          ) : result.visible === 0 ? (
            <>
              No pixel of the {W * H} differs by more than {result.maxDiff} level{result.maxDiff === 1 ? '' : 's'} out of 255. The shader really is the tested TypeScript code, run in 32-bit arithmetic.
              Try other views: where a ray just grazes the edge of the disk or a grid line, rounding can tip it one way on the GPU and the other on the CPU.
            </>
          ) : result.visible < 0.02 ? (
            <>
              Of {W * H} pixels, {fmt(result.visible * 100, 2)}% differ visibly. The two tracers agree: the shader really is the tested TypeScript code. The few differences sit where a ray just grazes
              something, the edge of the disk or a grid line, so that 32-bit rounding tips it one way on the GPU and the other way on the CPU.
            </>
          ) : (
            <>
              {fmt(result.visible * 100, 1)}% of pixels differ visibly. Most lie along edges, where rays that skim the photon sphere separate exponentially and 32-bit rounding on the GPU sends them
              somewhere else. The bigger and brighter regions agree.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Both tracers step the Binet equation by RK4 in steps of 0.05 radians and shade with the same blackbody table; the GLSL is generated from the TypeScript constants. The GPU image is read
          back with readPixels.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function put(canvas: HTMLCanvasElement | null, data: Uint8ClampedArray) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(W, H);
  img.data.set(data);
  ctx.putImageData(img, 0, 0);
}
