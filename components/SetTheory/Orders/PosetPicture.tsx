'use client';

import React, { useId } from 'react';
import type { HasseLayout } from '@/lib/set-theory/posets';
import { INK } from '../shared/canvas';

/**
 * A poset (or any "before" graph) drawn in SVG, used by all three Orders demos. Elements sit at the
 * given positions (x in (0, 1) across, y in [0, 1] up the picture); a short name is drawn in a disc,
 * a longer one ("trousers") in a pill. Edges a → b are straight or bowed (`bow`, in pixels to the left
 * of the direction of travel), optionally with an arrowhead; loops sit above an element.
 *
 * Elements are focusable buttons (role="button", Enter or Space) when `onTap` is given; each needs an
 * aria label from `nodeLabel`. The look of each element comes from `look(i)`.
 */

export interface NodeLook {
  fill: string;
  stroke: string;
  /** A second fill for the right half (an element that is both minimal and maximal). */
  splitFill?: string;
  /** An outer ring, for a selection or a verdict. */
  ring?: string;
  ringDashed?: boolean;
  /** Dims the element (already placed, not involved). */
  opacity?: number;
  /** A word shown just above the element ("join", "3"). */
  badge?: string;
  badgeColour?: string;
  /** A soft glow behind the element (available to place next). */
  glow?: string;
}

export interface EdgeLook {
  a: number;
  b: number;
  colour: string;
  width?: number;
  opacity?: number;
  dashed?: boolean;
  bow?: number;
  head?: boolean;
}

export interface LoopLook {
  a: number;
  colour: string;
  opacity?: number;
}

const W = 360;
const PAD_X = 34;
const PAD_Y = 30;

/** Positions for a Hasse layout: level 0 at the bottom. */
export function hassePoints(layout: HasseLayout): { x: number[]; y: number[] } {
  const top = Math.max(0, ...layout.level);
  return { x: layout.x, y: layout.level.map((l) => (top === 0 ? 0.5 : l / top)) };
}

/** Positions round a circle, the first element at the top. */
export function circlePoints(n: number): { x: number[]; y: number[] } {
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = Math.PI / 2 - (2 * Math.PI * i) / Math.max(1, n);
    x.push(n === 1 ? 0.5 : 0.5 + 0.42 * Math.cos(t));
    y.push(n === 1 ? 0.5 : 0.5 + 0.44 * Math.sin(t));
  }
  return { x, y };
}

interface PosetPictureProps {
  names: readonly string[];
  x: readonly number[];
  y: readonly number[];
  edges: readonly EdgeLook[];
  loops?: readonly LoopLook[];
  look: (i: number) => NodeLook;
  onTap?: (i: number) => void;
  nodeLabel: (i: number) => string;
  ariaLabel: string;
  /** Height of the drawing in viewBox units (the width is 360). */
  height?: number;
  /** Text read by a screen reader after the label, describing the picture. */
  description?: string;
}

const isPill = (name: string) => name.length > 3;
const halfSize = (name: string): [number, number] => (isPill(name) ? [Math.max(18, name.length * 3.6 + 8), 13] : [15, 15]);

/** Distance from an element's centre to its outline in direction (ux, uy). */
function reach(name: string, ux: number, uy: number): number {
  const [hw, hh] = halfSize(name);
  if (!isPill(name)) return hw;
  const tx = Math.abs(ux) > 1e-9 ? hw / Math.abs(ux) : Infinity;
  const ty = Math.abs(uy) > 1e-9 ? hh / Math.abs(uy) : Infinity;
  return Math.min(tx, ty);
}

const unit = (dx: number, dy: number): [number, number] => {
  const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
};

function tip(x: number, y: number, ux: number, uy: number, size = 8): string {
  const bx = x - ux * size;
  const by = y - uy * size;
  return `${x},${y} ${bx - uy * size * 0.55},${by + ux * size * 0.55} ${bx + uy * size * 0.55},${by - ux * size * 0.55}`;
}

