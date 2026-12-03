'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { productColouring } from '@/lib/ramsey/constructions';
import {
  edgeCount,
  edgeIndex,
  monochromaticTriangles,
  pentagonColouring,
  type Colouring,
} from '@/lib/ramsey/colouring';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * The blow-up, run for real.
 *
 * Start from the pentagon-and-pentagram colouring of K5: five vertices, two
 * colours, no monochromatic triangle. Replace every vertex by a whole copy of
 * the current colouring, and colour the edges between copies with two brand new
 * colours. Five times the vertices for two more colours, every time.
 *
 * The colouring is drawn as its edge-colour matrix, which is where the recursion
 * is legible: each level is the previous picture tiled five by five, with the
 * off-diagonal blocks repainted. Triangle-freeness is checked by actually
 * enumerating triples, deferred a frame so the page never locks up — 625
 * vertices means 40,495,000 of them.
 */

const PALETTE = [
  '#f43f5e', // rose
  '#38bdf8', // sky
  '#fbbf24', // amber
  '#34d399', // emerald
  '#a78bfa', // violet
  '#fb923c', // orange
  '#2dd4bf', // teal
  '#f472b6', // pink
];

/** The same palette as byte triples, so rasterising never parses a string. */
const PALETTE_RGB: Array<[number, number, number]> = PALETTE.map((hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]);

interface Level {
  size: number;
  colours: number;
  colouring: Colouring;
}

const MAX_LEVEL = 3;
const REVEAL_MS = 850;

