'use client';

import React, { useMemo, useState } from 'react';
import { useBoard } from '@/components/Geometry/shared/board';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import type { Vec } from '@/lib/geometry/core';
import { samePoint, toFloat, type Curve, type FPoint, type RPoint } from '@/lib/bsd/curve';
import { chordThird, chordThirdFloat, cubicThroughLine, smallPoints, type ChordStep, type ChordStepFloat } from '@/lib/bsd/group-law';
import { formatQ, neg, toNumber } from '@/lib/bsd/rational';
import { INK, drawRealCurve } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import {
  CURVE_37A,
  CURVE_389A,
  CURVE_65A,
  CURVE_NODE,
  cubicText,
  dec,
  drawInfinity,
  drawMarker,
  floatPointText,
  lineText,
  pointText,
  snapToCurve,
  type GroupLawCurve,
  Row,
} from './shared';

/**
 * Add two points. The reader picks two rational points from chips (exact arithmetic throughout: the
 * line's slope and intercept, the cubic in x, the third point and the sum, all as fractions), or drags
 * either point along the real curve (floats: a real point need not have rational coordinates). Every
 * special case is drawn: the tangent (P = Q), the vertical line (Q = −P), the vertical tangent at a
 * point of order 2, and the point at infinity O.
 */

type Id = 'P' | 'Q';
const CURVES: GroupLawCurve[] = [CURVE_37A, CURVE_389A, CURVE_65A, CURVE_NODE];
/** Where a point at infinity is parked on the board: never hit, never drawn. */
const PARKED: Vec = { x: NaN, y: NaN };
/** How many chips to offer per curve. */
const CHIP_COUNT = 10;

const toVec = (P: RPoint): Vec => {
  const f = toFloat(P);
  return f === null ? PARKED : f;
};

const near = (a: Vec, b: Vec) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;

type Exact = Record<Id, RPoint | undefined>;

const CASE_TEXT: Record<ChordStep['kind'], string> = {
  chord: 'A chord through two different points. Its slope and intercept are fractions, so the cubic for the meeting points has rational coefficients, and its third root is rational too.',
  tangent: 'P = Q: the line is the tangent at P, which touches the curve twice there. This is doubling: P + P = 2P.',
  vertical:
    'Q = −P: the line is vertical. Its third meeting point is O, the point at infinity, where every vertical line meets the curve. Reflecting O leaves O, so P + (−P) = O.',
  'vertical-tangent':
    'This point is its own reflection, so its tangent is vertical and meets the curve next at O: P + P = O. A point with 2P = O has order 2.',
  'through-infinity':
    'One of the points is O. The line through a point and O is the vertical line through the point; it meets the curve again at the point’s reflection, which reflects back: P + O = P. O is the identity.',
};

