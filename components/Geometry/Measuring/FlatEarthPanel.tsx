'use client';

import React, { useState } from 'react';
import { vec } from '@/lib/geometry/core';
import { flatEarthShadow, flatEarthSunHeight, roundEarthShadow } from '@/lib/geometry/survey';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeBoard } from '../shared/board';
import { INK, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { degrees, fmt, group } from './format';

/**
 * The same two shadows explained differently: a flat Earth with a nearby
 * Sun straight above Syene. A Sun h = 800 km ÷ tan 7.2° up casts exactly the
 * measured shadow at Alexandria. Two shadows cannot tell the pictures apart;
 * a third city, far away, can.
 */

const DISTANCE = 800;
const DEG = Math.PI / 180;

export function FlatEarthPanel() {
  const [shadowDeg, setShadowDeg] = useState(7.2);
  const [third, setThird] = useState(3000);
  const shadow = shadowDeg * DEG;
  const h = flatEarthSunHeight(shadow, DISTANCE);
  // The round Earth that gives the same shadow at 800 km: R = 800 km ÷ angle.
  const R = DISTANCE / shadow;
  const flatThird = h === null ? null : flatEarthShadow(h, third);
  const roundThird = roundEarthShadow(R, third);

  const ref = useCanvas(
    (ctx, width, height) => {
      if (h === null) return;
      const xMax = Math.max(1200, third + 600);
      const b = makeBoard(ctx, width, height, { xMin: -1500, xMax, yMin: -0.1 * h, yMax: 1.12 * h });
      const v = b.visible;
      const stick = 34 / b.scale;
      const sun = vec(0, h);
      b.polygon([vec(v.xMin - 10, 0), vec(v.xMax + 10, 0), vec(v.xMax + 10, v.yMin - 10), vec(v.xMin - 10, v.yMin - 10)], { colour: 'none', fill: 'rgba(52, 211, 153, 0.07)' });
      b.segment(vec(v.xMin - 10, 0), vec(v.xMax + 10, 0), { colour: INK.construct, width: 1.5 });
      // The height of the Sun.
      b.segment(vec(0, 0), sun, { colour: INK.tangent, width: 1.5, dash: [6, 5] });
      b.text(vec(0, h / 2), `h = ${group(h)} km`, { colour: INK.tangent, dx: 8 });
      const city = (x: number, name: string, colour: string) => {
        const base = vec(x, 0);
        const tip = vec(x, stick);
        b.segment(sun, tip, { colour: 'rgba(251, 191, 36, 0.6)', width: 1.5 });
        // The ray carries on past the tip to the ground: the shadow.
        const end = h > stick && x !== 0 ? vec(x + (x * stick) / (h - stick), 0) : base;
        b.segment(tip, end, { colour: INK.tangent, width: 1, dash: [3, 3] });
        b.segment(base, end, { colour: INK.tangent, width: 4 });
        b.segment(base, tip, { colour, width: 3 });
        if (x !== 0) b.angle(tip, base, end, { colour: INK.angle, fill: true, radiusPx: 22, right: false });
        b.text(base, name, { colour: INK.text, align: 'center', dy: 18 });
      };
      city(-DISTANCE, 'Alexandria', INK.measured);
      city(0, 'Syene', INK.measured);
      if (third > 0) {
        city(third, 'a third city', INK.other);
        // What a round Earth predicts there: the light would arrive at the round-Earth shadow angle.
        if (roundThird !== null && roundThird < Math.PI / 2) {
          const tip = vec(third, stick);
          const len = 0.35 * h;
          b.segment(tip, vec(third - len * Math.sin(roundThird), stick + len * Math.cos(roundThird)), { colour: INK.exact, width: 2, dash: [6, 4] });
        }
      }
      // The Sun.
      b.circle(sun, 18 / b.scale, { colour: INK.tangent, width: 2, fill: 'rgba(251, 191, 36, 0.8)' });
      b.text(sun, 'a nearby Sun', { colour: INK.tangent, dx: 24, dy: 4 });
      b.text(vec(-DISTANCE / 2, 0), '800 km', { colour: INK.dim, align: 'center', dy: 34 });
    },
    [h, third, roundThird],
  );

  const differ = flatThird !== null && roundThird !== null ? roundThird - flatThird : null;

  return (
    <>
      <canvas
        ref={ref}
        className="h-[380px] w-full"
        aria-label={`A flat Earth with a Sun ${group(h)} kilometres above Syene, which casts a ${fmt(shadowDeg, 1)} degree shadow at Alexandria, 800 kilometres away, and a third city ${group(third)} kilometres from Syene.`}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Shadow angle at Alexandria, 800 km away" value={shadowDeg} displayValue={`${fmt(shadowDeg, 1)}°`} min={3} max={20} step={0.1} tone="violet" onValueChange={setShadowDeg} />
          <LabeledSlider label="A third city, distance from Syene" value={third} displayValue={`${group(third)} km`} min={0} max={6000} step={100} tone="cyan" onValueChange={setThird} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={h === null ? '—' : `${group(h)} km`} label="Sun’s height = 800 km ÷ tan(shadow)" tone="amber" />
          <DemoStat value={`${group(R)} km`} label="or: round Earth of radius 800 km ÷ angle" tone="teal" />
          <DemoStat value={degrees(flatThird, 1)} label="third city’s shadow, flat Earth" tone="amber" />
          <DemoStat value={roundThird !== null && roundThird < Math.PI / 2 ? degrees(roundThird, 1) : '—'} label="third city’s shadow, round Earth" tone="teal" />
          <DemoStat value={differ === null || roundThird! >= Math.PI / 2 ? '—' : degrees(differ, 1)} label="difference" tone="blue" />
        </div>
        <DemoCallout tone="blue">
          {third === 0 ? (
            <>The third city is at Syene, where both pictures put the Sun straight overhead. Move it away.</>
          ) : roundThird !== null && roundThird >= Math.PI / 2 ? (
            <>So far round a round Earth of radius {group(R)} km the Sun would be at or below the horizon at noon, which a flat Earth never allows.</>
          ) : (
            <>
              Both pictures give exactly {fmt(shadowDeg, 1)}° at Alexandria: two shadows cannot tell them apart. The measurement assumes the Sun is far away and its rays parallel. A third city {group(third)} km away separates them: a flat Earth predicts {degrees(flatThird, 1)}, a round one {degrees(roundThird, 1)}
              {differ !== null && Math.abs(differ) < 0.5 * DEG ? ', too close to tell apart with a stick' : ''}.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.tangent}>sunlight from a nearby Sun, and shadows</Key>
          <Key colour={INK.angle}>shadow angles</Key>
          <Key colour={INK.other}>the third city</Key>
          <Key colour={INK.exact} dashed>
            the round-Earth prediction there
          </Key>
        </Legend>
        <DemoNote>
          The sticks are drawn far larger than life; the Sun’s height and the shadow angles are computed from the slider values. The round-Earth radius is the one that gives the same shadow at 800 km. Distances in kilometres.
        </DemoNote>
      </DemoControls>
    </>
  );
}
