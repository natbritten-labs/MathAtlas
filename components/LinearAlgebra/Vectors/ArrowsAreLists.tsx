'use client';

import React, { useEffect, useState } from 'react';
import { type Vec as P, vec } from '@/lib/geometry/core';
import { norm, vAdd, vScale, vSub } from '@/lib/linear-algebra/dense';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { type View, useBoard } from '@/components/Geometry/shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Column, EquationRow, Op, arr, clampBox, fitAround, gridStep, namedVector, pt, roundTo, sameView, show } from './shared';

/**
 * Arrows are lists: drag two arrows u and v from the origin and watch their columns of numbers follow.
 * Add them tip to tail (the parallelogram), subtract them, or scale one by a number from −3 to 3.
 */

type Mode = 'add' | 'subtract' | 'scale';
type Id = 'u' | 'v';

const MODES: { value: Mode; label: string }[] = [
  { value: 'add', label: 'Add u + v' },
  { value: 'subtract', label: 'Subtract u − v' },
  { value: 'scale', label: 'Scale c·u' },
];

const BASE: View = { xMin: -5, xMax: 5, yMin: -4, yMax: 4 };
const BOX = { x: 4.5, y: 3.5 };
const INITIAL: Record<Id, P> = { u: vec(3, 1), v: vec(1, 2) };

