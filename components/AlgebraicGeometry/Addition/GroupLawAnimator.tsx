'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { addPoints, discriminant, nearest, negate, qAddPoints, slope, third, type Point, type QPoint } from '@/lib/algebraic-geometry/cubicGroup';
import { q, qnum, qtext } from '@/lib/algebraic-geometry/rational';
import { clipPath } from '@/lib/algebraic-geometry/clip';
import { poly } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, INK, Key, label, Legend, useSimLoop, useStill } from '../shared/kit';
import { inkCurve, mark, Plane, throughLine, type Frame } from '../shared/Plane';
import { useCurve } from '../shared/curves';

type Mode = 'add' | 'multiples' | 'fractions';
const STEPS = ['two points', 'the line through them', 'the third meeting', 'reflect it: the sum'];
const MAX = 40;

/** 3, 5 on y² = x³ − 2 and its multiples, exactly. */
const EXACT: QPoint[] = (() => {
  const p = { x: q(3), y: q(5) };
  const out: QPoint[] = [p];
  for (let n = 2; n <= 10; n++) out.push(qAddPoints(q(0), out[out.length - 1], p));
  return out;
})();

const segment = (ctx: CanvasRenderingContext2D, f: Frame, a: Point, b: Point, colour: string, dash: number[] = [5, 4]) => {
  if (!a || !b) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.6;
  ctx.setLineDash(dash);
  for (const [s, e] of clipPath([[f.x(a[0]), f.y(a[1])], [f.x(b[0]), f.y(b[1])]], -400, 4000)) {
    ctx.beginPath();
    ctx.moveTo(...s);
    ctx.lineTo(...e);
    ctx.stroke();
  }
  ctx.restore();
};

