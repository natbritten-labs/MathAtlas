'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { dist, polygonArea, vec } from '@/lib/geometry/core';
import { type ProofKind, altitudeSplit, piecesArea, proofBounds, proofFigure } from '@/lib/geometry/pythagoras';
import { makeBoard, useBoard } from '../shared/board';
import { INK, SIDES, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { PIECE_FILL, drawProof } from './drawProof';

/**
 * Five proofs of Pythagoras' theorem, each an animation of pieces that slide,
 * swing or shear, built on the right triangle the reader shapes beside it.
 */

const PROOFS: { value: ProofKind; label: string }[] = [
  { value: 'rearrangement', label: 'Rearrangement' },
  { value: 'behold', label: '“Behold!”' },
  { value: 'windmill', label: 'Euclid’s windmill' },
  { value: 'garfield', label: 'Garfield’s trapezoid' },
  { value: 'similar', label: 'Similar triangles' },
];

/** Seconds for the whole animation. */
const DURATION: Record<ProofKind, number> = { rearrangement: 6, behold: 5, windmill: 9, garfield: 3, similar: 5 };

const REF_VIEW = { xMin: -0.9, xMax: 5.4, yMin: -0.9, yMax: 5.4 };
const LEG_MIN = 1;
const LEG_MAX = 4.6;

/** Keep a leg in range, snapping to a whole number when it is within a hair of one. */
function leg(v: number): number {
  const x = clamp(v, LEG_MIN, LEG_MAX);
  return Math.abs(x - Math.round(x)) < 0.06 ? Math.round(x) : x;
}

function stageText(kind: ProofKind, t: number): string {
  if (t <= 0) {
    return {
      rearrangement: 'Four copies of the triangle in a square of side a + b. What they leave uncovered is the square on c.',
      behold: 'The square on c, cut into four copies of the triangle and a small square in the middle.',
      windmill: 'Squares on all three sides. The dashed line is the altitude from the right angle, carried across the square on c.',
      garfield: 'One triangle. A copy of it is about to turn a quarter turn.',
      similar: 'The altitude from the right angle cuts the triangle into two smaller triangles.',
    }[kind];
  }
  if (t >= 1) {
    return {
      rearrangement: 'The same four triangles in the same square now leave the squares on a and b uncovered. So c² = a² + b².',
      behold: 'The same five pieces make two a × b rectangles and the small square: c² = (b − a)² + 2ab = a² + b².',
      windmill: 'The squares on a and b, sheared and turned with their areas kept, fill the square on c exactly.',
      garfield: 'A trapezoid: ½(a + b)(a + b) = 2 × ½ab + ½c². Multiply out and c² = a² + b².',
      similar: 'Each small triangle is the big one in miniature, so a/c = p/a and b/c = q/b: a² = cp, b² = cq, and a² + b² = c(p + q) = c².',
    }[kind];
  }
  switch (kind) {
    case 'rearrangement':
      return 'Sliding the triangles, one at a time. Nothing is stretched, so the uncovered area cannot change.';
    case 'behold':
      return t < 0.5 ? 'One triangle swings out round a corner of the square…' : '…and a second swings round the opposite way.';
    case 'windmill': {
      const step = Math.min(2, Math.floor(((2 * t) % 1) * 3));
      const which = t < 0.5 ? 'a' : 'b';
      return [
        `Shear the square on ${which}: its far side slides along its own line, so the area stays ${which}².`,
        `Turn the parallelogram a quarter turn about ${which === 'a' ? 'B' : 'A'}.`,
        `Shear it again along the altitude: it becomes a rectangle inside the square on c, still of area ${which}².`,
      ][step];
    }
    case 'garfield':
      return 'The copy turns a quarter turn about a point above the triangle.';
    case 'similar':
      return 'Each small triangle tumbles, without stretching, to lie on its own hypotenuse.';
  }
}

export function FourProofs() {
  const [kind, setKind] = useState<ProofKind>('rearrangement');
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [touched, setTouched] = useState(false);
  const tRef = useRef(t);
  tRef.current = t;

  const { ref, points, bind } = useBoard({
    view: REF_VIEW,
    initial: { A: vec(0, 4), B: vec(3, 0) },
    constrain: (id, p) => (id === 'A' ? vec(0, leg(p.y)) : vec(leg(p.x), 0)),
    onDragEnd: () => setTouched(true),
    deps: [touched],
    draw: (b, pts) => {
      const C = vec(0, 0);
      b.grid(1);
      b.axes(1);
      b.polygon([C, pts.B, pts.A], { fill: PIECE_FILL, colour: 'none' });
      b.segment(C, pts.B, { colour: SIDES[0], width: 3 });
      b.segment(C, pts.A, { colour: SIDES[1], width: 3 });
      b.segment(pts.A, pts.B, { colour: SIDES[2], width: 3 });
      b.angle(C, pts.B, pts.A, { colour: INK.angle, radiusPx: 14 });
      const a = dist(C, pts.B);
      const bb = dist(C, pts.A);
      const c = dist(pts.A, pts.B);
      b.text(vec(a / 2, 0), `a = ${fixed(a, 2)}`, { colour: SIDES[0], align: 'center', dy: 18 });
      b.text(vec(0, bb / 2), `b = ${fixed(bb, 2)}`, { colour: SIDES[1], align: 'left', dx: 8, dy: 4 });
      b.text(vec(a / 2, bb / 2), `c = ${fixed(c, 2)}`, { colour: SIDES[2], align: 'left', dx: 10, dy: -8 });
      b.handle(pts.A, 'A');
      b.handle(pts.B, 'B');
      if (!touched) b.text(vec(REF_VIEW.xMax, REF_VIEW.yMax), 'Drag the blue corners', { colour: INK.handle, align: 'right', dx: -6, dy: 12 });
    },
  });

  // Measured off the triangle the reader drew.
  const C0 = vec(0, 0);
  const a = dist(C0, points.B);
  const b = dist(C0, points.A);
  const c = dist(points.A, points.B);

  const bounds = useMemo(() => proofBounds(kind, a, b), [kind, a, b]);
  const figure = proofFigure(kind, a, b, t);

  const proofRef = useCanvas(
    (ctx, width, height) => {
      if (!figure || !bounds) return;
      const span = Math.max(bounds.xMax - bounds.xMin, bounds.yMax - bounds.yMin);
      const pad = 0.09 * span;
      const board = makeBoard(ctx, width, height, {
        xMin: bounds.xMin - pad,
        xMax: bounds.xMax + pad,
        yMin: bounds.yMin - pad,
        yMax: bounds.yMax + pad,
      });
      drawProof(board, kind, figure, t);
    },
    [kind, a, b, t],
  );

  useAnimationLoop((dt) => {
    const next = tRef.current + dt / DURATION[kind];
    if (next >= 1) {
      setT(1);
      setRunning(false);
    } else setT(next);
  }, running);

  const choose = (next: ProofKind) => {
    setKind(next);
    setT(0);
    setRunning(false);
  };

  const stats = (() => {
    if (!figure) return [];
    switch (kind) {
      case 'rearrangement': {
        const big = Math.abs(polygonArea(figure.frames[0]));
        const covered = piecesArea(figure.pieces);
        return [
          { label: 'big square (a + b)^2', value: fixed(big, 2) },
          { label: 'four triangles, 4 × ½ab', value: fixed(covered, 2) },
          { label: 'uncovered area', value: fixed(big - covered, 2), tone: 'emerald' as const },
        ];
      }
      case 'behold':
        return [
          { label: 'five pieces together', value: fixed(piecesArea(figure.pieces), 2), tone: 'emerald' as const },
          { label: `${a <= b ? '(b − a)^2' : '(a − b)^2'} + 2ab`, value: fixed((b - a) ** 2 + 2 * a * b, 2) },
        ];
      case 'windmill': {
        const [pa, pb] = figure.pieces.map((p) => Math.abs(polygonArea(p.points)));
        return [
          { label: 'area of the moving piece from a^2', value: fixed(pa, 2), tone: 'cyan' as const },
          { label: 'area of the moving piece from b^2', value: fixed(pb, 2), tone: 'rose' as const },
        ];
      }
      case 'garfield': {
        const trapezoid = Math.abs(polygonArea(figure.frames[0]));
        const parts = piecesArea(figure.pieces) + Math.abs(polygonArea(figure.end[0].points));
        return [
          { label: 'trapezoid, ½(a + b)(a + b)', value: fixed(trapezoid, 2) },
          { label: 'triangles, 2 × ½ab + ½c^2', value: fixed(parts, 2), tone: 'emerald' as const },
        ];
      }
      case 'similar': {
        const split = altitudeSplit(a, b);
        if (!split) return [];
        return [
          { label: 'p (from H to B)', value: fixed(split.p, 2) },
          { label: 'c × p', value: fixed(split.c * split.p, 2), tone: 'cyan' as const },
          { label: 'q (from A to H)', value: fixed(split.q, 2) },
          { label: 'c × q', value: fixed(split.c * split.q, 2), tone: 'rose' as const },
        ];
      }
    }
  })();

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={PROOFS} value={kind} onValueChange={choose} aria-label="Proof" />
      </DemoControls>
      <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[230px] w-full touch-none md:h-[380px]"
          aria-label={`Your right triangle, legs a = ${fixed(a, 2)} and b = ${fixed(b, 2)}. Drag corner B along the floor and corner A up the wall to reshape it, or focus the picture and use the arrow keys; Space switches corners.`}
        />
        <canvas
          ref={proofRef}
          className="h-[340px] w-full md:h-[380px]"
          role="img"
          aria-label={`${PROOFS.find((p) => p.value === kind)?.label} proof, ${Math.round(t * 100)}% of the way through. ${stageText(kind, t)}`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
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
        </div>
        <LabeledSlider
          label="How far through the proof"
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
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="a^2" value={fixed(a * a, 2)} tone="cyan" />
          <DemoStat label="b^2" value={fixed(b * b, 2)} tone="rose" />
          <DemoStat label="a^2 + b^2" value={fixed(a * a + b * b, 2)} />
          <DemoStat label="c^2 (c measured)" value={fixed(c * c, 2)} tone="amber" />
        </div>
        {stats.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <DemoStat key={s.label} label={s.label} value={s.value} tone={s.tone} />
            ))}
          </div>
        )}
        <Legend>
          <Key colour={SIDES[0]}>side a</Key>
          <Key colour={SIDES[1]}>side b</Key>
          <Key colour={SIDES[2]}>hypotenuse c</Key>
          <Key colour={INK.handle}>drag</Key>
          <Key colour={INK.construct} dashed>
            altitude, regions
          </Key>
        </Legend>
        <DemoNote>
          Lengths are in units, measured from your triangle; areas are in square units. The copies of the triangle are drawn
          dark with their sides in the colours of a, b and c, so you can see each one is the same triangle. The pieces only
          slide, turn or (in Euclid’s proof) shear, and none of these changes an area.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
