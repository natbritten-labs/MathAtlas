'use client';

import React, { useRef } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import { INK } from './palette';
import { useHoldTouch } from '@/hooks/useTouchDrag';

/**
 * A state diagram drawn in real pixels at its container's width, so labels stay at 12–13px on a
 * phone. States sit at positions in the unit square (see layoutStates); edges between the same
 * pair of states are merged into one arrow with their labels joined. Used for finite automata,
 * pushdown automata and Turing machines alike.
 *
 * For editing, pass `onTapState`, `onTapEmpty` and `onMoveState`: a tap (press and release
 * without moving) calls one of the first two, and dragging a state moves it. On a touch screen a
 * vertical swipe that starts off the states still scrolls the page; only the states themselves
 * take every one-finger drag. Every editor that
 * uses this must also offer a keyboard route (a transition table or buttons).
 */

export interface DiagramState {
  label: string;
  /** Position in [0, 1] × [0, 1]. */
  x: number;
  y: number;
  accepting?: boolean;
  /** Fill/stroke colour overriding the default (e.g. a class colour after minimisation). */
  colour?: string;
}

export interface DiagramEdge {
  from: number;
  to: number;
  label: string;
}

const FONT = { state: 13, edge: 12, min: 10 } as const;

/** Positions for n states: breadth-first layers from the start, left to right. */
export function layoutStates(n: number, edges: readonly { from: number; to: number }[], start = 0): { x: number; y: number }[] {
  if (n <= 0) return [];
  const layer = Array<number>(n).fill(-1);
  if (start >= 0 && start < n) layer[start] = 0;
  const queue = start >= 0 && start < n ? [start] : [];
  for (let i = 0; i < queue.length; i++) {
    const q = queue[i];
    for (const e of edges) {
      if (e.from === q && e.to >= 0 && e.to < n && layer[e.to] < 0) {
        layer[e.to] = layer[q] + 1;
        queue.push(e.to);
      }
    }
  }
  const maxLayer = Math.max(0, ...layer);
  for (let q = 0; q < n; q++) if (layer[q] < 0) layer[q] = maxLayer + 1;
  const layers = Math.max(...layer) + 1;
  const members: number[][] = Array.from({ length: layers }, () => []);
  for (let q = 0; q < n; q++) members[layer[q]].push(q);
  // Wrap very long layers into two columns so nothing piles up.
  const pos: { x: number; y: number }[] = Array(n);
  members.forEach((list, l) => {
    list.forEach((q, k) => {
      const x = layers === 1 ? 0.5 : l / (layers - 1);
      const y = list.length === 1 ? 0.5 : k / (list.length - 1);
      pos[q] = { x, y: list.length === 1 ? 0.5 : 0.08 + 0.84 * y };
    });
  });
  return pos;
}

/** Positions for n states around a circle. */
export function circleLayout(n: number): { x: number; y: number }[] {
  return Array.from({ length: n }, (_, k) => {
    if (n === 1) return { x: 0.5, y: 0.5 };
    const t = -Math.PI / 2 + (2 * Math.PI * k) / n;
    return { x: 0.5 + 0.5 * Math.cos(t), y: 0.5 + 0.5 * Math.sin(t) };
  });
}

interface DragState {
  state: number | null;
  x0: number;
  y0: number;
  moved: boolean;
}

