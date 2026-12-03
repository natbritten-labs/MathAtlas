'use client';

/**
 * A board for figures: world coordinates with y up, fitted into a canvas
 * at equal scale, with points the reader drags.
 *
 *   const { ref, points, setPoints, bind } = useBoard({
 *     view: { xMin: -5, xMax: 5, yMin: -4, yMax: 4 },
 *     initial: { A: vec(-2, -1), B: vec(3, -1), C: vec(0, 2) },
 *     constrain: (id, p, all) => p,            // optional: keep a point on a circle, a grid, …
 *     draw: (b, pts) => { b.segment(pts.A, pts.B); b.handle(pts.A, 'A'); },
 *     deps: [someState],
 *   });
 *   <canvas ref={ref} {...bind} className="h-[360px] w-full touch-none" />
 *
 * Handles are hit within about 14 px with a mouse and 26 px with a finger.
 * With the canvas focused, the arrow keys move the most recently dragged
 * handle (Shift for bigger steps), so every figure can be used without a pointer.
 */
import { useCallback, useRef, useState } from 'react';
import type React from 'react';
import { type Vec, dist } from '@/lib/geometry/core';
import { INK, arrow as screenArrow, label, useCanvas } from './canvas';

export interface View {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

interface StrokeStyle {
  colour?: string;
  width?: number;
  dash?: number[];
}

export interface Board {
  ctx: CanvasRenderingContext2D;
  /** Canvas size in CSS pixels. */
  width: number;
  height: number;
  /** Pixels per world unit. */
  scale: number;
  /** The world rectangle actually visible (at least the requested view). */
  visible: View;
  toScreen(p: Vec): [number, number];
  toWorld(x: number, y: number): Vec;
  /** Faint grid lines every `step` world units. */
  grid(step: number, colour?: string): void;
  /** The x and y axes through the origin, with optional tick marks every `step`. */
  axes(step?: number, colour?: string): void;
  segment(a: Vec, b: Vec, style?: StrokeStyle): void;
  /** The whole line through a and b, clipped to the canvas. */
  line(a: Vec, b: Vec, style?: StrokeStyle): void;
  /** The ray from a through b, clipped to the canvas. */
  ray(a: Vec, b: Vec, style?: StrokeStyle): void;
  circle(c: Vec, r: number, style?: StrokeStyle & { fill?: string }): void;
  /** Arc of a circle from angle a0 anticlockwise to a1 (world angles, radians). */
  arc(c: Vec, r: number, a0: number, a1: number, style?: StrokeStyle): void;
  polygon(points: readonly Vec[], style?: StrokeStyle & { fill?: string; closed?: boolean }): void;
  /** A polyline through world points (a graph or a path). */
  path(points: readonly Vec[], style?: StrokeStyle): void;
  /** A small filled dot. */
  point(p: Vec, colour?: string, radiusPx?: number): void;
  /** A draggable point: a filled disc with a white ring, and a name beside it. */
  handle(p: Vec, name?: string, colour?: string): void;
  /**
   * Mark the angle a–vertex–b (the smaller one) with an arc, or a small square
   * when it is a right angle to within half a degree. `text` goes just outside the arc.
   */
  angle(vertex: Vec, a: Vec, b: Vec, options?: { colour?: string; radiusPx?: number; text?: string; fill?: boolean; right?: boolean }): void;
  /** `count` short marks across the middle of segment ab, the sign for equal lengths. */
  ticks(a: Vec, b: Vec, count?: number, colour?: string): void;
  /** An arrow from a to b in world coordinates. */
  arrow(a: Vec, b: Vec, colour?: string, width?: number): void;
  /** Text at a world point, offset by (dx, dy) screen pixels, kept inside the canvas. */
  text(p: Vec, text: string, options?: { colour?: string; align?: CanvasTextAlign; dx?: number; dy?: number; font?: string }): void;
}

/** Fit `view` into a width × height canvas at equal scale, centred. */
export function fitView(view: View, width: number, height: number): { scale: number; visible: View; toScreen: (p: Vec) => [number, number]; toWorld: (x: number, y: number) => Vec } {
  const spanX = Math.max(1e-9, view.xMax - view.xMin);
  const spanY = Math.max(1e-9, view.yMax - view.yMin);
  const scale = Math.max(1e-9, Math.min(width / spanX, height / spanY));
  const cx = (view.xMin + view.xMax) / 2;
  const cy = (view.yMin + view.yMax) / 2;
  const halfW = width / scale / 2;
  const halfH = height / scale / 2;
  return {
    scale,
    visible: { xMin: cx - halfW, xMax: cx + halfW, yMin: cy - halfH, yMax: cy + halfH },
    toScreen: (p) => [width / 2 + (p.x - cx) * scale, height / 2 - (p.y - cy) * scale],
    toWorld: (x, y) => ({ x: cx + (x - width / 2) / scale, y: cy - (y - height / 2) / scale }),
  };
}

/**
 * Parameters t (point = a + t(b − a)) where the line through a and b enters
 * and leaves the rectangle, or null if it misses it.
 */
function clipLine(a: Vec, b: Vec, r: View): [number, number] | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let lo = -Infinity;
  let hi = Infinity;
  for (const [p, q] of [
    [-dx, a.x - r.xMin],
    [dx, r.xMax - a.x],
    [-dy, a.y - r.yMin],
    [dy, r.yMax - a.y],
  ]) {
    if (Math.abs(p) < 1e-15) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) lo = Math.max(lo, t);
    else hi = Math.min(hi, t);
  }
  return lo <= hi ? [lo, hi] : null;
}

