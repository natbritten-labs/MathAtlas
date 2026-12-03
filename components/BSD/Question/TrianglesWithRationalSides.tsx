'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { useBoard, type Board, type View } from '@/components/Geometry/shared/board';
import type { Vec } from '@/lib/geometry/core';
import { isRightTriangle, triangleArea } from '@/lib/bsd/congruent';
import { eq, formatQ, q, toNumber } from '@/lib/bsd/rational';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { DEFAULT_LIMIT, reportFor, shortNumber, sideLabel, type NumberReport } from './data';
import { NumberStrip } from './NumberStrip';

/**
 * Which whole numbers are the area of a right triangle with rational sides? Every right triangle
 * of area n has legs with ab = 2n, so its far corner (a, b) lies on a hyperbola; the reader drags
 * it there. Only special points of the hyperbola give a rational hypotenuse too, and the search in
 * lib/bsd/congruent.ts finds them (or does not). Tunnell's counts are shown beside the search.
 */

// World units are legs divided by √(2n), so the hyperbola is always XY = 1.
const VIEW: View = { xMin: -0.35, xMax: 3.6, yMin: -0.35, yMax: 2.9 };
const T_MIN = 0.28;
const T_MAX = 3.5;
const SNAP = 0.07;

function rationalCorners(report: NumberReport): Vec[] {
  if (!report.triangle) return [];
  const s = Math.sqrt(2 * report.n);
  const a = toNumber(report.triangle.a) / s;
  const b = toNumber(report.triangle.b) / s;
  return [
    { x: a, y: b },
    { x: b, y: a },
  ];
}

const visible = (p: Vec) => p.x >= T_MIN && p.x <= T_MAX && p.y >= 1 / T_MAX && p.y <= 1 / T_MIN;

