'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import {
  IDENTITY2,
  MONODROMY,
  PUNCTURES,
  crossingLetters,
  matApply,
  matDet,
  matEquals,
  monodromyOf,
  reduceWord,
  type Matrix2,
  type Puncture,
  type PuncturePosition,
} from '@/lib/langlands/function-fields';
import { FONT, INK, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { COLUMN, type Rect } from './shared';

/**
 * A local system on the sphere with three punctures: every loop from the base
 * point gets a 2 × 2 whole-number matrix, and composing loops multiplies the
 * matrices. Loops are read off the reader's own path, by which of the three
 * cuts it crosses and in which direction.
 */

const MAX_WORD = 20;
const BOLD = `700 ${FONT}`;
const SECOND_VECTOR = '#bae6fd';

interface ToyLayout {
  plane: Rect;
  frame: Rect;
  base: [number, number];
  punctures: PuncturePosition[];
  radius: number;
}

function toyLayout(width: number, height: number): ToyLayout {
  const stacked = width < 520;
  const plane: Rect = stacked ? { x: 0, y: 0, w: width, h: height * 0.6 } : { x: 0, y: 0, w: width * 0.62, h: height };
  const frame: Rect = stacked
    ? { x: 0, y: plane.h, w: width, h: height - plane.h }
    : { x: plane.w, y: 0, w: width - plane.w, h: height };
  return {
    plane,
    frame,
    base: [plane.x + plane.w / 2, plane.y + 40],
    punctures: PUNCTURES.map((id, i) => ({ id, x: plane.x + plane.w * (0.22 + 0.28 * i), y: plane.y + plane.h * 0.55 })),
    radius: Math.min(plane.w * 0.1, plane.h * 0.2),
  };
}

/** The base point, once around the puncture, and back: anticlockwise on screen unless reversed. */
function loopPath(layout: ToyLayout, id: Puncture, clockwise: boolean): [number, number][] {
  const centre = layout.punctures.find((q) => q.id === id) as PuncturePosition;
  const points: [number, number][] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const theta = -Math.PI / 2 - (2 * Math.PI * i) / steps;
    points.push([centre.x + layout.radius * Math.cos(theta), centre.y + layout.radius * Math.sin(theta)]);
  }
  if (clockwise) points.reverse();
  return [...points, layout.base];
}

function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, width = 2.5) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - 9 * Math.cos(angle - 0.4), y1 - 9 * Math.sin(angle - 0.4));
  ctx.lineTo(x1 - 9 * Math.cos(angle + 0.4), y1 - 9 * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fill();
}

function signed(v: number): string {
  return v < 0 ? `−${-v}` : String(v);
}

function wordText(word: string): string {
  if (word === '') return 'no loop yet';
  return word
    .split('')
    .map((ch) => (ch === ch.toUpperCase() ? ch : `${ch.toUpperCase()}⁻¹`))
    .join(' · ');
}

function MatrixView({ m, colour }: { m: Matrix2; colour?: string }) {
  return (
    <span
      className="inline-grid grid-cols-2 gap-x-3 rounded-sm border-x-2 px-2 text-right align-middle font-mono text-sm font-bold tabular-nums"
      style={{ borderColor: colour ?? 'currentColor', color: colour }}
      role="img"
      aria-label={`Matrix with rows ${m[0]}, ${m[1]} and ${m[2]}, ${m[3]}`}
    >
      {m.map((x, i) => (
        <span key={i}>{signed(x)}</span>
      ))}
    </span>
  );
}

