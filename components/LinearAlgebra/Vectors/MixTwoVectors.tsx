'use client';

import React, { useState } from 'react';
import { type Vec as P, vec } from '@/lib/geometry/core';
import { norm } from '@/lib/linear-algebra/dense';
import { seededRng, freshSeed } from '@/lib/crypto/random';
import { closestPointInSpan, combination, combine2, snapCoefficients, snapToLine } from '@/lib/linear-algebra/span';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '@/components/Geometry/shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Column, EquationRow, Op, arr, clampBox, namedVector, pt, roundTo, show } from './shared';

/**
 * Mix two vectors: every point a·u + b·v, drawn as a skewed grid. Drag the target t and read off the
 * recipe a, b; drag u and v into line and the grid collapses to a single line.
 */

type Id = 'u' | 'v' | 't';

const VIEW: View = { xMin: -6, xMax: 6, yMin: -4.5, yMax: 4.5 };
const BOX = { x: 5.5, y: 4.2 };
/** u or v clicks into line with the other when it points within this angle of it. */
const ALIGN = 3 * (Math.PI / 180);

const PRESETS: { name: string; pts: Record<Id, P> }[] = [
  { name: 'Skewed pair', pts: { u: vec(2, 0.5), v: vec(0.5, 1.5), t: vec(3.5, 3) } },
  { name: 'e₁ and e₂', pts: { u: vec(1, 0), v: vec(0, 1), t: vec(3, -2) } },
  { name: 'In line', pts: { u: vec(2, 1), v: vec(-1, -0.5), t: vec(3, 2.5) } },
  { name: 'Both zero', pts: { u: vec(0, 0), v: vec(0, 0), t: vec(2, 1) } },
];

/** Lines a = k (direction v, through k·u) for the integers k that can show on the canvas. */
function familyLines(b: Board, base: P, dir: P, colour: string, width: number) {
  const lb = Math.hypot(base.x, base.y);
  if (lb < 1e-9 || Math.hypot(dir.x, dir.y) < 1e-9) return;
  // How far apart neighbouring lines are, measured across them.
  const across = Math.abs(base.x * dir.y - base.y * dir.x) / Math.hypot(dir.x, dir.y);
  if (across * b.scale < 4) return;
  const reach = Math.hypot(b.visible.xMax - b.visible.xMin, b.visible.yMax - b.visible.yMin);
  const K = Math.min(60, Math.ceil(reach / across) + 1);
  for (let k = -K; k <= K; k++) {
    const p = vec(k * base.x, k * base.y);
    b.line(p, vec(p.x + dir.x, p.y + dir.y), { colour, width: k === 0 ? width + 0.8 : width });
  }
}

