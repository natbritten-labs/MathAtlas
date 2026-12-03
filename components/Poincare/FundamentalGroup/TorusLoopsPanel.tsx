'use client';

/**
 * Demo 3, second tab: loops on the flat torus. The first picture is the plane tiled by copies of the
 * square (the torus unrolled); the reader drags three bend points and the end, which snaps to a copy
 * of the base point (p, q) squares away. The second picture folds the same loop into one square with
 * opposite sides glued. "Pull tight" straightens the loop with its ends fixed: the commutator
 * aba⁻¹b⁻¹ ends where it started, so it shrinks to a point, which is the torus relator at work.
 */
import React, { useMemo } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeBoard, useBoard, type Board, type View } from '@/components/Geometry/shared/board';
import { formatWord } from '@/lib/poincare/groups';
import { foldToSquare, straightenPath, torusClass, type Point } from '@/lib/poincare/winding';
import { GLUE, INK, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { drawBase, drawLoop, useStage } from './loopKit';

type Id = 'P1' | 'P2' | 'P3' | 'E';
const VIEW: View = { xMin: -1.3, xMax: 2.3, yMin: -1.3, yMax: 2.3 };
const SQUARE_VIEW: View = { xMin: -0.22, xMax: 1.22, yMin: -0.22, yMax: 1.22 };
const BASE: Point = { x: 0, y: 0 };
const LIMIT = { lo: -1, hi: 2 };

const P = (x: number, y: number): Point => ({ x, y });
const PRESETS: { label: string; points: Record<Id, Point> }[] = [
  { label: 'a', points: { P1: P(0.3, 0.28), P2: P(0.6, -0.22), P3: P(0.85, 0.18), E: P(1, 0) } },
  { label: 'b', points: { P1: P(0.28, 0.3), P2: P(-0.22, 0.6), P3: P(0.18, 0.85), E: P(0, 1) } },
  { label: 'ab', points: { P1: P(0.5, -0.06), P2: P(1, 0), P3: P(1.06, 0.5), E: P(1, 1) } },
  { label: 'ba', points: { P1: P(-0.06, 0.5), P2: P(0, 1), P3: P(0.5, 1.06), E: P(1, 1) } },
  { label: 'aba⁻¹b⁻¹', points: { P1: P(1, 0), P2: P(1, 1), P3: P(0, 1), E: P(0, 0) } },
  { label: 'a²b', points: { P1: P(0.7, -0.15), P2: P(1.4, 0.3), P3: P(2, 0.55), E: P(2, 1) } },
];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const num = (k: number) => (k < 0 ? `−${-k}` : String(k));

/** The square with its sides coloured and arrowed: bottom and top are a, left and right are b. */
function drawGluedSquare(b: Board) {
  const corners = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];
  b.polygon(corners, { fill: INK.surfaceSoft, colour: 'none' });
  b.segment(corners[0], corners[1], { colour: GLUE[0], width: 3 });
  b.segment(corners[3], corners[2], { colour: GLUE[0], width: 3 });
  b.segment(corners[0], corners[3], { colour: GLUE[1], width: 3 });
  b.segment(corners[1], corners[2], { colour: GLUE[1], width: 3 });
  b.arrow(P(0.42, 0), P(0.6, 0), GLUE[0], 3);
  b.arrow(P(0.42, 1), P(0.6, 1), GLUE[0], 3);
  b.arrow(P(0, 0.42), P(0, 0.6), GLUE[1], 3);
  b.arrow(P(1, 0.42), P(1, 0.6), GLUE[1], 3);
  b.text(P(0.5, 0), 'a', { colour: GLUE[0], dy: 14, align: 'center' });
  b.text(P(0.5, 1), 'a', { colour: GLUE[0], dy: -14, align: 'center' });
  b.text(P(0, 0.5), 'b', { colour: GLUE[1], dx: -12, align: 'right' });
  b.text(P(1, 0.5), 'b', { colour: GLUE[1], dx: 12 });
}

