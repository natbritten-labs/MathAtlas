'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { flyby, flybyAt, flybyExitSpeed, flybyPeriapsis, planetByName, planetRecoil, planetSpeed, type Flyby } from '@/lib/mechanics/orbits';
import { type Vec2, add2, length2, sub2, vec2 } from '@/lib/mechanics/vec';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { BODY_INK, DEG, Key, Legend, SimButtons, type View, clamp, line, namedArrow, ring, strokePath, toX, toY, useRedraw } from './shared';

/**
 * A gravity assist, seen from the planet and from the Sun at the same time.
 * One simulation (`flyby`: restricted three-body, adaptive Dormand–Prince) is
 * drawn in both frames. The Sun's pull during the encounter can be switched
 * in; without it the planet's frame is exactly a two-body problem.
 */

type World = 'Jupiter' | 'Saturn' | 'Earth';

/** Miss-distance range (planet radii), and sensible defaults for the approach. */
const WORLDS: Record<World, { miss: number; speed: number; angle: number; defaultMiss: number }> = {
  Jupiter: { miss: 120, speed: 13, angle: 35, defaultMiss: 30 },
  Saturn: { miss: 80, speed: 9.6, angle: 35, defaultMiss: 25 },
  Earth: { miss: 14, speed: 30, angle: 12, defaultMiss: 4 },
};
const OPTIONS: { value: World; label: string }[] = [
  { value: 'Jupiter', label: 'Past Jupiter' },
  { value: 'Saturn', label: 'Past Saturn' },
  { value: 'Earth', label: 'Past the Earth' },
];
const CRAFT_MASS = 1000; // kg
const SECONDS = 9; // the whole encounter on screen

/** The view that fits a set of points, with a margin. */
function fitView(points: Vec2[], width: number, height: number, margin: number): View {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const p of points) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y);
    y1 = Math.max(y1, p.y);
  }
  const scale = Math.min((width - 2 * margin) / Math.max(1, x1 - x0), (height - 2 * margin) / Math.max(1, y1 - y0));
  return { cx: width / 2 - ((x0 + x1) / 2) * scale, cy: height / 2 + ((y0 + y1) / 2) * scale, scale };
}

