'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { gcdNumber } from '@/lib/abc/bigint';
import { circlePoint, toDecimal } from '@/lib/fermat/curves';
import { Board, Ink, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Lines of rational slope through (−1, 0) and the rational points where they meet the circle again. */
export function LineSweep() {
  const [s, setS] = useState(1);
  const [t, setT] = useState(2);
  const [all, setAll] = useState(false);
  const point = circlePoint(s, t);
  const [px, py] = toDecimal(point);
  const cloud = useMemo(() => {
    const out: [number, number][] = [];
    for (let b = 1; b <= t; b++) for (let a = -20; a <= 20; a++) if (gcdNumber(a, b) === 1) out.push(toDecimal(circlePoint(a, b)));
    return out;
  }, [t]);
  const frac = (n: bigint, d: bigint) => (d === BigInt(1) ? n.toString() : `${n}/${d}`).replace('-', '−');
  const legs = [point.u < BigInt(0) ? -point.u : point.u, point.v < BigInt(0) ? -point.v : point.v];

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(380, w * 0.9)} label={`The unit circle and the line of slope ${s}/${t} through (−1, 0), meeting it again at a rational point.`}>
          {(w, h) => {
            const r = Math.min(w, h) / 2 - 24;
            const X = (v: number) => w / 2 + v * r;
            const Y = (v: number) => h / 2 - v * r;
            const m = s / t;
            const xe = 1.08;
            const [ex, ey] = Math.abs(m * (xe + 1)) <= 1.08 ? [xe, m * (xe + 1)] : [1.08 / Math.abs(m) - 1, Math.sign(m) * 1.08];
            return (
              <>
                <line x1={X(-1.1)} x2={X(1.1)} y1={Y(0)} y2={Y(0)} stroke={INK.axis} />
                <line x1={X(0)} x2={X(0)} y1={Y(-1.08)} y2={Y(1.08)} stroke={INK.axis} />
                <circle cx={X(0)} cy={Y(0)} r={r} fill="none" stroke={INK.z} strokeWidth={2} />
                {all && cloud.map(([a, b], i) => <circle key={i} cx={X(a)} cy={Y(b)} r={2.2} fill={INK.data} />)}
                <line x1={X(-1)} y1={Y(0)} x2={X(ex)} y2={Y(ey)} stroke={INK.picked} strokeWidth={2} />
                <path d={`M${X(0)},${Y(0)}L${X(px)},${Y(0)}L${X(px)},${Y(py)}Z`} fill="rgba(56,189,248,0.14)" stroke={INK.x} />
                <circle cx={X(-1)} cy={Y(0)} r={5} fill={INK.text} />
                <circle cx={X(px)} cy={Y(py)} r={6} fill={INK.picked} />
              </>
            );
          }}
        </PixelSvg>
        <p className="text-center font-serif text-base sm:text-lg">
          (<Ink c={INK.x}>{frac(point.u, point.w)}</Ink>, <Ink c={INK.y}>{frac(point.v, point.w)}</Ink>) &nbsp;→&nbsp; <Ink c={INK.x}>{legs[0].toString()}²</Ink> + <Ink c={INK.y}>{legs[1].toString()}²</Ink> = <Ink c={INK.z}>{point.w.toString()}²</Ink>
        </p>
        <Key items={[[INK.picked, 'the line and its second point'], [INK.data, 'other rational points'], [INK.z, 'x² + y² = 1']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Slope: rise s" value={s} min={-20} max={20} onValueChange={setS} />
          <LabeledSlider label="Slope: run t" value={t} min={1} max={20} onValueChange={setT} />
        </div>
        <ToggleButton aria-label="Show every point with run up to t" pressed={all} onPressedChange={setAll}>
          Show every point with run up to t
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${s < 0 ? '−' : ''}${Math.abs(s)}/${t}`} label="slope of the line" tone="amber" />
          <DemoStat value={cloud.length} label={`points from slopes with run up to ${t}`} />
        </div>
        <DemoCallout>
          {s === 0
            ? 'A flat line gives the point (1, 0), and the triple 1² + 0² = 1². Tilt the line.'
            : Math.abs(s) === t
              ? `A slope of ${s < 0 ? '−1' : '1'} gives the point (0, ${s < 0 ? '−1' : '1'}), and only the flat triple 0² + 1² = 1². Tilt the line a little.`
              : `A fraction for the slope gives fractions for the point, and every rational point has a rational slope. So the rational points on the circle are matched one to one with the fractions, plus the starting point itself. Slope ${s < 0 ? '−' : ''}${Math.abs(s)}/${t} gives a Pythagorean triple with hypotenuse ${point.w}.`}
        </DemoCallout>
        <DemoNote>The line and the circle meet where a quadratic equation is 0. One root, at x = −1, is rational, so the other one must be too. For a curve of degree 3 or more the line meets it in more points and the trick is lost.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
