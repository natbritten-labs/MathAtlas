'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/rl/random';
import {
  TARGETS,
  TileApproximator,
  activeTiles,
  createTileCoder,
  decodeTile,
  rmsError,
  tileRect,
  type OffsetPattern,
  type TargetName,
  type TileCoder,
} from '@/lib/rl/tiles';
import { INK, label, makePlot, drawCurve, pointerPos, useAnimationLoop, useCanvas, valueColor } from '../shared/canvas';

/**
 * Tile coding on the unit square. The left panel shows the k tilings over the
 * hidden target function; tapping a point lights up its one active tile in
 * each tiling (its feature vector is k ones). Dropping samples trains a linear
 * approximator on those features by SGD with step α/k, and the right panel
 * shows its prediction, with the reach of the most recent update outlined in
 * orange — a big square for one coarse tiling, a soft diamond for many fine
 * offset tilings.
 */

const HEIGHT = 300;
const RES = 120; // heatmap resolution per side
const MAX_SAMPLES = 3000;

const TARGET_OPTIONS: { value: TargetName; label: string }[] = [
  { value: 'bump', label: 'Bump' },
  { value: 'ridge', label: 'Ridge' },
  { value: 'step', label: 'Step' },
  { value: 'sine', label: 'Sine' },
];

function tilingHue(t: number, n: number): number {
  return (25 + (t * 360) / Math.max(n, 1)) % 360;
}
function tilingColour(t: number, n: number, a = 1): string {
  return `hsla(${tilingHue(t, n)}, 85%, 66%, ${a})`;
}

/** The square drawing area inside a canvas. */
function squareBox(w: number, h: number) {
  const size = Math.min(w, h) - 16;
  return { x0: (w - size) / 2, y0: (h - size) / 2, size };
}

/** Paint an RES × RES heatmap of f into an offscreen canvas and draw it into the box. */
function paintHeat(
  ctx: CanvasRenderingContext2D,
  off: HTMLCanvasElement,
  box: { x0: number; y0: number; size: number },
  colourAt: (x: number, y: number) => [number, number, number, number]
) {
  off.width = RES;
  off.height = RES;
  const octx = off.getContext('2d');
  if (!octx) return;
  const img = octx.createImageData(RES, RES);
  for (let j = 0; j < RES; j++)
    for (let i = 0; i < RES; i++) {
      const [r, g, b, a] = colourAt((i + 0.5) / RES, 1 - (j + 0.5) / RES);
      const k = (j * RES + i) * 4;
      img.data[k] = r;
      img.data[k + 1] = g;
      img.data[k + 2] = b;
      img.data[k + 3] = a;
    }
  octx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, box.x0, box.y0, box.size, box.size);
  ctx.restore();
}

const rgbCache = new Map<string, [number, number, number]>();
function parseRgb(css: string): [number, number, number] {
  const hit = rgbCache.get(css);
  if (hit) return hit;
  const m = css.match(/\d+/g) ?? ['0', '0', '0'];
  const out: [number, number, number] = [Number(m[0]), Number(m[1]), Number(m[2])];
  if (rgbCache.size < 5000) rgbCache.set(css, out);
  return out;
}
function heatRgb(v: number): [number, number, number] {
  return parseRgb(valueColor(Math.round(v * 50) / 50, 1));
}

