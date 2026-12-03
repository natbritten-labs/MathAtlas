'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mod, primesUpTo } from '@/lib/langlands/arith';
import {
  addPoints,
  countPoints,
  discriminant,
  getCurve,
  listPoints,
  multiplyPoint,
  reductionType,
  traceOfFrobenius,
  type Curve,
  type Point,
} from '@/lib/langlands/elliptic';
import {
  curveValue,
  groupLabel,
  groupStructure,
  lineThrough,
  linePoints,
  singularPoints,
  thirdPoint,
  type ModLine,
} from '@/lib/langlands/finite-fields';
import { FONT, INK, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { CURVE_OPTIONS, SUM_COLOUR, formatSigned, realWindow, strokeLevelCurve } from './shared';

/**
 * One equation, two pictures. Left: its real solutions, a smooth curve.
 * Right: its solutions modulo p, a scatter of points on a p × p grid — which
 * still add by the chord and tangent rule, with lines that wrap around.
 */

const PRIMES = primesUpTo(97);
const CANVAS_HEIGHT = 340;
const REVEAL_SECONDS = 2.2;

type Affine = { x: number; y: number };

interface Selection {
  base?: Affine;
  other?: Affine;
  /** The multiple of the base point being shown when walking P, 2P, 3P, … */
  multiple: number;
}

const same = (A: Point | undefined, B: Point | undefined) =>
  A && B ? A.x === B.x && A.y === B.y : A === B;

function pointText(P: Point): string {
  return P === null ? 'O' : `(${P.x}, ${P.y})`;
}

interface GridGeom {
  size: number;
  cell: number;
  ox: number;
  oy: number;
}

function gridGeom(width: number, height: number, p: number): GridGeom {
  const size = Math.max(40, Math.min(width - 44, height - 52));
  return { size, cell: size / p, ox: (width - size) / 2 + 8, oy: 34 };
}

function lineEquation(line: ModLine, p: number): string {
  if (line.kind === 'vertical') return `x ≡ ${line.x} (mod ${p})`;
  const slope = line.slope === 0 ? '' : line.slope === 1 ? 'x' : `${line.slope}x`;
  const intercept = line.intercept === 0 ? '' : String(line.intercept);
  const body = [slope, intercept].filter(Boolean).join(' + ') || '0';
  return `y ≡ ${body} (mod ${p})`;
}

export function PointsModP() {
  const [curveLabel, setCurveLabel] = useState('11a');
  const [pIndex, setPIndex] = useState(PRIMES.indexOf(13));
  const [sel, setSel] = useState<Selection>({ multiple: 1 });
  const [probe, setProbe] = useState<Affine | null>(null);
  const [reveal, setReveal] = useState(1);

  const p = PRIMES[pIndex];
  const entry = getCurve(curveLabel);
  const E: Curve = entry.curve;

  const data = useMemo(() => {
    const bad = mod(discriminant(E), p) === 0;
    const points = listPoints(E, p);
    const affine = points.filter((P): P is Affine => P !== null);
    // The whole number F(x, y) / p for each solution: which real curve F = kp it lies on.
    const sheets = affine
      .map((P) => ({ P, k: Math.round(curveValue(E, P.x, P.y) / p) }))
      .sort((a, b) => Math.abs(a.k) - Math.abs(b.k) || a.k - b.k);
    return {
      bad,
      affine,
      sheets,
      onCurve: new Set(affine.map((P) => P.x * p + P.y)),
      N: countPoints(E, p),
      ap: traceOfFrobenius(E, p),
      group: bad ? null : groupStructure(E, p),
      singular: bad ? singularPoints(E, p) : [],
      reduction: reductionType(E, p),
    };
  }, [E, p]);
  const win = useMemo(() => realWindow(E), [E]);

  useAnimationLoop((dt) => setReveal((r) => Math.min(1, r + dt / REVEAL_SECONDS)), reveal < 1);

  const restart = (nextLabel: string, nextIndex: number) => {
    setCurveLabel(nextLabel);
    setPIndex(nextIndex);
    setSel({ multiple: 1 });
    setProbe(null);
    setReveal(0);
  };

  // What the current selection adds up to.
  const op = useMemo(() => {
    if (data.bad || !sel.base) return null;
    const P: Point = sel.base;
    let first: Point;
    let second: Point;
    if (sel.other) {
      first = P;
      second = sel.other;
    } else if (sel.multiple >= 2) {
      first = multiplyPoint(E, sel.multiple - 1, P, p);
      second = P;
    } else {
      return null;
    }
    return {
      first,
      second,
      line: lineThrough(E, first, second, p),
      third: thirdPoint(E, first, second, p),
      sum: addPoints(E, first, second, p),
    };
  }, [E, p, data.bad, sel]);

  const baseOrder = useMemo(() => {
    if (!data.group || !sel.base) return null;
    const i = data.group.points.findIndex((P) => same(P, sel.base));
    return i >= 0 ? data.group.orders[i] : null;
  }, [data.group, sel.base]);

  const revealedCount = Math.floor(reveal * data.sheets.length + 1e-9);

  // --- the real curve -------------------------------------------------------
  const realRef = useCanvas(
    (ctx, width, height) => {
      const { x0, x1, y0, y1 } = win;
      const toPx = (x: number, y: number): [number, number] => [
        ((x - x0) / (x1 - x0)) * width,
        height - ((y - y0) / (y1 - y0)) * height,
      ];
      // whole-number lattice
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      const stepX = x1 - x0 > 24 ? 5 : 1;
      const stepY = y1 - y0 > 24 ? 5 : 1;
      for (let x = Math.ceil(x0 / stepX) * stepX; x <= x1; x += stepX) {
        const [px] = toPx(x, 0);
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
        ctx.stroke();
      }
      for (let y = Math.ceil(y0 / stepY) * stepY; y <= y1; y += stepY) {
        const [, py] = toPx(0, y);
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
        ctx.stroke();
      }
      ctx.strokeStyle = INK.axis;
      const [zx, zy] = toPx(0, 0);
      ctx.beginPath();
      ctx.moveTo(zx, 0);
      ctx.lineTo(zx, height);
      ctx.moveTo(0, zy);
      ctx.lineTo(width, zy);
      ctx.stroke();

      ctx.strokeStyle = INK.galois;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      strokeLevelCurve(ctx, E, 0, x0, x1, toPx, 500);

      // Whole-number points on the real curve solve the equation modulo every prime.
      for (let x = Math.ceil(x0); x <= x1; x++) {
        for (let y = Math.ceil(y0); y <= y1; y++) {
          if (curveValue(E, x, y) !== 0) continue;
          const [px, py] = toPx(x, y);
          disc(ctx, px, py, 5.5, INK.background);
          disc(ctx, px, py, 4, INK.galois);
        }
      }
      label(ctx, 'over the real numbers', 10, 16, INK.dim);
      label(ctx, entry.equation, 10, 34, INK.galois, 'left', `600 13px ui-sans-serif, system-ui, sans-serif`);
      label(ctx, 'x', width - 12, zy - 10, INK.dim, 'right');
      label(ctx, 'y', zx + 8, 12, INK.dim);
    },
    [E, win, entry.equation],
  );

  // --- the grid modulo p ------------------------------------------------------
  const gridRef = useCanvas(
    (ctx, width, height) => {
      const g = gridGeom(width, height, p);
      const toPx = (x: number, y: number): [number, number] => [
        g.ox + (x + 0.5) * g.cell,
        g.oy + g.size - (y + 0.5) * g.cell,
      ];
      const r = Math.max(1.6, Math.min(7, g.cell * 0.3));

      ctx.fillStyle = INK.panel;
      ctx.fillRect(g.ox, g.oy, g.size, g.size);
      if (p <= 37) {
        for (let x = 0; x < p; x++) {
          for (let y = 0; y < p; y++) {
            const [px, py] = toPx(x, y);
            disc(ctx, px, py, Math.max(0.8, r * 0.22), 'rgba(148, 163, 184, 0.28)');
          }
        }
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(g.ox, g.oy, g.size, g.size);

      ctx.save();
      ctx.beginPath();
      ctx.rect(g.ox, g.oy, g.size, g.size);
      ctx.clip();

      // The real curves F = kp inside the window: every solution lies on one of them.
      const revealing = reveal < 1;
      const levels = new Set<number>();
      if (revealing) {
        for (let i = Math.max(0, revealedCount - 3); i < revealedCount; i++) levels.add(data.sheets[i].k);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = INK.open;
      for (const k of levels) if (k !== 0) strokeLevelCurve(ctx, E, k * p, -0.5, p - 0.5, toPx);
      if (probe && data.onCurve.has(probe.x * p + probe.y)) {
        const value = curveValue(E, probe.x, probe.y);
        if (value !== 0) {
          ctx.strokeStyle = INK.accentSoft;
          ctx.lineWidth = 1.5;
          strokeLevelCurve(ctx, E, value, -0.5, p - 0.5, toPx);
        }
      }
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.5;
      strokeLevelCurve(ctx, E, 0, -0.5, p - 0.5, toPx);

      // The line through the two points, wrapping around the edges.
      if (op?.line) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        if (op.line.kind === 'vertical') {
          const [px] = toPx(op.line.x, 0);
          ctx.moveTo(px, g.oy);
          ctx.lineTo(px, g.oy + g.size);
        } else {
          const { slope: rawSlope, intercept } = op.line;
          const slope = rawSlope > p / 2 ? rawSlope - p : rawSlope;
          const yAt = (x: number) => slope * x + intercept;
          const lo = Math.min(yAt(-0.5), yAt(p - 0.5));
          const hi = Math.max(yAt(-0.5), yAt(p - 0.5));
          for (let j = Math.floor(lo / p) - 1; j <= Math.ceil(hi / p) + 1; j++) {
            const [ax, ay] = toPx(-0.5, yAt(-0.5) - j * p);
            const [bx, by] = toPx(p - 0.5, yAt(p - 0.5) - j * p);
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);
        for (const S of linePoints(op.line, p)) {
          const [px, py] = toPx(S.x, S.y);
          disc(ctx, px, py, Math.max(1.2, r * 0.42), 'rgba(226, 232, 240, 0.75)');
        }
      }
      ctx.restore();

      // The solutions.
      for (let i = 0; i < revealedCount; i++) {
        const { P } = data.sheets[i];
        const [px, py] = toPx(P.x, P.y);
        disc(ctx, px, py, r, INK.galois);
      }
      for (const S of data.singular) {
        const [px, py] = toPx(S.x, S.y);
        ctx.strokeStyle = INK.bad;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, r + 4, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, 'singular point', px + r + 8, py, INK.bad, px > width * 0.6 ? 'right' : 'left');
      }

      // The point at infinity sits above the grid.
      const infX = g.ox + g.size / 2;
      const infY = 16;
      const sumAtInfinity = op !== null && op.sum === null;
      disc(ctx, infX, infY, 8, sumAtInfinity ? SUM_COLOUR : INK.galois);
      ctx.font = `700 ${FONT}`;
      ctx.fillStyle = '#1c1300';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('O', infX, infY + 0.5);
      label(ctx, 'the point at infinity', infX + 14, infY, sumAtInfinity ? SUM_COLOUR : INK.dim);

      const ring = (P: Affine, colour: string, text: string, dy = -1) => {
        const [px, py] = toPx(P.x, P.y);
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, r + 3.5, 0, 2 * Math.PI);
        ctx.stroke();
        const right = px > g.ox + g.size - 46;
        label(ctx, text, px + (right ? -(r + 7) : r + 7), py + dy * (r + 6), colour, right ? 'right' : 'left', `700 ${FONT}`);
      };

      if (op) {
        // The flip: from the third point straight up or down to the answer.
        if (op.third && op.sum) {
          const [ax, ay] = toPx(op.third.x, op.third.y);
          const [, by] = toPx(op.sum.x, op.sum.y);
          ctx.strokeStyle = SUM_COLOUR;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax, by);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (op.third && !same(op.third, op.first) && !same(op.third, op.second)) ring(op.third, INK.truth, 'R', 1);
        if (op.sum) {
          const [px, py] = toPx(op.sum.x, op.sum.y);
          disc(ctx, px, py, r + 1.5, SUM_COLOUR);
          ring(op.sum, SUM_COLOUR, sel.other ? 'P + Q' : `${sel.multiple}P`);
        }
        if (!sel.other && op.first && !same(op.first, sel.base)) {
          ring(op.first, INK.accentSoft, `${sel.multiple - 1}P`, 1);
        }
      }
      if (!data.bad && sel.base) ring(sel.base, INK.accent, 'P');
      if (!data.bad && sel.other) ring(sel.other, INK.accent, 'Q');
      if (probe && !same(probe, sel.base) && !same(probe, sel.other)) {
        const [px, py] = toPx(probe.x, probe.y);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1;
        ctx.strokeRect(px - g.cell / 2, py - g.cell / 2, g.cell, g.cell);
      }

      // axis ticks
      const [x0px, y0px] = toPx(0, 0);
      const [x1px, y1px] = toPx(p - 1, p - 1);
      label(ctx, '0', x0px, g.oy + g.size + 10, INK.dim, 'center');
      label(ctx, `x = ${p - 1}`, x1px, g.oy + g.size + 10, INK.dim, 'right');
      label(ctx, '0', g.ox - 6, y0px, INK.dim, 'right');
      label(ctx, `${p - 1}`, g.ox - 6, y1px, INK.dim, 'right');
      label(ctx, 'y', g.ox - 6, (y0px + y1px) / 2, INK.dim, 'right');
    },
    [E, p, data, op, sel, probe, reveal, revealedCount],
  );

  const onGrid = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const g = gridGeom(e.currentTarget.clientWidth, e.currentTarget.clientHeight, p);
    const x = Math.floor((px - g.ox) / g.cell);
    const y = Math.floor((g.oy + g.size - py) / g.cell);
    if (x < 0 || y < 0 || x >= p || y >= p) return;
    // Small cells are hard to hit: snap to the nearest solution within a finger's width.
    let target: Affine = { x, y };
    if (!data.onCurve.has(x * p + y)) {
      let best = Infinity;
      const reach = Math.max(1.5, 14 / g.cell);
      for (const S of data.affine) {
        const d = Math.hypot(S.x + 0.5 - (px - g.ox) / g.cell, S.y + 0.5 - (g.oy + g.size - py) / g.cell);
        if (d < best && d <= reach) {
          best = d;
          target = S;
        }
      }
    }
    setReveal(1);
    setProbe(target);
    if (data.bad || !data.onCurve.has(target.x * p + target.y)) return;
    setSel((s) => {
      if (!s.base) return { base: target, multiple: 1 };
      if (same(target, s.base) && !s.other) return walk(s);
      if (!s.other) return { base: s.base, other: target, multiple: 1 };
      return { base: target, multiple: 1 };
    });
  };

  /** Add P once more; after reaching the identity, start again from P. */
  const walk = (s: Selection): Selection => {
    if (!s.base) return s;
    const here = multiplyPoint(E, s.multiple, s.base, p);
    return { base: s.base, multiple: here === null ? 1 : s.multiple + 1 };
  };

  const probeValue = probe ? curveValue(E, probe.x, probe.y) : null;
  const walkedHome = op !== null && !sel.other && op.sum === null;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={realRef}
          className="block w-full"
          style={{ height: CANVAS_HEIGHT }}
          aria-label={`The real curve ${entry.equation}, with its whole-number points marked.`}
        />
        <canvas
          ref={gridRef}
          className="block w-full cursor-pointer touch-manipulation"
          style={{ height: CANVAS_HEIGHT }}
          aria-label={`The ${p} by ${p} grid of pairs modulo ${p}. ${data.N - 1} of them solve the equation; with the point at infinity that makes ${data.N} points. Tap two solutions to add them.`}
          onPointerDown={onGrid}
        />
      </div>

      <DemoControls>
        <OptionGroup
          aria-label="Curve"
          options={CURVE_OPTIONS}
          value={curveLabel}
          onValueChange={(v) => restart(v, pIndex)}
        />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={() => restart(curveLabel, pIndex - 1)} disabled={pIndex === 0}>
            Previous prime
          </ActionButton>
          <ActionButton primary onClick={() => restart(curveLabel, pIndex + 1)} disabled={pIndex === PRIMES.length - 1}>
            Next prime
          </ActionButton>
          <ActionButton onClick={() => setReveal(0)}>Replay the reduction</ActionButton>
          <ActionButton
            onClick={() => setSel((s) => walk({ base: s.base, multiple: s.multiple }))}
            disabled={data.bad || !sel.base}
          >
            Add P again
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSel({ multiple: 1 });
              setProbe(null);
            }}
            disabled={!sel.base && !probe}
          >
            Clear selection
          </ActionButton>
        </div>
        <LabeledSlider
          label="Prime p"
          value={pIndex}
          displayValue={`p = ${p}`}
          min={0}
          max={PRIMES.length - 1}
          onValueChange={(v) => restart(curveLabel, Math.round(v))}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(data.N)} label={`points modulo ${p}, counting the one at infinity (N_p)`} tone="amber" />
          <DemoStat value={formatSigned(data.ap)} label={`a_p = p + 1 − N_p = ${p + 1} − ${data.N}`} tone="amber" />
          <DemoStat
            value={data.group ? groupLabel(data.group.m, data.group.n) : '—'}
            label={data.group ? 'the group these points form' : 'no group: the reduced curve is singular'}
            alarming={!data.group}
          />
          <DemoStat
            value={data.group ? String(data.group.n) : '—'}
            label="largest order of any point"
            alarming={!data.group}
          />
        </div>

        {data.bad ? (
          <DemoCallout tone="rose">
            {p} divides the discriminant {formatSigned(discriminant(E))} of this equation, so modulo {p} the curve has
            a singular point, ringed in rose at ({data.singular.map((S) => `${S.x}, ${S.y}`).join('; ')}):{' '}
            {data.reduction === 'additive'
              ? 'a cusp'
              : data.reduction === 'split multiplicative'
                ? 'a node, where the curve crosses itself with two tangent directions defined modulo p'
                : 'a node whose two tangent directions are not defined modulo p'}
            . The chord and tangent rule breaks down there, so adding is switched off at this prime. The count still
            gives a<sub>p</sub> = {formatSigned(data.ap)}.
          </DemoCallout>
        ) : op ? (
          <DemoCallout tone={walkedHome ? 'emerald' : undefined}>
            {sel.other ? (
              <>
                P = {pointText(op.first)} and Q = {pointText(op.second)}.{' '}
              </>
            ) : (
              <>
                P = {pointText(sel.base ?? null)}, and {sel.multiple - 1 === 1 ? 'P' : `${sel.multiple - 1}P`} ={' '}
                {pointText(op.first)}.{' '}
              </>
            )}
            {op.line && (
              <>
                The {same(op.first, op.second) ? 'tangent line at P' : 'line through them'} is{' '}
                {lineEquation(op.line, p)}
                {op.line.kind === 'vertical'
                  ? ', a vertical line, which meets the curve again only at the point at infinity. '
                  : `; of its ${p} grid points, the third one on the curve is R = ${pointText(op.third)}. `}
              </>
            )}
            {op.sum === null ? (
              <>
                So {sel.other ? 'P + Q' : `${sel.multiple}P`} = O, the identity.
                {!sel.other && (
                  <>
                    {' '}
                    The walk P, 2P, 3P, … has come home after {sel.multiple} steps: P has order {sel.multiple}.
                  </>
                )}
              </>
            ) : (
              <>
                Flip R in its vertical line to get {sel.other ? 'P + Q' : `${sel.multiple}P`} = {pointText(op.sum)}.
                {!sel.other && baseOrder !== null && <> Keep tapping P: it returns to O at step {baseOrder}.</>}
              </>
            )}
          </DemoCallout>
        ) : sel.base ? (
          <DemoCallout>
            P = {pointText(sel.base)} has order {baseOrder}. Tap another amber point to add it to P, or tap P again
            (or press Add P again) to walk through 2P, 3P, … until the walk returns to the point at infinity.
          </DemoCallout>
        ) : (
          <DemoCallout>
            Modulo {p} the equation has {data.N - 1} solutions on the grid, plus the point at infinity: N
            <sub>{p}</sub> = {data.N}, so a<sub>{p}</sub> = {p + 1} − {data.N} = {formatSigned(data.ap)}. Tap an amber
            point to call it P, then tap a second one to add them.
          </DemoCallout>
        )}

        {probe && probeValue !== null && (
          <DemoNote>
            At the grid point ({probe.x}, {probe.y}) the two sides of the equation differ by {formatSigned(probeValue)}
            {mod(probeValue, p) === 0
              ? ` = ${formatSigned(probeValue / p)} × ${p}, a multiple of ${p}, so it is a solution modulo ${p}${probeValue === 0 ? ' (and a whole-number point of the real curve)' : `; the violet curve is every real point where the two sides differ by exactly that much`}.`
              : `, which leaves remainder ${mod(probeValue, p)} on division by ${p}: not a solution.`}
          </DemoNote>
        )}
        <DemoNote>
          Amber is the arithmetic side: the real curve on the left, and on the right every pair (x, y) of residues
          that satisfies the same equation modulo p. Replay the reduction to see where they come from: a grid point
          is a solution when the two sides of the equation differ by a multiple of p, so the solutions are the grid
          points on the real curve (amber) and on the curves where the two sides differ by exactly p, 2p, 3p, … (grey), taken in that order. Violet rings
          are the points you chose, the dashed white line is the line through them modulo p (it leaves one edge and
          re-enters at the opposite one), R is the third point of the curve on that line, and pink is the sum.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
