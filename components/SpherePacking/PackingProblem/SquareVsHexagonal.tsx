'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HEXAGONAL_DENSITY } from '@/lib/sphere-packing/constants';
import { RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Square vs Hexagonal
// ---------------------------------------------------------------------------
// Two panels, each filling its viewport with tangent circles on a lattice. The
// fundamental cell of each lattice is outlined and the circle area inside it is
// shaded, so the density is visibly a ratio of two areas rather than a number
// handed down from above. A shared radius slider changes the circles and leaves
// both densities untouched — density is scale-invariant.
// ---------------------------------------------------------------------------

/**
 * Density of the square-grid circle packing, π/4. Local to this demo: the
 * shared constants file carries the densities that matter elsewhere in the
 * module, and the square grid is only ever a foil.
 */
const SQUARE_DENSITY = Math.PI / 4;

const PANEL_HEIGHT = 300;
const REVEAL_SECONDS = 0.5;

type Arrangement = 'square' | 'hexagonal';

interface Basis {
  ax: number;
  bx: number;
  by: number;
}

/** Lattice vectors a = (ax, 0) and b = (bx, by), in pixels. */
function basisFor(arrangement: Arrangement, r: number): Basis {
  return arrangement === 'square'
    ? { ax: 2 * r, bx: 0, by: 2 * r }
    : { ax: 2 * r, bx: r, by: Math.sqrt(3) * r };
}

/** Corner of the highlighted fundamental cell, placed near the panel centre. */
function originFor(arrangement: Arrangement, r: number, W: number, H: number) {
  return arrangement === 'square'
    ? { x: W / 2 - r, y: H / 2 - r }
    : { x: W / 2 - 1.5 * r, y: H / 2 - (Math.sqrt(3) * r) / 2 };
}

function centersFor(
  arrangement: Arrangement,
  r: number,
  W: number,
  H: number,
): { x: number; y: number }[] {
  const { ax, bx, by } = basisFor(arrangement, r);
  const o = originFor(arrangement, r, W, H);
  const margin = r + 2;
  const out: { x: number; y: number }[] = [];

  const jMin = Math.ceil((-margin - o.y) / by);
  const jMax = Math.floor((H + margin - o.y) / by);
  for (let j = jMin; j <= jMax; j++) {
    const rowX = o.x + j * bx;
    const iMin = Math.ceil((-margin - rowX) / ax);
    const iMax = Math.floor((W + margin - rowX) / ax);
    for (let i = iMin; i <= iMax; i++) {
      out.push({ x: rowX + i * ax, y: o.y + j * by });
    }
  }
  return out;
}

/** The four corners of the fundamental cell, which are themselves centres. */
function cellCorners(arrangement: Arrangement, r: number, W: number, H: number) {
  const { ax, bx, by } = basisFor(arrangement, r);
  const o = originFor(arrangement, r, W, H);
  return [
    { x: o.x, y: o.y },
    { x: o.x + ax, y: o.y },
    { x: o.x + ax + bx, y: o.y + by },
    { x: o.x + bx, y: o.y + by },
  ];
}

function drawPanel(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  arrangement: Arrangement,
  r: number,
  showCell: boolean,
  elapsed: number,
) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, W, H);

  const centers = centersFor(arrangement, r, W, H);
  const cx = W / 2;
  const cy = H / 2;
  const maxDist = Math.hypot(W, H) / 2;

  // Circles ripple outward from the centre when the radius changes.
  const grown = (x: number, y: number) => {
    const d = Math.hypot(x - cx, y - cy) / (maxDist || 1);
    const p = Math.min(1, Math.max(0, (elapsed - d * 0.35) / REVEAL_SECONDS));
    return 1 - Math.pow(1 - p, 3);
  };

  ctx.lineWidth = 1;
  for (const c of centers) {
    const g = grown(c.x, c.y);
    if (g <= 0) continue;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * g, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(139, 92, 246, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.75)';
    ctx.stroke();
  }

  if (showCell) {
    const corners = cellCorners(arrangement, r, W, H);
    const cellPath = new Path2D();
    cellPath.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < corners.length; i++) cellPath.lineTo(corners[i].x, corners[i].y);
    cellPath.closePath();

    // Dim everything outside the cell so the cell reads as the unit of account.
    const outside = new Path2D();
    outside.rect(0, 0, W, H);
    outside.addPath(cellPath);
    ctx.fillStyle = 'rgba(10, 10, 26, 0.5)';
    ctx.fill(outside, 'evenodd');

    // Shade the covered area: the circle wedges that fall inside the cell.
    ctx.save();
    ctx.clip(cellPath);
    ctx.fillStyle = 'rgba(196, 181, 253, 0.85)';
    for (const c of corners) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke(cellPath);

    // Corner dots, to make it obvious the cell corners are circle centres.
    ctx.fillStyle = '#fde68a';
    for (const c of corners) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText(
    arrangement === 'square' ? 'Square lattice' : 'Hexagonal lattice',
    12,
    20,
  );
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#6b7280';
  ctx.fillText(
    arrangement === 'square'
      ? 'every circle touches 4 others'
      : 'every circle touches 6 others',
    12,
    36,
  );
}