export function PosetPicture({ names, x, y, edges, loops = [], look, onTap, nodeLabel, ariaLabel, height = 300, description }: PosetPictureProps) {
  const uid = `pp${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const n = names.length;
  const px = (i: number) => PAD_X + x[i] * (W - 2 * PAD_X);
  const py = (i: number) => PAD_Y + (1 - y[i]) * (height - 2 * PAD_Y);
  const looks = Array.from({ length: n }, (_, i) => look(i));

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="mx-auto block w-full max-w-[460px] rounded-lg"
        style={{ background: INK.background }}
        role="group"
        aria-label={ariaLabel}
        aria-describedby={description ? `${uid}-d` : undefined}
      >
        {edges.map((e) => {
          if (e.a >= n || e.b >= n || e.a === e.b) return null;
          const [x1, y1, x2, y2] = [px(e.a), py(e.a), px(e.b), py(e.b)];
          const bow = e.bow ?? 0;
          const [dx, dy] = [x2 - x1, y2 - y1];
          const [nx, ny] = unit(dy, -dx);
          const cx = (x1 + x2) / 2 + nx * bow;
          const cy = (y1 + y2) / 2 + ny * bow;
          const [sx, sy] = unit(cx - x1, cy - y1);
          const [ex, ey] = unit(cx - x2, cy - y2);
          const s0 = reach(names[e.a], sx, sy) + 1;
          const e0 = reach(names[e.b], ex, ey) + (e.head ? 2 : 1);
          const start = [x1 + sx * s0, y1 + sy * s0];
          const end = [x2 + ex * e0, y2 + ey * e0];
          return (
            <g key={`e${e.a}-${e.b}`} opacity={e.opacity ?? 1}>
              <path
                d={`M ${start[0]} ${start[1]} Q ${cx} ${cy} ${end[0]} ${end[1]}`}
                fill="none"
                stroke={e.colour}
                strokeWidth={e.width ?? 2}
                strokeDasharray={e.dashed ? '5 4' : undefined}
                strokeLinecap="round"
              />
              {e.head && <polygon points={tip(end[0], end[1], -ex, -ey)} fill={e.colour} />}
            </g>
          );
        })}
        {loops.map((l) => {
          if (l.a >= n) return null;
          const [cx, cy] = [px(l.a), py(l.a)];
          const [hw, hh] = halfSize(names[l.a]);
          const ox = cx + hw * 0.55;
          const oy = cy - hh - 6;
          return (
            <g key={`l${l.a}`} opacity={l.opacity ?? 1}>
              <circle cx={ox} cy={oy} r={7} fill="none" stroke={l.colour} strokeWidth={1.5} />
            </g>
          );
        })}
        {names.map((name, i) => {
          const L = looks[i];
          const [cx, cy] = [px(i), py(i)];
          const [hw, hh] = halfSize(name);
          const pill = isPill(name);
          const rx = pill ? hh : hw;
          const grad = L.splitFill ? `${uid}-s${i}` : null;
          const interactive = !!onTap;
          const fontSize = pill ? 11 : name.length === 3 ? 11 : 13;
          return (
            <g
              key={i}
              opacity={L.opacity ?? 1}
              role={interactive ? 'button' : undefined}
              tabIndex={interactive ? 0 : undefined}
              aria-label={interactive ? nodeLabel(i) : undefined}
              className={interactive ? 'cursor-pointer outline-none [&:focus-visible>.focus]:opacity-100' : undefined}
              onClick={interactive ? () => onTap!(i) : undefined}
              onKeyDown={
                interactive
                  ? (ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        onTap!(i);
                      }
                    }
                  : undefined
              }
            >
              {grad && (
                <defs>
                  <linearGradient id={grad} x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0.5" stopColor={L.fill} />
                    <stop offset="0.5" stopColor={L.splitFill} />
                  </linearGradient>
                </defs>
              )}
              {interactive && <rect x={cx - hw - 7} y={cy - hh - 7} width={2 * hw + 14} height={2 * hh + 14} fill="transparent" />}
              {L.glow && <rect x={cx - hw - 7} y={cy - hh - 7} width={2 * hw + 14} height={2 * hh + 14} rx={rx + 7} fill={L.glow} />}
              <rect className="focus" x={cx - hw - 5} y={cy - hh - 5} width={2 * hw + 10} height={2 * hh + 10} rx={rx + 5} fill="none" stroke={INK.text} strokeWidth={1.5} opacity={0} />
              {L.ring && (
                <rect
                  x={cx - hw - 4}
                  y={cy - hh - 4}
                  width={2 * hw + 8}
                  height={2 * hh + 8}
                  rx={rx + 4}
                  fill="none"
                  stroke={L.ring}
                  strokeWidth={2.5}
                  strokeDasharray={L.ringDashed ? '4 3' : undefined}
                />
              )}
              <rect x={cx - hw} y={cy - hh} width={2 * hw} height={2 * hh} rx={rx} fill={grad ? `url(#${grad})` : L.fill} stroke={L.stroke} strokeWidth={2} />
              <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={fontSize} fontWeight={600} fill={INK.text} style={{ pointerEvents: 'none' }}>
                {name}
              </text>
              {L.badge && (
                <text
                  x={cx}
                  y={cy - hh - 8}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={700}
                  fill={L.badgeColour ?? INK.text}
                  style={{ pointerEvents: 'none', paintOrder: 'stroke' }}
                  stroke={INK.background}
                  strokeWidth={3}
                >
                  {L.badge}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {description && (
        <p id={`${uid}-d`} className="sr-only">
          {description}
        </p>
      )}
    </div>
  );
}

/** A height that gives each level of a Hasse diagram room. */
export const pictureHeight = (levels: number): number => Math.round(Math.min(400, Math.max(160, 2 * PAD_Y + Math.max(0, levels - 1) * 64)));
