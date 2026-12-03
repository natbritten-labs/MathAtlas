'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { type Vec, vec } from '@/lib/geometry/core';
import { euclidTriple, primitiveTriples } from '@/lib/geometry/pythagoras';
import { fitView, makeBoard } from '../shared/board';
import { INK, SERIES, SIDES, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { group } from './format';

/**
 * Euclid's formula on a lattice, and every primitive triple with c ≤ 300 as
 * a point (a, b): they fall on parabolas, one for each n.
 */

const M_MAX = 9;
const SCATTER_MAX = 300;
const SCATTER_VIEW = { xMin: -34, xMax: 318, yMin: -30, yMax: 318 };
const TRIPLES = primitiveTriples(SCATTER_MAX);
/** Each primitive triple both ways round, as a point. */
const DOTS = TRIPLES.flatMap((t) => [
  { p: vec(t.a, t.b), t },
  { p: vec(t.b, t.a), t },
]);

/** A grid spacing giving at most about 14 lines across `span`. */
function gridStep(span: number): number {
  for (const s of [1, 2, 5, 10, 20, 25, 50]) if (span / s <= 14) return s;
  return 100;
}

export function TriplesPanel() {
  const [m, setM] = useState(2);
  const [n, setN] = useState(1);
  const [families, setFamilies] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const triple = euclidTriple(m, n)!;
  const { a, b, c } = triple;

  const latticeRef = useCanvas(
    (ctx, width, height) => {
      const L = Math.max(a, b);
      const board = makeBoard(ctx, width, height, { xMin: -0.14 * L, xMax: a + 0.16 * L, yMin: -0.14 * L, yMax: b + 0.1 * L });
      const step = gridStep(L);
      board.grid(step);
      board.axes(step);
      if (step === 1 && board.scale > 6) {
        const { visible } = board;
        for (let x = Math.ceil(visible.xMin); x <= visible.xMax; x++)
          for (let y = Math.ceil(visible.yMin); y <= visible.yMax; y++) board.point(vec(x, y), INK.dim, 1.6);
      }
      const O = vec(0, 0);
      const A = vec(a, 0);
      const B = vec(0, b);
      board.polygon([O, A, B], { fill: 'rgba(52, 211, 153, 0.12)', colour: 'none' });
      board.segment(O, A, { colour: SIDES[0], width: 3 });
      board.segment(O, B, { colour: SIDES[1], width: 3 });
      board.segment(A, B, { colour: SIDES[2], width: 3 });
      // One mark per unit along the hypotenuse, when they can be told apart: a whole number of them.
      if (board.scale >= 5) {
        const u = vec(-a / c, b / c);
        const nrm = vec(b / c, a / c);
        for (let k = 1; k < c; k++) {
          const p = vec(a + u.x * k, u.y * k);
          board.segment(vec(p.x - nrm.x * (3 / board.scale), p.y - nrm.y * (3 / board.scale)), vec(p.x + nrm.x * (3 / board.scale), p.y + nrm.y * (3 / board.scale)), { colour: SIDES[2], width: 1.2 });
        }
      }
      board.angle(O, A, B, { colour: INK.angle, radiusPx: 14 });
      [O, A, B].forEach((p) => board.point(p, INK.result, 4));
      board.text(vec(a / 2, 0), `a = ${a}`, { colour: SIDES[0], align: 'center', dy: 20 });
      board.text(vec(0, b / 2), `b = ${b}`, { colour: SIDES[1], align: 'left', dx: 8, dy: 4 });
      board.text(vec(a / 2, b / 2), `c = ${c}`, { colour: SIDES[2], align: 'left', dx: 12, dy: -10 });
    },
    [a, b, c],
  );

  // The current triple reduced to lowest terms, to mark it among the primitive ones.
  const reduced = useMemo(() => ({ a: a / triple.factor, b: b / triple.factor, c: c / triple.factor }), [a, b, c, triple.factor]);
  const selectedDot = (d: { t: { a: number; b: number } }) => d.t.a === reduced.a && d.t.b === reduced.b;

  const scatterRef = useCanvas(
    (ctx, width, height) => {
      const board = makeBoard(ctx, width, height, SCATTER_VIEW);
      board.grid(50);
      board.axes(50);
      for (let v = 50; v <= SCATTER_MAX; v += 50) {
        board.text(vec(v, 0), String(v), { colour: INK.muted, align: 'center', dy: 14 });
        board.text(vec(0, v), String(v), { colour: INK.muted, align: 'right', dx: -6, dy: 4 });
      }
      board.text(vec(SCATTER_MAX, 0), 'a', { colour: SIDES[0], align: 'right', dy: -8 });
      board.text(vec(0, SCATTER_MAX), 'b', { colour: SIDES[1], dx: 8, dy: 6 });
      if (families) {
        for (let k = 1; k <= 12; k++) {
          const curve: Vec[] = [];
          const mirror: Vec[] = [];
          for (let mm = k; mm * mm + k * k <= 2 * SCATTER_MAX; mm += 0.05) {
            curve.push(vec(mm * mm - k * k, 2 * mm * k));
            mirror.push(vec(2 * mm * k, mm * mm - k * k));
          }
          const colour = SERIES[(k - 1) % SERIES.length];
          board.ctx.save();
          board.ctx.globalAlpha = 0.45;
          board.path(curve, { colour, width: 1.2 });
          board.path(mirror, { colour, width: 1.2, dash: [3, 3] });
          board.ctx.restore();
        }
      }
      DOTS.forEach((d) => board.point(d.p, d.t.c <= 100 ? INK.result : 'rgba(52, 211, 153, 0.7)', 3));
      DOTS.filter(selectedDot).forEach((d) => {
        board.circle(d.p, 7 / board.scale, { colour: INK.handle, width: 2 });
      });
      if (!triple.primitive && a <= SCATTER_MAX && b <= SCATTER_MAX) {
        board.circle(vec(a, b), 5 / board.scale, { colour: INK.measured, width: 1.5, dash: [3, 2] });
      }
      if (hover !== null) {
        const d = DOTS[hover];
        board.circle(d.p, 6 / board.scale, { colour: INK.text, width: 1.5 });
        board.text(d.p, `(${d.p.x}, ${d.p.y}, ${d.t.c})`, { colour: INK.text, align: d.p.x > 200 ? 'right' : 'left', dx: d.p.x > 200 ? -10 : 10, dy: -10 });
      }
    },
    [families, hover, reduced, triple.primitive, a, b],
  );

  const nearest = (e: React.PointerEvent<HTMLCanvasElement>): number | null => {
    const r = e.currentTarget.getBoundingClientRect();
    const { toScreen } = fitView(SCATTER_VIEW, r.width, r.height);
    let best: number | null = null;
    let bestD = e.pointerType === 'mouse' ? 12 : 22;
    DOTS.forEach((d, i) => {
      const [sx, sy] = toScreen(d.p);
      const dd = Math.hypot(sx - (e.clientX - r.left), sy - (e.clientY - r.top));
      if (dd < bestD) {
        bestD = dd;
        best = i;
      }
    });
    return best;
  };

  const reason =
    triple.reason === 'primitive'
      ? `m and n have no common factor and one of them is even, so the triple is primitive: a, b and c share no factor.`
      : triple.reason === 'both odd'
        ? `m and n are both odd, so a, b and c are all even: this is ${triple.factor} × (${reduced.a}, ${reduced.b}, ${reduced.c}).`
        : `m and n share a factor, so a, b and c share the factor ${triple.factor}: this is ${triple.factor} × (${reduced.a}, ${reduced.b}, ${reduced.c}).`;

  return (
    <>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={latticeRef}
          className="h-[300px] w-full md:h-[340px]"
          role="img"
          aria-label={`The right triangle with legs ${a} and ${b} on a square grid; its hypotenuse is exactly ${c}.`}
        />
        <canvas
          ref={scatterRef}
          className="h-[320px] w-full md:h-[340px]"
          aria-label="Every primitive Pythagorean triple with hypotenuse up to 300, plotted as a point (a, b). Point at a dot to read its triple; tap it to load it into Euclid’s formula."
          onPointerMove={(e) => setHover(nearest(e))}
          onPointerLeave={() => setHover(null)}
          onPointerDown={(e) => {
            const i = nearest(e);
            setHover(i);
            if (i === null) return;
            const t = DOTS[i].t;
            setM(t.m);
            setN(t.n);
          }}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="m"
            value={m}
            min={2}
            max={M_MAX}
            step={1}
            onValueChange={(v) => {
              setM(v);
              setN((old) => Math.min(old, v - 1));
            }}
          />
          <LabeledSlider label="n (less than m)" value={n} min={1} max={m - 1} step={1} disabled={m === 2} onValueChange={setN} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="a = m^2 − n^2" value={a} tone="cyan" />
          <DemoStat label="b = 2mn" value={b} tone="rose" />
          <DemoStat label="c = m^2 + n^2" value={c} tone="amber" />
          <DemoStat label="a^2 + b^2 = c^2" value={`${group(a * a + b * b)} = ${group(c * c)}`} tone="emerald" />
        </div>
        <DemoCallout tone={triple.primitive ? 'emerald' : undefined}>{reason}</DemoCallout>
        <ToggleButton pressed={families} onPressedChange={setFamilies}>
          Show the curves of fixed n
        </ToggleButton>
        <Legend>
          <Key colour={INK.result}>primitive triple (a, b), both ways round</Key>
          <Key colour={INK.handle}>the triple from m and n</Key>
          {families && <Key colour={SERIES[0]}>m varies, n fixed (dashed: legs swapped)</Key>}
        </Legend>
        <DemoNote>
          The first picture is drawn on a grid of whole units; the marks along the hypotenuse are one unit apart, and there is a
          whole number of them. In the second, each dot is a primitive triple with c up to 300 ({TRIPLES.length} of them, each
          shown as (a, b) and (b, a)); point at one to read it, tap to load it.
        </DemoNote>
      </DemoControls>
    </>
  );
}