export function makeBoard(ctx: CanvasRenderingContext2D, width: number, height: number, view: View): Board {
  const { scale, visible, toScreen, toWorld } = fitView(view, width, height);
  const stroke = (style: StrokeStyle | undefined, fallback: string) => {
    ctx.strokeStyle = style?.colour ?? fallback;
    ctx.lineWidth = style?.width ?? 2;
    ctx.setLineDash(style?.dash ?? []);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
  };
  const margin = 40 / scale;
  const padded: View = { xMin: visible.xMin - margin, xMax: visible.xMax + margin, yMin: visible.yMin - margin, yMax: visible.yMax + margin };
  const ok = (p: Vec) => Number.isFinite(p.x) && Number.isFinite(p.y);

  const board: Board = {
    ctx,
    width,
    height,
    scale,
    visible,
    toScreen,
    toWorld,
    grid(step, colour = INK.grid) {
      if (!(step > 0) || (visible.xMax - visible.xMin) / step > 400) return;
      ctx.save();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = Math.ceil(visible.xMin / step) * step; x <= visible.xMax; x += step) {
        const [sx] = toScreen({ x, y: 0 });
        ctx.moveTo(Math.round(sx) + 0.5, 0);
        ctx.lineTo(Math.round(sx) + 0.5, height);
      }
      for (let y = Math.ceil(visible.yMin / step) * step; y <= visible.yMax; y += step) {
        const [, sy] = toScreen({ x: 0, y });
        ctx.moveTo(0, Math.round(sy) + 0.5);
        ctx.lineTo(width, Math.round(sy) + 0.5);
      }
      ctx.stroke();
      ctx.restore();
    },
    axes(step, colour = INK.axis) {
      ctx.save();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const [ox, oy] = toScreen({ x: 0, y: 0 });
      ctx.moveTo(0, oy);
      ctx.lineTo(width, oy);
      ctx.moveTo(ox, 0);
      ctx.lineTo(ox, height);
      if (step && step > 0 && (visible.xMax - visible.xMin) / step < 200) {
        for (let x = Math.ceil(visible.xMin / step) * step; x <= visible.xMax; x += step) {
          const [sx] = toScreen({ x, y: 0 });
          ctx.moveTo(sx, oy - 3);
          ctx.lineTo(sx, oy + 3);
        }
        for (let y = Math.ceil(visible.yMin / step) * step; y <= visible.yMax; y += step) {
          const [, sy] = toScreen({ x: 0, y });
          ctx.moveTo(ox - 3, sy);
          ctx.lineTo(ox + 3, sy);
        }
      }
      ctx.stroke();
      ctx.restore();
    },
    segment(a, b, style) {
      if (!ok(a) || !ok(b)) return;
      ctx.save();
      stroke(style, INK.measured);
      ctx.beginPath();
      ctx.moveTo(...toScreen(a));
      ctx.lineTo(...toScreen(b));
      ctx.stroke();
      ctx.restore();
    },
    line(a, b, style) {
      if (!ok(a) || !ok(b) || dist(a, b) < 1e-12) return;
      const t = clipLine(a, b, padded);
      if (!t) return;
      const p = { x: a.x + (b.x - a.x) * t[0], y: a.y + (b.y - a.y) * t[0] };
      const q = { x: a.x + (b.x - a.x) * t[1], y: a.y + (b.y - a.y) * t[1] };
      board.segment(p, q, { colour: INK.construct, width: 1.25, ...style });
    },
    ray(a, b, style) {
      if (!ok(a) || !ok(b) || dist(a, b) < 1e-12) return;
      const t = clipLine(a, b, padded);
      if (!t || t[1] < 0) return;
      const from = Math.max(0, t[0]);
      const p = { x: a.x + (b.x - a.x) * from, y: a.y + (b.y - a.y) * from };
      const q = { x: a.x + (b.x - a.x) * t[1], y: a.y + (b.y - a.y) * t[1] };
      board.segment(p, q, { colour: INK.construct, width: 1.25, ...style });
    },
    circle(c, r, style) {
      if (!ok(c) || !(r > 0) || !Number.isFinite(r)) return;
      ctx.save();
      ctx.beginPath();
      const [x, y] = toScreen(c);
      ctx.arc(x, y, r * scale, 0, 2 * Math.PI);
      if (style?.fill) {
        ctx.fillStyle = style.fill;
        ctx.fill();
      }
      if (style?.colour !== 'none') {
        stroke(style, INK.construct);
        if (!style?.width) ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      ctx.restore();
    },
    arc(c, r, a0, a1, style) {
      if (!ok(c) || !(r > 0) || !Number.isFinite(a0) || !Number.isFinite(a1)) return;
      ctx.save();
      stroke(style, INK.angle);
      ctx.beginPath();
      const [x, y] = toScreen(c);
      // World angles run anticlockwise with y up; on screen y is down, so the angles flip sign.
      ctx.arc(x, y, r * scale, -a0, -a1, true);
      ctx.stroke();
      ctx.restore();
    },
    polygon(points, style) {
      const pts = points.filter(ok);
      if (pts.length < 2) return;
      ctx.save();
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(...toScreen(p)) : ctx.lineTo(...toScreen(p))));
      if (style?.closed !== false) ctx.closePath();
      if (style?.fill) {
        ctx.fillStyle = style.fill;
        ctx.fill();
      }
      if (style?.colour !== 'none') {
        stroke(style, INK.measured);
        ctx.stroke();
      }
      ctx.restore();
    },
    path(points, style) {
      ctx.save();
      stroke(style, INK.measured);
      ctx.beginPath();
      let pen = false;
      for (const p of points) {
        if (!ok(p)) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(...toScreen(p));
        else ctx.moveTo(...toScreen(p));
        pen = true;
      }
      ctx.stroke();
      ctx.restore();
    },
    point(p, colour = INK.measured, radiusPx = 3.5) {
      if (!ok(p)) return;
      ctx.save();
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(...toScreen(p), radiusPx, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    },
    handle(p, name, colour = INK.handle) {
      if (!ok(p)) return;
      const [x, y] = toScreen(p);
      ctx.save();
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      if (name) label(ctx, name, x + 10, y - 12, INK.text);
    },
    angle(vertex, a, b, options = {}) {
      if (!ok(vertex) || !ok(a) || !ok(b) || dist(vertex, a) < 1e-12 || dist(vertex, b) < 1e-12) return;
      const colour = options.colour ?? INK.angle;
      const radius = options.radiusPx ?? 22;
      const t0 = Math.atan2(a.y - vertex.y, a.x - vertex.x);
      let sweep = Math.atan2(b.y - vertex.y, b.x - vertex.x) - t0;
      while (sweep <= -Math.PI) sweep += 2 * Math.PI;
      while (sweep > Math.PI) sweep -= 2 * Math.PI;
      const [x, y] = toScreen(vertex);
      ctx.save();
      ctx.strokeStyle = colour;
      ctx.fillStyle = colour.startsWith('#') ? `${colour}40` : colour;
      ctx.lineWidth = 1.5;
      const isRight = options.right !== false && Math.abs(Math.abs(sweep) - Math.PI / 2) < Math.PI / 360;
      if (isRight) {
        const s = radius * 0.6;
        const u = { x: Math.cos(t0), y: -Math.sin(t0) };
        const w = { x: Math.cos(t0 + sweep), y: -Math.sin(t0 + sweep) };
        ctx.beginPath();
        ctx.moveTo(x + u.x * s, y + u.y * s);
        ctx.lineTo(x + (u.x + w.x) * s, y + (u.y + w.y) * s);
        ctx.lineTo(x + w.x * s, y + w.y * s);
        if (options.fill) {
          ctx.lineTo(x, y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        if (options.fill) ctx.moveTo(x, y);
        ctx.arc(x, y, radius, -t0, -(t0 + sweep), sweep > 0);
        if (options.fill) {
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x, y, radius, -t0, -(t0 + sweep), sweep > 0);
        }
        ctx.stroke();
      }
      ctx.restore();
      if (options.text) {
        const mid = t0 + sweep / 2;
        const r = radius + 13;
        label(ctx, options.text, x + r * Math.cos(mid), y - r * Math.sin(mid), colour, 'center');
      }
    },
    ticks(a, b, count = 1, colour = INK.text) {
      if (!ok(a) || !ok(b) || dist(a, b) < 1e-12) return;
      const [ax, ay] = toScreen(a);
      const [bx, by] = toScreen(b);
      const len = Math.hypot(bx - ax, by - ay);
      const ux = (bx - ax) / len;
      const uy = (by - ay) / len;
      ctx.save();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = 0; k < count; k++) {
        const off = (k - (count - 1) / 2) * 4;
        const cx = (ax + bx) / 2 + ux * off;
        const cy = (ay + by) / 2 + uy * off;
        ctx.moveTo(cx - uy * 5, cy + ux * 5);
        ctx.lineTo(cx + uy * 5, cy - ux * 5);
      }
      ctx.stroke();
      ctx.restore();
    },
    arrow(a, b, colour = INK.measured, width = 2) {
      if (!ok(a) || !ok(b)) return;
      const [ax, ay] = toScreen(a);
      const [bx, by] = toScreen(b);
      screenArrow(ctx, ax, ay, bx - ax, by - ay, colour, width);
    },
    text(p, text, options = {}) {
      if (!ok(p)) return;
      const [x, y] = toScreen(p);
      label(ctx, text, x + (options.dx ?? 0), y + (options.dy ?? 0), options.colour ?? INK.text, options.align ?? 'left', options.font);
    },
  };
  return board;
}

