'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, dist, distanceToSegment, midpoint, projectOntoLine, vec } from '@/lib/geometry/core';
import {
  type PolygonProblem,
  boundaryCount,
  boundaryLatticePoints,
  interiorLatticePoints,
  pickArea,
  polygonProblem,
  shoelaceTerms,
  sumTerms,
  windingCells,
} from '@/lib/geometry/area';
import { type Board, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * The shoelace formula, drawn: each edge and a reference point O make a
 * triangle that counts plus (emerald) or minus (rose), and the total is the
 * area wherever O is. A lattice mode adds Pick's theorem.
 */

const VIEW = { xMin: -6.6, xMax: 6.6, yMin: -4.6, yMax: 4.6 };
const X_LIM = 6;
const Y_LIM = 4;
const PLUS = '#34d399';
const MINUS = '#fb7185';

type Show = 'terms' | 'winding';
const SHOW_OPTIONS: { value: Show; label: string }[] = [
  { value: 'terms', label: 'Triangles from O' },
  { value: 'winding', label: 'What the edges enclose' },
];

const START: Record<string, Vec> = {
  P0: vec(-4, -2),
  P1: vec(2, -3),
  P2: vec(4, 1),
  P3: vec(0, 3),
  P4: vec(-3, 2),
  O: vec(-5, -3.5),
};
const START_ORDER = ['P0', 'P1', 'P2', 'P3', 'P4'];

const PROBLEM_TEXT: Record<PolygonProblem, string> = {
  'too-few': 'A polygon needs at least three corners.',
  coincident: 'Two corners are in the same place.',
  line: 'All the corners are in a line, so there is no area to measure.',
  fold: 'An edge doubles straight back along the one before it.',
  crossing: 'Self-crossing: the formula no longer measures area.',
};

const tenth = (x: number) => Math.round(x * 10) / 10;
const coord = (p: Vec, lattice: boolean) => `(${fixed(p.x, lattice ? 0 : 1)}, ${fixed(p.y, lattice ? 0 : 1)})`;

function fillCells(b: Board, cells: ReturnType<typeof windingCells>['cells'], sign: 1 | -1) {
  const { ctx } = b;
  for (const level of [1, 2, 3]) {
    ctx.beginPath();
    let any = false;
    for (const c of cells) {
      const w = Math.min(3, c.winding * sign);
      if (w !== level) continue;
      any = true;
      ctx.moveTo(...b.toScreen(vec(c.x0, c.lo[0])));
      ctx.lineTo(...b.toScreen(vec(c.x1, c.lo[1])));
      ctx.lineTo(...b.toScreen(vec(c.x1, c.hi[1])));
      ctx.lineTo(...b.toScreen(vec(c.x0, c.hi[0])));
      ctx.closePath();
    }
    if (!any) continue;
    ctx.save();
    ctx.globalAlpha = 0.3 * level;
    ctx.fillStyle = sign > 0 ? PLUS : MINUS;
    ctx.fill();
    ctx.restore();
  }
}

export function AnyPolygonFromItsCorners() {
  const [order, setOrder] = useState<string[]>(START_ORDER);
  const [lattice, setLattice] = useState(false);
  const [show, setShow] = useState<Show>('terms');
  const [selected, setSelected] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const nextId = useRef(5);
  const orderRef = useRef(order);
  orderRef.current = order;
  const latticeRef = useRef(lattice);
  latticeRef.current = lattice;

  const constrain = (id: string, p: Vec, all: Record<string, Vec>): Vec => {
    const q = vec(clamp(p.x, -X_LIM, X_LIM), clamp(p.y, -Y_LIM, Y_LIM));
    if (id === 'O') return vec(tenth(q.x), tenth(q.y));
    if (!latticeRef.current) return vec(tenth(q.x), tenth(q.y));
    const snapped = vec(Math.round(q.x), Math.round(q.y));
    // In lattice mode two corners may not share a point.
    const clash = orderRef.current.some((other) => other !== id && dist(all[other], snapped) < 1e-9);
    return clash ? all[id] : snapped;
  };

  const insertOnEdge = (index: number, at: Vec, all: Record<string, Vec>) => {
    const p = latticeRef.current ? vec(Math.round(at.x), Math.round(at.y)) : vec(tenth(at.x), tenth(at.y));
    if (orderRef.current.some((id) => dist(all[id], p) < 1e-9)) return null;
    const id = `P${nextId.current++}`;
    const next = [...orderRef.current];
    next.splice(index + 1, 0, id);
    setOrder(next);
    setSelected(id);
    return { ...all, [id]: p };
  };

  const pointsRef = useRef<Record<string, Vec>>(START);
  const { ref, points, setPoints, bind } = useBoard<string>({
    view: VIEW,
    initial: START,
    constrain,
    onTap: (p) => {
      const pts = orderRef.current.map((id) => pointsRef.current[id]);
      let best = -1;
      let bestD = 0.4;
      pts.forEach((a, i) => {
        const d = distanceToSegment(p, a, pts[(i + 1) % pts.length]);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best < 0) {
        setSelected(null);
        return;
      }
      const a = pts[best];
      const c = pts[(best + 1) % pts.length];
      const added = insertOnEdge(best, dist(a, c) > 1e-9 ? projectOntoLine(p, a, c) : a, pointsRef.current);
      if (added) {
        setPoints(added);
        setTouched(true);
      }
    },
    onDragEnd: (id) => {
      setTouched(true);
      if (id !== 'O') setSelected(id);
    },
    deps: [order, lattice, show, selected, touched],
    draw: (b, all) => {
      const pts = orderRef.current.map((id) => all[id]);
      const O = all.O;
      b.grid(1);
      b.axes(1);
      const problem = polygonProblem(pts);
      if (lattice) {
        for (let x = -X_LIM; x <= X_LIM; x++) for (let y = -Y_LIM; y <= Y_LIM; y++) b.point(vec(x, y), 'rgba(148, 163, 184, 0.35)', 1.5);
      }
      if (show === 'terms') {
        for (const term of shoelaceTerms(pts, O)) {
          if (Math.abs(term.value) < 1e-12) continue;
          const colour = term.value > 0 ? PLUS : MINUS;
          b.polygon([O, term.from, term.to], { fill: term.value > 0 ? 'rgba(52, 211, 153, 0.16)' : 'rgba(251, 113, 133, 0.16)', colour, width: 1, dash: [3, 3] });
        }
        for (const p of pts) b.segment(O, p, { colour: INK.construct, width: 0.75 });
      } else {
        const { cells } = windingCells(pts);
        fillCells(b, cells, 1);
        fillCells(b, cells, -1);
      }
      // The polygon, with an arrow on each edge for its direction.
      b.polygon(pts, { colour: problem === 'crossing' ? MINUS : INK.measured, width: 2.5 });
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        const len = dist(p, q);
        if (len * b.scale < 30) return;
        const m = midpoint(p, q);
        const u = vec(((q.x - p.x) / len) * (9 / b.scale), ((q.y - p.y) / len) * (9 / b.scale));
        b.arrow(vec(m.x - u.x, m.y - u.y), vec(m.x + u.x, m.y + u.y), INK.measured, 2);
      });
      if (lattice && problem === null) {
        for (const p of interiorLatticePoints(pts)) b.point(p, INK.result, 4);
        const { ctx } = b;
        for (const p of boundaryLatticePoints(pts)) {
          const [x, y] = b.toScreen(p);
          ctx.save();
          ctx.strokeStyle = INK.area;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 9, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.restore();
        }
      }
      orderRef.current.forEach((id, i) => {
        const p = all[id];
        if (id === selected) {
          const [x, y] = b.toScreen(p);
          b.ctx.save();
          b.ctx.strokeStyle = INK.handle;
          b.ctx.lineWidth = 2;
          b.ctx.beginPath();
          b.ctx.arc(x, y, 12, 0, 2 * Math.PI);
          b.ctx.stroke();
          b.ctx.restore();
        }
        b.handle(p, `P_${i + 1}`);
      });
      b.handle(O, 'O', INK.other);
      if (!touched) b.text(vec(b.visible.xMax, b.visible.yMax), 'Drag the corners or O; tap an edge to add a corner', { colour: INK.handle, align: 'right', dx: -8, dy: 16 });
    },
  });
  pointsRef.current = points;

  const pts = order.map((id) => points[id]);
  const terms = shoelaceTerms(pts, points.O);
  const signed = sumTerms(terms);
  const problem = polygonProblem(pts);
  const winding = windingCells(pts);
  const interior = lattice && problem === null ? interiorLatticePoints(pts).length : null;
  const boundary = lattice && problem === null ? boundaryCount(pts) : null;

  const toggleLattice = (on: boolean) => {
    setLattice(on);
    if (!on) return;
    // Snap every corner to the grid, nudging any that would land on another.
    setPoints((old) => {
      const next = { ...old };
      const used: Vec[] = [];
      for (const id of orderRef.current) {
        let p = vec(Math.round(old[id].x), Math.round(old[id].y));
        for (let k = 0; used.some((u) => dist(u, p) < 1e-9) && k < 40; k++) {
          p = vec(clamp(p.x + ((k % 3) - 1), -X_LIM, X_LIM), clamp(p.y + (k % 2 ? 1 : -1), -Y_LIM, Y_LIM));
        }
        used.push(p);
        next[id] = p;
      }
      return next;
    });
  };

  const removeSelected = () => {
    if (!selected || order.length <= 3) return;
    setOrder(order.filter((id) => id !== selected));
    setPoints((old) => {
      const next = { ...old };
      delete next[selected];
      return next;
    });
    setSelected(null);
  };

  const addCorner = () => {
    // Split the edge after the selected corner, or the longest edge.
    let index = selected ? order.indexOf(selected) : -1;
    if (index < 0) {
      let longest = -1;
      pts.forEach((p, i) => {
        const d = dist(p, pts[(i + 1) % pts.length]);
        if (d > longest) {
          longest = d;
          index = i;
        }
      });
    }
    const added = insertOnEdge(index, midpoint(pts[index], pts[(index + 1) % pts.length]), points);
    if (added) setPoints(added);
  };

  const reset = () => {
    setOrder(START_ORDER);
    nextId.current = 5;
    setSelected(null);
    setPoints(START);
  };

  const orientation = Math.abs(signed) < 1e-9 ? '—' : signed > 0 ? 'anticlockwise' : 'clockwise';
  const area = problem === null ? Math.abs(signed) : NaN;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SHOW_OPTIONS} value={show} onValueChange={setShow} aria-label="What to draw" />
          <ToggleButton pressed={lattice} onPressedChange={toggleLattice}>
            Whole-number corners (Pick)
          </ToggleButton>
        </div>
      </DemoControls>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[360px] w-full touch-none md:h-[420px]"
          aria-label={`A polygon with ${order.length} corners and a reference point O. Shoelace sum ${fixed(signed, 2)} square units. Drag a corner or O, tap an edge to add a corner, or focus the picture and use the arrow keys; Space switches between points.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={addCorner} disabled={order.length >= 14}>
            Add a corner
          </ActionButton>
          <ActionButton onClick={removeSelected} disabled={!selected || order.length <= 3}>
            Remove the selected corner
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="shoelace sum (signed), square units" value={fixed(signed, 2)} />
          <DemoStat label="area enclosed, square units" value={fixed(area, 2)} tone="emerald" />
          <DemoStat label="direction round the corners" value={orientation} />
          <DemoStat label="corners" value={String(order.length)} />
        </div>
        {problem && (
          <DemoCallout tone="rose">
            {PROBLEM_TEXT[problem]}
            {problem === 'crossing' &&
              ` Where the edges go round anticlockwise the region counts plus (${fixed(winding.positive, 2)}), where they go round clockwise it counts minus (${fixed(winding.negative, 2)}), and the sum is the difference: ${fixed(winding.positive, 2)} − ${fixed(winding.negative, 2)} = ${fixed(winding.positive - winding.negative, 2)}. Choose “What the edges enclose” to see the lobes.`}
          </DemoCallout>
        )}
        {lattice && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat label="I, points inside (dots)" value={interior === null ? '—' : String(interior)} tone="emerald" />
            <DemoStat label="B, points on the boundary (rings)" value={boundary === null ? '—' : String(boundary)} tone="amber" />
            <DemoStat label="Pick: I + B/2 − 1" value={interior === null || boundary === null ? '—' : fixed(pickArea(interior, boundary), 1)} tone="teal" />
            <DemoStat label="shoelace area" value={fixed(area, 1)} />
          </div>
        )}
        <div className="relative max-h-56 overflow-x-auto overflow-y-auto rounded-md border">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead className="sticky top-0 bg-card text-muted-foreground">
              <tr>
                <th className="px-2 py-1 font-medium">Edge</th>
                <th className="px-2 py-1 font-medium">from</th>
                <th className="px-2 py-1 font-medium">to</th>
                <th className="px-2 py-1 text-right font-medium">signed area of the triangle with O</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {terms.map((term, i) => (
                <tr key={order[i]} className="border-t">
                  <td className="px-2 py-1">
                    P<sub>{i + 1}</sub> → P<sub>{((i + 1) % terms.length) + 1}</sub>
                  </td>
                  <td className="px-2 py-1">{coord(term.from, lattice)}</td>
                  <td className="px-2 py-1">{coord(term.to, lattice)}</td>
                  <td className="px-2 py-1 text-right" style={{ color: term.value > 1e-12 ? PLUS : term.value < -1e-12 ? MINUS : undefined }}>
                    {term.value > 1e-12 ? '+' : ''}
                    {fixed(term.value, 2)}
                  </td>
                </tr>
              ))}
              <tr className="border-t font-semibold">
                <td className="px-2 py-1" colSpan={3}>
                  Total, the same wherever O is
                </td>
                <td className="px-2 py-1 text-right">{fixed(signed, 2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={PLUS}>counts plus (anticlockwise)</Key>
          <Key colour={MINUS}>counts minus (clockwise)</Key>
          <Key colour={INK.other}>reference point O</Key>
          {lattice && <Key colour={INK.result}>inside points</Key>}
          {lattice && <Key colour={INK.area}>boundary points</Key>}
        </Legend>
        <DemoNote>
          Coordinates are in units and areas in square units, computed from the corners where they are drawn. Each edge
          P<sub>i</sub> → P<sub>i+1</sub> and O make a triangle of signed area ½(x<sub>i</sub>y<sub>i+1</sub> − x<sub>i+1</sub>y<sub>i</sub>),
          measured from O; it is plus when the edge goes anticlockwise round O and minus when it goes clockwise. Overlapping
          plus and minus triangles cancel outside the polygon. Tap a corner’s handle and release to select it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
