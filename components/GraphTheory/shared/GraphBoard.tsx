'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import type { Edge, Graph, Pt } from '@/lib/graph-theory/graph';
import { BOLD, INK, clamp, cssPoint, label as text, useCanvas } from './kit';

export interface NodeLook {
  fill?: string;
  ring?: string;
  r?: number;
  /** Inside the vertex. */
  label?: string;
  ink?: string;
  /** Beside it. */
  note?: string;
  glow?: string;
  alpha?: number;
}
export interface EdgeLook {
  colour?: string;
  width?: number;
  dash?: number[];
  label?: string;
  labelInk?: string;
  /** Length of a gap in the middle, 0 to 1, for an edge that has been cut. */
  cut?: number;
}

export interface Pen {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  x: (u: number) => number;
  y: (v: number) => number;
  /** Pixels per unit downwards. */
  unit: number;
}

export interface BoardProps {
  graph: { n: number; edges: readonly Edge[] } | Graph;
  at: readonly Pt[];
  node?: (v: number) => NodeLook;
  edge?: (k: number) => EdgeLook;
  under?: (pen: Pen) => void;
  over?: (pen: Pen) => void;
  /** Edges run from the first end to the second. */
  directed?: boolean;
  onMove?: (v: number, p: Pt) => void;
  onDrop?: (v: number) => void;
  onVertex?: (v: number) => void;
  onEdge?: (k: number) => void;
  onGround?: (p: Pt) => void;
  /** When given, dragging from one vertex to another draws an edge instead of moving it. */
  onLink?: (a: number, b: number) => void;
  /** Keep the shape of the drawing; otherwise it is stretched a little to fill a wide frame. */
  square?: boolean;
  className?: string;
  label: string;
}

const REACH = 20;

/** The two scales of a drawing on [−1, 1]² in a frame. */
export function frame(width: number, height: number, square = false) {
  const margin = 24;
  const h = Math.max(10, height / 2 - margin);
  const w = Math.max(10, width / 2 - margin);
  const unit = Math.min(h, square ? w : Infinity);
  const across = square ? unit : clamp(w, 0, 1.75 * h);
  return { x: (u: number) => width / 2 + u * across, y: (v: number) => height / 2 + v * unit, unit, across, margin };
}

const nearSegment = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
  const [dx, dy] = [bx - ax, by - ay];
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};

/**
 * A graph to look at and work on, on a canvas. Vertices are dragged, tapped or joined; the keyboard does the
 * same: arrows go from vertex to vertex, Shift with arrows moves one, Enter taps it, E goes round its edges
 * and Delete taps the edge, N taps empty ground beside it.
 */
