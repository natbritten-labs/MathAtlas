'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  ARCSECOND,
  MERCURY,
  arcsecondsPerCentury,
  exactAdvance,
  innermost,
  orbitInSchwarzschild,
  perihelionAdvance,
  plungingPath,
  turningPath,
  weakAdvance,
} from '@/lib/mechanics/limits';
import { INK, disc, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, line, plotCurve, polyline, useRedraw } from '../Action/shared';
import { LINK, NEWTON, horizontalAt, power, verticalAt } from './shared';

/** The ellipse that turns: from Mercury to the edge of a black hole. */

const TURNS = 9;
const PER_TURN = 240;
const LOG_MIN = Math.log10(2.5);
const LOG_MAX = 7.4;

const PRESETS = [
  { id: 'mercury', label: 'Mercury', p: orbitInSchwarzschild(MERCURY), e: MERCURY.e },
  // Closest approach about 1400 Schwarzschild radii, eccentricity 0.88: p = r(1 + e).
  { id: 's2', label: 'The star S2', p: 1400 * 1.88, e: 0.88 },
  { id: 'near', label: '30 radii', p: 30, e: 0.5 },
  { id: 'close', label: '6 radii', p: 6, e: 0.5 },
  { id: 'edge', label: 'The edge', p: 3.52, e: 0.5 },
  { id: 'in', label: 'Too close', p: 3, e: 0.5 },
];

function angleText(radians: number): string {
  const degrees = (radians * 180) / Math.PI;
  if (degrees >= 1) return `${fixed(degrees, 1)}°`;
  if (degrees >= 1 / 60) return `${fixed(degrees * 60, 1)}′`;
  return `${sig(radians / ARCSECOND, 3)}″`;
}