export interface BoardOptions<K extends string> {
  view: View;
  initial: Record<K, Vec>;
  /** Called with a proposed position for a dragged point; return where it may go. */
  constrain?: (id: K, p: Vec, all: Record<K, Vec>) => Vec;
  /** Which points can be dragged (all by default). */
  draggable?: (id: K) => boolean;
  draw: (b: Board, points: Record<K, Vec>) => void;
  deps?: unknown[];
  /** A press that is not on a handle, in world coordinates. */
  onTap?: (p: Vec) => void;
  /** Called once when a drag ends. */
  onDragEnd?: (id: K, points: Record<K, Vec>) => void;
}

export function useBoard<K extends string>(options: BoardOptions<K>) {
  const [points, setPointsState] = useState<Record<K, Vec>>(options.initial);
  const [active, setActive] = useState<K | null>(null);
  const pointsRef = useRef(points);
  pointsRef.current = points;
  const opts = useRef(options);
  opts.current = options;
  const boardRef = useRef<Pick<Board, 'toWorld' | 'toScreen' | 'scale'> | null>(null);
  const dragging = useRef<{ id: K; pointer: number; offset: Vec } | null>(null);
  const lastMoved = useRef<K | null>(null);

  const setPoints = useCallback((next: Record<K, Vec> | ((old: Record<K, Vec>) => Record<K, Vec>)) => {
    setPointsState((old) => {
      const value = typeof next === 'function' ? (next as (o: Record<K, Vec>) => Record<K, Vec>)(old) : next;
      pointsRef.current = value;
      return value;
    });
  }, []);

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, opts.current.view);
      boardRef.current = b;
      opts.current.draw(b, pointsRef.current);
    },
    [points, active, ...(options.deps ?? [])],
  );

  const ids = () => (Object.keys(pointsRef.current) as K[]).filter((id) => opts.current.draggable?.(id) ?? true);

  /** The handle the arrow keys move, if it still exists (a demo may have removed it). */
  const keyTarget = (): K | undefined => {
    const list = ids();
    const last = lastMoved.current;
    return last !== null && list.includes(last) ? last : list[0];
  };

  const hit = (x: number, y: number, touch: boolean): K | null => {
    const b = boardRef.current;
    if (!b) return null;
    let best: K | null = null;
    let bestD = touch ? 26 : 14;
    for (const id of ids()) {
      const [sx, sy] = b.toScreen(pointsRef.current[id]);
      const d = Math.hypot(sx - x, sy - y);
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  };

  /** Move a point through its constraint (which some demos use to update their own state); returns where it went. */
  const move = (id: K, target: Vec): Vec | null => {
    const all = pointsRef.current;
    const p = opts.current.constrain ? opts.current.constrain(id, target, all) : target;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
    setPoints({ ...all, [id]: p });
    return p;
  };

  const local = (e: React.PointerEvent<HTMLCanvasElement> | React.KeyboardEvent<HTMLCanvasElement>, clientX: number, clientY: number) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [clientX - r.left, clientY - r.top] as const;
  };

  const bind = {
    tabIndex: 0,
    onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
      const [x, y] = local(e, e.clientX, e.clientY);
      const id = hit(x, y, e.pointerType !== 'mouse');
      const b = boardRef.current;
      if (!b) return;
      if (id === null) {
        opts.current.onTap?.(b.toWorld(x, y));
        return;
      }
      const w = b.toWorld(x, y);
      const p = pointsRef.current[id];
      dragging.current = { id, pointer: e.pointerId, offset: { x: p.x - w.x, y: p.y - w.y } };
      lastMoved.current = id;
      setActive(id);
      e.currentTarget.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    },
    onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
      const [x, y] = local(e, e.clientX, e.clientY);
      const d = dragging.current;
      const b = boardRef.current;
      if (!d || d.pointer !== e.pointerId || !b) {
        if (e.pointerType === 'mouse') e.currentTarget.style.cursor = hit(x, y, false) !== null ? 'grab' : '';
        return;
      }
      e.currentTarget.style.cursor = 'grabbing';
      const w = b.toWorld(x, y);
      move(d.id, { x: w.x + d.offset.x, y: w.y + d.offset.y });
    },
    onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
      const d = dragging.current;
      if (!d || d.pointer !== e.pointerId) return;
      dragging.current = null;
      setActive(null);
      e.currentTarget.style.cursor = '';
      opts.current.onDragEnd?.(d.id, pointsRef.current);
    },
    onPointerCancel(e: React.PointerEvent<HTMLCanvasElement>) {
      if (dragging.current?.pointer === e.pointerId) {
        dragging.current = null;
        setActive(null);
      }
    },
    onKeyDown(e: React.KeyboardEvent<HTMLCanvasElement>) {
      const keys: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      const step = keys[e.key];
      const b = boardRef.current;
      if (!step || !b) {
        if (e.key === 'Tab' || !b) return;
        // Space or Enter picks the next handle for the arrow keys.
        if (e.key === ' ' || e.key === 'Enter') {
          const list = ids();
          if (list.length === 0) return;
          const i = lastMoved.current !== null ? list.indexOf(lastMoved.current) : -1;
          lastMoved.current = list[(i + 1) % list.length];
          setActive(lastMoved.current);
          e.preventDefault();
        }
        return;
      }
      const id = keyTarget();
      if (id === undefined) return;
      lastMoved.current = id;
      e.preventDefault();
      const p = pointsRef.current[id];
      // A constraint can pull a small step straight back (snapping to whole numbers, say), so grow the
      // step until the point actually moves. Each try is an ordinary move.
      for (let px = e.shiftKey ? 20 : 4; px <= 512; px *= 2) {
        const next = move(id, { x: p.x + (step[0] * px) / b.scale, y: p.y + (step[1] * px) / b.scale });
        if (!next || Math.hypot(next.x - p.x, next.y - p.y) * b.scale > 0.5) return;
      }
    },
    onBlur() {
      if (!dragging.current) setActive(null);
    },
  };

  return { ref, points, setPoints, active, bind };
}