export function TileCoding() {
  const [nTilings, setNTilings] = useState(4);
  const [tilesPerDim, setTilesPerDim] = useState(6);
  const [offsets, setOffsets] = useState<OffsetPattern>('asymmetric');
  const [alpha, setAlpha] = useState(0.5);
  const [targetName, setTargetName] = useState<TargetName>('bump');
  const [tapMode, setTapMode] = useState<'train' | 'inspect'>('train');
  const [hidden, setHidden] = useState<boolean[]>(() => new Array(16).fill(false));
  const [showTarget, setShowTarget] = useState(true);
  const [showReach, setShowReach] = useState(true);
  const [training, setTraining] = useState(false);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);

  const coder = useMemo<TileCoder>(
    () => createTileCoder({ nTilings, tilesPerDim, lo: [0, 0], hi: [1, 1], offsets }),
    [nTilings, tilesPerDim, offsets]
  );
  const f = TARGETS[targetName];

  // Learner state lives in refs.
  // Built once: useRef(expr) would rebuild it on every render, i.e. every training frame.
  const [initialApprox] = useState(() => new TileApproximator(coder));
  const approxRef = useRef<TileApproximator>(initialApprox);
  const prevWRef = useRef<Float64Array>(new Float64Array(coder.nFeatures));
  const samplesRef = useRef<[number, number][]>([]);
  const probeRef = useRef<[number, number] | null>([0.5, 0.5]);
  const rmsHistoryRef = useRef<number[]>([]);
  const epochsRef = useRef(0);
  const rngRef = useRef(mulberry32(seed));
  const accRef = useRef(0);
  const offLeft = useRef<HTMLCanvasElement | null>(null);
  const offRight = useRef<HTMLCanvasElement | null>(null);
  const lastDropRef = useRef<[number, number] | null>(null);
  const draggingRef = useRef(false);

  const bump = useCallback(() => setTick((t) => t + 1), []);

  const recordRms = useCallback(() => {
    rmsHistoryRef.current.push(rmsError(approxRef.current, f, 24));
    if (rmsHistoryRef.current.length > 400) rmsHistoryRef.current.shift();
  }, [f]);

  /** One SGD step on a sample, remembering the weights before it to show its reach. */
  const learnOne = useCallback(
    (p: [number, number]) => {
      prevWRef.current.set(approxRef.current.w);
      approxRef.current.update(p, f(p[0], p[1]), alpha);
    },
    [f, alpha]
  );

  // Rebuild the learner when the features or the target change, replaying the samples once.
  useEffect(() => {
    const approx = new TileApproximator(coder);
    approxRef.current = approx;
    prevWRef.current = new Float64Array(coder.nFeatures);
    for (const p of samplesRef.current) {
      prevWRef.current.set(approx.w);
      approx.update(p, f(p[0], p[1]), alpha);
    }
    epochsRef.current = samplesRef.current.length ? 1 : 0;
    rmsHistoryRef.current = [];
    rmsHistoryRef.current.push(rmsError(approx, f, 24));
    setTraining(false);
    bump();
    // alpha changes do not rebuild; they apply to the next update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coder, f, bump]);

  useEffect(() => {
    rngRef.current = mulberry32(seed);
  }, [seed]);

  const addSample = useCallback(
    (p: [number, number]) => {
      if (samplesRef.current.length >= MAX_SAMPLES) samplesRef.current.shift();
      samplesRef.current.push(p);
      learnOne(p);
    },
    [learnOne]
  );

  const sampleRandom = useCallback(
    (n: number) => {
      const rng = rngRef.current;
      for (let i = 0; i < n; i++) addSample([rng(), rng()]);
      recordRms();
      bump();
    },
    [addSample, recordRms, bump]
  );

  const clearAll = useCallback(() => {
    samplesRef.current = [];
    approxRef.current.reset();
    prevWRef.current.fill(0);
    epochsRef.current = 0;
    rmsHistoryRef.current = [rmsError(approxRef.current, f, 24)];
    setTraining(false);
    bump();
  }, [f, bump]);

  // Training: sweep the stored samples, a few epochs per second, so the fit visibly sharpens.
  useAnimationLoop((dt) => {
    const samples = samplesRef.current;
    if (!samples.length) {
      setTraining(false);
      return;
    }
    accRef.current += dt * 6;
    if (accRef.current < 1) return;
    accRef.current = 0;
    const approx = approxRef.current;
    const start = performance.now();
    prevWRef.current.set(approx.w);
    // random order each epoch
    const rng = rngRef.current;
    const order = samples.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const i of order) {
      const p = samples[i];
      approx.update(p, f(p[0], p[1]), alpha);
      if (performance.now() - start > 12) break;
    }
    epochsRef.current++;
    recordRms();
    if (epochsRef.current >= 300) setTraining(false);
    bump();
  }, training);

  // ---------------------------------------------------------------------------
  // Pointer interaction on the input square
  // ---------------------------------------------------------------------------
  const toUnit = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] | null => {
    const [px, py] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const box = squareBox(r.width, r.height);
    const x = (px - box.x0) / box.size;
    const y = 1 - (py - box.y0) / box.size;
    if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    return [x, y];
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = toUnit(e);
    if (!p) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    draggingRef.current = true;
    probeRef.current = p;
    if (tapMode === 'train') {
      addSample(p);
      lastDropRef.current = p;
      recordRms();
    }
    bump();
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = toUnit(e);
    if (!p) return;
    probeRef.current = p;
    if (draggingRef.current && tapMode === 'train') {
      const last = lastDropRef.current;
      if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.03) {
        addSample(p);
        lastDropRef.current = p;
        recordRms();
      }
    }
    bump();
  };
  const onUp = () => {
    draggingRef.current = false;
    lastDropRef.current = null;
  };

  // ---------------------------------------------------------------------------
  // Drawing
  // ---------------------------------------------------------------------------
  const probe = probeRef.current;
  const probeTiles = probe ? Array.from(activeTiles(coder, probe)) : [];
  const samples = samplesRef.current;
  const approx = approxRef.current;
  const tickKey = [samples.length, epochsRef.current, probe?.[0], probe?.[1], rmsHistoryRef.current.length];

  const leftRef = useCanvas(
    (ctx, w, h) => {
      const box = squareBox(w, h);
      const { x0, y0, size } = box;
      if (!offLeft.current) offLeft.current = document.createElement('canvas');
      if (showTarget) {
        paintHeat(ctx, offLeft.current, box, (x, y) => {
          const [r, g, b] = heatRgb(f(x, y));
          return [r, g, b, 255];
        });
        ctx.fillStyle = 'rgba(10, 10, 26, 0.35)';
        ctx.fillRect(x0, y0, size, size);
      } else {
        ctx.fillStyle = INK.floor;
        ctx.fillRect(x0, y0, size, size);
      }
      const X = (u: number) => x0 + u * size;
      const Y = (u: number) => y0 + (1 - u) * size;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, size, size);
      ctx.clip();
      // active tiles first (filled), then grid lines on top
      for (const feat of probeTiles) {
        const { tiling, cell } = decodeTile(coder, feat);
        if (hidden[tiling]) continue;
        const [ax, bx, ay, by] = tileRect(coder, tiling, cell);
        ctx.fillStyle = tilingColour(tiling, nTilings, 0.16);
        ctx.fillRect(X(ax), Y(by), X(bx) - X(ax), Y(ay) - Y(by));
      }
      ctx.lineWidth = 1;
      for (let t = 0; t < nTilings; t++) {
        if (hidden[t]) continue;
        ctx.strokeStyle = tilingColour(t, nTilings, nTilings > 8 ? 0.3 : 0.5);
        ctx.beginPath();
        for (let c = 0; c <= tilesPerDim + 1; c++) {
          const ux = (c - coder.offset[t][0]) / tilesPerDim;
          const uy = (c - coder.offset[t][1]) / tilesPerDim;
          if (ux >= 0 && ux <= 1) {
            ctx.moveTo(X(ux), y0);
            ctx.lineTo(X(ux), y0 + size);
          }
          if (uy >= 0 && uy <= 1) {
            ctx.moveTo(x0, Y(uy));
            ctx.lineTo(x0 + size, Y(uy));
          }
        }
        ctx.stroke();
      }
      ctx.lineWidth = 2.2;
      for (const feat of probeTiles) {
        const { tiling, cell } = decodeTile(coder, feat);
        if (hidden[tiling]) continue;
        const [ax, bx, ay, by] = tileRect(coder, tiling, cell);
        ctx.strokeStyle = tilingColour(tiling, nTilings, 0.95);
        ctx.strokeRect(X(ax), Y(by), X(bx) - X(ax), Y(ay) - Y(by));
      }
      // samples
      const n = samples.length;
      const r = n > 400 ? 1.6 : n > 100 ? 2.4 : 3.4;
      for (let i = 0; i < n; i++) {
        const [sx, sy] = samples[i];
        ctx.fillStyle = valueColor(f(sx, sy), 1);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.8)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(X(sx), Y(sy), r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      if (probe) {
        ctx.strokeStyle = INK.agent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(X(probe[0]), Y(probe[1]), 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(X(probe[0]) - 10, Y(probe[1]));
        ctx.lineTo(X(probe[0]) + 10, Y(probe[1]));
        ctx.moveTo(X(probe[0]), Y(probe[1]) - 10);
        ctx.lineTo(X(probe[0]), Y(probe[1]) + 10);
        ctx.stroke();
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(x0, y0, size, size);
      label(ctx, showTarget ? 'Target function + tilings' : 'Tilings', x0 + 6, y0 + 11, INK.text);
    },
    [coder, hidden, showTarget, targetName, nTilings, tilesPerDim, ...tickKey]
  );

  const rightRef = useCanvas(
    (ctx, w, h) => {
      const box = squareBox(w, h);
      const { x0, y0, size } = box;
      if (!offRight.current) offRight.current = document.createElement('canvas');
      const wNow = approx.w;
      const dw = new Float64Array(wNow.length);
      let maxDw = 0;
      for (let i = 0; i < wNow.length; i++) {
        dw[i] = wNow[i] - prevWRef.current[i];
        maxDw = Math.max(maxDw, Math.abs(dw[i]));
      }
      const buf = new Int32Array(coder.nTilings);
      const pt = [0, 0];
      // largest |Δ| in prediction for normalising the reach overlay
      const reachAt = (x: number, y: number) => {
        pt[0] = x;
        pt[1] = y;
        const tiles = activeTiles(coder, pt, buf);
        let s = 0;
        for (let i = 0; i < tiles.length; i++) s += dw[tiles[i]];
        return s;
      };
      let maxReach = 0;
      if (showReach && maxDw > 0) {
        for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) maxReach = Math.max(maxReach, Math.abs(reachAt((i + 0.5) / 40, (j + 0.5) / 40)));
      }
      paintHeat(ctx, offRight.current, box, (x, y) => {
        const [r, g, b] = heatRgb(approx.predict([x, y]));
        if (showReach && maxReach > 0) {
          const d = Math.abs(reachAt(x, y)) / maxReach;
          if (d > 1e-9) {
            const a = 0.25 + 0.55 * d;
            return [r + (251 - r) * a, g + (146 - g) * a, b + (60 - b) * a, 255];
          }
        }
        return [r, g, b, 255];
      });
      const X = (u: number) => x0 + u * size;
      const Y = (u: number) => y0 + (1 - u) * size;
      const n = samples.length;
      const r = n > 400 ? 1.2 : n > 100 ? 1.8 : 2.6;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
      for (let i = 0; i < n; i++) {
        ctx.beginPath();
        ctx.arc(X(samples[i][0]), Y(samples[i][1]), r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(x0, y0, size, size);
      label(ctx, 'Learned v̂(s, w) = wᵀx(s)', x0 + 6, y0 + 11, INK.text);
      if (!n) label(ctx, 'Tap the left square to teach it', x0 + size / 2, y0 + size / 2, INK.dim, 'center');
    },
    [coder, showReach, targetName, ...tickKey]
  );

  const rmsHistory = rmsHistoryRef.current;
  const sparkRef = useCanvas(
    (ctx, w, h) => {
      if (rmsHistory.length < 2) {
        label(ctx, 'RMS error over time will appear here', 8, h / 2, INK.muted);
        return;
      }
      const hi = Math.max(0.05, ...rmsHistory);
      const plot = makePlot(w, h, [0, rmsHistory.length - 1], [0, hi], { left: 8, right: 8, top: 6, bottom: 6 });
      drawCurve(ctx, plot, rmsHistory.map((v, i) => [i, v]), INK.agent, 1.6);
      label(ctx, `RMS error ${rmsHistory.at(-1)!.toFixed(3)}`, 12, 12, INK.dim);
    },
    [rmsHistory.length, rmsHistory.at(-1)]
  );

  // Reach of the last update: fraction of the square whose prediction it changed.
  const reach = useMemo(() => {
    const wNow = approx.w;
    const changed = new Set<number>();
    for (let i = 0; i < wNow.length; i++) if (wNow[i] !== prevWRef.current[i]) changed.add(i);
    if (!changed.size) return 0;
    let hit = 0;
    const N = 60;
    const buf = new Int32Array(coder.nTilings);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const tiles = activeTiles(coder, [(i + 0.5) / N, (j + 0.5) / N], buf);
        for (let t = 0; t < tiles.length; t++)
          if (changed.has(tiles[t])) {
            hit++;
            break;
          }
      }
    return hit / (N * N);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coder, ...tickKey]);

  const rms = rmsHistory.at(-1) ?? 0;
  const tileArea = 1 / (tilesPerDim * tilesPerDim);

  return (
    <DemoFrame>
      <div className="grid gap-0 sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={leftRef}
          className="block w-full touch-none cursor-crosshair"
          style={{ height: HEIGHT }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={onUp}
          aria-label="Input square: tap to place a training sample or inspect the active tiles"
        />
        <canvas ref={rightRef} className="block w-full" style={{ height: HEIGHT }} aria-label="Learned prediction heatmap" />
      </div>
      <canvas ref={sparkRef} className="block h-12 w-full" style={{ background: INK.background }} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="What a tap does"
            options={[
              { value: 'train', label: 'Tap to drop samples' },
              { value: 'inspect', label: 'Tap to inspect' },
            ]}
            value={tapMode}
            onValueChange={setTapMode}
          />
          <ActionButton onClick={() => sampleRandom(1)}>1 random sample</ActionButton>
          <ActionButton onClick={() => sampleRandom(100)}>100 random samples</ActionButton>
          <ActionButton primary onClick={() => setTraining((t) => !t)} disabled={!samples.length}>
            {training ? 'Pause' : 'Train on samples'}
          </ActionButton>
          <ActionButton onClick={clearAll}>Clear</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              clearAll();
            }}
          >
            New seed
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={nTilings} label="features active (one per tiling)" />
          <DemoStat value={coder.nFeatures.toLocaleString('en-GB')} label="total features (weights)" />
          <DemoStat value={samples.length} label="training samples" />
          <DemoStat value={`${Math.round(reach * 100)}%`} label="of the square moved by the last update" />
          <DemoStat value={rms.toFixed(3)} label="RMS error vs target" tone="emerald" />
        </div>
        <DemoCallout>
          {samples.length === 0
            ? `Tap anywhere on the left square. The point falls in exactly one tile of each of the ${nTilings} tilings, so its feature vector has ${nTilings} ones among ${coder.nFeatures.toLocaleString('en-GB')} zeros, and the prediction is the sum of those ${nTilings} weights.`
            : reach > 0 && samples.length < 6
              ? `That one update nudged the ${nTilings} active weights by α/${nTilings} of the error each, which moved the prediction across ${Math.round(reach * 100)}% of the square — every point that shares at least one tile. ${nTilings === 1 ? 'With one tiling the change is a flat square.' : 'Points sharing more tiles move more, so the change fades towards its edges.'}`
              : training
                ? `Sweeping the ${samples.length} samples over and over (epoch ${epochsRef.current}). Coarse tiles fit fast but blur detail; fine tiles fit detail but need more data to fill the gaps between samples.`
                : `RMS error ${rms.toFixed(3)} from ${samples.length} samples. Each tile covers ${(tileArea * 100).toFixed(1)}% of the square; resolution comes from ${nTilings > 1 ? `the ${nTilings} offset tilings cutting each tile into finer pieces` : 'the tiles alone'}.`}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <LabeledSlider label="Number of tilings k" value={nTilings} min={1} max={16} step={1} onValueChange={setNTilings} />
            <LabeledSlider label="Tiles per dimension" value={tilesPerDim} min={2} max={16} step={1} onValueChange={setTilesPerDim} />
            <LabeledSlider
              label="Learning rate α (each weight moves α/k of the error)"
              aria-label="Learning rate alpha"
              value={alpha}
              min={0.05}
              max={1}
              step={0.05}
              onValueChange={setAlpha}
              displayValue={alpha.toFixed(2)}
            />
          </div>
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Target function</div>
            <OptionGroup aria-label="Target function" options={TARGET_OPTIONS} value={targetName} onValueChange={setTargetName} />
            <div className="text-xs text-muted-foreground">Tiling offsets</div>
            <OptionGroup
              aria-label="Tiling offsets"
              options={[
                { value: 'asymmetric', label: 'Asymmetric (1, 3)' },
                { value: 'uniform', label: 'Uniform (1, 1)' },
              ]}
              value={offsets}
              onValueChange={setOffsets}
            />
            <div className="flex flex-wrap gap-2">
              <ToggleButton pressed={showTarget} onPressedChange={setShowTarget}>
                Show target
              </ToggleButton>
              <ToggleButton pressed={showReach} onPressedChange={setShowReach}>
                Show last update’s reach
              </ToggleButton>
            </div>
          </div>
        </div>
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Show tilings</div>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: nTilings }, (_, t) => (
              <ToggleButton
                key={t}
                pressed={!hidden[t]}
                onPressedChange={(on) => setHidden((h) => h.map((v, i) => (i === t ? !on : v)))}
                aria-label={`Tiling ${t + 1}`}
                className="h-7 min-w-0 px-2"
              >
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: tilingColour(t, nTilings) }} />
                {t + 1}
              </ToggleButton>
            ))}
            <ActionButton onClick={() => setHidden(new Array(16).fill(false))} className="h-7">
              All
            </ActionButton>
            <ActionButton onClick={() => setHidden(new Array(16).fill(true).map((_, i) => i !== 0))} className="h-7">
              Only the first
            </ActionButton>
          </div>
        </div>
        <DemoNote>
          Left: the hidden target (emerald positive, rose negative), each tiling’s grid in its own colour, and the active tile of
          each tiling outlined around the orange crosshair. Right: the linear learner’s prediction, with the region the most recent
          update changed tinted orange. Try one tiling of 3 × 3 tiles, drop a single sample, then switch to 8 tilings of 8 × 8.
          Changing the features or target replays your samples once into fresh weights.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