export function AddTwoPoints() {
  const [curveId, setCurveId] = useState(CURVE_37A.id);
  const cfg = CURVES.find((c) => c.id === curveId) ?? CURVE_37A;
  const E = cfg.E;
  const chips = useMemo(() => (cfg.singular ? [] : smallPoints(cfg.E, 30, 4).slice(0, CHIP_COUNT)), [cfg]);
  const [exact, setExact] = useState<Exact>({ P: CURVE_37A.start[0], Q: CURVE_37A.start[1] });

  const xMax = cfg.view.xMax + 4;
  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: cfg.view,
    initial: { P: toVec(CURVE_37A.start[0]), Q: toVec(CURVE_37A.start[1]) },
    constrain: (_id, p) => snapToCurve(E, p, xMax),
    draggable: (id) => !cfg.singular && exact[id] !== null,
    deps: [curveId, exact],
    onDragEnd: (id, all) => {
      // Let go near a rational point and it snaps to it exactly; anywhere else it stays a real point.
      const tol = 0.03 * (cfg.view.xMax - cfg.view.xMin);
      const hit = chips.find((c) => {
        const f = toFloat(c)!;
        return Math.hypot(f.x - all[id].x, f.y - all[id].y) < tol;
      });
      if (hit) {
        setPoints({ ...all, [id]: toVec(hit) });
        setExact((e) => ({ ...e, [id]: hit }));
      } else setExact((e) => ({ ...e, [id]: undefined }));
    },
    draw: (b, pts) => {
      b.grid(1);
      b.axes(1);
      drawRealCurve(b, E, INK.curve);
      if (cfg.singular) {
        b.circle(cfg.singular.node, 9 / b.scale, { colour: INK.sha, width: 2 });
        b.text(cfg.singular.node, 'node: Δ = 0', { colour: INK.sha, dx: 12, dy: -14 });
        return;
      }
      const r = resolve(pts);
      const f = r.float;
      // The line.
      if (f.slope !== null && f.intercept !== null) {
        b.line({ x: 0, y: f.intercept }, { x: 1, y: f.slope + f.intercept }, { colour: INK.chord, width: 1.8 });
      } else if (f.verticalX !== null) {
        b.line({ x: f.verticalX, y: 0 }, { x: f.verticalX, y: 1 }, { colour: INK.chord, width: 1.8 });
      }
      // Third point and reflection.
      if (f.third && f.sum) {
        b.segment(f.third, f.sum, { colour: INK.chord, width: 1.3, dash: [5, 4] });
        drawMarker(b, f.third, { colour: INK.chord, hollow: true, name: f.kind === 'through-infinity' ? (exact.P === null ? '−Q' : '−P') : 'R*', dy: 14 });
      }
      if (f.sum) {
        const viaO = f.kind === 'through-infinity';
        const sumName = viaO ? (exact.P === null ? 'O + Q = Q' : 'P + O = P') : 'P + Q';
        drawMarker(b, f.sum, { colour: INK.sum, name: sumName, radius: 6.5, dy: viaO ? 20 : undefined });
      }
      else if (f.verticalX !== null) drawInfinity(b, f.verticalX, INK.sum, 'P + Q = O, at infinity');
      // The two chosen points.
      const same = r.P !== null && r.Q !== null && near(pts.P, pts.Q);
      for (const id of ['P', 'Q'] as const) {
        const isO = exact[id] === null;
        if (isO) continue;
        const colour = r.rational[id] ? INK.point : INK.handle;
        if (same && id === 'Q') continue;
        b.handle(pts[id], same ? 'P = Q' : id, colour);
      }
      if (exact.P === null || exact.Q === null) {
        const which = exact.P === null && exact.Q === null ? 'P = Q = O' : exact.P === null ? 'P = O' : 'Q = O';
        b.text({ x: b.visible.xMin, y: b.visible.yMax }, `${which}: the point at infinity`, { colour: INK.text, dx: 10, dy: 14 });
      }
    },
  });

  /** The two points as the reader has them: exact if picked from chips and not moved since. */
  function resolve(pts: Record<Id, Vec>) {
    const rational: Record<Id, boolean> = { P: false, Q: false };
    const exactOf: Record<Id, RPoint> = { P: null, Q: null };
    const floatOf: Record<Id, FPoint> = { P: null, Q: null };
    for (const id of ['P', 'Q'] as const) {
      const e = exact[id];
      if (e === null) {
        rational[id] = true;
        exactOf[id] = null;
        floatOf[id] = null;
      } else if (e !== undefined && near(pts[id], toVec(e))) {
        rational[id] = true;
        exactOf[id] = e;
        floatOf[id] = toFloat(e);
      } else {
        floatOf[id] = pts[id];
      }
    }
    const both = rational.P && rational.Q;
    const exactStep = both ? chordThird(E, exactOf.P, exactOf.Q) : null;
    const float: ChordStepFloat = exactStep
      ? {
          kind: exactStep.kind,
          slope: exactStep.slope && toFloatQ(exactStep.slope),
          intercept: exactStep.intercept && toFloatQ(exactStep.intercept),
          verticalX: exactStep.verticalX && toFloatQ(exactStep.verticalX),
          third: toFloat(exactStep.third),
          sum: toFloat(exactStep.sum),
        }
      : chordThirdFloat(E, floatOf.P, floatOf.Q);
    return { rational, both, exact: exactStep, float, P: floatOf.P, Q: floatOf.Q, exactOf };
  }

  const r = cfg.singular ? null : resolve(points);

  const chooseCurve = (id: string) => {
    const next = CURVES.find((c) => c.id === id) ?? CURVE_37A;
    setCurveId(next.id);
    setExact({ P: next.start[0], Q: next.start[1] });
    setPoints({ P: toVec(next.start[0]), Q: toVec(next.start[1]) });
  };

  const pick = (id: Id, value: string) => {
    const P = value === 'O' ? null : chips[Number(value)];
    if (P === undefined) return;
    setExact((e) => ({ ...e, [id]: P }));
    setPoints((old) => ({ ...old, [id]: toVec(P) }));
  };

  const chipValue = (id: Id): string => {
    if (!r) return '';
    if (exact[id] === null) return 'O';
    if (!r.rational[id]) return '';
    const i = chips.findIndex((c) => samePoint(c, r.exactOf[id]));
    return i < 0 ? '' : String(i);
  };
  const chipOptions = [{ value: 'O', label: 'O' }, ...chips.map((c, i) => ({ value: String(i), label: pointText(c) }))];

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label="An elliptic curve with two points P and Q, the line through them, the third point where it meets the curve, and its reflection P + Q. Drag P or Q along the curve."
      />
      <DemoControls>
        <OptionGroup
          aria-label="Curve"
          options={CURVES.map((c) => ({ value: c.id, label: `${c.name}: ${c.equation}` }))}
          value={curveId}
          onValueChange={chooseCurve}
        />
        {cfg.singular ? (
          <DemoCallout tone="rose">{cfg.singular.text}</DemoCallout>
        ) : (
          r && (
            <>
              {(['P', 'Q'] as const).map((id) => (
                <div key={id} className="flex flex-wrap items-center gap-2">
                  <span className="w-5 text-sm font-semibold" style={{ color: r.rational[id] ? INK.point : INK.handle }}>
                    {id}
                  </span>
                  <OptionGroup
                    aria-label={`Choose the rational point ${id}`}
                    options={chipOptions}
                    value={chipValue(id)}
                    onValueChange={(v) => pick(id, v)}
                    itemClassName="font-mono text-xs"
                  />
                </div>
              ))}
              <DemoCallout>
                {exact.P === null && exact.Q === null ? 'Both points are O, and O + O = O.' : CASE_TEXT[r.float.kind]}
                {!r.both && (
                  <span className="mt-1 block text-amber-300">
                    {r.rational.P ? 'Q is a real point' : r.rational.Q ? 'P is a real point' : 'P and Q are real points'}: a real point’s
                    coordinates need not be fractions, so the readouts below are decimals. Let go of a point near one of the listed points
                    to snap it back to an exact one.
                  </span>
                )}
              </DemoCallout>
              {r.exact ? <ExactReadout E={E} step={r.exact} P={r.exactOf.P} Q={r.exactOf.Q} /> : <FloatReadout step={r.float} P={r.P} Q={r.Q} rational={r.rational} />}
            </>
          )
        )}
        <Legend>
          <Key colour={INK.curve}>the real curve</Key>
          <Key colour={INK.point}>rational P, Q</Key>
          <Key colour={INK.handle}>a real point you dragged</Key>
          <Key colour={INK.chord}>the line, R* (hollow) and its reflection</Key>
          <Key colour={INK.sum}>P + Q</Key>
        </Legend>
        <DemoNote>
          Points come from a small search of x = u/v² with |u| ≤ 30 and v ≤ 4, sorted by size; a search like this finds the small points
          only. Drag a point to move it along the real curve; with the canvas focused, the arrow keys move it too.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const toFloatQ = toNumber;


