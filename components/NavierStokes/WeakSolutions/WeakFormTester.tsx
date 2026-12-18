'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg, linear } from '@/components/CollatzConjecture/shared/chart';
import { riemannSolution, weakResidual } from '@/lib/navier-stokes/burgers';
import { fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * What "weak" means, for a solution with a jump: test it against a smooth bump placed anywhere in
 * space-time. Only one jump speed passes every test.
 */

const HALF = 1; // half-width of the test bump in x
const TB = 0.9; // and in t

export function WeakFormTester() {
  const [left, setLeft] = useState(10);
  const [right, setRight] = useState(-2);
  const [speed, setSpeed] = useState(0);
  const [x0, setX0] = useState(5);
  const [t0, setT0] = useState(20);
  const size = useRef({ w: 0, h: 0 });
  const uL = left / 10;
  const uR = right / 10;
  const s = speed / 10;
  const proper = (uL + uR) / 2;
  const bump = { x0: x0 / 10, t0: t0 / 10, a: HALF, b: TB };
  const residual = useMemo(() => weakResidual(riemannSolution(uL, uR, 'wrong-speed', s), { x0: x0 / 10, t0: t0 / 10, a: HALF, b: TB }, 240), [uL, uR, s, x0, t0]);
  // The jump crosses the bump if its path meets the box |x − x0| < HALF for some t in the window.
  const p1 = s * (bump.t0 - TB) - bump.x0;
  const p2 = s * (bump.t0 + TB) - bump.x0;
  const crosses = Math.min(p1, p2) < HALF && Math.max(p1, p2) > -HALF;
  const ok = Math.abs(residual) < 0.004;
  const exactSpeed = Math.abs(s - proper) < 1e-9 || uL === uR;

  let callout: string;
  if (uL === uR) callout = 'With the same value on both sides there is no jump, and the function solves the equation in the ordinary sense. Separate the two values.';
  else if (!crosses) callout = 'The test bump does not touch the jump, so it sees only a constant, and constants pass every test. Move the bump onto the jump.';
  else if (exactSpeed)
    callout = `The jump moves at ${fmt(s)}, the average of the two sides, and the test gives ${fmt(residual, 1)}, zero up to the accuracy of the sums. Move the bump anywhere you like: it always passes. The function has no derivative at the jump, yet it is a weak solution.`;
  else
    callout = `The jump moves at ${fmt(s)} and this bump gives ${fmt(residual, 2)}${ok ? ', small only because it barely touches the jump' : ', which is not zero'}. One failure is enough: this is not a weak solution. Try the speed ${fmt(proper)}, the average of the two sides.`;

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg
          height={(w) => Math.min(320, Math.max(230, w * 0.6))}
          label="Space–time picture: the two values either side of a moving jump, with the test bump."
          onPointer={(p) => {
            const { w, h } = size.current;
            if (!p?.down || !w) return;
            setX0(Math.round(10 * Math.max(-3, Math.min(3, linear(34, w - 10, -4, 4)(p.x)))));
            setT0(Math.round(10 * Math.max(1, Math.min(3, linear(h - 34, 10, 0, 4)(p.y)))));
          }}
        >
          {(w, h) => {
            size.current = { w, h };
            const X = linear(-4, 4, 34, w - 10);
            const T = linear(0, 4, h - 34, 10);
            const clamp = (v: number) => Math.max(-4, Math.min(4, v));
            // Clip the jump line to the box.
            const tEnd = s === 0 ? 4 : Math.min(4, 4 / Math.abs(s));
            const xEnd = clamp(s * tEnd);
            const shade = (v: number) => 0.12 + 0.35 * Math.min(1, Math.abs(v) / 1.5);
            const leftPoly = `M ${X(-4)} ${T(0)} L ${X(0)} ${T(0)} L ${X(xEnd)} ${T(tEnd)} ${tEnd < 4 && s > 0 ? `L ${X(4)} ${T(4)}` : ''} ${tEnd < 4 && s < 0 ? '' : `L ${X(-4)} ${T(4)}`} Z`;
            return (
              <>
                <rect x={X(-4)} y={T(4)} width={X(4) - X(-4)} height={T(0) - T(4)} fill={uR >= 0 ? INK.positive : INK.negative} opacity={shade(uR)} />
                <path d={leftPoly} fill={INK.background} />
                <path d={leftPoly} fill={uL >= 0 ? INK.positive : INK.negative} opacity={shade(uL)} />
                <line x1={X(0)} y1={T(0)} x2={X(xEnd)} y2={T(tEnd)} stroke={INK.text} strokeWidth={2.5} />
                {uL !== uR && Math.abs(proper) * 4 <= 4.01 && <line x1={X(0)} y1={T(0)} x2={X(proper * 4)} y2={T(4)} stroke={INK.exact} strokeDasharray="6 4" strokeWidth={1.6} />}
                {[1, 0.75, 0.5, 0.25].map((r) => (
                  <ellipse key={r} cx={X(bump.x0)} cy={T(bump.t0)} rx={(X(HALF) - X(0)) * r} ry={(T(0) - T(TB)) * r} fill={INK.flow} opacity={0.16} stroke={r === 1 ? INK.flow : 'none'} />
                ))}
                <text x={X(-3.8)} y={T(0.25)} fontSize={12} fill={INK.text}>
                  u = {fmt(uL)}
                </text>
                <text x={X(3.8)} y={T(0.25)} fontSize={12} fill={INK.text} textAnchor="end">
                  u = {fmt(uR)}
                </text>
                <text x={(34 + w - 10) / 2} y={h - 8} fontSize={12} fill={INK.text} textAnchor="middle">
                  position x
                </text>
                <text x={14} y={h / 2} fontSize={12} fill={INK.text} textAnchor="middle" transform={`rotate(-90 14 ${h / 2})`}>
                  time t
                </text>
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="Value on the left" value={left} min={-15} max={15} displayValue={fmt(uL)} onValueChange={(v) => setLeft(Math.round(v))} />
        <LabeledSlider label="Value on the right" value={right} min={-15} max={15} displayValue={fmt(uR)} onValueChange={(v) => setRight(Math.round(v))} />
        <LabeledSlider label="Speed of the jump" value={speed} min={-15} max={15} displayValue={fmt(s)} onValueChange={(v) => setSpeed(Math.round(v * 2) / 2)} step={0.5} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <LabeledSlider label="Test bump: position" value={x0} min={-30} max={30} displayValue={(x0 / 10).toFixed(1)} onValueChange={(v) => setX0(Math.round(v))} />
          <LabeledSlider label="Test bump: time" value={t0} min={10} max={30} displayValue={(t0 / 10).toFixed(1)} onValueChange={(v) => setT0(Math.round(v))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={ok ? '≈ 0' : fmt(residual, 2)} label="Result of this test (should be 0)" tone={ok ? 'emerald' : 'rose'} />
          <DemoStat value={uL === uR ? 'any' : fmt(proper)} label="Average of the two sides" tone="amber" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The equation is Burgers’, ∂u/∂t + ∂(u²/2)/∂x = 0, the simplest with this behaviour. Its weak form is ∬(u φ<sub>t</sub> + ½u² φ<sub>x</sub>) dx dt = 0 for every smooth bump φ. The
          number shown is that integral divided by the size of its terms. Tap the picture to move the bump; the dashed line shows the speed that works.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
