'use client';

import React, { useState } from 'react';
import { type Vec, vec } from '@/lib/geometry/core';
import { EYE_HEIGHT, bestStandingDistance, elevationAngle, heightFromOneAngle, oneAngleError } from '@/lib/geometry/survey';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { ErrorChart } from './ErrorChart';
import { degrees, fmt } from './format';

/**
 * One angle: an observer on level ground sights the top of a tower with a
 * clinometer. Height = eye height + distance × tan(angle). A reading error
 * of ±δ turns the sightline into a wedge and the height into a band, which
 * is narrowest when you stand about as far away as the top is above your eye.
 */

const TOWER_X = 125;
const TOWER_W = 7;
const MIN_D = 3;
const MAX_D = 120;
const VIEW: View = { xMin: -6, xMax: 140, yMin: -8, yMax: 70 };
type Id = 'O';

export function OneAnglePanel() {
  const [height, setHeight] = useState(32);
  const [hide, setHide] = useState(false);
  const [errDeg, setErrDeg] = useState(0.5);
  const error = (errDeg * Math.PI) / 180;

  const constrain = (_id: Id, p: Vec): Vec => vec(clamp(p.x, TOWER_X - MAX_D, TOWER_X - MIN_D), 0);

  const measure = (O: Vec) => {
    const d = TOWER_X - O.x;
    const angle = elevationAngle(d, height);
    const computed = angle === null ? null : heightFromOneAngle(d, angle);
    const band = angle === null ? null : oneAngleError(d, angle, error);
    return { d, angle, computed, band };
  };

  const draw = (b: Board, P: Record<Id, Vec>) => {
    const { d, angle, computed, band } = measure(P.O);
    const eye = vec(P.O.x, EYE_HEIGHT);
    const foot = vec(TOWER_X, EYE_HEIGHT);
    const top = vec(TOWER_X, height);
    // Ground and tower.
    b.polygon([vec(VIEW.xMin - 50, 0), vec(VIEW.xMax + 50, 0), vec(VIEW.xMax + 50, VIEW.yMin - 50), vec(VIEW.xMin - 50, VIEW.yMin - 50)], { colour: 'none', fill: 'rgba(52, 211, 153, 0.07)' });
    b.segment(vec(VIEW.xMin - 50, 0), vec(VIEW.xMax + 50, 0), { colour: INK.construct, width: 1.5 });
    b.polygon([vec(TOWER_X, 0), vec(TOWER_X + TOWER_W, 0), vec(TOWER_X + TOWER_W, height), vec(TOWER_X, height)], { colour: 'rgba(203, 213, 225, 0.55)', fill: 'rgba(148, 163, 184, 0.18)', width: 1.5 });
    // The band of heights a reading error allows: a wedge of sightlines.
    if (band && angle !== null && error > 0) {
      const hi = band.high ?? VIEW.yMax + 500;
      b.polygon([eye, vec(TOWER_X, band.low), vec(TOWER_X, hi)], { colour: 'none', fill: INK.areaSoft });
      b.segment(vec(TOWER_X, band.low), vec(TOWER_X, Math.min(hi, VIEW.yMax + 500)), { colour: INK.area, width: 6 });
    }
    // Eye height, the run d, the rise d tan θ, and the sightline.
    b.segment(P.O, eye, { colour: INK.measured, width: 3 });
    b.segment(eye, foot, { colour: INK.cosine, width: 2.5 });
    b.text(vec((eye.x + TOWER_X) / 2, EYE_HEIGHT), `d = ${fmt(d, 1)} m`, { colour: INK.cosine, align: 'center', dy: 16 });
    b.segment(foot, top, { colour: INK.tangent, width: 3 });
    if (!hide) b.text(vec(TOWER_X, (EYE_HEIGHT + height) / 2), `d tan θ = ${fmt(height - EYE_HEIGHT, 1)} m`, { colour: INK.tangent, align: 'right', dx: -8 });
    else b.text(vec(TOWER_X, (EYE_HEIGHT + height) / 2), 'd tan θ', { colour: INK.tangent, align: 'right', dx: -8 });
    b.segment(eye, top, { colour: INK.measured, width: 1.75, dash: [6, 4] });
    if (angle !== null) b.angle(eye, foot, top, { colour: INK.angle, fill: true, radiusPx: 34, text: `θ = ${degrees(angle)}`, right: false });
    b.angle(foot, eye, top, { colour: INK.construct, radiusPx: 12 });
    b.text(vec(TOWER_X + TOWER_W, height), hide ? 'height ?' : `${fmt(height, 1)} m`, { colour: INK.text, dx: 6, dy: -8 });
    if (computed !== null) b.point(vec(TOWER_X, computed), INK.result, 4.5);
    // The observer: a stick figure and a clinometer at the eye.
    b.point(eye, INK.measured, 4);
    b.text(P.O, `eye ${fmt(EYE_HEIGHT, 1)} m`, { colour: INK.dim, align: 'center', dy: 18 });
    b.handle(P.O, 'you');
  };

  const { ref, points, bind } = useBoard<Id>({
    view: VIEW,
    initial: { O: vec(TOWER_X - 45, 0) },
    constrain,
    draw,
    deps: [height, hide, error],
  });

  const { d, angle, computed, band } = measure(points.O);
  const best = bestStandingDistance(height - EYE_HEIGHT, error);
  const halfBand = band && band.high !== null ? (band.high - band.low) / 2 : null;

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[340px] w-full touch-none"
        aria-label={`An observer ${fmt(d, 1)} metres from a tower sights its top at ${degrees(angle)} above the horizontal. Drag the blue observer along the ground, or focus the picture and use the left and right arrow keys.`}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Tower height" value={height} displayValue={hide ? 'hidden' : `${fmt(height, 1)} m`} min={10} max={60} step={0.5} onValueChange={setHeight} />
          <LabeledSlider label="Angle-reading error" value={errDeg} displayValue={`±${fmt(errDeg, 1)}°`} min={0} max={2} step={0.1} tone="amber" onValueChange={setErrDeg} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={hide} onPressedChange={setHide}>
            Hide the answer
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${fmt(d, 1)} m`} label="distance d (paced out)" tone="cyan" />
          <DemoStat value={degrees(angle)} label="angle θ (clinometer)" tone="violet" />
          <DemoStat value={computed === null ? '—' : `${fmt(computed, 2)} m`} label={`height = ${fmt(EYE_HEIGHT, 1)} + d tan θ`} tone="emerald" />
          <DemoStat value={error > 0 ? (halfBand === null ? 'unbounded' : `±${fmt(halfBand, 2)} m`) : '±0.00 m'} label={`height error for ±${fmt(errDeg, 1)}°`} tone="amber" />
          <DemoStat value={hide ? 'hidden' : `${fmt(height, 2)} m`} label="true height" tone="teal" />
        </div>
        <DemoCallout tone={halfBand === null && error > 0 ? 'rose' : 'blue'}>
          {angle === null ? (
            <>The top is not above your eye, so there is no angle of elevation to read.</>
          ) : error === 0 ? (
            <>With a perfect reading the computed height is exact wherever you stand: the right triangle with legs d and d tan θ fixes it.</>
          ) : halfBand === null ? (
            <>You are so close that a reading {fmt(errDeg, 1)}° too high points above the vertical: the height could be anything. Step back.</>
          ) : (
            <>
              A reading off by ±{fmt(errDeg, 1)}° puts the height anywhere from {fmt(band!.low, 1)} m to {fmt(band!.high, 1)} m.{' '}
              {best && (
                <>
                  The band is narrowest about {fmt(best.distance, 1)} m from the tower, as far as the top is above your eye (θ = 45°), where it is about ±{fmt(best.error, 2)} m.{' '}
                  {d < 0.6 * best.distance ? 'Close in, the sightline is steep and a small tilt sweeps a long way up the tower.' : d > 1.6 * best.distance ? 'Far off, the angle is shallow and the same tilt is multiplied by the long distance.' : 'You are near the best spot.'}
                </>
              )}
            </>
          )}
        </DemoCallout>
        <ErrorChart aboveEye={height - EYE_HEIGHT} error={error} distance={d} eye={EYE_HEIGHT} minDistance={MIN_D} maxDistance={MAX_D} />
        <Legend>
          <Key colour={INK.handle}>observer you drag</Key>
          <Key colour={INK.cosine}>run d along the ground</Key>
          <Key colour={INK.tangent}>rise d tan θ</Key>
          <Key colour={INK.angle}>angle of elevation</Key>
          <Key colour={INK.area}>heights the reading error allows</Key>
        </Legend>
        <DemoNote>
          The angle is measured off the drawing from the eye, 1.6 m above the ground, to the top; the height is then computed from it alone. Distances and heights are in metres, angles in degrees to two places.
        </DemoNote>
      </DemoControls>
    </>
  );
}
