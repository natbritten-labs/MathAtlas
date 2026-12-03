'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { vec } from '@/lib/geometry/core';
import { type ShapeCorners, type ShapeKind, pieceAt, rearrangement, shapeOutline, totalArea } from '@/lib/geometry/area';
import { type Board, useBoard } from '../shared/board';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { type Corner, SHAPES, SHAPE_ORDER } from './shapes';

/**
 * Cut a shape into pieces and move them, without stretching, into a shape
 * whose area is already known: parallelogram to rectangle, triangle to
 * rectangle or parallelogram, trapezium to parallelogram, and triangle to
 * square. The area of the moving pieces is measured at every moment.
 */

/** Colours that tell the pieces apart (blue is kept for handles). */
const PIECE_COLOURS = ['#fbbf24', '#a3e635', '#e879f9', '#38bdf8', '#fb7185', '#a78bfa', '#fb923c', '#2dd4bf'];

const OPTIONS = SHAPE_ORDER.map((value) => ({ value, label: SHAPES[value].label }));

/** Seconds for the whole animation. */
const DURATION: Record<ShapeKind, number> = {
  parallelogram: 4,
  'triangle-cut': 5,
  'triangle-copies': 4,
  trapezium: 4,
  'triangle-square': 9,
};

const f1 = (x: number) => fixed(x, 1);

function stageText(kind: ShapeKind, t: number): string {
  const start = t <= 0.001;
  const end = t >= 0.999;
  switch (kind) {
    case 'parallelogram':
      if (start) return 'A straight cut down from a top corner takes a right triangle off one end.';
      if (end) return 'A rectangle with the same base and the same height. So a parallelogram’s area is base × height.';
      return 'The triangle slides along to the other end. Nothing is stretched, so no area is gained or lost.';
    case 'triangle-cut':
      if (start) return 'Cut across at half height, then straight down from the top: a trapezium and two small right triangles.';
      if (end) return 'A rectangle with the triangle’s base and half its height. So a triangle’s area is ½ × base × height.';
      return 'Each small triangle swings half a turn about the middle of its side, and fills a bottom corner.';
    case 'triangle-copies':
      if (start) return 'Two copies of the same triangle, one exactly on top of the other.';
      if (end) return 'Together they make a parallelogram of area base × height, so one triangle is half of that: ½ × base × height.';
      return 'The copy turns half a turn about the midpoint of side BC.';
    case 'trapezium':
      if (start) return 'Two copies of the same trapezium, one exactly on top of the other.';
      if (end) return 'A parallelogram with base a + b and the same height. One trapezium is half of it: ½(a + b) × height.';
      return 'The copy turns half a turn about the midpoint of the slanted side BC, so its top side lands on the bottom line.';
    case 'triangle-square':
      if (start) return 'All the cuts at once. The first stage makes a rectangle of half the height; the second makes a square.';
      if (end) return 'A square with the triangle’s area. Its side is √(½ × base × height): the cut-and-move version of a square root.';
      if (t < 0.5) return 'Stage one: the two small triangles at the top swing down into the bottom corners.';
      if (t < 0.501) return 'A rectangle. Now it is cut twice more, along the slanted line and the short upright one.';
      return 'Stage two: the big piece slides up along the slanted cut, and the small triangle that would stick out drops into the gap.';
  }
}

