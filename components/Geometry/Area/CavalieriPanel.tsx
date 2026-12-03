'use client';

import React, { useEffect, useState } from 'react';
import { DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, vec } from '@/lib/geometry/core';
import { type Slice, discWidth, sliceCorners, sliceOffset, sliceStack, stackArea, triangleWidth } from '@/lib/geometry/area';
import { type Board, type View, makeBoard, useBoard } from '../shared/board';
import { INK, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * Cavalieri's principle: slide the slices of a stack sideways, straight or in
 * an S, and its area does not change, because every slice keeps its width.
 */

type ShapeName = 'triangle' | 'circle';
type Mode = 'shear' | 'bend';

const R = 1.6;
const SHAPES: Record<ShapeName, { width: (y: number) => number; yMin: number; yMax: number; exact: number; exactLabel: string; view: View }> = {
  triangle: {
    width: triangleWidth(4, 3),
    yMin: 0,
    yMax: 3,
    exact: 6,
    exactLabel: 'exact: ½ × base × height = ½ × 4 × 3',
    view: { xMin: -4.4, xMax: 4.4, yMin: -0.6, yMax: 3.6 },
  },
  circle: {
    width: discWidth(R),
    yMin: -R,
    yMax: R,
    exact: Math.PI * R * R,
    exactLabel: 'exact: πr², with r = 1.6',
    view: { xMin: -4, xMax: 4, yMin: -2.1, yMax: 2.1 },
  },
};

const SHAPE_OPTIONS: { value: ShapeName; label: string }[] = [
  { value: 'triangle', label: 'Triangle' },
  { value: 'circle', label: 'Circle' },
];
const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'shear', label: 'Slide in a straight slant' },
  { value: 'bend', label: 'Bend into an S' },
];

const MAX_SLIDE = 2;

/** The smooth outline of the stack as the slices get thinner: each height's chord, slid by the offset. */
function outline(width: (y: number) => number, centre: (y: number) => number, yMin: number, yMax: number): Vec[] {
  const steps = 160;
  const left: Vec[] = [];
  const right: Vec[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = yMin + ((yMax - yMin) * i) / steps;
    const half = width(y) / 2;
    left.push(vec(centre(y) - half, y));
    right.push(vec(centre(y) + half, y));
  }
  return [...left, ...right.reverse()];
}

function drawStack(b: Board, slices: Slice[], edge: Vec[], probe: number) {
  b.grid(1);
  const baseY = slices[0]?.y0 ?? 0;
  b.segment(vec(b.visible.xMin, baseY), vec(b.visible.xMax, baseY), { colour: INK.axis, width: 1 });
  const thin = slices.length > 80;
  for (const s of slices) b.polygon(sliceCorners(s), { fill: INK.areaSoft, colour: thin ? 'none' : INK.area, width: 0.75 });
  b.polygon(edge, { colour: INK.exact, width: 1.5, dash: [6, 4] });
  const s = slices[probe];
  if (s) {
    b.polygon(sliceCorners(s), { colour: INK.accent, width: 2, fill: INK.accentSoft });
    b.text(vec(s.x1, (s.y0 + s.y1) / 2), `width ${fixed(s.x1 - s.x0, 2)}`, { colour: INK.accent, dx: 8, dy: 4 });
  }
}