export function StateDiagram({
  states,
  edges,
  start = 0,
  active = [],
  activeEdges = [],
  selected = null,
  label,
  aspect = 0.55,
  minHeight = 200,
  maxHeight = 420,
  onTapState,
  onTapEmpty,
  onMoveState,
  className,
}: {
  states: readonly DiagramState[];
  edges: readonly DiagramEdge[];
  /** The start state (drawn with an incoming arrow), or null for none. */
  start?: number | null;
  /** States to light up in yellow (the current state or set of states). */
  active?: readonly number[];
  /** Edges to light up, as [from, to] pairs. */
  activeEdges?: readonly (readonly [number, number])[];
  /** A state drawn with a dashed ring, e.g. the source of a transition being added. */
  selected?: number | null;
  /** Accessible description of the diagram. */
  label: string;
  /** Height as a fraction of width, clamped to [minHeight, maxHeight] pixels. */
  aspect?: number;
  minHeight?: number;
  maxHeight?: number;
  onTapState?: (q: number) => void;
  onTapEmpty?: (x: number, y: number) => void;
  onMoveState?: (q: number, x: number, y: number) => void;
  className?: string;
}) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const w = Math.max(260, measured);
  const h = Math.round(Math.min(maxHeight, Math.max(minHeight, w * aspect)));
  const r = Math.round(Math.max(15, Math.min(23, w / 24)));
  const pad = { left: r + 26, right: r + 10, top: r + 34, bottom: r + 12 };
  const px = (x: number) => pad.left + x * (w - pad.left - pad.right);
  const py = (y: number) => pad.top + y * (h - pad.top - pad.bottom);
  const toUnit = (X: number, Y: number) => ({
    x: Math.max(0, Math.min(1, (X - pad.left) / Math.max(1, w - pad.left - pad.right))),
    y: Math.max(0, Math.min(1, (Y - pad.top) / Math.max(1, h - pad.top - pad.bottom))),
  });
  const svgRef = useRef<SVGSVGElement>(null);
  const editable = Boolean(onTapState || onTapEmpty || onMoveState);

  const local = (e: { clientX: number; clientY: number }) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return { X: 0, Y: 0 };
    return { X: ((e.clientX - box.left) / box.width) * w, Y: ((e.clientY - box.top) / box.height) * h };
  };
  const hit = (X: number, Y: number) => {
    let best: number | null = null;
    let bestD = (r + 6) ** 2;
    states.forEach((s, q) => {
      const d = (px(s.x) - X) ** 2 + (py(s.y) - Y) ** 2;
      if (d <= bestD) {
        best = q;
        bestD = d;
      }
    });
    return best;
  };

  // Whether the last press landed on a state that moves, so dragging it up or down does not scroll.
  const holding = useRef(false);
  useHoldTouch(svgRef, () => holding.current);
  const drag = useSinglePointerDrag<DragState, SVGSVGElement>({
    onStart: (e) => {
      if (!editable) return null;
      const { X, Y } = local(e);
      const state = hit(X, Y);
      holding.current = state !== null && !!onMoveState;
      return { state, x0: X, y0: Y, moved: false };
    },
    onMove: (e, d) => {
      const { X, Y } = local(e);
      if (!d.moved && (X - d.x0) ** 2 + (Y - d.y0) ** 2 < 36) return;
      d.moved = true;
      if (d.state !== null && onMoveState) {
        const u = toUnit(X, Y);
        onMoveState(d.state, u.x, u.y);
      }
    },
    onEnd: (d) => {
      if (d.moved) return;
      if (d.state !== null) onTapState?.(d.state);
      else if (onTapEmpty) {
        const u = toUnit(d.x0, d.y0);
        onTapEmpty(u.x, u.y);
      }
    },
  });

  // Merge parallel edges.
  const merged = new Map<string, DiagramEdge>();
  for (const e of edges) {
    if (e.from < 0 || e.to < 0 || e.from >= states.length || e.to >= states.length) continue;
    const k = `${e.from}>${e.to}`;
    const prev = merged.get(k);
    merged.set(k, prev ? { ...prev, label: `${prev.label}, ${e.label}` } : { ...e });
  }
  const isActive = (a: number, b: number) => activeEdges.some(([x, y]) => x === a && y === b);

  const textWidth = (s: string, size: number) => [...s].length * size * 0.6 + 6;
  // Keep a label of this width inside the drawing.
  const clampX = (x: number, tw: number) => Math.max(tw / 2 + 2, Math.min(w - tw / 2 - 2, x));

  return (
    <div ref={ref} className={className} style={{ width: '100%' }} data-keyboard-scope={editable ? '' : undefined}>
      <svg
        ref={svgRef}
        width="100%"
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={label}
        style={{ display: 'block', touchAction: editable ? 'pan-y pinch-zoom' : undefined, cursor: editable ? 'pointer' : undefined, userSelect: 'none' }}
        {...(editable ? drag : {})}
      >
        <rect x={0} y={0} width={w} height={h} fill={INK.background} />
        {[...merged.values()].map((e) => {
          const a = states[e.from];
          const b = states[e.to];
          const live = isActive(e.from, e.to);
          const colour = live ? INK.current : INK.machineDim;
          const textColour = live ? INK.current : INK.text;
          if (e.from === e.to) {
            const cx = px(a.x);
            const cy = py(a.y);
            const x1 = cx - r * 0.6;
            const x2 = cx + r * 0.6;
            const y1 = cy - r * 0.8;
            const top = cy - r - 30;
            const tw = textWidth(e.label, FONT.edge);
            return (
              <g key={`${e.from}>${e.to}`}>
                <path d={`M ${x1} ${y1} C ${cx - r * 1.4} ${top}, ${cx + r * 1.4} ${top}, ${x2} ${y1}`} fill="none" stroke={colour} strokeWidth={live ? 2.4 : 1.6} />
                <Arrowhead x={x2} y={y1} angle={Math.atan2(y1 - top, x2 - (cx + r * 1.4))} colour={colour} />
                <rect x={clampX(cx, tw) - tw / 2} y={top - 9} width={tw} height={16} rx={3} fill={INK.background} opacity={0.85} />
                <text x={clampX(cx, tw)} y={top + 3} textAnchor="middle" fontSize={FONT.edge} fill={textColour} fontFamily="ui-monospace, monospace">
                  {e.label}
                </text>
              </g>
            );
          }
          const x1 = px(a.x);
          const y1 = py(a.y);
          const x2 = px(b.x);
          const y2 = py(b.y);
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const both = merged.has(`${e.to}>${e.from}`);
          // Curve when the reverse edge exists, or when a third state sits on the straight line.
          const blocked = states.some((s, q) => {
            if (q === e.from || q === e.to) return false;
            const t = ((px(s.x) - x1) * dx + (py(s.y) - y1) * dy) / (len * len);
            if (t <= 0.05 || t >= 0.95) return false;
            return Math.abs((px(s.x) - x1) * nx + (py(s.y) - y1) * ny) < r + 4;
          });
          const bend = both ? 22 : blocked ? 2 * r + 10 : 0;
          const cx = (x1 + x2) / 2 + nx * bend;
          const cy = (y1 + y2) / 2 + ny * bend;
          const sa = Math.atan2(cy - y1, cx - x1);
          const ea = Math.atan2(y2 - cy, x2 - cx);
          const sx = x1 + Math.cos(sa) * r;
          const sy = y1 + Math.sin(sa) * r;
          const ex = x2 - Math.cos(ea) * (r + 1);
          const ey = y2 - Math.sin(ea) * (r + 1);
          const mx = 0.25 * sx + 0.5 * cx + 0.25 * ex;
          const my = 0.25 * sy + 0.5 * cy + 0.25 * ey;
          const tw = textWidth(e.label, FONT.edge);
          const lx = mx + nx * (bend === 0 ? 0 : 4);
          const ly = my + ny * (bend === 0 ? 0 : 4);
          return (
            <g key={`${e.from}>${e.to}`}>
              <path d={`M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`} fill="none" stroke={colour} strokeWidth={live ? 2.4 : 1.6} />
              <Arrowhead x={ex} y={ey} angle={ea} colour={colour} />
              <rect x={lx - tw / 2} y={ly - 9} width={tw} height={16} rx={3} fill={INK.background} opacity={0.85} />
              <text x={lx} y={ly + 3} textAnchor="middle" fontSize={FONT.edge} fill={textColour} fontFamily="ui-monospace, monospace">
                {e.label}
              </text>
            </g>
          );
        })}
        {start !== null && start >= 0 && start < states.length && (
          <g>
            <line x1={px(states[start].x) - r - 22} y1={py(states[start].y)} x2={px(states[start].x) - r - 2} y2={py(states[start].y)} stroke={INK.text} strokeWidth={1.6} />
            <Arrowhead x={px(states[start].x) - r - 1} y={py(states[start].y)} angle={0} colour={INK.text} />
          </g>
        )}
        {states.map((s, q) => {
          const cx = px(s.x);
          const cy = py(s.y);
          const on = active.includes(q);
          const stroke = on ? INK.current : (s.colour ?? INK.machine);
          // Room inside the circle, or inside the inner ring of an accepting state.
          const room = 2 * (s.accepting ? r - 4 : r) - 6;
          let size: number = FONT.state;
          while (size > FONT.min && textWidth(s.label, size) - 6 > room) size--;
          const fits = textWidth(s.label, size) - 6 <= room + 2;
          return (
            <g key={q}>
              <circle cx={cx} cy={cy} r={r} fill={on ? 'rgba(253, 224, 71, 0.22)' : s.colour ? `${s.colour}33` : INK.panel} stroke={stroke} strokeWidth={on ? 2.6 : 1.8} />
              {s.accepting && <circle cx={cx} cy={cy} r={r - 4} fill="none" stroke={stroke} strokeWidth={1.4} />}
              {selected === q && <circle cx={cx} cy={cy} r={r + 5} fill="none" stroke={INK.current} strokeWidth={1.5} strokeDasharray="4 3" />}
              {fits ? (
                <text x={cx} y={cy + size * 0.36} textAnchor="middle" fontSize={size} fill={INK.text} fontFamily="ui-monospace, monospace">
                  {s.label}
                </text>
              ) : (
                <>
                  <rect x={clampX(cx, textWidth(s.label, FONT.min)) - textWidth(s.label, FONT.min) / 2} y={cy + r + 3} width={textWidth(s.label, FONT.min)} height={14} rx={3} fill={INK.background} opacity={0.85} />
                  <text x={clampX(cx, textWidth(s.label, FONT.min))} y={cy + r + 14} textAnchor="middle" fontSize={FONT.min} fill={INK.text} fontFamily="ui-monospace, monospace">
                    {s.label}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Arrowhead({ x, y, angle, colour }: { x: number; y: number; angle: number; colour: string }) {
  const s = 7;
  const a1 = angle + Math.PI - 0.42;
  const a2 = angle + Math.PI + 0.42;
  return <polygon points={`${x},${y} ${x + s * Math.cos(a1)},${y + s * Math.sin(a1)} ${x + s * Math.cos(a2)},${y + s * Math.sin(a2)}`} fill={colour} />;
}