/** Measurements written on the figure: the base and height at the start, the new shape’s sides at the end. */
function drawDimensions(b: Board, kind: ShapeKind, c: ShapeCorners, t: number, side?: number) {
  const dim = { colour: INK.text, align: 'center' as CanvasTextAlign };
  if (t <= 0.02) {
    const top = kind === 'parallelogram' || kind === 'trapezium' ? c.D : c.C;
    b.segment(top, vec(top.x, 0), { colour: INK.measured, width: 1, dash: [3, 3] });
    if (top.x < 0 || top.x > c.B.x) b.segment(vec(Math.min(0, top.x), 0), vec(Math.max(c.B.x, top.x), 0), { colour: INK.construct, width: 1, dash: [2, 4] });
    b.text(vec(top.x, top.y / 2), `h = ${f1(top.y)}`, { colour: INK.measured, dx: 6, dy: 4 });
    const baseName = kind === 'trapezium' ? 'a' : 'base';
    b.text(vec(c.B.x / 2, 0), `${baseName} = ${f1(c.B.x)}`, { ...dim, dy: 18 });
    if (kind === 'trapezium') b.text(vec((c.D.x + c.C.x) / 2, c.D.y), `b = ${f1(c.C.x - c.D.x)}`, { ...dim, dy: -10 });
  } else if (t >= 0.98) {
    if (kind === 'triangle-square' && side) {
      b.text(vec(side / 2, 0), `side ${fixed(side, 2)}`, { ...dim, dy: 18 });
      b.text(vec(0, side / 2), `side ${fixed(side, 2)}`, { colour: INK.text, align: 'right', dx: -8 });
      return;
    }
    const w = kind === 'trapezium' ? c.B.x + (c.C.x - c.D.x) : c.B.x;
    const h = kind === 'triangle-cut' ? c.C.y / 2 : kind === 'parallelogram' || kind === 'trapezium' ? c.D.y : c.C.y;
    const name = kind === 'trapezium' ? `a + b = ${f1(w)}` : `base ${f1(w)}`;
    b.text(vec(w / 2, 0), name, { ...dim, dy: 18 });
    b.text(vec(0, h / 2), kind === 'triangle-cut' ? `½h = ${fixed(h, 2)}` : `h = ${f1(h)}`, { colour: INK.text, align: 'right', dx: -8 });
  }
}