function ExactReadout({ E, step, P, Q }: { E: Curve; step: ChordStep; P: RPoint; Q: RPoint }) {
  const hasLine = step.slope !== null && step.intercept !== null;
  const cubic = hasLine ? cubicThroughLine(E, step.slope!, step.intercept!) : null;
  const roots = P && Q && step.third ? [P.x, Q.x, step.third.x] : null;
  return (
    <div className="relative space-y-1.5 overflow-x-auto rounded-lg border border-border/60 p-3">
      <Row name="the line">{lineText(step)}</Row>
      {hasLine && (
        <Row name="slope, intercept">
          λ = {formatQ(step.slope!)}, ν = {formatQ(step.intercept!)}
        </Row>
      )}
      {cubic && roots && (
        <>
          <Row name="where it meets">
            {cubicText(cubic)} = 0
          </Row>
          <Row name="roots add to">
            {roots.map((x) => formatQ(x)).join(' + ').replace(/\+ −/g, '− ')} = λ² + a₁λ − a₂ = {formatQ(neg(cubic[0]))}
          </Row>
        </>
      )}
      <Row name="P" colour={INK.point}>
        {pointText(P)}
      </Row>
      <Row name="Q" colour={INK.point}>
        {pointText(Q)}
      </Row>
      <Row name="third point R*" colour={INK.chord}>
        {pointText(step.third)}
      </Row>
      <Row name="P + Q" colour={INK.sum}>
        {pointText(step.sum)}
      </Row>
    </div>
  );
}

function FloatReadout({ step, P, Q, rational }: { step: ChordStepFloat; P: FPoint; Q: FPoint; rational: Record<Id, boolean> }) {
  return (
    <div className="relative space-y-1.5 overflow-x-auto rounded-lg border border-border/60 p-3">
      <Row name="the line">
        {step.slope !== null && step.intercept !== null
          ? `y ≈ ${dec(step.slope)}x ${step.intercept < 0 ? '−' : '+'} ${dec(Math.abs(step.intercept))}`
          : step.verticalX !== null
            ? `x ≈ ${dec(step.verticalX)}`
            : '—'}
      </Row>
      <Row name="P" colour={rational.P ? INK.point : INK.handle}>
        {floatPointText(P)}
      </Row>
      <Row name="Q" colour={rational.Q ? INK.point : INK.handle}>
        {floatPointText(Q)}
      </Row>
      <Row name="third point R*" colour={INK.chord}>
        {floatPointText(step.third)}
      </Row>
      <Row name="P + Q" colour={INK.sum}>
        {floatPointText(step.sum)}
      </Row>
    </div>
  );
}
