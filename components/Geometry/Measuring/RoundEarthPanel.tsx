'use client';

import React, { useState } from 'react';
import { type Vec, rotate, toDegrees, vec } from '@/lib/geometry/core';
import {
  EARTH_RADIUS_KM,
  ERATOSTHENES,
  MERIDIAN_KM,
  STADION_OPTIONS,
  circumferenceFromShadow,
  percentError,
  shadowFigure,
  stadiaToKm,
} from '@/lib/geometry/survey';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { degrees, fmt, group } from './format';

/**
 * Eratosthenes' measurement on a cross-section of the Earth. Sunlight
 * arrives in parallel; at Syene the Sun is overhead, at Alexandria a stick
 * casts a shadow. The shadow angle and the angle at the Earth's centre are
 * alternate angles between parallel rays, so they are equal, and the
 * distance between the cities is that fraction of the circumference.
 */

type Id = 'A';
const MAX_THETA = 45 * (Math.PI / 180);
/** In "what if" mode the cities stay this far apart along the ground, km. */
const WHAT_IF_KM = 800;
const viewFor = (R: number): View => ({ xMin: -0.8 * R, xMax: 0.8 * R, yMin: -0.15 * R, yMax: 1.32 * R });

export function RoundEarthPanel() {
  const [whatIf, setWhatIf] = useState(false);
  const [radius, setRadius] = useState(3000);
  const [stadion, setStadion] = useState<number>(STADION_OPTIONS[0]);
  const R = whatIf ? radius : EARTH_RADIUS_KM;

  const thetaOf = (p: Vec) => {
    // Measured anticlockwise from the top; points below and to the left count as far round, not as negative.
    let a = Math.atan2(p.y, p.x);
    if (a < -Math.PI / 2) a += 2 * Math.PI;
    return clamp(a - Math.PI / 2, 0, MAX_THETA);
  };
  const constrain = (_id: Id, p: Vec): Vec => rotate(vec(0, EARTH_RADIUS_KM), thetaOf(p));

  const thetaFor = (P: Record<Id, Vec>) => (whatIf ? WHAT_IF_KM / R : thetaOf(P.A));

  const draw = (b: Board, P: Record<Id, Vec>) => {
    const theta = thetaFor(P);
    const stick = 0.11 * R;
    const f = shadowFigure(R, theta, stick);
    if (!f) return;
    const O = vec(0, 0);
    const v = b.visible;
    // The Earth.
    b.circle(O, R, { colour: 'rgba(148, 163, 184, 0.6)', width: 1.5, fill: 'rgba(56, 189, 248, 0.08)' });
    // Parallel sunlight, stopping at the ground, except the rays through Syene and past the stick.
    const step = 0.16 * R;
    for (let x = -Math.floor(v.xMax / step) * step; x <= v.xMax; x += step) {
      if (Math.abs(x) < 1e-6 * R) continue;
      const ground = Math.abs(x) < R ? Math.sqrt(R * R - x * x) : v.yMin - R;
      b.arrow(vec(x, v.yMax + 0.1 * R), vec(x, Math.max(ground, v.yMin - 0.1 * R)), 'rgba(251, 191, 36, 0.28)', 1.25);
    }
    b.text(vec(v.xMax, v.yMax), 'parallel sunlight', { colour: INK.tangent, align: 'right', dx: -8, dy: 16 });
    // Syene: the Sun overhead, the ray straight down the well and on to the centre.
    b.segment(vec(0, v.yMax + R), f.syene, { colour: INK.tangent, width: 2 });
    b.segment(f.syene, O, { colour: INK.tangent, width: 1.5, dash: [6, 5] });
    const w = 0.025 * R;
    b.polygon([vec(-w, R), vec(w, R), vec(w, 0.93 * R), vec(-w, 0.93 * R)], { colour: INK.construct, fill: 'rgba(251, 191, 36, 0.55)', width: 1 });
    b.text(f.syene, 'Syene (well lit to the bottom)', { colour: INK.text, dx: 10, dy: -10 });
    // Alexandria: the radius out through the stick, the ray past its tip, and the shadow.
    b.segment(O, f.alexandria, { colour: INK.construct, width: 1.5, dash: [6, 5] });
    b.segment(f.alexandria, f.tip, { colour: INK.measured, width: 3.5 });
    b.segment(vec(f.tip.x, v.yMax + R), f.tip, { colour: INK.tangent, width: 2 });
    if (f.shadowEnd && theta > 1e-6) {
      b.segment(f.tip, f.shadowEnd, { colour: INK.tangent, width: 1.25, dash: [3, 3] });
      b.segment(f.alexandria, f.shadowEnd, { colour: INK.tangent, width: 5 });
    }
    // The two equal angles: alternate angles between the parallel rays.
    if (theta > 1e-6) {
      const deg = degrees(f.centralAngle);
      b.angle(O, f.syene, f.alexandria, { colour: INK.angle, fill: true, radiusPx: 40, text: deg, right: false });
      b.angle(f.tip, f.alexandria, vec(f.tip.x, f.tip.y - 1), { colour: INK.angle, fill: true, radiusPx: 30, text: degrees(f.shadowAngle), right: false });
      // The arc between the cities.
      b.arc(O, R, Math.PI / 2, Math.PI / 2 + theta, { colour: INK.result, width: 4 });
    }
    b.point(O, INK.measured, 4);
    b.text(O, 'centre', { colour: INK.dim, dx: 8, dy: 14 });
    b.text(f.alexandria, 'Alexandria', { colour: INK.text, align: 'right', dx: -12, dy: 4 });
    if (whatIf) b.point(f.alexandria, INK.measured, 5);
    else b.handle(f.alexandria);
  };

  const { ref, points, bind } = useBoard<Id>({
    view: viewFor(R),
    initial: { A: rotate(vec(0, EARTH_RADIUS_KM), ERATOSTHENES.angle) },
    constrain,
    draggable: () => !whatIf,
    draw,
    deps: [whatIf, radius],
  });

  const theta = thetaFor(points);
  const f = shadowFigure(R, theta, 0.11 * R);
  const circumference = f ? circumferenceFromShadow(f.shadowAngle, f.arc) : null;
  const his = circumferenceFromShadow(ERATOSTHENES.angle, ERATOSTHENES.stadia) ?? 0;
  const hisKm = stadiaToKm(his, stadion);
  const laterKm = stadiaToKm(ERATOSTHENES.laterCircumference, stadion);
  const STADION_LABELS = STADION_OPTIONS.map((s) => ({ value: s as number, label: `${fmt(s, s % 1 ? 1 : 0)} m` }));

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label={
          whatIf
            ? `A model Earth of radius ${group(R)} kilometres, with the cities ${WHAT_IF_KM} kilometres apart: the shadow angle at Alexandria is ${degrees(f?.shadowAngle)}.`
            : `A cross-section of the Earth with parallel sunlight. The shadow angle at Alexandria, ${degrees(f?.shadowAngle)}, equals the angle at the centre. Drag Alexandria round the circle, or focus the picture and use the arrow keys.`
        }
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={whatIf} onPressedChange={setWhatIf}>
            What if the Earth were another size?
          </ToggleButton>
        </div>
        {whatIf && (
          <LabeledSlider label="Radius of the model Earth" value={radius} displayValue={`${group(radius)} km`} min={1200} max={12000} step={100} onValueChange={setRadius} />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={degrees(f?.shadowAngle)} label="shadow angle at the stick (measured)" tone="violet" />
          <DemoStat value={degrees(f?.centralAngle)} label="angle at the centre (measured)" tone="violet" />
          <DemoStat value={f ? `${group(f.arc)} km` : '—'} label="Syene to Alexandria along the ground" tone="emerald" />
          <DemoStat value={circumference === null ? '—' : `${group(circumference)} km`} label="distance × 360° ÷ shadow angle" tone="blue" />
          <DemoStat value={`${group(2 * Math.PI * R)} km`} label={whatIf ? 'model Earth’s circumference 2πR' : 'circumference 2πR (R = 6,371 km)'} tone="teal" />
        </div>
        <DemoCallout tone={circumference === null ? 'rose' : 'blue'}>
          {circumference === null || !f ? (
            <>Alexandria is at Syene: no shadow, and dividing by an angle of 0° gives nothing. Drag the cities apart.</>
          ) : whatIf ? (
            <>
              On an Earth of radius {group(R)} km, cities {WHAT_IF_KM} km apart see shadows that differ by {degrees(f.shadowAngle)}
              {R < EARTH_RADIUS_KM ? ', more than on the real Earth: a smaller Earth curves faster' : R > EARTH_RADIUS_KM ? ', less than on the real Earth: a bigger Earth curves more slowly' : ''}. The method still recovers the size: {WHAT_IF_KM} km × 360° ÷ {degrees(f.shadowAngle)} = {group(circumference)} km.
            </>
          ) : (
            <>
              The cities are {fmt(toDegrees(f.centralAngle) / 360 * 100, 2)}% of the way round the circle ({fmt(360 / toDegrees(f.shadowAngle), 1)} such arcs make a full turn), so the circumference is the distance between them times {fmt(360 / toDegrees(f.shadowAngle), 1)}. Eratosthenes’ 7.2° was a fiftieth of a circle.
            </>
          )}
        </DemoCallout>
        <div className="space-y-3 rounded-lg border p-3">
          <div className="text-sm font-medium">Eratosthenes’ numbers</div>
          <OptionGroup options={STADION_LABELS} value={stadion} onValueChange={setStadion} aria-label="Length of one stadion" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value="7.2° and 5,000 stadia" label="shadow angle, distance (as reported)" tone="violet" />
            <DemoStat value={`${group(his)} stadia`} label="5,000 × 360° ÷ 7.2°" tone="blue" />
            <DemoStat value={`${group(hisKm)} km`} label={`at ${fmt(stadion, stadion % 1 ? 1 : 0)} m per stadion`} tone="emerald" />
            <DemoStat value={`${percentError(hisKm, MERIDIAN_KM) >= 0 ? '+' : '−'}${fmt(Math.abs(percentError(hisKm, MERIDIAN_KM)), 1)}%`} label={`against ${group(MERIDIAN_KM)} km round the poles`} tone="teal" />
          </div>
          <p className="text-xs text-muted-foreground">
            Nobody knows for certain which stadion he meant. With his later figure of 252,000 stadia the answer is {group(laterKm)} km ({percentError(laterKm, MERIDIAN_KM) >= 0 ? '+' : '−'}
            {fmt(Math.abs(percentError(laterKm, MERIDIAN_KM)), 1)}%).
          </p>
        </div>
        <Legend>
          <Key colour={INK.handle}>Alexandria (drag it)</Key>
          <Key colour={INK.tangent}>sunlight, and the shadow</Key>
          <Key colour={INK.angle}>the two equal angles</Key>
          <Key colour={INK.result}>the arc between the cities</Key>
        </Legend>
        <DemoNote>
          The shadow angle is measured at the tip of the stick and the angle at the centre separately, both from the drawing; they agree because a line crossing two parallel lines makes equal alternate angles. The stick and the well are drawn far larger than life. Distances in kilometres, angles in degrees.
        </DemoNote>
      </DemoControls>
    </>
  );
}
