'use client';

import React, { useEffect, useState } from 'react';
import { type Vec, vec } from '@/lib/geometry/core';
import { EYE_HEIGHT, elevationAngle, heightFromTwoAngles, twoAngleError } from '@/lib/geometry/survey';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { degrees, fmt, group } from './format';

/**
 * Two angles, base out of reach: a mountain across a lake. Sight the peak
 * from two stations d apart on a line towards it. The two right triangles
 * share the height h′, with runs h′ cot α and h′ cot β whose difference is
 * d, so h′ = d / (cot α − cot β).
 */

const PEAK_X = 6000;
const LAKE: [number, number] = [2700, 4700];
const VIEW: View = { xMin: -700, xMax: 7700, yMin: -700, yMax: 3300 };
const X_MIN = -200;
const X_MAX = LAKE[0] - 100;
type Id = 'B';

const mountain = (H: number): Vec[] => [vec(4500, 0), vec(5100, 0.45 * H), vec(5550, 0.7 * H), vec(PEAK_X, H), vec(6500, 0.62 * H), vec(7000, 0.4 * H), vec(7900, 0)];

export function TwoAnglePanel() {
  const [height, setHeight] = useState(1500);
  const [hide, setHide] = useState(false);
  const [d, setD] = useState(500);
  const [errDeg, setErrDeg] = useState(0.1);
  const error = (errDeg * Math.PI) / 180;

  const constrain = (_id: Id, p: Vec): Vec => vec(clamp(p.x, X_MIN + d, X_MAX), 0);

  const stations = (B: Vec) => {
    const near = PEAK_X - B.x;
    const alpha = elevationAngle(near + d, height);
    const beta = elevationAngle(near, height);
    const sol = alpha === null || beta === null ? null : heightFromTwoAngles(d, alpha, beta);
    const err = alpha === null || beta === null ? null : twoAngleError(d, alpha, beta, error);
    return { A: vec(B.x - d, 0), near, alpha, beta, sol, err };
  };

  const draw = (b: Board, P: Record<Id, Vec>) => {
    const { A, alpha, beta, sol, err } = stations(P.B);
    const B = P.B;
    const eyeA = vec(A.x, EYE_HEIGHT);
    const eyeB = vec(B.x, EYE_HEIGHT);
    const peak = vec(PEAK_X, height);
    const under = vec(PEAK_X, EYE_HEIGHT);
    const far = 9000;
    b.polygon([vec(-far, 0), vec(far, 0), vec(far, -far), vec(-far, -far)], { colour: 'none', fill: 'rgba(52, 211, 153, 0.07)' });
    b.polygon([vec(LAKE[0], 0), vec(LAKE[1], 0), vec(LAKE[1] - 150, -260), vec(LAKE[0] + 150, -260)], { colour: 'none', fill: 'rgba(56, 189, 248, 0.25)' });
    b.text(vec((LAKE[0] + LAKE[1]) / 2, -130), 'lake', { colour: INK.cosine, align: 'center' });
    b.segment(vec(-far, 0), vec(far, 0), { colour: INK.construct, width: 1.5 });
    b.polygon(mountain(height), { colour: 'rgba(203, 213, 225, 0.5)', fill: 'rgba(148, 163, 184, 0.16)', width: 1.5, closed: false });
    // The two right triangles sharing the height.
    b.segment(eyeA, under, { colour: INK.cosine, width: 1.5, dash: [5, 5] });
    b.segment(under, peak, { colour: INK.tangent, width: 2.5, dash: [6, 4] });
    b.angle(under, eyeB, peak, { colour: INK.construct, radiusPx: 12 });
    b.segment(eyeA, peak, { colour: INK.measured, width: 1.75 });
    b.segment(eyeB, peak, { colour: INK.measured, width: 1.75 });
    b.segment(eyeA, eyeB, { colour: INK.cosine, width: 4 });
    b.text(vec((A.x + B.x) / 2, 0), `d = ${group(d)} m`, { colour: INK.cosine, align: 'center', dy: 18 });
    b.text(vec((B.x + PEAK_X) / 2, 0), 'h′ cot β', { colour: INK.cosine, align: 'center', dy: 18 });
    b.text(vec(PEAK_X, (height + EYE_HEIGHT) / 2), 'h′', { colour: INK.tangent, dx: 8 });
    if (alpha !== null) b.angle(eyeA, vec(PEAK_X, EYE_HEIGHT), peak, { colour: INK.angle, fill: true, radiusPx: 44, text: `α = ${degrees(alpha)}`, right: false });
    if (beta !== null) b.angle(eyeB, vec(PEAK_X, EYE_HEIGHT), peak, { colour: INK.sine, fill: true, radiusPx: 28, text: `β = ${degrees(beta)}`, right: false });
    if (sol && err && error > 0) {
      const lo = sol.height - err.linear;
      const hi = sol.height + err.linear;
      b.segment(vec(PEAK_X, Math.max(lo, -600)), vec(PEAK_X, Math.min(hi, 20000)), { colour: INK.area, width: 6 });
    }
    b.point(peak, INK.result, 5);
    b.text(peak, hide ? 'peak, height ?' : `peak, ${group(height)} m`, { colour: INK.text, align: 'center', dy: -14 });
    b.handle(A, 'A', INK.measured);
    b.handle(B, 'B');
  };

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { B: vec(1500, 0) },
    constrain,
    draw,
    deps: [height, hide, d, error],
  });

  // A longer baseline can push A off the shore: move B forward to keep A on the map.
  useEffect(() => {
    if (points.B.x < X_MIN + d) setPoints({ B: vec(Math.min(X_MAX, X_MIN + d), 0) });
  }, [d, points.B.x, setPoints]);

  const { near, alpha, beta, sol, err } = stations(points.B);
  const gap = alpha !== null && beta !== null ? beta - alpha : null;
  const relErr = sol && err ? err.linear / sol.aboveEye : null;

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[340px] w-full touch-none"
        aria-label={`Two observers ${group(d)} metres apart sight a mountain peak across a lake, at angles ${degrees(alpha)} and ${degrees(beta)}. Drag observer B along the shore, or focus the picture and use the left and right arrow keys; observer A stays the distance d behind.`}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Distance d between the stations" value={d} displayValue={`${group(d)} m`} min={100} max={2500} step={50} tone="cyan" onValueChange={setD} />
          <LabeledSlider label="Mountain height" value={height} displayValue={hide ? 'hidden' : `${group(height)} m`} min={600} max={2600} step={10} onValueChange={setHeight} />
          <LabeledSlider label="Angle-reading error" value={errDeg} displayValue={`±${fmt(errDeg, 2)}°`} min={0} max={1} step={0.01} tone="amber" onValueChange={setErrDeg} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={hide} onPressedChange={setHide}>
            Hide the answer
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={degrees(alpha)} label="α from A (far)" tone="violet" />
          <DemoStat value={degrees(beta)} label="β from B (near)" tone="rose" />
          <DemoStat value={sol ? `${group(sol.height, 1)} m` : '—'} label="height = 1.6 + d ÷ (cot α − cot β)" tone="emerald" />
          <DemoStat value={sol && err ? `±${group(err.linear, 1)} m` : '—'} label={`height error for ±${fmt(errDeg, 2)}° in each`} tone="amber" />
          <DemoStat value={hide ? 'hidden' : `${group(height, 1)} m`} label="true height" tone="teal" />
        </div>
        <DemoCallout tone={relErr !== null && relErr > 0.2 ? 'rose' : 'blue'}>
          {!sol || gap === null ? (
            <>The two angles are equal, so the sightlines are parallel and never meet: there is no height to find.</>
          ) : (
            <>
              The peak is {group(sol.nearDistance)} m beyond B (true: {group(near)} m), found without crossing the lake.{' '}
              The two angles differ by only {degrees(gap)}
              {error > 0 && relErr !== null && (
                <>
                  , so reading errors of ±{fmt(errDeg, 2)}° could move the height by about ±{group(err!.linear)} m, {fmt(relErr * 100, 1)}% of it
                </>
              )}
              . {gap < 3 * Math.PI / 180 ? 'Lengthen the baseline d or walk closer to make the angles differ more.' : 'A longer baseline makes the angles differ more and the answer steadier.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>station B you drag</Key>
          <Key colour={INK.measured}>station A, d behind B</Key>
          <Key colour={INK.cosine}>baseline d and the runs</Key>
          <Key colour={INK.tangent} dashed>
            the shared height h′
          </Key>
          <Key colour={INK.angle}>α</Key>
          <Key colour={INK.sine}>β</Key>
          <Key colour={INK.area}>heights the reading errors allow</Key>
        </Legend>
        <DemoNote>
          Both angles are measured off the drawing from eyes 1.6 m above the shore; the height is computed from them and d alone, never from the mountain’s base. Lengths are in metres, angles in degrees to two places; the error band is the linear estimate, worst case.
        </DemoNote>
      </DemoControls>
    </>
  );
}