export function TrianglesWithRationalSides() {
  const [n, setN] = useState(5);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const report = useMemo(() => reportFor(n, limit), [n, limit]);

  return (
    <DemoFrame>
      <TriangleBoard report={report} />
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Area n"
            value={Math.min(n, 60)}
            displayValue={n}
            min={1}
            max={60}
            onValueChange={(v) => setN(v)}
          />
          <div className="flex gap-2">
            <ActionButton onClick={() => setN((m) => (m > 60 ? 60 : Math.max(1, m - 1)))} aria-label="Previous n">
              −
            </ActionButton>
            <ActionButton onClick={() => setN((m) => (m >= 60 ? 1 : m + 1))} aria-label="Next n">
              +
            </ActionButton>
            <ToggleButton pressed={n === 157} onPressedChange={(on) => setN(on ? 157 : 5)}>
              n = 157
            </ToggleButton>
          </div>
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Search size (numerators and denominators up to about this, squared)"
            aria-label="Search size"
            value={limit}
            min={20}
            max={400}
            step={10}
            onValueChange={setLimit}
          />
        </div>
        <TunnellReadout report={report} />
        <ExactTriangle report={report} />
        <Verdict report={report} limit={limit} />
        <NumberStrip limit={limit} selected={n} onSelect={setN} />
        <Legend>
          <Key colour={INK.chord} dashed>
            every right triangle of area n has its corner on this curve, ab = 2n
          </Key>
          <Key colour={INK.point}>a triangle with all three sides rational</Key>
          <Key colour={INK.handle}>the corner you drag</Key>
        </Legend>
        <DemoNote>
          Drag the amber corner along the curve: the area stays n, but the sides are usually irrational. Near a sky-blue dot it snaps
          to a triangle the search found, and the sides become exact fractions. The picture is scaled by √(2n) so every n fits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TriangleBoard({ report }: { report: NumberReport }) {
  const corners = useMemo(() => rationalCorners(report), [report]);
  const start = corners.find(visible) ?? { x: 1, y: 1 };
  const s = Math.sqrt(2 * report.n);

  const { ref, bind, points, setPoints } = useBoard<'C'>({
    view: VIEW,
    initial: { C: start },
    constrain: (_id, p) => {
      const x = Math.max(p.x, 0.02);
      const y = Math.max(p.y, 0.02);
      const t = Math.min(T_MAX, Math.max(T_MIN, Math.sqrt(x / y)));
      const on = { x: t, y: 1 / t };
      for (const c of corners) if (visible(c) && Math.hypot(c.x - on.x, c.y - on.y) < SNAP) return c;
      return on;
    },
    draw: (b, pts) => drawTriangle(b, pts.C, corners, report),
    deps: [report, corners],
  });

  // A new n puts the corner on the triangle found for it.
  useEffect(() => {
    setPoints({ C: corners.find(visible) ?? { x: 1, y: 1 } });
  }, [corners, setPoints]);

  const C = points.C;
  const snapped = corners.some((c) => Math.hypot(c.x - C.x, c.y - C.y) < 1e-9);
  const a = C.x * s;
  const b = C.y * s;
  const c = Math.hypot(a, b);

  return (
    <div>
      <canvas
        ref={ref}
        {...bind}
        className="h-[340px] w-full touch-none"
        aria-label={`A right triangle of area ${report.n} with legs along the axes. Drag its far corner along the curve ab = ${2 * report.n}; it snaps to triangles with rational sides.`}
      />
      <div className="grid grid-cols-2 gap-3 px-4 pb-3 pt-2 sm:grid-cols-4">
        <DemoStat value={shortNumber(a)} label="leg a (dragged)" />
        <DemoStat value={shortNumber(b)} label="leg b (dragged)" />
        <DemoStat value={shortNumber(c)} label="hypotenuse c = √(a² + b²)" />
        <DemoStat
          value={snapped ? 'all rational' : 'not known rational'}
          tone={snapped ? 'blue' : undefined}
          label={snapped ? 'a triangle the search found' : 'a dragged corner: area n, sides real numbers'}
        />
      </div>
    </div>
  );
}

function drawTriangle(b: Board, C: Vec, corners: Vec[], report: NumberReport) {
  b.grid(0.5);
  b.axes();
  const n = report.n;
  // The hyperbola XY = 1, i.e. ab = 2n.
  const curve: Vec[] = [];
  for (let i = 0; i <= 200; i++) {
    const t = 0.25 * Math.pow(16, i / 200);
    curve.push({ x: t, y: 1 / t });
  }
  b.path(curve, { colour: INK.chord, width: 1.5, dash: [6, 5] });
  b.text({ x: 3.0, y: 1 / 3 }, `ab = ${2 * n}`, { colour: INK.chord, dy: -14, align: 'center' });

  const snapped = corners.some((c) => Math.hypot(c.x - C.x, c.y - C.y) < 1e-9);
  const O = { x: 0, y: 0 };
  const A = { x: C.x, y: 0 };
  const B = { x: 0, y: C.y };
  b.polygon([O, A, C, B], { colour: 'rgba(148, 163, 184, 0.35)', width: 1, dash: [3, 4] });
  b.polygon([O, A, B], {
    fill: snapped ? INK.pointSoft : 'rgba(203, 213, 225, 0.10)',
    colour: snapped ? INK.point : INK.measured,
    width: 2.2,
  });
  b.angle(O, A, B, { colour: INK.measured, radiusPx: 16 });

  for (const c of corners) if (visible(c)) b.circle(c, 6 / b.scale, { colour: INK.point, width: 2, fill: INK.pointSoft });

  // Side labels: exact fractions when snapped, decimals otherwise.
  const s = Math.sqrt(2 * n);
  let la: string;
  let lb: string;
  let lc: string;
  if (snapped && report.triangle) {
    const T = report.triangle;
    const first = Math.abs(toNumber(T.a) / s - C.x) < 1e-9;
    la = sideLabel(first ? T.a : T.b);
    lb = sideLabel(first ? T.b : T.a);
    lc = sideLabel(T.c);
  } else {
    la = shortNumber(C.x * s);
    lb = shortNumber(C.y * s);
    lc = shortNumber(Math.hypot(C.x, C.y) * s);
  }
  const labelColour = snapped ? INK.point : INK.text;
  b.text({ x: C.x / 2, y: 0 }, `a = ${la}`, { colour: labelColour, dy: 14, align: 'center' });
  b.text({ x: 0, y: C.y / 2 }, `b = ${lb}`, { colour: labelColour, dx: 8 });
  b.text({ x: C.x / 2, y: C.y / 2 }, `c = ${lc}`, { colour: labelColour, dx: 8, dy: -10 });
  b.text({ x: C.x / 3, y: C.y / 3 }, `area ${n}`, { colour: INK.muted, align: 'center', dy: 2 });
  b.handle(C, undefined, INK.handle);

  if (report.triangle && !corners.some(visible)) {
    b.text({ x: VIEW.xMax, y: VIEW.yMax }, 'the triangle found is too long and thin to draw here', {
      colour: INK.point,
      align: 'right',
      dy: 8,
    });
  }
}

function TunnellReadout({ report }: { report: NumberReport }) {
  const { A, B, core } = report;
  const even = core % 2 === 0;
  const m = even ? core / 2 : core;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={A} label={even ? `A: solutions of 4x² + y² + 8z² = ${m}` : `A: solutions of 2x² + y² + 8z² = ${m}`} />
        <DemoStat value={B} label={even ? `B: solutions of 4x² + y² + 32z² = ${m}` : `B: solutions of 2x² + y² + 32z² = ${m}`} />
        <DemoStat value={2 * B} label="2B" />
        <DemoStat
          value={A === 2 * B ? 'A = 2B' : 'A ≠ 2B'}
          tone={A === 2 * B ? 'amber' : undefined}
          label={A === 2 * B ? 'Tunnell: congruent if the conjecture holds' : 'Tunnell: proved not congruent'}
        />
      </div>
      {report.k > 1 && (
        <p className="text-xs text-muted-foreground">
          {report.n} = {core} × {report.k}², so Tunnell’s counts are taken for {core}, and any triangle for {core} scaled by {report.k} has
          area {report.n}.
        </p>
      )}
    </div>
  );
}

function ExactTriangle({ report }: { report: NumberReport }) {
  const T = report.triangle;
  if (!T) return null;
  const area = triangleArea(T);
  const right = isRightTriangle(T);
  const P = report.found?.point;
  return (
    <div className="relative overflow-x-auto rounded-lg border p-3 font-mono text-xs">
      <div className="mb-1 font-sans text-muted-foreground">The triangle found, in exact fractions</div>
      <div className="grid gap-1 break-all sm:grid-cols-[auto_1fr]">
        <span className="text-muted-foreground">a =</span>
        <span className="text-sky-600 dark:text-sky-400">{formatQ(T.a, 60)}</span>
        <span className="text-muted-foreground">b =</span>
        <span className="text-sky-600 dark:text-sky-400">{formatQ(T.b, 60)}</span>
        <span className="text-muted-foreground">c =</span>
        <span className="text-sky-600 dark:text-sky-400">{formatQ(T.c, 60)}</span>
        <span className="text-muted-foreground">ab/2 =</span>
        <span>
          {formatQ(area)} {eq(area, q(report.n)) ? '(exactly n)' : ''}
        </span>
        <span className="text-muted-foreground">a² + b² − c² =</span>
        <span>{right ? '0 (exactly)' : 'not zero'}</span>
        {P && (
          <>
            <span className="text-muted-foreground">from the point</span>
            <span>
              ({formatQ(P.x, 60)}, {formatQ(P.y, 60)}) on y² = x³ − {report.core * report.core}x
            </span>
          </>
        )}
      </div>
    </div>
  );
}

function Verdict({ report, limit }: { report: NumberReport; limit: number }) {
  if (report.status === 'found') {
    return (
      <DemoCallout tone="blue">
        {report.n} is congruent, and the triangle proves it. Tunnell’s counts agree, as they must: A = 2B.
      </DemoCallout>
    );
  }
  if (report.status === 'not-congruent') {
    return (
      <div className="rounded-lg border border-slate-400/40 bg-slate-500/10 p-3 text-sm text-foreground">
        A ≠ 2B, so {report.n} is not congruent: no right triangle with rational sides has this area, however far anyone searches.
        This direction of Tunnell’s theorem is proved (it rests on Coates and Wiles, 1977).
      </div>
    );
  }
  return (
    <DemoCallout tone="amber">
      A = 2B, but the search found no triangle with numbers of this size (limit {limit}). The conjecture predicts that {report.n} is
      congruent; the simplest triangle may be enormous.
      {report.n === 157 &&
        ' For 157 it is: Don Zagier found the simplest triangle, and its sides are fractions whose numerators and denominators run to dozens of digits, far beyond any search like this one.'}
      {(report.core === 23 || report.core === 37) && limit < 160 && ' Try raising the search size.'}
    </DemoCallout>
  );
}