export function ArrowsAreLists() {
  const [mode, setMode] = useState<Mode>('add');
  const [c, setC] = useState(2);
  const [snap, setSnap] = useState(true);
  const [legs, setLegs] = useState(true);
  const [view, setView] = useState<View>(BASE);

  const result = (u: number[], v: number[]): number[] =>
    mode === 'add' ? vAdd(u, v) : mode === 'subtract' ? vSub(u, v) : vScale(u, c);

  const { ref, points, setPoints, active, bind } = useBoard<Id>({
    view,
    initial: INITIAL,
    draggable: (id) => mode !== 'scale' || id === 'u',
    constrain: (_id, p) => {
      const q = clampBox(p, BOX);
      return snap ? vec(roundTo(q.x, 0.5), roundTo(q.y, 0.5)) : q;
    },
    draw: (b, pts) => {
      const O = vec(0, 0);
      const u = arr(pts.u);
      const v = arr(pts.v);
      const r = pt(result(u, v));
      b.grid(gridStep(b.visible), INK.gridBefore);
      b.axes(1);

      if (legs) {
        // The list behind the arrow: walk along x, then up y.
        const corner = vec(r.x, 0);
        b.segment(O, corner, { colour: INK.image, width: 1.2, dash: [3, 4] });
        b.segment(corner, r, { colour: INK.image, width: 1.2, dash: [3, 4] });
        if (Math.abs(r.x) > 0.3) b.text(vec(r.x / 2, 0), show(r.x), { colour: INK.image, align: 'center', dy: r.y >= 0 ? 14 : -8 });
        if (Math.abs(r.y) > 0.3) b.text(vec(r.x, r.y / 2), show(r.y), { colour: INK.image, align: r.x >= 0 ? 'left' : 'right', dx: r.x >= 0 ? 6 : -6 });
      }

      if (mode === 'add') {
        b.polygon([O, pts.u, r, pts.v], { colour: 'none', fill: INK.areaSoft });
        namedVector(b, pts.u, r, INK.e2, '', { dash: true });
        namedVector(b, pts.v, r, INK.e1, '', { dash: true });
        namedVector(b, O, r, INK.image, 'u + v', { width: 3, coords: true });
        namedVector(b, O, pts.u, INK.e1, 'u', { coords: true });
        namedVector(b, O, pts.v, INK.e2, 'v', { coords: true });
      } else if (mode === 'subtract') {
        const negTip = vec(pts.u.x - pts.v.x, pts.u.y - pts.v.y);
        // u − v is the arrow from the tip of v to the tip of u, moved back to the origin.
        namedVector(b, pts.v, pts.u, INK.image, '', { dash: true });
        b.polygon([O, pts.v, pts.u, negTip], { colour: 'none', fill: INK.areaSoft });
        namedVector(b, O, negTip, INK.image, 'u − v', { width: 3, coords: true });
        namedVector(b, O, pts.u, INK.e1, 'u', { coords: true });
        namedVector(b, O, pts.v, INK.e2, 'v', { coords: true });
      } else {
        // The whole line of multiples of u, which c·u slides along.
        if (norm(u) > 1e-9) b.line(O, pts.u, { colour: INK.accentSoft, width: 6 });
        namedVector(b, O, pts.u, INK.e1, 'u', { coords: true, width: 2 });
        namedVector(b, O, r, INK.image, `${show(c)}·u`, { width: 3, coords: true });
      }
      b.point(O, INK.text, 3);
      b.handle(pts.u, undefined, INK.e1);
      if (mode !== 'scale') b.handle(pts.v, undefined, INK.e2);
    },
    deps: [mode, c, snap, legs, view],
  });

  // Snap existing points to the half-grid when snapping is switched on.
  useEffect(() => {
    if (!snap) return;
    setPoints((old) => ({
      u: vec(roundTo(old.u.x, 0.5), roundTo(old.u.y, 0.5)),
      v: vec(roundTo(old.v.x, 0.5), roundTo(old.v.y, 0.5)),
    }));
  }, [snap, setPoints]);

  const u = arr(points.u);
  const v = arr(points.v);
  const r = result(u, v);

  // Zoom out to fit the result (a sum or 3·u can leave the starting view), but never during a drag.
  useEffect(() => {
    if (active) return;
    const next = fitAround([points.u, points.v, pt(r)], BASE);
    setView((old) => (sameView(old, next) ? old : next));
    // r is derived from points, mode and c.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, mode, c, active]);

  const lu = norm(u);
  const lv = norm(v);
  const lr = norm(r);

  let story: React.ReactNode;
  if (mode === 'add') {
    story = (
      <>
        Walk along u, then along v (or v first, then u: the other side of the parallelogram): you end at the same point. In numbers, the
        first entries add and the second entries add: {show(u[0])} + {show(v[0])} = {show(r[0])} and {show(u[1])} + {show(v[1])} ={' '}
        {show(r[1])}. The sum is never longer than |u| + |v| = {show(lu + lv)}; here it is {show(lr)}.
      </>
    );
  } else if (mode === 'subtract') {
    story = (
      <>
        u − v is the arrow that goes from the tip of v to the tip of u (dashed), slid back to start at the origin. It is what you add to v
        to get u: v + (u − v) = u. Its length, {show(lr)}, is the distance between the two tips.
      </>
    );
  } else if (Math.abs(c) < 1e-9) {
    story = <>c = 0 shrinks u to the zero vector: an arrow of length 0, the list (0, 0). It has no direction.</>;
  } else if (c < 0) {
    story = (
      <>
        A negative c flips u to point the other way and stretches it by |c| = {show(Math.abs(c))}. Every entry is multiplied by c, so the
        arrow stays on the same line through the origin.
      </>
    );
  } else {
    story = (
      <>
        Multiplying by c = {show(c)} multiplies every entry by {show(c)} and the length by {show(c)}: {show(lu)} × {show(c)} ={' '}
        {show(lr)}. The direction does not change{c < 1 ? ', though the arrow shrinks' : ''}.
      </>
    );
  }
  if (lu < 1e-9 && mode === 'scale') story = <>u is the zero vector, so every multiple of it is the zero vector too. Drag u away from the origin.</>;

  const resultName = mode === 'add' ? 'u + v' : mode === 'subtract' ? 'u − v' : 'c·u';

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={MODES} value={mode} onValueChange={setMode} aria-label="Operation" />
      </DemoControls>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label={`Arrows from the origin: u to (${show(u[0])}, ${show(u[1])})${mode === 'scale' ? '' : ` and v to (${show(v[0])}, ${show(v[1])})`}, with ${resultName} to (${show(r[0])}, ${show(r[1])}). Drag the arrow tips, or focus the picture and use the arrow keys, with Space to pick the next arrow.`}
      />
      <DemoControls>
        <EquationRow label={`${resultName} written as columns of numbers`}>
          {mode === 'scale' ? (
            <>
              <span className="font-mono text-base" style={{ color: INK.image }}>
                {show(c)}
              </span>
              <Op>·</Op>
              <Column v={u} colour={INK.e1} />
            </>
          ) : (
            <>
              <Column v={u} colour={INK.e1} />
              <Op>{mode === 'add' ? '+' : '−'}</Op>
              <Column v={v} colour={INK.e2} />
            </>
          )}
          <Op>=</Op>
          <Column v={r} colour={INK.image} />
        </EquationRow>
        {mode === 'scale' && (
          <LabeledSlider label="Scale factor c" value={c} displayValue={show(c)} min={-3} max={3} step={0.1} onValueChange={(x) => setC(roundTo(x, 0.1))} />
        )}
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={snap} onPressedChange={setSnap}>
            Snap to half-units
          </ToggleButton>
          <ToggleButton pressed={legs} onPressedChange={setLegs}>
            Show the entries as steps
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`(${show(u[0])}, ${show(u[1])})`} label="u: entries" tone="cyan" />
          <DemoStat value={mode === 'scale' ? show(c) : `(${show(v[0])}, ${show(v[1])})`} label={mode === 'scale' ? 'c' : 'v: entries'} tone="amber" />
          <DemoStat value={`(${show(r[0])}, ${show(r[1])})`} label={`${resultName}: entries`} />
          <DemoStat value={show(lr)} label={`length |${resultName}|`} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={show(lu)} label="length |u|" tone="cyan" />
          {mode !== 'scale' && <DemoStat value={show(lv)} label="length |v|" tone="amber" />}
          {mode === 'scale' && <DemoStat value={`${show(Math.abs(c))} × ${show(lu)}`} label="|c| × |u|, the same" />}
        </div>
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.e1}>u</Key>
          {mode !== 'scale' && <Key colour={INK.e2}>v</Key>}
          <Key colour={INK.image}>{resultName}</Key>
          {legs && (
            <Key colour={INK.image} dashed>
              its entries as steps along x and y
            </Key>
          )}
        </Legend>
        <DemoNote>
          Every arrow starts at the origin, and its tip is the point whose coordinates are its entries; its length is √(x² + y²) by
          Pythagoras. Dashed arrows are copies moved tip to tail. The picture zooms out when the result needs more room.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
