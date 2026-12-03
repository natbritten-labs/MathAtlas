'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { latticePoints } from '@/lib/sphere-packing/ellipsoid';
import { HEXAGONAL_DENSITY } from '@/lib/sphere-packing/constants';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Empty Means Packing
// ---------------------------------------------------------------------------
// The one line the whole ellipsoid method rests on:
//
//   If a symmetric convex body E has no nonzero lattice point in its interior,
//   then the translates of E/2 centred at the lattice points do not overlap.
//
// Two translates E/2 + u and E/2 + w meet exactly when u − w lands in E, and
// for lattice centres that difference is itself a lattice point. So "interior
// empty" and "translates disjoint" are literally the same statement, and this
// demo lets you cross the line between them by dragging.
// ---------------------------------------------------------------------------

/** Width of the drawn region, in lattice units. */
const VIEW_SPAN = 7.4;
/** Pixels within which a pointer grabs an axis handle. */
const GRAB_PX = 26;
const MIN_SEMI = 0.3;
const MAX_SEMI = 2.7;
/** How far out the E/2 translates are drawn. */
const TILE_RANGE = 4;

/** Every nonzero integer point that could ever fall inside the body. */
const LATTICE = latticePoints(6);

interface Shape {
  /** Semi-axis along the direction θ. */
  a: number;
  /** Semi-axis perpendicular to it. */
  b: number;
  theta: number;
}

/** A circle with room to spare, so the first inflation has somewhere to go. */
const START: Shape = { a: 0.82, b: 0.82, theta: 0 };

/**
 * The best an empty symmetric ellipse can do against the integer lattice.
 *
 * It is the image of a unit disc under the map taking Z² to the hexagonal
 * lattice of minimum distance 1, so its interior is empty by construction, and
 * its half-scale translates achieve π/√12 exactly — the proven optimum for the
 * plane, and the ceiling the growth process on the next demo is reaching for.
 */
const BEST: Shape = {
  a: Math.SQRT2, // 1/√(1/2)
  b: Math.sqrt(2 / 3), // 1/√(3/2)
  theta: -Math.PI / 4,
};

/**
 * The quadratic form of E, normalised so that a point is inside exactly when
 * the value is below 1 and on the boundary when it equals 1.
 */
function formValue(shape: Shape, x: number, y: number): number {
  const cos = Math.cos(shape.theta);
  const sin = Math.sin(shape.theta);
  const u = x * cos + y * sin;
  const v = -x * sin + y * cos;
  return (u * u) / (shape.a * shape.a) + (v * v) / (shape.b * shape.b);
}

/** Nonzero lattice points strictly inside E — each one breaks the packing. */
function interiorPoints(shape: Shape): Array<[number, number]> {
  return LATTICE.filter(([x, y]) => formValue(shape, x, y) < 1 - 1e-9);
}

/**
 * The largest factor E can be scaled by while keeping its interior empty.
 * Scaling by s divides the form by s², so the limit is the square root of the
 * smallest value the form takes on a nonzero lattice point.
 */
function maxEmptyScale(shape: Shape): number {
  let smallest = Number.POSITIVE_INFINITY;
  for (const [x, y] of LATTICE) {
    const value = formValue(shape, x, y);
    if (value < smallest) smallest = value;
  }
  return Math.sqrt(smallest);
}

type Handle = 'a' | 'b' | null;

interface View {
  w: number;
  h: number;
  scale: number;
  ox: number;
  oy: number;
}