export function CutAndRearrange() {
  const [kind, setKind] = useState<ShapeKind>('parallelogram');
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [touched, setTouched] = useState(false);
  const tRef = useRef(t);
  tRef.current = t;
  const setup = SHAPES[kind];

  const { ref, points, setPoints, bind } = useBoard<Corner>({
    view: setup.view,
    initial: SHAPES.parallelogram.initial,
    draggable: (id) => setup.corners.includes(id),
    constrain: (id, p, all) => setup.constrain(id, p, all),
    onDragEnd: () => setTouched(true),
    deps: [kind, t, touched],
    draw: (b, pts) => {
      const corners = kind === 'trapezium' ? { ...pts, C: vec(pts.C.x, pts.D.y) } : pts;
      const d = rearrangement(kind, corners);
      b.grid(1);
      if (!d) return;
      const outline = shapeOutline(kind, corners);
      b.polygon(d.end, { colour: INK.exact, width: 1.5, dash: [6, 4] });
      b.polygon(outline, { colour: INK.construct, width: 1.25, dash: [3, 4] });
      d.pieces.forEach((piece, i) => {
        const colour = PIECE_COLOURS[i % PIECE_COLOURS.length];
        b.polygon(pieceAt(piece, t), { fill: `${colour}47`, colour, width: 1.75 });
      });
      drawDimensions(b, kind, corners, t, d.side);
      b.point(vec(0, 0), INK.text);
      b.text(vec(0, 0), 'A', { colour: INK.text, align: 'right', dx: -8, dy: 14 });
      for (const id of setup.corners) b.handle(corners[id], id);
      if (!touched) b.text(vec(b.visible.xMax, b.visible.yMax), 'Drag the blue corners', { colour: INK.handle, align: 'right', dx: -8, dy: 16 });
    },
  });

  // The trapezium's top corners share a height: C follows D.
  useEffect(() => {
    if (kind === 'trapezium' && points.C.y !== points.D.y) setPoints((old) => ({ ...old, C: vec(old.C.x, old.D.y) }));
  }, [kind, points.C.y, points.D.y, setPoints]);

  const corners: ShapeCorners = kind === 'trapezium' ? { ...points, C: vec(points.C.x, points.D.y) } : points;
  const d = rearrangement(kind, corners);
  const measured = d ? totalArea(d.pieces.map((p) => pieceAt(p, t))) : NaN;

  useAnimationLoop((dt) => {
    const next = tRef.current + Math.min(dt, 0.05) / DURATION[kind];
    if (next >= 1) {
      setT(1);
      setRunning(false);
    } else setT(next);
  }, running);

  const choose = (next: ShapeKind) => {
    setKind(next);
    setPoints(SHAPES[next].initial);
    setT(0);
    setRunning(false);
  };

  const stats: { label: string; value: string; tone?: 'teal' | 'amber' }[] = [];
  if (d) {
    const area = d.formula;
    const w = corners.B.x;
    switch (kind) {
      case 'parallelogram':
        stats.push({ label: `base × height = ${f1(w)} × ${f1(corners.D.y)}`, value: fixed(area, 2), tone: 'teal' });
        break;
      case 'triangle-cut':
        stats.push({ label: `½ × base × height = ½ × ${f1(w)} × ${f1(corners.C.y)}`, value: fixed(area, 2), tone: 'teal' });
        break;
      case 'triangle-copies':
        stats.push({ label: `parallelogram, base × height = ${f1(w)} × ${f1(corners.C.y)}`, value: fixed(2 * area, 2), tone: 'teal' });
        stats.push({ label: 'one triangle, ½ × base × height', value: fixed(area, 2), tone: 'teal' });
        break;
      case 'trapezium': {
        const top = corners.C.x - corners.D.x;
        stats.push({ label: `parallelogram, (a + b) × h = ${f1(w + top)} × ${f1(corners.D.y)}`, value: fixed(2 * area, 2), tone: 'teal' });
        stats.push({ label: 'one trapezium, ½(a + b) × h', value: fixed(area, 2), tone: 'teal' });
        break;
      }
      case 'triangle-square':
        stats.push({ label: `½ × base × height = ½ × ${f1(w)} × ${f1(corners.C.y)}`, value: fixed(area, 2), tone: 'teal' });
        stats.push({ label: 'side of the square, √(area)', value: fixed(d.side ?? NaN, 2) });
        break;
    }
  }

  const doubled = kind === 'triangle-copies' || kind === 'trapezium';

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={OPTIONS} value={kind} onValueChange={choose} aria-label="Shape" />
      </DemoControls>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none md:h-[400px]"
          aria-label={`${setup.label}, ${Math.round(t * 100)}% of the way through the rearrangement. ${stageText(kind, t)} Drag the blue corners to reshape it, or focus the picture and use the arrow keys; Space switches corners.`}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && t >= 1) setT(0);
            setRunning((r) => !r);
          }}
          onStep={() => setT((v) => Math.min(1, v + 0.05))}
          onReset={() => {
            setRunning(false);
            setT(0);
          }}
          resetLabel="Back to the start"
        />
        <LabeledSlider
          label="How far the pieces have moved, t"
          value={t}
          displayValue={`${Math.round(t * 100)}%`}
          min={0}
          max={1}
          step={0.005}
          onValueChange={(v) => {
            setRunning(false);
            setT(v);
          }}
        />
        <DemoCallout>{stageText(kind, t)}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat label={doubled ? 'area of both copies, measured from the pieces now' : 'area of the pieces, measured now'} value={fixed(measured, 2)} />
          {stats.map((s) => (
            <DemoStat key={s.label} label={s.label} value={s.value} tone={s.tone} />
          ))}
        </div>
        <Legend>
          <Key colour={PIECE_COLOURS[0]}>pieces</Key>
          <Key colour={INK.construct} dashed>
            the shape you drew
          </Key>
          <Key colour={INK.exact} dashed>
            the shape the pieces make
          </Key>
          <Key colour={INK.handle}>drag</Key>
        </Legend>
        <DemoNote>
          Lengths are in units and areas in square units. The measured area adds up the shoelace areas of the pieces where
          they are drawn now, so it is read off the moving picture; it stays put because the pieces only slide and turn.
          {kind === 'parallelogram' && ' The slant is kept no longer than the base, so that one cut is enough.'}
          {(kind === 'triangle-cut' || kind === 'triangle-square') && ' The top corner is kept above the base, so the cut from it lands on the half-height line.'}
          {kind === 'triangle-square' &&
            ' The triangle is also kept between half and twice as tall as it is wide, so the rectangle is never more than four times as long as it is high: then three pieces turn it into the square.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