interface PanelProps {
  arrangement: Arrangement;
  radius: number;
  showCell: boolean;
  onCount: (n: number) => void;
}

function PackingPanel({ arrangement, radius, showCell, onCount }: PanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const sizeRef = useRef({ w: 0, h: PANEL_HEIGHT });
  const startRef = useRef(0);
  const radiusRef = useRef(radius);
  const showCellRef = useRef(showCell);
  const dirtyRef = useRef(true);
  const countRef = useRef(-1);
  const onCountRef = useRef(onCount);

  useEffect(() => {
    onCountRef.current = onCount;
  }, [onCount]);

  useEffect(() => {
    radiusRef.current = radius;
    startRef.current = performance.now();
    dirtyRef.current = true;
  }, [radius]);

  useEffect(() => {
    showCellRef.current = showCell;
    dirtyRef.current = true;
  }, [showCell]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = 1;

    const resize = () => {
      const w = Math.max(120, wrap.clientWidth);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(PANEL_HEIGHT * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${PANEL_HEIGHT}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sizeRef.current = { w, h: PANEL_HEIGHT };
      dirtyRef.current = true;
    };

    resize();
    startRef.current = performance.now();

    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    const frame = (now: number) => {
      animRef.current = requestAnimationFrame(frame);
      const elapsed = (now - startRef.current) / 1000;
      const animating = elapsed < REVEAL_SECONDS + 0.4;
      if (!animating && !dirtyRef.current) return;
      dirtyRef.current = false;

      const { w, h } = sizeRef.current;
      drawPanel(ctx, w, h, arrangement, radiusRef.current, showCellRef.current, elapsed);

      const n = centersFor(arrangement, radiusRef.current, w, h).length;
      if (n !== countRef.current) {
        countRef.current = n;
        onCountRef.current(n);
      }
    };
    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
    };
  }, [arrangement]);

  return (
    <div ref={wrapRef} className="w-full bg-[#0a0a1a]">
      <canvas ref={canvasRef} className="block w-full" style={{ height: PANEL_HEIGHT }} />
    </div>
  );
}

export function SquareVsHexagonal() {
  const [radius, setRadius] = useState(26);
  const [showCell, setShowCell] = useState(true);
  const [squareCount, setSquareCount] = useState(0);
  const [hexCount, setHexCount] = useState(0);

  const onSquareCount = useCallback((n: number) => setSquareCount(n), []);
  const onHexCount = useCallback((n: number) => setHexCount(n), []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-muted">
        <div>
          <PackingPanel
            arrangement="square"
            radius={radius}
            showCell={showCell}
            onCount={onSquareCount}
          />
          <div className="p-3 bg-muted/50">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-foreground/80">
                Square packing
              </span>
              <span className="font-mono text-lg font-semibold text-module">
                {(SQUARE_DENSITY * 100).toFixed(2)}%
              </span>
            </div>
            <p className="mt-1 text-xs font-mono text-muted-foreground">
              cell 4r² &middot; circle πr² &rarr; π/4
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {squareCount.toLocaleString()} circles on screen
            </p>
          </div>
        </div>

        <div>
          <PackingPanel
            arrangement="hexagonal"
            radius={radius}
            showCell={showCell}
            onCount={onHexCount}
          />
          <div className="p-3 bg-muted/50">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-foreground/80">
                Hexagonal packing
              </span>
              <span className="font-mono text-lg font-semibold text-module">
                {(HEXAGONAL_DENSITY * 100).toFixed(2)}%
              </span>
            </div>
            <p className="mt-1 text-xs font-mono text-muted-foreground">
              cell 2√3 r² &middot; circle πr² &rarr; π/√12
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {hexCount.toLocaleString()} circles on screen
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Circle radius: {radius} px
          </label>
          <RangeInput
            min={10}
            max={60}
            step={1}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={showCell}
              onChange={(e) => setShowCell(e.target.checked)}
              className="rounded accent-primary"
            />
            Highlight the fundamental cell
          </label>
          <span className="text-xs font-mono text-muted-foreground">
            hexagonal beats square by{' '}
            {((HEXAGONAL_DENSITY / SQUARE_DENSITY - 1) * 100).toFixed(1)}%
          </span>
        </div>

        <p className="text-xs text-gray-500">
          A lattice packing repeats one tile forever, so its density is settled inside that
          single tile: circle area divided by cell area. The square cell is 2r &times; 2r and
          holds four quarter-circles, giving πr²/4r² = π/4. The hexagonal cell is a rhombus of
          the same base but sheared, with area 2√3 r², and it still holds exactly one
          circle&rsquo;s worth &mdash; the same numerator over a smaller denominator. Drag the
          radius: r cancels out of both fractions, so the percentages never move.
        </p>
      </div>
    </div>
  );
}