export function EmptyMeansPacking() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);

  const viewRef = useRef<View>({ w: 0, h: 0, scale: 60, ox: 0, oy: 0 });
  const dragRef = useRef<Handle>(null);
  const hoverRef = useRef<Handle>(null);

  const [shape, setShape] = useState<Shape>(START);
  /** What the canvas is easing toward; the state above is the truth. */
  const targetRef = useRef<Shape>(START);
  /** What the canvas is currently drawing. */
  const drawnRef = useRef<Shape>(START);
  const [showBody, setShowBody] = useState(true);
  const showBodyRef = useRef(showBody);

  useEffect(() => {
    showBodyRef.current = showBody;
  }, [showBody]);

  const commit = useCallback((next: Shape) => {
    targetRef.current = next;
    setShape(next);
  }, []);

  // ---- readouts -----------------------------------------------------------

  const inside = useMemo(() => interiorPoints(shape), [shape]);
  const packs = inside.length === 0;
  const headroom = useMemo(() => maxEmptyScale(shape), [shape]);
  /** Translates of E/2 at every lattice point, on a lattice of determinant 1. */
  const density = (Math.PI * shape.a * shape.b) / 4;

  // ---- pointer handling ---------------------------------------------------

  const toWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const v = viewRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - v.ox) / v.scale,
      y: -(clientY - rect.top - v.oy) / v.scale,
    };
  }, []);

  const handlePositions = useCallback((s: Shape) => {
    const cos = Math.cos(s.theta);
    const sin = Math.sin(s.theta);
    return {
      a: { x: s.a * cos, y: s.a * sin },
      b: { x: -s.b * sin, y: s.b * cos },
    };
  }, []);

  const pickHandle = useCallback(
    (p: { x: number; y: number }): Handle => {
      const s = targetRef.current;
      const px = viewRef.current.scale;
      const pos = handlePositions(s);
      const da = Math.hypot(p.x - pos.a.x, p.y - pos.a.y) * px;
      const db = Math.hypot(p.x - pos.b.x, p.y - pos.b.y) * px;
      if (da > GRAB_PX && db > GRAB_PX) return null;
      return da <= db ? 'a' : 'b';
    },
    [handlePositions],
  );

  const clampSemi = (value: number) =>
    Math.min(MAX_SEMI, Math.max(MIN_SEMI, value));

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const handle = pickHandle(toWorld(e.clientX, e.clientY));
      if (!handle) return;
      dragRef.current = handle;
      hoverRef.current = handle;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
    },
    [pickHandle, toWorld],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const p = toWorld(e.clientX, e.clientY);
      if (dragRef.current === null) {
        hoverRef.current = pickHandle(p);
        e.currentTarget.style.cursor = hoverRef.current ? 'grab' : 'default';
        return;
      }
      e.currentTarget.style.cursor = 'grabbing';

      const current = targetRef.current;
      if (dragRef.current === 'a') {
        // The first handle carries both the length of one axis and the whole
        // body's orientation.
        const length = Math.hypot(p.x, p.y);
        const theta = length < 1e-6 ? current.theta : Math.atan2(p.y, p.x);
        commit({ ...current, a: clampSemi(length), theta });
      } else {
        // The second handle only moves along the perpendicular direction.
        const cos = Math.cos(current.theta);
        const sin = Math.sin(current.theta);
        const projection = Math.abs(-p.x * sin + p.y * cos);
        commit({ ...current, b: clampSemi(projection) });
      }
    },
    [commit, pickHandle, toWorld],
  );

  const endDrag = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current === null) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    e.currentTarget.style.cursor = 'default';
  }, []);

  const onPointerLeave = useCallback(() => {
    if (dragRef.current === null) hoverRef.current = null;
  }, []);

  // ---- buttons ------------------------------------------------------------

  const scaleBy = (factor: number) => {
    const s = targetRef.current;
    commit({
      ...s,
      a: clampSemi(s.a * factor),
      b: clampSemi(s.b * factor),
    });
  };

  const inflateToLimit = () => scaleBy(maxEmptyScale(targetRef.current));
  const pushPastLimit = () => scaleBy(maxEmptyScale(targetRef.current) * 1.14);
  const showBest = () => commit({ ...BEST });
  const reset = () => commit({ ...START });

  // ---- rendering ----------------------------------------------------------

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapEl = wrapRef.current;
    if (!canvas || !wrapEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const w = Math.max(220, wrapEl.clientWidth);
      const h = Math.round(Math.min(Math.max(w * 0.72, 320), 470));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      viewRef.current = {
        w,
        h,
        scale: Math.min(w, h * 1.25) / VIEW_SPAN,
        ox: w / 2,
        oy: h / 2,
      };
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapEl);

    const drawEllipse = (
      cxWorld: number,
      cyWorld: number,
      semiA: number,
      semiB: number,
      theta: number,
      sx: (x: number) => number,
      sy: (y: number) => number,
      s: number,
    ) => {
      ctx.beginPath();
      ctx.ellipse(
        sx(cxWorld),
        sy(cyWorld),
        semiA * s,
        semiB * s,
        -theta,
        0,
        Math.PI * 2,
      );
    };

    const frame = () => {
      frameRef.current = requestAnimationFrame(frame);

      // Ease toward the committed shape so button presses read as motion.
      const target = targetRef.current;
      const drawn = drawnRef.current;
      const k = 0.3;
      drawnRef.current = {
        a: drawn.a + (target.a - drawn.a) * k,
        b: drawn.b + (target.b - drawn.b) * k,
        // Interpolate the angle the short way round.
        theta:
          drawn.theta +
          ((((target.theta - drawn.theta + Math.PI) % (Math.PI * 2)) +
            Math.PI * 2) %
            (Math.PI * 2) -
            Math.PI) *
            k,
      };
      const shown = drawnRef.current;

      const { w, h, scale: s, ox, oy } = viewRef.current;
      const sx = (x: number) => ox + x * s;
      const sy = (y: number) => oy - y * s;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a0a16';
      ctx.fillRect(0, 0, w, h);

      const offenders = interiorPoints(shown);
      const clean = offenders.length === 0;

      // Grid lines through the lattice.
      ctx.strokeStyle = 'rgba(148,163,184,0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = -TILE_RANGE; i <= TILE_RANGE; i++) {
        ctx.moveTo(sx(i), 0);
        ctx.lineTo(sx(i), h);
        ctx.moveTo(0, sy(i));
        ctx.lineTo(w, sy(i));
      }
      ctx.stroke();

      // ---- the translates of E/2 -------------------------------------------
      const fill = clean ? 'rgba(52,211,153,0.17)' : 'rgba(251,113,133,0.20)';
      const stroke = clean ? 'rgba(52,211,153,0.62)' : 'rgba(251,113,133,0.68)';
      for (let x = -TILE_RANGE; x <= TILE_RANGE; x++) {
        for (let y = -TILE_RANGE; y <= TILE_RANGE; y++) {
          drawEllipse(x, y, shown.a / 2, shown.b / 2, shown.theta, sx, sy, s);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // The offending pair: the translate at the origin and the one at the
      // lattice point that slipped inside E, drawn solid so the overlap shows.
      if (!clean) {
        const [vx, vy] = offenders[0];
        for (const [cx, cy] of [
          [0, 0],
          [vx, vy],
        ]) {
          drawEllipse(cx, cy, shown.a / 2, shown.b / 2, shown.theta, sx, sy, s);
          ctx.fillStyle = 'rgba(244,63,94,0.34)';
          ctx.fill();
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // The difference of the two centres — a point of the lattice, and now
        // a point of E, which is exactly why the two translates meet.
        ctx.beginPath();
        ctx.moveTo(sx(0), sy(0));
        ctx.lineTo(sx(vx), sy(vy));
        ctx.strokeStyle = 'rgba(253,164,175,0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // ---- the body E itself ------------------------------------------------
      if (showBodyRef.current) {
        drawEllipse(0, 0, shown.a, shown.b, shown.theta, sx, sy, s);
        ctx.fillStyle = clean
          ? 'rgba(139,92,246,0.10)'
          : 'rgba(139,92,246,0.14)';
        ctx.fill();
        ctx.setLineDash([7, 5]);
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // ---- lattice points ---------------------------------------------------
      for (let x = -TILE_RANGE; x <= TILE_RANGE; x++) {
        for (let y = -TILE_RANGE; y <= TILE_RANGE; y++) {
          const isOrigin = x === 0 && y === 0;
          const offends =
            !isOrigin && formValue(shown, x, y) < 1 - 1e-9;
          ctx.beginPath();
          ctx.arc(sx(x), sy(y), offends ? 5 : isOrigin ? 4 : 2.6, 0, Math.PI * 2);
          ctx.fillStyle = offends ? '#f43f5e' : isOrigin ? '#f5f3ff' : '#64748b';
          ctx.fill();
          if (offends) {
            ctx.beginPath();
            ctx.arc(sx(x), sy(y), 9, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(244,63,94,0.6)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
      }

      // ---- drag handles -----------------------------------------------------
      if (showBodyRef.current) {
        const cos = Math.cos(shown.theta);
        const sin = Math.sin(shown.theta);
        const handles: Array<{ id: Handle; x: number; y: number }> = [
          { id: 'a', x: shown.a * cos, y: shown.a * sin },
          { id: 'b', x: -shown.b * sin, y: shown.b * cos },
        ];
        for (const handle of handles) {
          const active =
            dragRef.current === handle.id || hoverRef.current === handle.id;
          ctx.beginPath();
          ctx.arc(sx(handle.x), sy(handle.y), active ? 8 : 6.5, 0, Math.PI * 2);
          ctx.fillStyle = active ? '#ede9fe' : '#c4b5fd';
          ctx.fill();
          ctx.strokeStyle = '#7c3aed';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // ---- caption on the canvas --------------------------------------------
      ctx.font =
        '600 12px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillStyle = clean ? '#6ee7b7' : '#fda4af';
      ctx.textAlign = 'left';
      ctx.fillText(
        clean
          ? 'interior empty → the E/2 translates are a packing'
          : 'a lattice point is inside E → the E/2 translates overlap',
        12,
        22,
      );
    };

    frame();
    return () => {
      cancelAnimationFrame(frameRef.current);
      observer.disconnect();
    };
  }, []);

  const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div ref={wrapRef} className="w-full bg-[#0a0a16]">
        <canvas
          ref={canvasRef}
          className="block touch-none select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={onPointerLeave}
        />
      </div>

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={inflateToLimit}>
            Inflate until it touches
          </ActionButton>
          <ActionButton primary tone="rose" onClick={pushPastLimit}>
            Push past the limit
          </ActionButton>
          <ActionButton primary tone="emerald" onClick={showBest}>
            The best ellipse there is
          </ActionButton>
          <ActionButton onClick={reset}>
            Back to the circle
          </ActionButton>
          <ToggleButton pressed={showBody} onPressedChange={() => setShowBody((v) => !v)}>
            {showBody ? 'Hide E' : 'Show E'}
          </ToggleButton>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
              packs
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
            }`}
          >
            {packs ? 'Interior empty — this is a packing' : `${inside.length} lattice point${inside.length === 1 ? '' : 's'} inside — translates overlap`}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {headroom >= 1
              ? `room to grow: ×${headroom.toFixed(3)}`
              : `too big by ×${(1 / headroom).toFixed(3)}`}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-base font-bold font-mono text-module">
              {shape.a.toFixed(2)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              first semi-axis
            </div>
          </div>
          <div>
            <div className="text-base font-bold font-mono text-module">
              {shape.b.toFixed(2)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              second semi-axis
            </div>
          </div>
          <div>
            <div className="text-base font-bold font-mono text-foreground/80">
              {(Math.PI * shape.a * shape.b).toFixed(3)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              area of E
            </div>
          </div>
          <div>
            <div
              className={`text-base font-bold font-mono ${
                packs
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {packs ? pct(density) : '—'}
            </div>
            <div className="text-[10px] text-muted-foreground">
              density of the packing
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Drag either violet handle to stretch and turn E. The green ovals are
          the translates of E/2, one at every lattice point — half the size of
          the dashed body, and disjoint for exactly as long as its interior stays
          empty. Push one lattice point inside and the pair of translates whose
          centres differ by that point turns red and visibly overlaps. Nothing
          about this is approximate: two translates meet precisely when their
          centres differ by a point of E. Inflating the circle to its limit
          reaches π/4 ≈ 78.54%, the density Rogers&rsquo; deterministic method
          starts from; the best empty ellipse of all manages π/√12 ≈{' '}
          {pct(HEXAGONAL_DENSITY)}, and it is not round. The whole argument from
          1947 onward is about which shape to grow, and how.
        </p>
      </div>
    </div>
  );
}