export function GraphBoard({ graph, at, node, edge, under, over, directed = false, onMove, onDrop, onVertex, onEdge, onGround, onLink, square = false, className, label }: BoardProps) {
  const [cursor, setCursor] = useState(0);
  const [side, setSide] = useState(-1);
  const [keys, setKeys] = useState(false);
  const [picked, setPicked] = useState(-1);
  const [thread, setThread] = useState<{ from: number; x: number; y: number } | null>(null);
  const v0 = Math.min(cursor, graph.n - 1);
  useEffect(() => setPicked(-1), [graph.n]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const f = frame(width, height, square);
      const pen: Pen = { ctx, width, height, x: f.x, y: f.y, unit: f.unit };
      under?.(pen);
      ctx.lineCap = 'round';
      const looks = Array.from({ length: Math.min(graph.n, at.length) }, (_, v) => ({ r: 11, fill: INK.node, ...node?.(v) }));
      graph.edges.forEach(([a, b], k) => {
        if (!at[a] || !at[b]) return;
        const given = edge?.(k) ?? {};
        const look = { ...given, colour: given.colour ?? INK.edge, width: given.width ?? 2 };
        const [ax, ay, bx, by] = [f.x(at[a][0]), f.y(at[a][1]), f.x(at[b][0]), f.y(at[b][1])];
        const long = Math.hypot(bx - ax, by - ay) || 1;
        const [ux, uy] = [(bx - ax) / long, (by - ay) / long];
        const [sa, sb] = [looks[a].r, looks[b].r + (directed ? 3 : 0)];
        ctx.strokeStyle = look.colour;
        ctx.lineWidth = look.width;
        ctx.setLineDash(look.dash ?? []);
        ctx.beginPath();
        const gapped = clamp(look.cut ?? 0, 0, 1) / 2;
        const ends = [ax + ux * Math.min(sa, long / 2), ay + uy * Math.min(sa, long / 2), bx - ux * Math.min(sb, long / 2), by - uy * Math.min(sb, long / 2)];
        if (gapped) {
          const t = 0.5 - gapped;
          ctx.moveTo(ends[0], ends[1]);
          ctx.lineTo(ends[0] + t * (ends[2] - ends[0]), ends[1] + t * (ends[3] - ends[1]));
          ctx.moveTo(ends[2] - t * (ends[2] - ends[0]), ends[3] - t * (ends[3] - ends[1]));
          ctx.lineTo(ends[2], ends[3]);
        } else {
          ctx.moveTo(ends[0], ends[1]);
          ctx.lineTo(ends[2], ends[3]);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        if (directed && long > sa + sb + 8) {
          const s = 5 + look.width;
          ctx.fillStyle = look.colour;
          ctx.beginPath();
          ctx.moveTo(ends[2] + 2 * ux, ends[3] + 2 * uy);
          ctx.lineTo(ends[2] - s * ux - 0.55 * s * uy, ends[3] - s * uy + 0.55 * s * ux);
          ctx.lineTo(ends[2] - s * ux + 0.55 * s * uy, ends[3] - s * uy - 0.55 * s * ux);
          ctx.fill();
        }
        if (keys && k === side) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(ax - 6 * uy, ay + 6 * ux);
          ctx.lineTo(bx - 6 * uy, by + 6 * ux);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });
      if (thread && at[thread.from]) {
        ctx.strokeStyle = INK.pick;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(f.x(at[thread.from][0]), f.y(at[thread.from][1]));
        ctx.lineTo(thread.x, thread.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      looks.forEach((look, v) => {
        const [x, y] = [f.x(at[v][0]), f.y(at[v][1])];
        ctx.globalAlpha = look.alpha ?? 1;
        if (look.glow) {
          const g = ctx.createRadialGradient(x, y, look.r * 0.6, x, y, look.r * 2.6);
          g.addColorStop(0, look.glow);
          g.addColorStop(1, 'rgba(10, 10, 26, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, look.r * 2.6, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.fillStyle = look.fill;
        ctx.strokeStyle = picked === v ? INK.pick : (look.ring ?? INK.background);
        ctx.lineWidth = picked === v || look.ring ? 3 : 2;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1, look.r), 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        if (look.label) {
          ctx.font = look.r < 9 ? '600 10px ui-sans-serif, system-ui, sans-serif' : BOLD;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = look.ink ?? '#0a0a1a';
          ctx.fillText(look.label, x, y + 0.5);
        }
        ctx.globalAlpha = 1;
        if (look.note) {
          const right = x < width - 70;
          text(ctx, look.note, x + (right ? look.r + 6 : -look.r - 6), y, INK.text, right ? 'left' : 'right');
        }
        if (keys && v === v0) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, look.r + 5, 0, 2 * Math.PI);
          ctx.stroke();
        }
      });
      graph.edges.forEach(([a, b], k) => {
        const look = edge?.(k);
        if (look?.label && at[a] && at[b]) text(ctx, look.label, (f.x(at[a][0]) + f.x(at[b][0])) / 2, (f.y(at[a][1]) + f.y(at[b][1])) / 2, look.labelInk ?? INK.text, 'center', BOLD);
      });
      over?.(pen);
    },
    [graph, at, node, edge, under, over, directed, square, cursor, side, keys, picked, thread],
  );

  const scales = (el: HTMLCanvasElement) => frame(el.clientWidth || 1, el.clientHeight || 1, square);
  const inside = (el: HTMLCanvasElement, px: number, py: number): Pt => {
    const f = scales(el);
    const [mx, my] = [(el.clientWidth / 2 - 14) / f.across, (el.clientHeight / 2 - 14) / f.unit];
    return [clamp((px - el.clientWidth / 2) / f.across, -mx, mx), clamp((py - el.clientHeight / 2) / f.unit, -my, my)];
  };
  const vertexAt = (el: HTMLCanvasElement, px: number, py: number) => {
    const f = scales(el);
    let [best, near] = [-1, Infinity];
    for (let v = 0; v < Math.min(graph.n, at.length); v++) {
      const d = Math.hypot(f.x(at[v][0]) - px, f.y(at[v][1]) - py);
      if (d < Math.max(REACH, (node?.(v).r ?? 11) + 6) && d < near) [best, near] = [v, d];
    }
    return best;
  };
  const edgeAt = (el: HTMLCanvasElement, px: number, py: number) => {
    const f = scales(el);
    let [best, near] = [-1, 12];
    graph.edges.forEach(([a, b], k) => {
      const d = nearSegment(px, py, f.x(at[a][0]), f.y(at[a][1]), f.x(at[b][0]), f.y(at[b][1]));
      if (d < near) [best, near] = [k, d];
    });
    return best;
  };
  const drag = useSinglePointerDrag<{ v: number; x: number; y: number; moved: boolean; home?: Pt }>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      setKeys(false);
      const v = vertexAt(e.currentTarget, x, y);
      return { v, x, y, moved: false, home: at[v] };
    },
    onMove: (e, s) => {
      const [x, y] = cssPoint(e);
      if (!s.moved && Math.hypot(x - s.x, y - s.y) < 5) return;
      s.moved = true;
      s.x = x;
      s.y = y;
      if (s.v < 0) return;
      if (onLink) setThread({ from: s.v, x, y });
      else onMove?.(s.v, inside(e.currentTarget, x, y));
    },
    onEnd: (s) => {
      setThread(null);
      const el = ref.current;
      if (!el) return;
      if (s.moved) {
        if (s.v < 0) return;
        if (onLink) {
          const w = vertexAt(el, s.x, s.y);
          if (w >= 0 && w !== s.v) onLink(s.v, w);
        } else onDrop?.(s.v);
        return;
      }
      if (s.v >= 0) return tap(s.v);
      const k = onEdge ? edgeAt(el, s.x, s.y) : -1;
      if (k >= 0) onEdge!(k);
      else onGround?.(inside(el, s.x, s.y));
    },
    onCancel: (s) => {
      setThread(null);
      // A second finger began a pinch: the vertex goes back to where it was.
      if (s.moved && s.home && !onLink) onMove?.(s.v, s.home);
    },
  });
  const tap = (v: number) => {
    setCursor(v);
    if (onLink) {
      if (picked < 0) return setPicked(v);
      setPicked(-1);
      if (picked !== v) return onLink(picked, v);
    }
    onVertex?.(v);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const p = at[v0];
    let used = true;
    if (dir && p) {
      if (e.shiftKey && onMove) onMove(v0, [clamp(p[0] + 0.05 * dir[0], -1.1, 1.1), clamp(p[1] + 0.05 * dir[1], -1, 1)]);
      else {
        let [best, near] = [-1, Infinity];
        at.forEach((q, v) => {
          const along = (q[0] - p[0]) * dir[0] + (q[1] - p[1]) * dir[1];
          const off = Math.abs((q[0] - p[0]) * dir[1]) + Math.abs((q[1] - p[1]) * dir[0]);
          if (v !== v0 && along > 1e-6 && along + 2.5 * off < near) [best, near] = [v, along + 2.5 * off];
        });
        if (best >= 0) setCursor(best);
        setSide(-1);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (v0 >= 0) tap(v0);
    } else if (e.key === 'e' || e.key === 'E') {
      const own = graph.edges.flatMap((pair, k) => (pair.includes(v0) ? [k] : []));
      setSide(own.length ? own[(own.indexOf(side) + 1) % own.length] : -1);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && side >= 0 && side < graph.edges.length && onEdge) {
      onEdge(side);
      setSide(-1);
    } else if ((e.key === 'n' || e.key === 'N') && onGround) {
      const q = p ?? [0, 0];
      onGround([clamp(q[0] + (q[0] > 0.6 ? -0.3 : 0.3), -1, 1), clamp(q[1] + (q[1] > 0.7 ? -0.15 : 0.15), -1, 1)]);
      setCursor(graph.n);
    } else used = false;
    if (used) {
      e.preventDefault();
      setKeys(true);
    }
  };

  const active = onMove || onVertex || onEdge || onGround || onLink;
  const said = keys && at[v0] ? `Vertex ${node?.(v0).label ?? v0 + 1}${node?.(v0).note ? `, ${node(v0).note}` : ''}${side >= 0 && graph.edges[side] ? `, edge to ${node?.(graph.edges[side].find((w) => w !== v0)!).label ?? graph.edges[side].find((w) => w !== v0)! + 1}` : ''}${picked >= 0 ? ', first end chosen' : ''}` : '';
  return (
    <>
    <canvas
      ref={ref}
      {...(active ? { ...drag, tabIndex: 0, 'data-keyboard-scope': true, onKeyDown, onFocus: (e: React.FocusEvent<HTMLCanvasElement>) => setKeys(e.currentTarget.matches?.(':focus-visible') ?? false), onBlur: () => setKeys(false) } : {})}
      role={active ? 'application' : 'img'}
      aria-label={active ? `${label} Arrow keys go from vertex to vertex${onMove ? ', Shift with an arrow moves one' : ''}${onVertex || onLink ? ', Enter chooses one' : ''}${onEdge ? ', E picks an edge and Delete uses it' : ''}${onGround ? ', N adds a vertex' : ''}.` : label}
      onPointerMoveCapture={(e) => {
        if (e.pointerType !== 'mouse' || e.buttons) return;
        const [x, y] = cssPoint(e);
        const el = e.currentTarget;
        const over = vertexAt(el, x, y) >= 0;
        el.style.cursor = over ? (onMove && !onLink ? 'grab' : onVertex || onLink ? 'pointer' : 'default') : onEdge && edgeAt(el, x, y) >= 0 ? 'pointer' : onGround ? 'crosshair' : 'default';
      }}
      className={cn('block h-[340px] w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[440px]', className)}
      style={{ background: INK.background, touchAction: active ? 'pinch-zoom' : undefined }}
    />
    {active && <span className="sr-only" aria-live="polite">{said}</span>}
    </>
  );
}
