'use client';

import React, { useMemo, useState } from 'react';
import { type Vec, dist, vec } from '@/lib/geometry/core';
import { LIGHT_KM_PER_MICROSECOND, gaussian, seededRandom, trilaterate } from '@/lib/geometry/survey';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '../shared/board';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { fmt, group } from './format';

/**
 * Trilateration: distances to beacons drawn as circles, which meet at the
 * receiver. Noise makes them miss, and least squares finds the best
 * compromise. A clock that is off makes every range wrong by the same
 * amount; a fourth beacon lets the clock error be solved for too, which is
 * how satellite navigation works.
 */

type Id = 'R' | 'B1' | 'B2' | 'B3' | 'B4';
const BEACONS: Id[] = ['B1', 'B2', 'B3', 'B4'];
const VIEW: View = { xMin: -15, xMax: 15, yMin: -11, yMax: 11 };
const SAFE: View = { xMin: -13.2, xMax: 13.2, yMin: -9.7, yMax: 9.7 };
const COLOURS = [SERIES[0], SERIES[3], SERIES[6], SERIES[7]];
const START: Record<Id, Vec> = { R: vec(1.5, 0.5), B1: vec(-9, -7), B2: vec(10, -6), B3: vec(-3, 8), B4: vec(9, 7) };

export function TrilaterationPanel() {
  const [noiseM, setNoiseM] = useState(0);
  const [clockUs, setClockUs] = useState(0);
  const [four, setFour] = useState(false);
  const [seed, setSeed] = useState(1);

  const noise = useMemo(() => {
    const rand = seededRandom(seed * 7919);
    return BEACONS.map(() => gaussian(rand));
  }, [seed]);

  const constrain = (_id: Id, p: Vec): Vec => vec(clamp(p.x, SAFE.xMin, SAFE.xMax), clamp(p.y, SAFE.yMin, SAFE.yMax));

  const solve = (P: Record<Id, Vec>) => {
    const used = BEACONS.slice(0, four ? 4 : 3);
    const bias = clockUs * LIGHT_KM_PER_MICROSECOND;
    const ranges = used.map((id, i) => dist(P[id], P.R) + bias + (noiseM / 1000) * noise[i]);
    const fix = trilaterate(
      used.map((id) => P[id]),
      ranges,
      { solveBias: four },
    );
    return { used, ranges, bias, fix };
  };

  const draw = (b: Board, P: Record<Id, Vec>) => {
    b.grid(2);
    const { used, ranges, fix } = solve(P);
    used.forEach((id, i) => {
      if (ranges[i] > 0) b.circle(P[id], ranges[i], { colour: COLOURS[i], width: 1.75 });
      if (fix.kind === 'fix' && four && Math.abs(fix.bias) > 1e-9 && ranges[i] - fix.bias > 0)
        b.circle(P[id], ranges[i] - fix.bias, { colour: INK.exact, width: 1.25, dash: [5, 4] });
    });
    if (fix.kind === 'fix') {
      const F = fix.position;
      if (dist(F, P.R) > 1e-6) b.segment(P.R, F, { colour: INK.sine, width: 2 });
      const s = 7 / b.scale;
      b.segment(vec(F.x - s, F.y - s), vec(F.x + s, F.y + s), { colour: INK.result, width: 3 });
      b.segment(vec(F.x - s, F.y + s), vec(F.x + s, F.y - s), { colour: INK.result, width: 3 });
      b.text(F, 'fix', { colour: INK.result, dx: 10, dy: 16 });
    }
    used.forEach((id, i) => {
      b.handle(P[id], `beacon ${i + 1}`, COLOURS[i]);
    });
    b.handle(P.R, 'receiver');
  };

  const { ref, points, bind } = useBoard<Id>({
    view: VIEW,
    initial: START,
    constrain,
    draggable: (id) => id !== 'B4' || four,
    draw,
    deps: [noiseM, clockUs, four, noise],
  });

  const { bias, fix } = solve(points);
  const errM = fix.kind === 'fix' ? dist(fix.position, points.R) * 1000 : null;
  const exact = noiseM === 0 && (clockUs === 0 || four);

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label={`A receiver and ${four ? 'four' : 'three'} beacons, with a circle round each beacon at the measured distance. Drag the receiver or a beacon, or focus the picture and use the arrow keys, with Space to pick the next point.`}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Range noise (standard deviation)" value={noiseM} displayValue={`${group(noiseM)} m`} min={0} max={800} step={10} tone="rose" onValueChange={setNoiseM} />
          <LabeledSlider label="Receiver clock error" value={clockUs} displayValue={`${fmt(clockUs, 1)} µs = ${group(bias * 1000)} m`} min={-3} max={3} step={0.1} tone="amber" onValueChange={setClockUs} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={four} onPressedChange={setFour} tone="emerald">
            Fourth beacon: solve for the clock too
          </ToggleButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={noiseM === 0}>
            New noise
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={errM === null ? '—' : `${group(errM)} m`} label="fix is off by" tone={errM !== null && errM > 50 ? 'rose' : 'emerald'} />
          <DemoStat value={fix.kind === 'fix' ? `${group(fix.rms * 1000)} m` : '—'} label="rms misfit of the ranges" tone="blue" />
          <DemoStat value={fix.kind === 'fix' && four ? `${fmt(fix.bias / LIGHT_KM_PER_MICROSECOND, 2)} µs` : 'not solved for'} label="clock error found" tone="amber" />
          <DemoStat value={four ? '4 ranges, 3 unknowns' : '3 ranges, 2 unknowns'} label="x, y and (with four) the clock" tone="violet" />
        </div>
        <DemoCallout tone={fix.kind === 'degenerate' ? 'rose' : exact ? 'emerald' : 'blue'}>
          {fix.kind === 'degenerate' ? (
            <>{fix.message}</>
          ) : exact ? (
            <>
              The circles meet at one point, and it is the receiver{four && clockUs !== 0 ? <> once every range is shortened by the {group(Math.abs(bias) * 1000)} m the clock added (dashed teal circles)</> : null}. Each circle is every place at that distance from its beacon; two circles cross in two points, and a third picks one.
            </>
          ) : !four && clockUs !== 0 ? (
            <>
              A clock error of {fmt(clockUs, 1)} µs makes every range {group(Math.abs(bias) * 1000)} m too {clockUs > 0 ? 'long' : 'short'}. The circles no longer meet, and the best compromise is {group(errM)} m from the receiver. Switch on the fourth beacon to solve for the clock as well.
            </>
          ) : (
            <>
              Noisy ranges: the circles miss one another, and least squares picks the point that makes the sum of the squared misfits smallest. It is {group(errM)} m from the receiver, with an rms misfit of {group(fix.rms * 1000)} m{four ? '; the fit has one spare range, so noise is partly averaged out' : ''}.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>receiver (drag it, or the beacons)</Key>
          <Key colour={COLOURS[0]}>measured range circles</Key>
          <Key colour={INK.result}>least-squares fix</Key>
          <Key colour={INK.sine}>error of the fix</Key>
          {four && (
            <Key colour={INK.exact} dashed>
              ranges corrected for the clock
            </Key>
          )}
        </Legend>
        <DemoNote>
          Each range is the true distance plus the clock error times the speed of light (300 m per microsecond) plus random noise; the fix uses only the beacons’ positions and the ranges. The map is in kilometres; errors are in metres. Real satellite navigation works the same way in three dimensions, with spheres and at least four satellites.
        </DemoNote>
      </DemoControls>
    </>
  );
}
