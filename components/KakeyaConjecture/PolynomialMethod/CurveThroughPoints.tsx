'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import {
  type Pt,
  coefficientCount,
  curveThrough,
  evaluator,
  formatIntPoly,
  guaranteedDegree,
  pointsOnLine,
  polyDegree,
  realZeros,
  restrictToLine,
  zeroSet,
} from '@/lib/kakeya/polynomial';
import { INK, disc, makeView, pointerPos, segment, useCanvas } from '../shared/canvas';

/**
 * Click grid points; the page finds the lowest-degree polynomial vanishing on them by exact
 * elimination and draws its zero set. Then draw a line and see the vanishing lemma: the curve meets
 * it in at most d points, unless it contains it.
 */

const R = 6;
const MAX_POINTS = 20;
const BOX: [number, number] = [-R - 0.5, R + 0.5];

const PRESETS: Record<string, Pt[]> = {
  circle: [
    [5, 0],
    [3, 4],
    [0, 5],
    [-4, 3],
    [-5, 0],
    [-3, -4],
    [4, -3],
  ],
  line: [
    [-4, -2],
    [-2, -1],
    [0, 0],
    [2, 1],
    [4, 2],
    [-1, 3],
    [3, -3],
  ],
};

function randomPoints(k: number, seed: number): Pt[] {
  let s = (seed * 2654435761) >>> 0 || 7;
  const rand = () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
  const out: Pt[] = [];
  const seen = new Set<string>();
  while (out.length < k) {
    const p: Pt = [Math.floor(rand() * (2 * R - 1)) - R + 1, Math.floor(rand() * (2 * R - 1)) - R + 1];
    if (seen.has(String(p))) continue;
    seen.add(String(p));
    out.push(p);
  }
  return out;
}

const shorten = (s: string, max = 180) => (s.length > max ? `${s.slice(0, max)} …` : s);