export function AssistPanel() {
  const [world, setWorld] = useState<World>('Jupiter');
  const [miss, setMiss] = useState(WORLDS.Jupiter.defaultMiss); // planet radii; positive passes behind
  const [speed, setSpeed] = useState(WORLDS.Jupiter.speed);
  const [angleDeg, setAngleDeg] = useState(WORLDS.Jupiter.angle);
  const [sun, setSun] = useState(false);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [tick, redraw] = useRedraw();
  const clock = useRef(0);

  const planet = planetByName(world);
  const V = planetSpeed(planet);
  const approach = useMemo(() => vec2(speed * Math.sin(angleDeg * DEG), speed * Math.cos(angleDeg * DEG)), [speed, angleDeg]);
  const b = -miss * planet.radius;
  const flight: Flyby = useMemo(
    () => flyby({ planet: planetByName(world), approach, b: -miss * planetByName(world).radius, start: WORLDS[world].miss * 2 * planetByName(world).radius, sun }),
    [world, approach, miss, sun],
  );
  const total = flight.samples[flight.samples.length - 1].t;
  const closestT = flight.samples[flight.nearestIndex].t;
  // Run to the surface only, if it hits.
  const impactIndex = flight.hits ? flight.samples.findIndex((s) => length2(s.q) < planet.radius) : -1;
  const end = impactIndex > 0 ? flight.samples[impactIndex].t : total;
  const time = Math.min(clock.current * total, end);
  const now = flybyAt(flight, time);
  const sunV = add2(now.v, now.planetV);

  const advance = (dt: number) => {
    clock.current += (dt * rate) / SECONDS;
    if (clock.current > 1.18) clock.current = 0; // pause at the end, then again
    redraw();
  };
  useAnimationLoop(advance, running);
  const restart = () => {
    clock.current = 0;
    redraw();
  };

  const relativeV = sub2(approach, vec2(0, V));
  const predicted = flybyExitSpeed(planet, approach, b);
  const gain = flight.sunAfter - flight.sunBefore;
  const recoil = planetRecoil(planet, CRAFT_MASS, flight.kick);
  const behind = flight.samples[flight.nearestIndex].q.y < 0;

  const until = (points: Vec2[], at: (s: (typeof flight.samples)[number]) => Vec2) => {
    const out: Vec2[] = [];
    for (const s of flight.samples) {
      if (s.t > time) break;
      out.push(at(s));
    }
    return [...out, ...points];
  };

  const planetFrameRef = useCanvas(
    (ctx, width, height) => {
      const reach = WORLDS[world].miss * 1.1 * planet.radius;
      const view: View = { cx: width / 2, cy: height / 2, scale: Math.min(width, height) / 2 / reach };
      strokePath(ctx, view, flight.samples.map((s) => s.q), INK.bodySoft, 1.5);
      strokePath(ctx, view, until([now.q], (s) => s.q), INK.body, 2.25);
      disc(ctx, view.cx, view.cy, Math.max(3, planet.radius * view.scale), BODY_INK[world]);
      namedArrow(ctx, 22, height - 24, 0, -42, INK.muted, '', 1.5);
      label(ctx, `${world}’s motion round the Sun`, 34, height - 44, INK.dim);
      const px = toX(view, now.q);
      const py = toY(view, now.q);
      const k = 46 / length2(relativeV);
      if (px > -20 && px < width + 20) {
        namedArrow(ctx, px, py, now.v.x * k, -now.v.y * k, INK.velocity, `${fixed(length2(now.v), 1)}`, 2.5, 120);
        disc(ctx, px, py, 5, INK.body);
      }
      label(ctx, `seen from ${world === 'Earth' ? 'the Earth' : world}`, 10, 14, INK.text);
    },
    [tick, flight, world],
  );

  const sunFrameRef = useCanvas(
    (ctx, width, height) => {
      const at = (s: (typeof flight.samples)[number]) => add2(s.q, s.planet);
      const path = flight.samples.map(at);
      const planets = flight.samples.map((s) => s.planet);
      const view = fitView([...path, ...planets], width, height, 34);
      strokePath(ctx, view, planets, BODY_INK[world] + '66', 1.25, [4, 4]);
      strokePath(ctx, view, path, INK.bodySoft, 1.5);
      strokePath(ctx, view, until([add2(now.q, now.planet)], at), INK.body, 2.25);
      const X = toX(view, now.planet);
      const Y = toY(view, now.planet);
      disc(ctx, X, Y, 6, BODY_INK[world]);
      const k = 40 / V;
      namedArrow(ctx, X, Y, now.planetV.x * k, -now.planetV.y * k, BODY_INK[world], '', 2);
      const p = add2(now.q, now.planet);
      namedArrow(ctx, toX(view, p), toY(view, p), sunV.x * k, -sunV.y * k, INK.velocity, `${fixed(length2(sunV), 1)}`, 2.5, 120);
      disc(ctx, toX(view, p), toY(view, p), 5, INK.body);
      ring(ctx, toX(view, path[flight.nearestIndex]), toY(view, path[flight.nearestIndex]), 8, INK.muted, 1, [2, 3]);
      label(ctx, 'seen from the Sun (to the left)', 10, 14, INK.text);
    },
    [tick, flight, world],
  );

  const speedRef = useCanvas(
    (ctx, width, height) => {
      const days = (t: number) => (t - closestT) / 86400;
      const pts = flight.samples.map((s) => ({ t: days(s.t), rel: length2(s.v), sun: length2(add2(s.v, s.planetV)) }));
      const cut = impactIndex > 0 ? pts.slice(0, impactIndex + 1) : pts;
      const top = clamp(Math.max(flight.sunBefore, flight.sunAfter, flight.relativeBefore) * 1.9, 5, 400);
      const plot = makePlot(width, height, [pts[0].t, pts[pts.length - 1].t], [0, top], { left: 46, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(pts[0].t, pts[pts.length - 1].t, 5), niceTicks(0, top, 4), {
        xLabel: 'days from the closest approach',
        yLabel: 'speed (km/s)',
        fmtX: (v) => fixed(v, Math.abs(pts[0].t) < 3 ? 1 : 0),
        fmtY: (v) => fixed(v, 0),
      });
      line(ctx, plot.left, plot.y(flight.relativeBefore), plot.left + plot.width, plot.y(flight.relativeBefore), INK.other, 1, [3, 5]);
      line(ctx, plot.left, plot.y(flight.sunBefore), plot.x(0), plot.y(flight.sunBefore), INK.exact, 1, [3, 5]);
      line(ctx, plot.x(0), plot.y(flight.sunAfter), plot.left + plot.width, plot.y(flight.sunAfter), INK.exact, 1, [3, 5]);
      drawCurve(ctx, plot, cut.map((p): [number, number] => [p.t, p.rel]), INK.other, 2);
      drawCurve(ctx, plot, cut.map((p): [number, number] => [p.t, p.sun]), INK.velocity, 2);
      line(ctx, plot.x(days(time)), plot.top, plot.x(days(time)), plot.top + plot.height, INK.muted, 1);
    },
    [tick, flight],
  );

  const missRef = useCanvas(
    (ctx, width, height) => {
      const range = WORLDS[world].miss;
      const curve: [number, number][] = [];
      let hitTo = 0;
      let top = 0;
      for (let i = -200; i <= 200; i++) {
        const s = (range * i) / 200;
        const bb = -s * planet.radius;
        if (Math.abs(i) < 1 || flybyPeriapsis(planet.gm, bb, length2(relativeV)) < planet.radius) {
          curve.push([s, NaN]);
          hitTo = Math.max(hitTo, Math.abs(s));
          continue;
        }
        const out = flybyExitSpeed(planet, approach, bb);
        top = Math.max(top, out);
        curve.push([s, out]);
      }
      top = Math.max(top, speed) * 1.15;
      const plot = makePlot(width, height, [-range, range], [0, top], { left: 46, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(-range, range, 5), niceTicks(0, top, 4), {
        xLabel: 'miss distance on either side (planet radii)',
        yLabel: 'speed after (km/s)',
        fmtX: (v) => fixed(Math.abs(v), 0),
        fmtY: (v) => fixed(v, 0),
      });
      ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
      ctx.fillRect(plot.x(-hitTo), plot.top, plot.x(hitTo) - plot.x(-hitTo), plot.height);
      line(ctx, plot.left, plot.y(speed), plot.left + plot.width, plot.y(speed), INK.muted, 1, [3, 4]);
      label(ctx, 'speed before', plot.left + 5, plot.y(speed) - 9, INK.dim);
      drawCurve(ctx, plot, curve, INK.exact, 2, [6, 4]);
      if (!flight.hits) disc(ctx, plot.x(miss), plot.y(flight.sunAfter), 5.5, INK.body);
    },
    [flight, world, approach, miss, speed],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <div className="grid sm:grid-cols-2">
          <canvas
            ref={planetFrameRef}
            className="h-[290px] w-full"
            role="img"
            aria-label={`The flyby seen from ${world}: the craft comes in, swings round, and leaves at the speed it arrived with, in a new direction`}
          />
          <canvas
            ref={sunFrameRef}
            className="h-[290px] w-full"
            role="img"
            aria-label={`The same flyby seen from the Sun, with ${world} moving: the craft's speed changes from ${fixed(flight.sunBefore, 1)} to ${fixed(flight.sunAfter, 1)} kilometres per second`}
          />
        </div>
        <div className="grid sm:grid-cols-2">
          <canvas ref={speedRef} className="h-[210px] w-full" role="img" aria-label="Speed of the craft against time in both frames" />
          <canvas ref={missRef} className="h-[210px] w-full" role="img" aria-label="Speed after the flyby, in the Sun’s frame, against miss distance on either side" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={OPTIONS}
            value={world}
            onValueChange={(value) => {
              setWorld(value);
              setMiss(WORLDS[value].defaultMiss);
              setSpeed(WORLDS[value].speed);
              setAngleDeg(WORLDS[value].angle);
              restart();
            }}
            aria-label="Planet to fly past"
          />
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1 / 10)} rate={rate} onRate={setRate}>
            <ActionButton
              primary
              onClick={() => {
                restart();
                setRunning(true);
              }}
            >
              Fly past
            </ActionButton>
            <ActionButton
              onClick={() => {
                setMiss(-miss);
                restart();
              }}
            >
              Pass on the other side
            </ActionButton>
          </SimButtons>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Miss distance"
            value={miss}
            displayValue={`${fixed(Math.abs(miss), 1)} radii ${behind ? 'behind' : 'in front'}`}
            min={-WORLDS[world].miss}
            max={WORLDS[world].miss}
            step={WORLDS[world].miss / 240}
            onValueChange={(value) => setMiss(Math.abs(value) < 0.05 ? 0.05 : value)}
          />
          <LabeledSlider
            label="Speed on approach, Sun’s frame"
            value={speed}
            displayValue={`${fixed(speed, 1)} km/s`}
            min={Math.round(V * 0.5)}
            max={Math.round(V * 1.4)}
            step={0.1}
            onValueChange={setSpeed}
          />
          <LabeledSlider
            label={`Angle from ${world}’s motion`}
            value={angleDeg}
            displayValue={`${angleDeg}°`}
            min={5}
            max={75}
            step={1}
            onValueChange={setAngleDeg}
          />
        </div>
        <ToggleButton pressed={sun} onPressedChange={setSun}>
          Include the Sun’s pull
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(flight.relativeBefore, 4)} km/s`} label={`${world}’s frame: speed before, far away`} tone="teal" />
          <DemoStat value={flight.hits ? '—' : `${fixed(flight.relativeAfter, 4)} km/s`} label={`${world}’s frame: speed after`} tone="emerald" />
          <DemoStat value={`${fixed(flight.sunBefore, 4)} km/s`} label="Sun’s frame: speed before" tone="blue" />
          <DemoStat value={flight.hits ? '—' : `${fixed(flight.sunAfter, 4)} km/s`} label={`Sun’s frame: speed after (formula ${fixed(predicted, 4)})`} tone="orange" />
          <DemoStat value={flight.hits ? '—' : `${gain >= 0 ? '+' : ''}${fixed(gain, 3)} km/s`} label={`change; it can never exceed 2 × ${fixed(V, 2)} km/s`} tone="emerald" />
          <DemoStat value={`${fixed(flight.nearest / planet.radius, 2)} radii`} label="closest to the planet’s centre" tone="orange" />
          <DemoStat
            value={flight.hits ? '—' : `${sig(CRAFT_MASS * length2(flight.kick) * 1000, 3)} kg·m/s`}
            label={`change in a ${CRAFT_MASS} kg craft’s momentum; ${world}’s is equal and opposite`}
            tone="fuchsia"
          />
          <DemoStat value={flight.hits ? '—' : `${sig(recoil * 1000, 2)} m/s`} label={`change in ${world}’s own velocity`} tone="fuchsia" />
        </div>
        <DemoCallout tone={flight.hits ? 'rose' : undefined}>
          {flight.hits ? (
            <>That aims inside the planet. Move the miss distance further out.</>
          ) : (
            <>
              Seen from {world === 'Earth' ? 'the Earth' : world}, the craft leaves as fast as it came and has only been turned. But {world === 'Earth' ? 'the Earth' : world} itself is moving at {fixed(V, 1)} km/s, so
              seen from the Sun the turn {gain >= 0 ? 'adds' : 'takes away'} {fixed(Math.abs(gain), 2)} km/s. Here the craft passes{' '}
              {behind ? 'behind the planet, which drags it forward' : 'in front of the planet, which pulls it back'}
              {behind === gain >= 0 ? '' : ', though it is turned so far that the rule of thumb fails'}. It is a collision without contact: think of a
              tennis ball bouncing off the front of a moving train.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>craft</Key>
          <Key colour={INK.velocity}>velocity; speed in the Sun’s frame (km/s)</Key>
          <Key colour={INK.other}>speed in the planet’s frame</Key>
          <Key colour={INK.exact} dashed>
            formula: the two-body turning angle
          </Key>
        </Legend>
        <DemoNote>
          Everything in one plane. With the Sun’s pull off, the planet moves in a straight line during the days of the encounter and the planet’s frame is an exact two-body
          problem. With it on, this is the restricted three-body problem: the planet follows its circle, the craft is too light to affect it, and the two speeds in the planet’s frame
          differ slightly. The planet frame and the Sun frame are drawn to different scales. Voyager 2, launched in 1977, used Jupiter, Saturn and Uranus in turn to reach
          Neptune in 1989, twelve years later.
        </DemoNote>
      </DemoControls>
    </>
  );
}