export function ProductConstruction() {
  const levels = useMemo<Level[]>(() => {
    const base = pentagonColouring();
    const out: Level[] = [{ size: 5, colours: 2, colouring: base }];
    for (let level = 1; level <= MAX_LEVEL; level++) {
      const previous = out[level - 1];
      out.push(
        productColouring(5, base, 2, previous.size, previous.colouring, previous.colours),
      );
    }
    return out;
  }, []);

  const [level, setLevel] = useState(1);
  const [hover, setHover] = useState<{ u: number; v: number } | null>(null);
  const [check, setCheck] = useState<{
    state: 'pending' | 'done';
    triangles: number;
    ms: number;
  }>({ state: 'pending', triangles: 0, ms: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bufferRef = useRef<HTMLCanvasElement | null>(null);
  const revealRef = useRef(1);
  const frameRef = useRef<number | null>(null);
  const current = levels[level];

  /* --- verification, deferred so the reveal animation can start first --- */
  useEffect(() => {
    setCheck({ state: 'pending', triangles: 0, ms: 0 });
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const started = performance.now();
      const found = monochromaticTriangles(current.size, current.colouring).length;
      if (cancelled) return;
      setCheck({ state: 'done', triangles: found, ms: performance.now() - started });
    }, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [current]);

  /*
   * The matrix is rasterised once per level at one pixel per edge, then scaled
   * up without smoothing. Redrawing on hover or on resize is a single
   * drawImage, so 625 vertices stay responsive to the pointer.
   */
  useEffect(() => {
    revealRef.current = 0;
    const n = current.size;
    const buffer = document.createElement('canvas');
    buffer.width = n;
    buffer.height = n;
    const bufferCtx = buffer.getContext('2d');
    if (!bufferCtx) return;

    const image = bufferCtx.createImageData(n, n);
    const data = image.data;
    for (let u = 0; u < n; u++) {
      for (let v = 0; v < n; v++) {
        const offset = (u * n + v) * 4;
        data[offset + 3] = 255;
        if (u === v) {
          data[offset] = 18;
          data[offset + 1] = 7;
          data[offset + 2] = 12;
          continue;
        }
        const rgb = PALETTE_RGB[current.colouring[edgeIndex(n, u, v)] % PALETTE_RGB.length];
        data[offset] = rgb[0];
        data[offset + 1] = rgb[1];
        data[offset + 2] = rgb[2];
      }
    }
    bufferCtx.putImageData(image, 0, 0);
    bufferRef.current = buffer;
  }, [current]);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const buffer = bufferRef.current;
    if (!canvas || !buffer) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#12070c';
    ctx.fillRect(0, 0, width, height);

    const n = current.size;
    const blocks = n / 5;
    const side = Math.min(width, height) - 12;
    const originX = (width - side) / 2;
    const originY = (height - side) / 2;
    const scale = side / n;

    // The reveal lays the blocks down one row and column at a time.
    const revealedBlocks = Math.max(1, Math.ceil(revealRef.current * blocks));
    const revealed = Math.min(n, revealedBlocks * 5);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      buffer,
      0,
      0,
      revealed,
      revealed,
      originX,
      originY,
      revealed * scale,
      revealed * scale,
    );

    // The block grid, so the recursive tiling is unmistakable.
    if (blocks > 1 && blocks <= 25 && revealed === n) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= blocks; i++) {
        const offset = (i / blocks) * side;
        ctx.beginPath();
        ctx.moveTo(originX + offset, originY);
        ctx.lineTo(originX + offset, originY + side);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(originX, originY + offset);
        ctx.lineTo(originX + side, originY + offset);
        ctx.stroke();
      }
    }

    if (hover) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        originX + hover.v * scale - 1,
        originY + hover.u * scale - 1,
        Math.max(3, scale) + 2,
        Math.max(3, scale) + 2,
      );
    }
  }, [current, hover]);

  const paintRef = useRef(paint);
  useEffect(() => {
    paintRef.current = paint;
    paint();
  }, [paint]);

  /* --- reveal animation on every level change --- */
  useEffect(() => {
    const started = performance.now();
    revealRef.current = 0;
    const step = () => {
      const elapsed = performance.now() - started;
      revealRef.current = Math.min(1, elapsed / REVEAL_MS);
      paintRef.current();
      if (revealRef.current < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        frameRef.current = null;
      }
    };
    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [level]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => paintRef.current());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const cellAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const side = Math.min(rect.width, rect.height) - 12;
    const originX = (rect.width - side) / 2;
    const originY = (rect.height - side) / 2;
    const u = Math.floor(((clientY - rect.top - originY) / side) * current.size);
    const v = Math.floor(((clientX - rect.left - originX) / side) * current.size);
    if (u < 0 || v < 0 || u >= current.size || v >= current.size || u === v) return null;
    return { u, v };
  };

  const hoverColour =
    hover === null
      ? null
      : current.colouring[edgeIndex(current.size, hover.u, hover.v)];

  const counts = useMemo(() => {
    const out = new Array(current.colours).fill(0);
    for (const colour of current.colouring) out[colour]++;
    return out;
  }, [current]);

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <canvas
        ref={canvasRef}
        className="w-full block touch-none"
        style={{ height: 420 }}
        onPointerMove={(e) => setHover(cellAt(e.clientX, e.clientY))}
        onPointerLeave={() => setHover(null)}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          {levels.map((entry, index) => (
            <ToggleButton
              pressed={level === index}
              onPressedChange={() => setLevel(index)}
              key={entry.size}
            >
              {entry.size} vertices · {entry.colours} colours
            </ToggleButton>
          ))}
          <ActionButton
            onClick={() => setLevel((l) => Math.min(MAX_LEVEL, l + 1))}
            disabled={level === MAX_LEVEL}
          >
            Blow up ×5
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-lg font-bold font-mono text-module">
              <MathText>{current.size.toLocaleString()}</MathText>
            </div>
            <div className="text-[10px] text-muted-foreground">vertices</div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-foreground">
              {current.colours}
            </div>
            <div className="text-[10px] text-muted-foreground">colours</div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-foreground">
              <MathText>{edgeCount(current.size).toLocaleString()}</MathText>
            </div>
            <div className="text-[10px] text-muted-foreground">edges</div>
          </div>
          <div>
            <div
              className={`text-lg font-bold font-mono ${
                check.state === 'done' && check.triangles === 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-muted-foreground'
              }`}
            >
              {check.state === 'pending' ? '…' : check.triangles}
            </div>
            <div className="text-[10px] text-muted-foreground">
              monochromatic triangles
            </div>
          </div>
        </div>

        <div
          className={`rounded-lg p-3 ${
            check.state === 'done' && check.triangles === 0
              ? 'bg-emerald-50 dark:bg-emerald-900/25'
              : 'bg-muted/50'
          }`}
        >
          <p className="text-sm text-foreground">
            {check.state === 'pending' ? (
              <>
                Checking all{' '}
                <MathText>{(
                  (current.size * (current.size - 1) * (current.size - 2)) / 6
                ).toLocaleString()}</MathText>{' '}
                triples…
              </>
            ) : (
              <>
                No monochromatic triangle among{' '}
                <MathText>{(
                  (current.size * (current.size - 1) * (current.size - 2)) / 6
                ).toLocaleString()}</MathText>{' '}
                triples, verified in <MathText>{check.ms.toFixed(0)}</MathText> ms. This is not a
                claim about the construction — it is the construction, enumerated.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {counts.map((count, index) => (
            <span
              key={index}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-mono bg-secondary text-foreground"
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: PALETTE[index % PALETTE.length] }}
              />
              {count.toLocaleString()}
            </span>
          ))}
        </div>

        {hover && hoverColour !== null && (
          <p className="text-xs font-mono text-foreground/80">
            edge {hover.u}–{hover.v}: colour {hoverColour}
            {hoverColour < 2
              ? ' — one of the two fresh colours, joining two vertices inside the same block'
              : ' — inherited from the previous colouring, joining two different blocks'}
          </p>
        )}

        <p className="text-xs text-muted-foreground">
          Each square is one edge, coloured by its class; the diagonal is blank.
          Every step replaces each vertex of the current colouring by a block of
          five and paints the edges inside those blocks with two fresh colours in
          the pentagon pattern. Squint at the picture and you see the previous
          level exactly, one zoom level out — the same matrix with the blocks
          standing in for its vertices. A monochromatic triangle would have to be
          in one of the fresh colours, and those live inside a single block where
          the pentagon forbids it, or in an inherited colour, and those join
          three different blocks that would then form a monochromatic triangle at
          the previous level. Neither can happen. Two more colours buy five times
          the vertices, and that exchange rate is exactly the problem.
        </p>
      </div>
    </div>
  );
}