export function MonodromyToy({ caption }: { caption: React.ReactNode }) {
  const [word, setWord] = useState('');
  const [clockwise, setClockwise] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [full, setFull] = useState(false);
  const [, setVersion] = useState(0);
  const path = useRef<[number, number][]>([]);
  const pending = useRef<[number, number][]>([]);
  const dragging = useRef(false);
  const layoutRef = useRef<ToyLayout | null>(null);

  const matrix = monodromyOf(word);

  /** Move the pen to the next point, picking up a letter for every cut crossed. */
  const advance = (to: [number, number]) => {
    const layout = layoutRef.current;
    if (!layout) return;
    const from = path.current[path.current.length - 1] ?? layout.base;
    const letters = crossingLetters(from, to, layout.punctures);
    path.current.push(to);
    if (letters === '') return;
    setWord((w) => {
      const next = reduceWord(w + letters);
      if (next.length > MAX_WORD) {
        setFull(true);
        return w;
      }
      return next;
    });
  };

  const finishPending = () => {
    for (const point of pending.current) advance(point);
    pending.current = [];
    setAnimating(false);
  };

  useAnimationLoop(() => {
    for (let i = 0; i < 2 && pending.current.length > 0; i++) advance(pending.current.shift() as [number, number]);
    if (pending.current.length === 0) setAnimating(false);
    setVersion((v) => v + 1);
  }, animating);

  const playLoop = (id: Puncture) => {
    const layout = layoutRef.current;
    if (!layout) return;
    finishPending();
    path.current = [layout.base];
    pending.current = loopPath(layout, id, clockwise);
    setAnimating(true);
  };

  const reset = () => {
    pending.current = [];
    path.current = [];
    setAnimating(false);
    setFull(false);
    setWord('');
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const layout = toyLayout(width, height);
      layoutRef.current = layout;
      const { plane, frame, base, punctures, radius } = layout;

      // --- the punctured sphere, drawn flat ---
      ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
      ctx.fillRect(plane.x + 6, plane.y + 6, plane.w - 12, plane.h - 12);
      label(ctx, 'A sphere with three punctures, drawn flat', plane.x + 14, plane.y + 20, COLUMN.surface, 'left', BOLD);
      for (const q of punctures) {
        ctx.strokeStyle = INK.open;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(q.x, plane.y + plane.h - 8);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.beginPath();
        ctx.arc(q.x, q.y, radius, 0, 2 * Math.PI);
        ctx.stroke();
      }
      const drawn = path.current;
      if (drawn.length > 1) {
        ctx.strokeStyle = COLUMN.surface;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        drawn.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
        const [hx, hy] = drawn[drawn.length - 1];
        disc(ctx, hx, hy, 5, COLUMN.surface);
      }
      for (const q of punctures) {
        disc(ctx, q.x, q.y, 7, INK.bad);
        disc(ctx, q.x, q.y, 3, INK.background);
        label(ctx, q.id, q.x, q.y - 17, INK.bad, 'center', BOLD);
      }
      disc(ctx, base[0], base[1], 6, INK.truth);
      label(ctx, 'base point', base[0] + 11, base[1], INK.truth);
      label(ctx, 'drag from anywhere to draw a loop', plane.x + plane.w / 2, plane.y + plane.h - 16, INK.dim, 'center');

      // --- the two vectors carried around the loop ---
      const cx = frame.x + frame.w / 2;
      const cy = frame.y + frame.h / 2 + 10;
      const extent = Math.max(2, ...matrix.map(Math.abs)) * 1.2;
      const unit = Math.min(frame.w / 2 - 16, frame.h / 2 - 30) / extent;
      const at = (x: number, y: number): [number, number] => [cx + unit * x, cy - unit * y];
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      const lines = Math.floor(extent);
      const stride = Math.max(1, Math.ceil(lines / 6));
      for (let i = -lines; i <= lines; i += stride) {
        ctx.beginPath();
        ctx.moveTo(...at(i, -extent));
        ctx.lineTo(...at(i, extent));
        ctx.moveTo(...at(-extent, i));
        ctx.lineTo(...at(extent, i));
        ctx.stroke();
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(...at(-extent, 0));
      ctx.lineTo(...at(extent, 0));
      ctx.moveTo(...at(0, -extent));
      ctx.lineTo(...at(0, extent));
      ctx.stroke();
      const v1 = matApply(matrix, [1, 0]);
      const v2 = matApply(matrix, [0, 1]);
      ctx.fillStyle = COLUMN.surfaceSoft;
      ctx.beginPath();
      ctx.moveTo(...at(0, 0));
      ctx.lineTo(...at(v1[0], v1[1]));
      ctx.lineTo(...at(v1[0] + v2[0], v1[1] + v2[1]));
      ctx.lineTo(...at(v2[0], v2[1]));
      ctx.closePath();
      ctx.fill();
      ctx.setLineDash([4, 4]);
      arrow(ctx, ...at(0, 0), ...at(1, 0), INK.muted, 1.5);
      arrow(ctx, ...at(0, 0), ...at(0, 1), INK.muted, 1.5);
      ctx.setLineDash([]);
      arrow(ctx, ...at(0, 0), ...at(v1[0], v1[1]), COLUMN.surface);
      arrow(ctx, ...at(0, 0), ...at(v2[0], v2[1]), SECOND_VECTOR);
      label(ctx, 'What the loop does to two vectors', frame.x + 14, frame.y + 20, COLUMN.surface, 'left', BOLD);
      label(ctx, `(1, 0) → (${signed(v1[0])}, ${signed(v1[1])})`, frame.x + 14, frame.y + frame.h - 30, COLUMN.surface);
      label(ctx, `(0, 1) → (${signed(v2[0])}, ${signed(v2[1])})`, frame.x + 14, frame.y + frame.h - 14, SECOND_VECTOR);
    },
    [word, path.current.length, animating],
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const layout = layoutRef.current;
    if (!layout) return;
    const pos = pointerPos(e);
    if (pos[0] > layout.plane.x + layout.plane.w || pos[1] > layout.plane.y + layout.plane.h) return;
    finishPending();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    path.current = [layout.base];
    advance(pos);
    setVersion((v) => v + 1);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging.current) return;
    const pos = pointerPos(e);
    const last = path.current[path.current.length - 1];
    if (last && Math.hypot(pos[0] - last[0], pos[1] - last[1]) < 3) return;
    advance(pos);
    setVersion((v) => v + 1);
  };
  const onUp = () => {
    if (!dragging.current || !layoutRef.current) return;
    dragging.current = false;
    advance(layoutRef.current.base);
    setVersion((v) => v + 1);
  };

  const trivial = word !== '' && matEquals(matrix, IDENTITY2);

  return (
    <div>
      <canvas
        ref={canvasRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="block h-[520px] w-full touch-none sm:h-[340px]"
        aria-label={`A plane with three punctures A, B and C and a base point. The loop drawn so far is ${wordText(word)}, and its matrix has rows ${matrix[0]}, ${matrix[1]} and ${matrix[2]}, ${matrix[3]}. Use the buttons below to add loops.`}
      />
      <div className="space-y-4 border-t p-4">
        <p className="text-sm text-foreground">{caption}</p>
        <div className="flex flex-wrap items-center gap-2">
          {PUNCTURES.map((id) => (
            <ActionButton key={id} primary onClick={() => playLoop(id)} disabled={full}>
              Loop around {id}
            </ActionButton>
          ))}
          <ToggleButton pressed={clockwise} onPressedChange={setClockwise}>
            Clockwise (the inverse loop)
          </ToggleButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          {PUNCTURES.map((id) => (
            <span key={id} className="inline-flex items-center gap-2">
              <span className="text-muted-foreground">
                M<sub>{id}</sub> =
              </span>
              <MatrixView m={MONODROMY[id]} />
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="col-span-2">
            <div className="font-mono text-sm font-bold" style={{ color: COLUMN.surface }}>
              {wordText(word)}
            </div>
            <div className="text-[10px] leading-tight text-muted-foreground">
              the loop so far, as a word in the three basic loops (back-and-forth steps cancelled)
            </div>
          </div>
          <div>
            <MatrixView m={matrix} colour={COLUMN.surface} />
            <div className="mt-1 text-[10px] leading-tight text-muted-foreground">its matrix: the product of the letters’ matrices</div>
          </div>
          <DemoStat value={`${signed(matrix[0] + matrix[3])}, ${matDet(matrix)}`} label="trace and determinant of that matrix" tone="cyan" />
        </div>
        {full ? (
          <DemoCallout tone="rose">The word has reached {MAX_WORD} letters, which is as long as this toy allows. Press Reset to start again.</DemoCallout>
        ) : trivial ? (
          <DemoCallout tone="emerald">
            This loop comes back with both vectors unchanged. Looping around A, then B, then C always does: on a sphere
            that combined loop can be slipped over the back and shrunk to nothing, and M<sub>A</sub>M<sub>B</sub>M
            <sub>C</sub> is the identity matrix.
          </DemoCallout>
        ) : (
          <DemoCallout tone="cyan">
            {word === ''
              ? 'Tap a button, or drag on the picture, to carry the two vectors around a loop. Try A then B then C, and compare A then B with B then A.'
              : 'Order matters: looping around A and then B gives a different matrix from B and then A. Loops that can be deformed into one another always give the same matrix.'}
          </DemoCallout>
        )}
      </div>
    </div>
  );
}