export function CurveThroughPoints() {
  const [points, setPoints] = useState<Pt[]>(PRESETS.circle.slice(0, 5));
  const [mode, setMode] = useState<'points' | 'line'>('points');
  const [line, setLine] = useState<Pt[]>([]);
  const [seed, setSeed] = useState(1);

  const P = useMemo(() => curveThrough(points), [points]);
  const segs = useMemo(() => (P && P.degree > 0 ? zeroSet(evaluator(P), BOX, BOX, 160) : []), [P]);
  const k = points.length;
  const d = P ? P.degree : 0;

  const lineInfo = useMemo(() => {
    if (!P || line.length < 2) return null;
    const [A, B] = line;
    const coeffs = restrictToLine(P, A, B);
    const deg = polyDegree(coeffs);
    const vx = B[0] - A[0];
    const vy = B[1] - A[1];
    // Parameter range of the line inside the drawing box.
    let t0 = -Infinity;
    let t1 = Infinity;
    for (const [a, v] of [
      [A[0], vx],
      [A[1], vy],
    ]) {
      if (v === 0) continue;
      const u0 = (BOX[0] - a) / v;
      const u1 = (BOX[1] - a) / v;
      t0 = Math.max(t0, Math.min(u0, u1));
      t1 = Math.min(t1, Math.max(u0, u1));
    }
    const onLine = pointsOnLine(points, A, B);
    const known = onLine.map(([x, y]) => (vx !== 0 ? (x - A[0]) / vx : (y - A[1]) / vy));
    const zeros = deg < 0 ? [] : realZeros(coeffs, t0, t1, known);
    const at = (t: number): Pt => [A[0] + t * vx, A[1] + t * vy];
    return { deg, contained: deg < 0 && P.degree > 0, onLine: onLine.length, zeros: zeros.map(at), ends: [at(t0), at(t1)] as [Pt, Pt] };
  }, [P, line, points]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const view = makeView(width, height, BOX, BOX, 10);
      ctx.fillStyle = INK.grid;
      for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) disc(ctx, view.x(x), view.y(y), x === 0 && y === 0 ? 2 : 1.2, x === 0 || y === 0 ? INK.axis : INK.grid);
      // The zero set.
      ctx.save();
      ctx.strokeStyle = INK.area;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [a, b] of segs) {
        ctx.moveTo(view.x(a[0]), view.y(a[1]));
        ctx.lineTo(view.x(b[0]), view.y(b[1]));
      }
      ctx.stroke();
      ctx.restore();
      if (lineInfo) segment(ctx, view, lineInfo.ends[0], lineInfo.ends[1], lineInfo.contained ? INK.proved : INK.needle, 2, lineInfo.contained ? [] : [7, 4]);
      for (const p of line) disc(ctx, view.x(p[0]), view.y(p[1]), 4, INK.needle);
      for (const [x, y] of points) disc(ctx, view.x(x), view.y(y), 5, INK.text);
      if (lineInfo && !lineInfo.contained)
        for (const [x, y] of lineInfo.zeros) {
          ctx.strokeStyle = INK.tube;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(view.x(x), view.y(y), 7, 0, 2 * Math.PI);
          ctx.stroke();
        }
    },
    [segs, points, line, lineInfo]
  );

  const click = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const view = makeView(e.currentTarget.clientWidth, e.currentTarget.clientHeight, BOX, BOX, 10);
    const [wx, wy] = view.inv(px, py);
    const p: Pt = [Math.max(-R, Math.min(R, Math.round(wx))), Math.max(-R, Math.min(R, Math.round(wy)))];
    if (mode === 'points') {
      setPoints((cur) => {
        const i = cur.findIndex((c) => c[0] === p[0] && c[1] === p[1]);
        if (i >= 0) return cur.filter((_, j) => j !== i);
        return cur.length >= MAX_POINTS ? cur : [...cur, p];
      });
    } else {
      setLine((cur) => {
        if (cur.length === 1) return cur[0][0] === p[0] && cur[0][1] === p[1] ? cur : [cur[0], p];
        return [p];
      });
    }
  };

  const text = formatIntPoly(P);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <canvas
          ref={ref}
          className="h-[360px] w-full cursor-crosshair rounded"
          role="img"
          aria-label={`${k} chosen grid points and the zero set of the lowest-degree polynomial through them, of degree ${d}`}
          onClick={click}
        />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={k} label="points" />
            <DemoStat value={P ? d : '–'} label="lowest degree d" tone="cyan" />
            <DemoStat value={P ? coefficientCount(d) : '–'} label="coefficients C(d+2, 2)" />
            <DemoStat value={guaranteedDegree(k)} label="degree the count guarantees" />
          </div>
          <div className="break-words font-mono text-xs" style={{ color: INK.area }}>
            {P ? `${shorten(text)} = 0` : '–'}
          </div>
          {lineInfo && (
            <div className="text-xs text-muted-foreground">
              On your line: degree {lineInfo.deg < 0 ? '— (identically 0)' : lineInfo.deg} in t, {lineInfo.onLine} chosen point{lineInfo.onLine === 1 ? '' : 's'} on it,{' '}
              {lineInfo.contained ? 'contained in the curve' : `${lineInfo.zeros.length} crossing${lineInfo.zeros.length === 1 ? '' : 's'} in view`}
            </div>
          )}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Click to"
            options={[
              { value: 'points', label: 'Click: add or remove points' },
              { value: 'line', label: 'Click: draw a line' },
            ]}
            value={mode}
            onValueChange={(v) => setMode(v as 'points' | 'line')}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setPoints(randomPoints(9, seed));
              setSeed((s) => s + 1);
            }}
          >
            9 random points
          </ActionButton>
          <ActionButton onClick={() => setPoints(PRESETS.circle)}>Seven on a circle</ActionButton>
          <ActionButton
            onClick={() => {
              setPoints(PRESETS.line);
              setLine([
                [0, 0],
                [2, 1],
              ]);
            }}
          >
            Five on a line
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPoints([]);
              setLine([]);
            }}
          >
            Clear
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.text}>chosen points</Key>
          <Key colour={INK.area}>zero set of the polynomial</Key>
          <Key colour={INK.needle} dashed>
            your line
          </Key>
          <Key colour={INK.tube}>where they cross</Key>
          <Key colour={INK.proved}>a line the curve contains</Key>
        </Legend>
        <CurveCallout k={k} d={d} line={lineInfo} max={k >= MAX_POINTS} />
        <DemoNote>
          Points snap to the integer grid, so the arithmetic is exact: each point gives one linear equation with integer coefficients in the unknown coefficients,
          and fraction-free elimination with arbitrary-precision integers finds a nonzero integer solution for the smallest degree that has one. The zero set is
          drawn by marching squares on a 160 × 160 grid. On your line A + t(B − A) the polynomial is expanded exactly in t; crossings are located numerically, and a
          chosen point on the line counts as a zero even where the curve only touches it. Up to {MAX_POINTS} points.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CurveCallout({
  k,
  d,
  line,
  max,
}: {
  k: number;
  d: number;
  line: { deg: number; contained: boolean; onLine: number; zeros: Pt[] } | null;
  max: boolean;
}) {
  if (line?.contained)
    return (
      <DemoCallout tone="emerald">
        Your line holds {line.onLine} of the points, more than the degree {d}. Restricted to the line, the polynomial is a polynomial in one variable of degree at most{' '}
        {d} with more than {d} zeros, so it is identically zero: the curve must contain the whole line. This is the step in Dvir’s proof, where q zeros on a line force
        a polynomial of degree below q to vanish there.
      </DemoCallout>
    );
  if (line)
    return (
      <DemoCallout tone="cyan">
        Restricted to your line the polynomial has degree {line.deg}, so the curve can cross it at most {line.deg} times; it crosses {line.zeros.length} time
        {line.zeros.length === 1 ? '' : 's'} in view. Put more than {d} of the points on one line and the curve has no choice but to contain it.
      </DemoCallout>
    );
  if (k === 0) return <DemoCallout>Click grid points. With none chosen there is nothing to vanish on, so the answer is the constant polynomial 1, whose zero set is empty.</DemoCallout>;
  return (
    <DemoCallout>
      {k} point{k === 1 ? '' : 's'}: a polynomial of degree {guaranteedDegree(k)} has {coefficientCount(guaranteedDegree(k))} coefficients, more than {k}, so one
      vanishing on all of them must exist; the lowest that works here has degree {d}. {max ? 'That is the most points this demo takes. ' : ''}Switch to drawing a
      line to test the vanishing lemma.
    </DemoCallout>
  );
}