export function GroupLawAnimator() {
  const still = useStill();
  const [mode, setMode] = useState<Mode>('add');
  const [ab, setAb] = useState({ a: -20, b: 15 });
  const [spots, setSpots] = useState({ P: [-1.2, 1.5], Q: [0.35, 0.9] });
  const [step, setStep] = useState(3);
  const [n, setN] = useState(7);
  const [run, setRun] = useState(false);
  const clock = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const exact = mode === 'fractions';
  const [a, b] = exact ? [0, -2] : [ab.a / 10, ab.b / 10];
  const smooth = discriminant(a, b) !== 0;
  const f = useMemo(() => poly(exact ? 'y^2 - x^3 + 2' : `y^2 - x^3 - (${ab.a}/10)*x - (${ab.b}/10)`, 'xy'), [ab, exact]);
  const { c } = useCurve(f);
  const P: [number, number] = exact ? [3, 5] : nearest(a, b, spots.P[0], spots.P[1]);
  const Q: [number, number] = nearest(a, b, spots.Q[0], spots.Q[1]);
  // close enough to be meant as the same point
  const same = Math.hypot(P[0] - Q[0], P[1] - Q[1]) < 0.09;
  const R = same ? P : Q;
  const T = third(a, P, R);
  const sum = negate(T);
  const last = mode === 'add' ? 3 : exact ? 10 : MAX;
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < (mode === 'add' ? 0.9 : 0.35)) return;
    clock.current = 0;
    const [v, set] = mode === 'add' ? [step, setStep] : [n, setN];
    if (v >= last) setRun(false);
    else set(v + 1);
  }, run, box);
  const list = useMemo(() => {
    if (exact) return EXACT.map((p): Point => p && [qnum(p.x), qnum(p.y)]);
    const out: Point[] = [[P[0], P[1]]];
    for (let i = 1; i < MAX; i++) out.push(addPoints(a, out[i - 1], [P[0], P[1]]));
    return out;
  }, [exact, a, P[0], P[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = Math.min(n, last);
  const now = exact ? EXACT[at - 1] : null;
  const digits = now ? `${now.x.n}`.replace('-', '').length : 0;
  const upright = !T;
  return (
    <DemoFrame>
      <div ref={box}>
        <Plane
          window={exact ? { cx: 3.2, cy: 0, span: 6.2 } : { cx: 0.6, cy: 0, span: 3.6 }}
          label={mode === 'add' ? 'A cubic curve, a line through two of its points, and their sum' : `A cubic curve with ${at} multiples of one point`}
          deps={[c, mode, step, at, list, P[0], P[1], R[0], R[1]]}
          handles={exact ? [] : [{ id: 'P', x: P[0], y: P[1], label: 'Point P', colour: INK.other, tag: 'P' }, ...(mode === 'add' ? [{ id: 'Q', x: Q[0], y: Q[1], label: 'Point Q', colour: INK.other, tag: same ? '' : 'Q' }] : [])]}
          onMove={(id, x, y) => setSpots((s) => ({ ...s, [id]: [x, y] }))}
          draw={(ctx, fr) => {
            inkCurve(ctx, fr, c, INK.curve);
            if (mode === 'add') {
              if (step >= 1) {
                const m = slope(a, P, R);
                throughLine(ctx, fr, P, m === null ? [P[0], P[1] + 1] : [P[0] + 1, P[1] + m], INK.other, 1.8);
              }
              if (step >= 2 && T) mark(ctx, fr.x(T[0]), fr.y(T[1]), 'ring', INK.found, 7);
              if (step >= 3 && T && sum) {
                segment(ctx, fr, T, sum, INK.guide);
                mark(ctx, fr.x(sum[0]), fr.y(sum[1]), 'disc', INK.found, 8);
                label(ctx, same ? '2P' : 'P + Q', fr.x(sum[0]) + 13, fr.y(sum[1]) - 11, INK.found, 'left', 'bold 14px ui-sans-serif, system-ui, sans-serif');
              }
              return;
            }
            const shown = list.slice(0, at);
            for (let i = 1; i < shown.length; i++) segment(ctx, fr, shown[i - 1], shown[i], 'rgba(52, 211, 153, 0.22)', []);
            shown.forEach((p, i) => p && mark(ctx, fr.x(p[0]), fr.y(p[1]), 'disc', i === at - 1 ? INK.found : 'rgba(52, 211, 153, 0.65)', i === at - 1 ? 8 : 4));
            const p = list[at - 1];
            if (p) label(ctx, at === 1 ? 'P' : `${at}P`, fr.x(p[0]) + 12, fr.y(p[1]) - 11, INK.found, 'left', 'bold 14px ui-sans-serif, system-ui, sans-serif');
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="What to do"
          options={[{ value: 'add', label: 'Add two points' }, { value: 'multiples', label: 'Keep adding P' }, { value: 'fractions', label: 'Exact fractions' }]}
          value={mode}
          onValueChange={(v) => { setMode(v); setRun(false); setN(v === 'fractions' ? 2 : 7); }}
        />
        {!exact && (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="a in y² = x³ + ax + b" value={ab.a} min={-40} max={30} displayValue={(ab.a / 10).toFixed(1).replace('-', '−')} onValueChange={(v) => setAb({ ...ab, a: v })} />
            <LabeledSlider label="b in y² = x³ + ax + b" value={ab.b} min={-30} max={40} displayValue={(ab.b / 10).toFixed(1).replace('-', '−')} onValueChange={(v) => setAb({ ...ab, b: v })} />
          </div>
        )}
        {mode === 'add' ? (
          <LabeledSlider label="Step" value={step} min={0} max={3} displayValue={STEPS[step]} onValueChange={(v) => { setRun(false); setStep(v); }} />
        ) : (
          <LabeledSlider label="How many copies of P" value={at} min={1} max={last} onValueChange={(v) => { setRun(false); setN(v); }} />
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (run) return setRun(false);
              if (still) return mode === 'add' ? setStep(3) : setN(last);
              if (mode === 'add') setStep(0);
              else if (n >= last) setN(1);
              setRun(true);
            }}
          >
            {run ? 'Pause' : mode === 'add' ? 'Do it step by step' : 'Keep adding'}
          </ActionButton>
          {mode === 'add' && <ActionButton onClick={() => setSpots((s) => ({ ...s, Q: [P[0], P[1]] }))}>Put Q on P</ActionButton>}
          {mode === 'add' && <ActionButton onClick={() => setSpots((s) => ({ ...s, Q: [P[0], -P[1]] }))}>Put Q opposite P</ActionButton>}
        </div>
        {exact && now && (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={digits} label="digits on top of x" />
            <DemoStat value={qnum(now.x).toFixed(5).replace('-', '−')} label="x, rounded" />
          </div>
        )}
        <Legend>
          <Key colour={INK.curve}>the cubic</Key>
          {mode === 'add' && <Key colour={INK.other}>{same ? 'the tangent at P' : 'the line through P and Q'}</Key>}
          <Key colour={INK.found} dot>{mode === 'add' ? 'third meeting (ring) and sum (disc)' : 'multiples of P'}</Key>
        </Legend>
        <DemoCallout>
          {!smooth ? (
            <p><strong>This cubic is singular.</strong> The rule still works away from the singular point, but the curve is no longer an elliptic curve.</p>
          ) : mode === 'add' ? (
            upright ? (
              <p><strong>The sum is zero.</strong> The line is upright, and its third meeting with the cubic is at infinity. That point plays the part of zero. So the opposite of a point is its mirror image.</p>
            ) : same ? (
              <p><strong>Doubling.</strong> When Q sits on P there is no line through two points, so the tangent takes its place. It meets the cubic twice at P, and once more. Drag Q away to separate them.</p>
            ) : (
              <p><strong>Three points on a line add up to zero.</strong> So P + Q is not the third point itself but its mirror image. Drag either point: the third meeting always exists, because a cubic with two real roots has a third.</p>
            )
          ) : mode === 'multiples' ? (
            <p>
              <strong>{list[at - 1] ? `${at}P is on the curve again.` : `${at}P is the point at infinity.`}</strong> No new point is ever off the curve. Move P a little, and the pattern changes completely. {c?.closed ? 'When P is on the closed loop, the multiples jump between the loop and the long branch. Two points of the loop always add up to one on the branch.' : 'The multiples of a typical P come as close as you like to every point of this curve.'}
            </p>
          ) : (
            <>
              <p><strong>Fractions stay fractions.</strong> P = (3, 5) is on y² = x³ − 2, since 25 = 27 − 2. Adding uses only +, −, × and ÷, so every multiple of P has fractions for coordinates. They grow fast: the number of digits rises like n².</p>
              {now && <p className="mt-2 break-all font-mono text-xs">x = {qtext(now.x)}</p>}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