export function PerihelionPanel() {
  const [logP, setLogP] = useState(Math.log10(6));
  const [e, setE] = useState(0.5);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const place = useRef(0);

  const p = 10 ** logP;
  const bound = p > innermost(e);
  const exact = exactAdvance(p, e);
  const weak = weakAdvance(p);
  const path = useMemo(() => (bound ? turningPath(p, e, TURNS, PER_TURN) : plungingPath(p, e)), [p, e, bound]);
  const points = path.length / 2;
  const chosen = PRESETS.find((q) => Math.abs(Math.log10(q.p) - logP) < 0.002 && Math.abs(q.e - e) < 0.002);
  const isMercury = chosen?.id === 'mercury';
  const perCentury = arcsecondsPerCentury(perihelionAdvance(MERCURY.gm, MERCURY.a, MERCURY.e), MERCURY.period);

  const reset = () => {
    place.current = 0;
    redraw();
  };

  const step = (dt: number) => {
    if (place.current >= points - 1) {
      if (bound) setRunning(false);
      place.current = points - 1;
      redraw();
      return;
    }
    // Equal areas in equal times: the angle advances as 1/r².
    let budget = dt * 170;
    while (budget > 1e-9 && place.current < points - 1) {
      const i = Math.floor(place.current);
      const r2 = path[2 * i] ** 2 + path[2 * i + 1] ** 2;
      const cost = Math.max(0.05, r2 * (bound ? 1 : 0.5));
      const take = Math.min(1, budget / cost);
      place.current += take;
      budget -= take * cost;
    }
    redraw();
  };
  useAnimationLoop(step, running);

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const scale = (Math.min(width, height) / 2 - 16) * (1 - e);
      const cx = width / 2;
      const cy = height / 2;
      const at = (i: number): [number, number] => [cx + path[2 * i] * scale, cy - path[2 * i + 1] * scale];
      // The Schwarzschild radius, 1/p in these units.
      const hole = scale / p;
      if (hole > 2) {
        ctx.save();
        ctx.fillStyle = '#000';
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, hole, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        disc(ctx, cx, cy, isMercury ? 6 : 3, isMercury ? '#fde047' : INK.text);
      }
      const ellipse: [number, number][] = [];
      for (let i = 0; i <= 180; i++) {
        const f = (i / 180) * 2 * Math.PI;
        const r = scale / (1 + e * Math.cos(f));
        ellipse.push([cx + r * Math.cos(f), cy - r * Math.sin(f)]);
      }
      polyline(ctx, ellipse, NEWTON, 2, [6, 5]);
      const upTo = Math.floor(place.current);
      const trail: [number, number][] = [];
      for (let i = 0; i <= upTo; i++) trail.push(at(i));
      polyline(ctx, trail, INK.body, 1.75);
      if (bound) {
        for (let turn = 0; turn < TURNS; turn++) {
          const i = turn * PER_TURN + PER_TURN / 2;
          if (i > upTo) break;
          const [x, y] = at(i);
          disc(ctx, x, y, 3.5, INK.exact);
          line(ctx, cx, cy, x, y, 'rgba(45, 212, 191, 0.45)', 1);
        }
      }
      const [x, y] = at(Math.min(points - 1, upTo));
      disc(ctx, x, y, 6, INK.body);
      label(ctx, bound ? `turns ${angleText(exact)} each orbit` : 'no orbit: it falls in', 12, 16, INK.body);
    },
    [tick, path, e],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, LOG_MAX], [-6.6, 3], { left: 54, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 2, 4, 6], [-6, -4, -2, 0, 2], {
        xLabel: 'size of the orbit, Schwarzschild radii',
        yLabel: 'turn per orbit, degrees',
        fmtX: power,
        fmtY: power,
      });
      const start = Math.log10(innermost(e));
      const exactCurve: [number, number][] = [];
      const weakCurve: [number, number][] = [];
      for (let i = 1; i <= 160; i++) {
        const u = start + ((LOG_MAX - start) * (i / 160) ** 2) + 1e-5;
        exactCurve.push([u, Math.log10((exactAdvance(10 ** u, e) * 180) / Math.PI)]);
      }
      for (let i = 0; i <= 40; i++) {
        const u = 0.3 + ((LOG_MAX - 0.3) * i) / 40;
        weakCurve.push([u, Math.log10((weakAdvance(10 ** u) * 180) / Math.PI)]);
      }
      const x0 = plot.x(0);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.fillRect(x0, plot.top, plot.x(start) - x0, plot.height);
      plotCurve(ctx, plot, weakCurve, INK.exact, 1.75, [6, 5]);
      plotCurve(ctx, plot, exactCurve, INK.body, 2.5);
      horizontalAt(ctx, plot, Math.log10(360), INK.grid, []);
      label(ctx, 'a whole turn', plot.left + plot.width - 6, plot.y(Math.log10(360)) - 8, INK.dim, 'right');
      verticalAt(ctx, plot, logP, INK.muted);
      if (bound) disc(ctx, plot.x(logP), plot.y(Math.log10((exact * 180) / Math.PI)), 5, INK.body);
      label(ctx, 'Newton: no turn at all, off the bottom', plot.left + 8, plot.top + plot.height - 12, NEWTON);
    },
    [logP, e],
  );

  return (
    <div>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={sceneRef} className="h-[330px] w-full" role="img" aria-label="An orbit round a compact body that turns a little each time round, with Newton’s fixed ellipse dashed" />
        <canvas ref={chartRef} className="h-[330px] w-full" role="img" aria-label="Turn per orbit against the size of the orbit, exact and by Einstein’s 1915 formula" />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => step(0.1)}>
          <ActionButton
            primary
            onClick={() => {
              reset();
              setRunning(true);
            }}
          >
            Launch again
          </ActionButton>
        </SimButtons>
        <OptionGroup
          options={PRESETS.map((q) => ({ value: q.id, label: q.label }))}
          value={chosen?.id ?? ''}
          onValueChange={(id: string) => {
            const q = PRESETS.find((r) => r.id === id);
            if (!q) return;
            setLogP(Math.log10(q.p));
            setE(q.e);
            reset();
            setRunning(true);
          }}
          aria-label="Orbits"
        />
        <LabeledSlider
          label="Size of the orbit (smaller is a more compact body)"
          value={logP}
          displayValue={`${sig(p, 3)} Schwarzschild radii`}
          min={LOG_MIN}
          max={LOG_MAX}
          step={0.005}
          onValueChange={(v) => {
            setLogP(v);
            reset();
            setRunning(true);
          }}
        />
        <LabeledSlider
          label="Eccentricity"
          value={e}
          displayValue={fixed(e, 2)}
          min={0}
          max={0.9}
          step={0.01}
          onValueChange={(v) => {
            setE(v);
            reset();
            setRunning(true);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value="0" label="turn per orbit, Newton" tone="emerald" />
          <DemoStat value={bound ? angleText(exact) : 'falls in'} label="turn per orbit, general relativity" tone="orange" alarming={!bound} />
          <DemoStat value={angleText(weak)} label="Einstein’s formula 6πGM/(c²a(1 − e²))" tone="teal" />
          <DemoStat value={`${fixed(perCentury, 2)}″`} label="per century for Mercury, from that formula" tone="teal" />
        </div>
        {isMercury && (
          <div className="space-y-1 text-xs text-muted-foreground">
            <div className="flex h-7 w-full overflow-hidden rounded text-[11px] font-medium text-slate-950">
              <div className="flex items-center justify-center" style={{ width: `${(532 / 575) * 100}%`, background: NEWTON }}>
                pull of the other planets: about 532″
              </div>
              <div className="flex-1" style={{ background: INK.body }} title="general relativity: 43 arcseconds" />
            </div>
            <div className="text-right">
              <span style={{ color: INK.body }}>and 43″ from general relativity</span>, against 575.3″ measured per century
            </div>
          </div>
        )}
        <DemoCallout>
          {isMercury
            ? 'Mercury’s ellipse turns by a tenth of an arcsecond per orbit: invisible here, but it adds up to 43 arcseconds a century. Newton’s gravity with all the other planets gives about 532; measurement gives 575. Einstein’s formula supplies what was missing, with nothing adjusted.'
            : chosen?.id === 's2'
              ? 'The star S2 goes round the Galaxy’s central black hole every 16 years. The formula says its ellipse turns by about 12 arcminutes per orbit, and in 2020 that turn was measured.'
              : !bound
                ? `Inside ${fixed(innermost(e), 2)} Schwarzschild radii (for this eccentricity) there is no orbit to turn. Newton’s ellipse, dashed, is no longer slightly wrong; it describes something that cannot happen.`
                : exact > 2 * weak
                  ? 'So close in, even Einstein’s approximate formula is far too small. The orbit whirls round near the hole before flying out again.'
                  : p < 60
                    ? 'The ellipse turns so fast that it draws a rosette. Newton’s ellipse, dashed, would retrace itself for ever.'
                    : 'Far from the black hole the turn is small, and Einstein’s simple formula and the exact answer agree.'}
        </DemoCallout>
        <Legend>
          <Key colour={NEWTON} dashed>Newton’s ellipse</Key>
          <Key colour={INK.body}>general relativity</Key>
          <Key colour={INK.exact} dashed>Einstein’s formula; nearest points</Key>
        </Legend>
        <DemoNote>
          The size of an orbit is a(1 − e²), and the Schwarzschild radius is 2GM/c², about 3 km for the Sun; the chart’s shaded strip is
          where no orbit can last. The path is the exact one round a non-spinning black hole, drawn in the Schwarzschild distance r and paced
          by equal areas, which is right only far out. Below the limit, the body starts from the ellipse’s farthest point with the ellipse’s
          angular momentum. See also:{' '}
          <Link href="/relativity/geodesics" className={LINK}>
            Geodesics
          </Link>{' '}
          and{' '}
          <Link href="/relativity/black-holes" className={LINK}>
            Black Holes
          </Link>
          .
        </DemoNote>
      </DemoControls>
    </div>
  );
}