export function MixTwoVectors() {
  const [snap, setSnap] = useState(false);
  const [grid, setGrid] = useState(true);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: PRESETS[0].pts,
    constrain: (id, p, all) => {
      let q = clampBox(p, BOX);
      if (id === 't') {
        if (!snap) return q;
        const c = combine2(arr(all.u), arr(all.v), arr(q));
        if (c.coeffs) {
          const s = snapCoefficients(c.coeffs.a, c.coeffs.b, 0.5);
          const r = pt(combination(arr(all.u), arr(all.v), s.a, s.b));
          // Keep the snapped target on the canvas; otherwise fall back to the plain grid.
          if (Math.abs(r.x) <= BOX.x && Math.abs(r.y) <= BOX.y) return r;
        }
        return vec(roundTo(q.x, 0.5), roundTo(q.y, 0.5));
      }
      if (snap) q = vec(roundTo(q.x, 0.5), roundTo(q.y, 0.5));
      const other = id === 'u' ? all.v : all.u;
      return pt(snapToLine(arr(q), arr(other), ALIGN));
    },
    draw: (b, pts) => {
      const O = vec(0, 0);
      const u = arr(pts.u);
      const v = arr(pts.v);
      const t = arr(pts.t);
      const c = combine2(u, v, t);
      b.grid(1, INK.gridBefore);
      b.axes(1);

      // The span, shaded: the whole plane, a line, or the single point 0.
      if (c.span === 'plane') {
        b.polygon(
          [vec(b.visible.xMin, b.visible.yMin), vec(b.visible.xMax, b.visible.yMin), vec(b.visible.xMax, b.visible.yMax), vec(b.visible.xMin, b.visible.yMax)],
          { colour: 'none', fill: 'rgba(45, 212, 191, 0.05)' },
        );
        if (grid) {
          familyLines(b, pts.u, pts.v, 'rgba(56, 189, 248, 0.32)', 1);
          familyLines(b, pts.v, pts.u, 'rgba(251, 191, 36, 0.32)', 1);
        }
      } else if (c.span === 'line') {
        const d = norm(u) >= norm(v) ? pts.u : pts.v;
        b.line(O, d, { colour: INK.columnSoft, width: 14 });
        b.line(O, d, { colour: INK.column, width: 1.5 });
      } else {
        b.circle(O, 10 / b.scale, { colour: INK.column, width: 1.5, fill: INK.columnSoft });
      }

      // The route to t: a·u, then b·v.
      if (c.coeffs) {
        const au = pt(combination(u, v, c.coeffs.a, 0));
        namedVector(b, O, au, INK.e1, `${show(c.coeffs.a)}·u`, { dash: true });
        namedVector(b, au, pts.t, INK.e2, `${show(c.coeffs.b)}·v`, { dash: true });
        b.point(au, INK.e1, 3.5);
      } else if (c.span === 'line' && c.reachable && c.example) {
        const r = pt(combination(u, v, c.example.a, c.example.b));
        namedVector(b, O, r, c.example.a !== 0 ? INK.e1 : INK.e2, '', { dash: true });
      } else if (!c.reachable) {
        // Out of reach: the nearest point of the span, and the gap.
        const near = closestPointInSpan([u, v], t);
        b.segment(pt(near.point), pts.t, { colour: INK.error, width: 1.6, dash: [4, 4] });
        b.point(pt(near.point), INK.projection, 4);
      }

      namedVector(b, O, pts.u, INK.e1, 'u', { width: 3 });
      namedVector(b, O, pts.v, INK.e2, 'v', { width: 3 });
      b.point(O, INK.text, 3);
      b.handle(pts.u, undefined, INK.e1);
      b.handle(pts.v, undefined, INK.e2);
      b.handle(pts.t, 't', INK.vector);
    },
    deps: [snap, grid],
  });

  const u = arr(points.u);
  const v = arr(points.v);
  const t = arr(points.t);
  const c = combine2(u, v, t);
  const near = c.reachable ? null : closestPointInSpan([u, v], t);

  const randomTarget = () => {
    const rng = seededRng(freshSeed());
    let next = vec(roundTo((rng() * 2 - 1) * 4.5, 0.5), roundTo((rng() * 2 - 1) * 3.5, 0.5));
    if (c.span === 'line' && rng() < 0.5) {
      // Half the time, land on the line so both outcomes turn up.
      next = pt(closestPointInSpan([u, v], arr(next)).point);
    } else if (snap) {
      const cc = combine2(u, v, arr(next));
      if (cc.coeffs) {
        const sn = snapCoefficients(cc.coeffs.a, cc.coeffs.b, 0.5);
        const r = pt(combination(u, v, sn.a, sn.b));
        if (Math.abs(r.x) <= BOX.x && Math.abs(r.y) <= BOX.y) next = r;
      }
    }
    setPoints((old) => ({ ...old, t: next }));
  };

  let story: React.ReactNode;
  if (c.span === 'plane') {
    story = (
      <>
        u and v point in different directions, so their mixtures a·u + b·v fill the whole plane: every point has its own pair of slanted
        grid coordinates (a, b). To reach t, go {show(c.coeffs!.a)} lots of u, then {show(c.coeffs!.b)} lots of v. The recipe is
        unique.
      </>
    );
  } else if (c.span === 'line') {
    story = c.reachable ? (
      <>
        u and v lie along the same line, so every mixture of them stays on that line: the span has collapsed from the plane to a line. t is on
        it, so it can be reached, but in endlessly many ways (trade some u for a matching amount of v), so there is no single a and b.
      </>
    ) : (
      <>
        u and v lie along the same line, so every mixture of them stays on that line: the span is only a line now. t is off it, so no a
        and b reach t; the nearest you can get is the green point, {show(near?.distance ?? 0)} away.
      </>
    );
  } else {
    story = c.reachable ? (
      <>Both vectors are zero, so every mixture is the zero vector: the span is the single point 0, which is where t is.</>
    ) : (
      <>Both vectors are zero, so every mixture of them is the zero vector: the span is just the origin, and t cannot be reached.</>
    );
  }

  const spanName = c.span === 'plane' ? 'whole plane' : c.span === 'line' ? 'a line' : 'one point';
  const detShown = c.span === 'plane' ? show(c.det) : '0';

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[400px] w-full touch-none"
        aria-label={`u = (${show(u[0])}, ${show(u[1])}), v = (${show(v[0])}, ${show(v[1])}), target t = (${show(t[0])}, ${show(t[1])}). The span of u and v is ${spanName}. Drag u, v and t, or focus the picture and use the arrow keys, with Space to pick the next point.`}
      />
      <DemoControls>
        <EquationRow label="t written as a mixture of u and v">
          <span className="font-mono text-base" style={{ color: INK.e1 }}>
            {c.coeffs ? show(c.coeffs.a) : '—'}
          </span>
          <Op>·</Op>
          <Column v={u} colour={INK.e1} />
          <Op>+</Op>
          <span className="font-mono text-base" style={{ color: INK.e2 }}>
            {c.coeffs ? show(c.coeffs.b) : '—'}
          </span>
          <Op>·</Op>
          <Column v={v} colour={INK.e2} />
          <Op>{c.coeffs ? '=' : c.reachable ? '=' : '≠'}</Op>
          <Column v={t} colour={INK.vector} />
        </EquationRow>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => setPoints(p.pts)}>
              {p.name}
            </ActionButton>
          ))}
          <ActionButton onClick={randomTarget} primary>
            Random target
          </ActionButton>
          <ToggleButton pressed={snap} onPressedChange={setSnap}>
            Snap
          </ToggleButton>
          <ToggleButton pressed={grid} onPressedChange={setGrid}>
            Show the grid of mixtures
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={c.coeffs ? show(c.coeffs.a) : '—'} label="a (how much u)" tone="cyan" />
          <DemoStat value={c.coeffs ? show(c.coeffs.b) : '—'} label="b (how much v)" tone="amber" />
          <DemoStat value={spanName} label="span of u and v" tone="teal" />
          <DemoStat value={detShown} label="u₁v₂ − u₂v₁ (0 means parallel)" />
        </div>
        <DemoCallout tone={c.reachable ? undefined : 'rose'}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.e1}>u, and lines a = constant</Key>
          <Key colour={INK.e2}>v, and lines b = constant</Key>
          <Key colour={INK.vector}>target t</Key>
          <Key colour={INK.column}>the span</Key>
          {!c.reachable && (
            <>
              <Key colour={INK.projection}>nearest point of the span</Key>
              <Key colour={INK.error} dashed>
                the gap
              </Key>
            </>
          )}
        </Legend>
        <DemoNote>
          The sky lines are where a is a whole number, the amber lines where b is. Drag u or v until they line up (they click into line within
          3°). Snap moves t to the nearest crossing where a and b are multiples of ½, and u and v to half-units. With Snap on, Random target
          also picks a crossing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