export function CavalieriPanel() {
  const [shape, setShape] = useState<ShapeName>('triangle');
  const [mode, setMode] = useState<Mode>('shear');
  const [slide, setSlide] = useState(1.2);
  const [n, setN] = useState(12);
  const [touched, setTouched] = useState(false);
  const S = SHAPES[shape];
  const handleY = mode === 'shear' ? S.yMax : S.yMin + (S.yMax - S.yMin) / 4;
  const offset = sliceOffset(mode, slide, S.yMin, S.yMax);
  const straight = sliceStack(S.width, () => 0, S.yMin, S.yMax, n);
  const slid = sliceStack(S.width, offset, S.yMin, S.yMax, n);
  const probe = Math.floor(n * 0.3);

  const leftRef = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, S.view);
      drawStack(b, straight, outline(S.width, () => 0, S.yMin, S.yMax), probe);
    },
    [shape, n],
  );

  const { ref, setPoints, bind } = useBoard<'S'>({
    view: S.view,
    initial: { S: vec(slide, handleY) },
    constrain: (_id, p) => {
      const x = Math.round(clamp(p.x, -MAX_SLIDE, MAX_SLIDE) * 100) / 100;
      setSlide(x);
      return vec(x, handleY);
    },
    onDragEnd: () => setTouched(true),
    deps: [shape, mode, slide, n, touched],
    draw: (b, pts) => {
      drawStack(b, slid, outline(S.width, offset, S.yMin, S.yMax), probe);
      b.handle(pts.S);
      if (!touched) b.text(pts.S, 'drag sideways', { colour: INK.handle, align: 'center', dy: -16 });
    },
  });

  // Keep the handle where the slider puts it.
  useEffect(() => setPoints({ S: vec(slide, handleY) }), [slide, handleY, setPoints]);

  const leftArea = stackArea(straight);
  const rightArea = stackArea(slid);

  return (
    <>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SHAPE_OPTIONS} value={shape} onValueChange={setShape} aria-label="Shape" />
          <OptionGroup options={MODE_OPTIONS} value={mode} onValueChange={setMode} aria-label="How the slices slide" />
        </div>
      </DemoControls>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <div>
          <p className="px-3 pt-2 text-xs text-slate-400">The stack, straight</p>
          <canvas ref={leftRef} className="h-[240px] w-full md:h-[300px]" role="img" aria-label={`A ${shape} cut into ${n} horizontal slices, stacked straight. Stack area ${fixed(leftArea, 3)} square units.`} />
        </div>
        <div>
          <p className="px-3 pt-2 text-xs text-slate-400">The same slices, slid sideways</p>
          <canvas
            ref={ref}
            {...bind}
            className="h-[240px] w-full touch-none md:h-[300px]"
            aria-label={`The same ${n} slices slid sideways by up to ${fixed(Math.abs(slide), 2)} units. Stack area ${fixed(rightArea, 3)} square units. Drag the blue handle sideways, or focus the picture and use the arrow keys.`}
          />
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label={mode === 'shear' ? 'How far the top slides' : 'How far the S bends'}
            value={slide}
            displayValue={`${fixed(slide, 2)} units`}
            min={-MAX_SLIDE}
            max={MAX_SLIDE}
            step={0.01}
            onValueChange={setSlide}
          />
          <LabeledSlider label="Number of slices" value={n} displayValue={String(n)} min={5} max={200} step={1} onValueChange={setN} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="straight stack, measured" value={fixed(leftArea, 3)} />
          <DemoStat label="slid stack, measured" value={fixed(rightArea, 3)} />
          <DemoStat label={S.exactLabel} value={fixed(S.exact, 3)} tone="teal" />
          <DemoStat label="stack minus exact" value={fixed(leftArea - S.exact, 3)} />
        </div>
        <Legend>
          <Key colour={INK.area}>slices</Key>
          <Key colour={INK.accent}>one slice, the same width in both</Key>
          <Key colour={INK.exact} dashed>
            the smooth shape
          </Key>
          <Key colour={INK.handle}>drag</Key>
        </Legend>
        <DemoNote>
          Lengths in units, areas in square units, each stack’s area added up slice by slice from the rectangles as drawn.
          Each slice is as wide as the shape at the slice’s middle height. Sliding never changes a stack’s area; more slices
          only bring the stepped edge closer to the smooth one.
          {shape === 'triangle' && ' For a straight-sided triangle the steps happen to balance exactly, so even five slices give 6.'}
        </DemoNote>
      </DemoControls>
    </>
  );
}
