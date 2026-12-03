'use client';

import { useRef, useState } from 'react';
import { pointerPos } from '@/components/Calculus/shared/plot';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { LETTERS } from '@/lib/economics/social-choice/profiles';

/**
 * One identity per candidate across every Voting and Social Choice demo:
 * A is always amber, B cyan, C rose, D emerald, E violet. The two parties
 * in the districting lesson reuse A's and B's colours.
 */
export const CANDIDATE = ['#fbbf24', '#22d3ee', '#fb7185', '#34d399', '#a78bfa'] as const;
export const CANDIDATE_RGB: readonly (readonly [number, number, number])[] = [
  [251, 191, 36],
  [34, 211, 238],
  [251, 113, 133],
  [52, 211, 153],
  [167, 139, 250],
];
/** The matching DemoControls tone for each candidate. */
export const CANDIDATE_TONE: readonly AccentColor[] = ['amber', 'cyan', 'rose', 'emerald', 'violet'];

export const SMALL_FONT = '11px ui-sans-serif, system-ui, sans-serif';
export const TINY_FONT = '10px ui-sans-serif, system-ui, sans-serif';

export function letter(i: number): string {
  return LETTERS[i];
}

export function rgba(i: number, alpha: number): string {
  const [r, g, b] = CANDIDATE_RGB[i];
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** A glowing disc with the candidate's letter, at screen position (px, py). */
export function drawCandidate(ctx: CanvasRenderingContext2D, px: number, py: number, i: number, { r = 12, selected = false, dim = false } = {}) {
  ctx.save();
  ctx.globalAlpha = dim ? 0.45 : 1;
  ctx.shadowColor = CANDIDATE[i];
  ctx.shadowBlur = selected ? 22 : 12;
  ctx.beginPath();
  ctx.arc(px, py, r, 0, 2 * Math.PI);
  ctx.fillStyle = CANDIDATE[i];
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = selected ? 3 : 2;
  ctx.strokeStyle = selected ? '#f8fafc' : 'rgba(10, 10, 26, 0.9)';
  ctx.stroke();
  ctx.fillStyle = '#0a0a1a';
  ctx.font = `bold ${Math.round(r * 1.05)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(LETTERS[i], px, py + 0.5);
  ctx.restore();
}

/**
 * Drag a set of points on a canvas with mouse, pen or touch, and move the
 * selected one with the arrow keys (Tab or number keys pick which).
 * Points are in world coordinates; `toScreen` and `toWorld` convert, and
 * return null before the canvas has been laid out.
 */
export function useDragPoints({
  points,
  toScreen,
  toWorld,
  onMove,
  step = 0.05,
  hit = 26,
}: {
  points: readonly (readonly [number, number])[];
  toScreen: (x: number, y: number) => [number, number] | null;
  toWorld: (px: number, py: number) => [number, number] | null;
  onMove: (i: number, x: number, y: number) => void;
  step?: number;
  hit?: number;
}) {
  const [selected, setSelected] = useState(0);
  const [dragging, setDragging] = useState(-1);
  const offset = useRef<[number, number]>([0, 0]);
  const count = points.length;
  const screen = (i: number) => toScreen(points[i][0], points[i][1]);
  const pick = (px: number, py: number) => {
    let best = -1;
    let bd = hit;
    for (let i = 0; i < count; i++) {
      const s = screen(i);
      if (!s) continue;
      const d = Math.hypot(s[0] - px, s[1] - py);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  };
  const handlers = {
    onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
      const [px, py] = pointerPos(e);
      const i = pick(px, py);
      if (i < 0) return;
      const s = screen(i)!;
      offset.current = [s[0] - px, s[1] - py];
      setSelected(i);
      setDragging(i);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
      if (dragging < 0) return;
      const [px, py] = pointerPos(e);
      const w = toWorld(px + offset.current[0], py + offset.current[1]);
      if (w) onMove(dragging, w[0], w[1]);
    },
    onPointerUp() {
      setDragging(-1);
    },
    onPointerCancel() {
      setDragging(-1);
    },
    onKeyDown(e: React.KeyboardEvent<HTMLCanvasElement>) {
      const n = Number(e.key);
      if (n >= 1 && n <= count) {
        setSelected(n - 1);
        e.preventDefault();
        return;
      }
      const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      const m = moves[e.key];
      if (!m) return;
      e.preventDefault();
      const i = Math.min(selected, count - 1);
      const k = step * (e.shiftKey ? 0.2 : 1);
      onMove(i, points[i][0] + m[0] * k, points[i][1] + m[1] * k);
    },
  };
  return { handlers, selected: Math.min(selected, count - 1), dragging, setSelected };
}