export function TorusLoopsPanel() {
  const stage = useStage(1.8);

  const constrain = (id: Id, p: Point): Point => {
    if (id === 'E') return { x: clamp(Math.round(p.x), LIMIT.lo, LIMIT.hi), y: clamp(Math.round(p.y), LIMIT.lo, LIMIT.hi) };
    return { x: clamp(p.x, VIEW.xMin + 0.05, VIEW.xMax - 0.05), y: clamp(p.y, VIEW.yMin + 0.05, VIEW.yMax - 0.05) };
  };

  const board = useBoard<Id>({
    view: VIEW,
    initial: PRESETS[4].points,
    constrain: (id, p) => {
      stage.set(0);
      return constrain(id, p);
    },
    draw: (b, pts) => {
      const path = [BASE, pts.P1, pts.P2, pts.P3, pts.E];
      // Tiles: horizontal lines are copies of edge a, vertical lines copies of edge b.
      const { visible } = b;
      b.polygon([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], { fill: INK.surfaceSoft, colour: 'none' });
      for (let y = Math.ceil(visible.yMin); y <= visible.yMax; y++) b.segment(P(visible.xMin, y), P(visible.xMax, y), { colour: GLUE[0], width: 1, dash: [3, 5] });
      for (let x = Math.ceil(visible.xMin); x <= visible.xMax; x++) b.segment(P(x, visible.yMin), P(x, visible.yMax), { colour: GLUE[1], width: 1, dash: [3, 5] });
      for (let x = LIMIT.lo; x <= LIMIT.hi; x++) for (let y = LIMIT.lo; y <= LIMIT.hi; y++) b.point(P(x, y), INK.dim, 3);
      const cls = torusClass(path);
      const trivial = 'p' in cls && cls.p === 0 && cls.q === 0;
      const shown = stage.s > 0 && straighten ? straighten(stage.s) : path;
      drawLoop(b, shown, trivial && stage.s >= 1 ? INK.good : INK.loop, { width: 3.5, arrows: 4 });
      if (stage.s === 0) {
        b.handle(pts.P1);
        b.handle(pts.P2);
        b.handle(pts.P3);
        b.handle(pts.E, 'end', INK.accent);
      }
      drawBase(b, BASE, 'base');
    },
    deps: [stage.s],
  });

  const path = useMemo(() => [BASE, board.points.P1, board.points.P2, board.points.P3, board.points.E], [board.points]);
  const straighten = useMemo(() => straightenPath(path), [path]);
  const cls = torusClass(path);
  const pq = 'p' in cls ? cls : null;
  const trivial = !!pq && pq.p === 0 && pq.q === 0;
  const word = pq ? formatWord([...Array(Math.abs(pq.p)).fill(Math.sign(pq.p)), ...Array(Math.abs(pq.q)).fill(2 * Math.sign(pq.q))], ['a', 'b']) : '—';

  const squareRef = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, SQUARE_VIEW);
      drawGluedSquare(b);
      const shown = stage.s > 0 && straighten ? straighten(stage.s) : path;
      const colour = trivial && stage.s >= 1 ? INK.good : INK.loop;
      for (const piece of foldToSquare(shown)) drawLoop(b, piece, colour, { width: 3, arrows: piece.length > 1 ? 1 : 0 });
      for (const c of [P(0, 0), P(1, 0), P(0, 1), P(1, 1)]) drawBase(b, c, '');
      b.text(P(0, 0), 'base (all four corners)', { colour: INK.dim, dx: 8, dy: 26 });
    },
    [path, straighten, stage.s, trivial],
  );

  return (
    <>
      <div className="grid gap-px bg-border md:grid-cols-2">
        <div className="bg-card">
          <div className="px-3 pt-2 text-xs text-muted-foreground">The torus unrolled: drag the bend points and the end</div>
          <canvas ref={board.ref} {...board.bind} className="h-[320px] w-full touch-none" aria-label="The plane tiled by copies of the square. Drag the three bend points and the end point of the loop." />
        </div>
        <div className="bg-card">
          <div className="px-3 pt-2 text-xs text-muted-foreground">The same loop folded into the square, sides glued</div>
          <canvas ref={squareRef} className="h-[320px] w-full" aria-label="The loop drawn on the square with opposite sides glued" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Ready-made loops:</span>
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              onClick={() => {
                stage.set(0);
                board.setPoints(p.points);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={stage.play} disabled={stage.running}>
            Pull tight
          </ActionButton>
          <ActionButton onClick={() => stage.set(0)} disabled={stage.s === 0}>
            Back to the drawn loop
          </ActionButton>
        </div>
        <LabeledSlider label="Pulled tight" value={stage.s} min={0} max={1} step={0.01} displayValue={`${Math.round(stage.s * 100)}%`} onValueChange={stage.set} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat label="times across in the a direction, p" value={pq ? num(pq.p) : '—'} />
          <DemoStat label="times across in the b direction, q" value={pq ? num(pq.q) : '—'} />
          <DemoStat label="element of π₁ = ℤ²" value={word} />
        </div>
        {trivial ? (
          <DemoCallout tone="emerald">
            The loop ends at the very point it started from in the unrolled picture, so (p, q) = (0, 0) and pulling it tight shrinks it to the base point. For aba⁻¹b⁻¹
            this is the relator of the torus: on the torus, ab = ba.
          </DemoCallout>
        ) : pq ? (
          <DemoCallout>
            This loop goes {num(pq.p)} across and {num(pq.q)} up, ending at a different copy of the base point, so it cannot shrink: pulled tight it becomes the straight
            loop {word}. Loops ab and ba end at the same copy, so on the torus they are equal, unlike in the plane with two holes.
          </DemoCallout>
        ) : null}
        <Legend>
          <Key colour={GLUE[0]}>edge a (and its copies)</Key>
          <Key colour={GLUE[1]}>edge b (and its copies)</Key>
          <Key colour={INK.loop}>the loop</Key>
          <Key colour={INK.good}>shrunk to a point</Key>
        </Legend>
        <DemoNote>
          Dots are the copies of the base point; the end snaps to one of them, so every path drawn is a closed loop on the torus. With the canvas focused, the arrow keys
          move a point and Space picks the next one.
        </DemoNote>
      </DemoControls>
    </>
  );
}
