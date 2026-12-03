'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  AU_PER_YEAR_IN_KM_S,
  GM_SUN,
  HALLEY,
  PLANETS,
  conicPoints,
  keplerRatio,
  measureOrbit,
  orbitElements,
  slope,
  stateOnEllipse,
  type OrbitElements,
} from '@/lib/mechanics/orbits';
import { type Vec2, vec2 } from '@/lib/mechanics/vec';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, type View, clamp, drawSun, line, namedArrow, ring, strokePath, toX, toY, useRedraw } from './shared';

/**
 * Kepler's third law by measurement. Each planet the reader places is run for
 * one lap with the symplectic stepper, and its period and semi-major axis are
 * what a stopwatch and a tape measure read (`measureOrbit`). The picture then
 * moves the planets with Kepler's equation, which the tests check against the
 * simulation.
 */

interface Placed {
  id: number;
  el: OrbitElements;
  /** Mean anomaly at the clock's zero. */
  M0: number;
  path: Vec2[];
  a: number;
  period: number;
}

const REACH = 5; // AU, half the picture
const YEAR_SECONDS = 4;
const MAX_PLACED = 7;

/** A planet at `at`, thrown anticlockwise at right angles to the Sun's direction. */
function place(id: number, at: Vec2, speedFactor: number): Placed {
  const r = Math.hypot(at.x, at.y);
  const speed = speedFactor * Math.sqrt(GM_SUN / r);
  const q = [at.x, at.y];
  const v = [(-at.y / r) * speed, (at.x / r) * speed];
  const el = orbitElements(GM_SUN, q, v);
  const measured = measureOrbit(GM_SUN, q, v, 900);
  const E = 2 * Math.atan(Math.sqrt((1 - el.eccentricity) / (1 + el.eccentricity)) * Math.tan(el.anomaly / 2));
  return {
    id,
    el,
    M0: E - el.eccentricity * Math.sin(E),
    path: conicPoints(el, 1e6, 180),
    ...measured,
  };
}

const STARTERS: Placed[] = [
  place(1, vec2(0.5, 0), 1),
  place(2, vec2(0, 1), 1.12),
  place(3, vec2(-1.7, 0.6), 0.85),
  place(4, vec2(1.2, -3.2), 1.05),
];

export function PeriodsPanel() {
  const [placed, setPlaced] = useState<Placed[]>(STARTERS);
  const [speedFactor, setSpeedFactor] = useState(1);
  const [showReal, setShowReal] = useState(true);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const clock = useRef(0);
  const nextId = useRef(5);

  useAnimationLoop((dt) => {
    clock.current += dt / YEAR_SECONDS;
    redraw();
  }, running);

  const real = useMemo(() => [...PLANETS, HALLEY].map((p) => ({ name: p.name, a: p.a, period: p.period, e: p.eccentricity })), []);
  const fitted = placed.length >= 2 ? slope(placed.map((p) => [Math.log(p.a), Math.log(p.period)])) : NaN;
  const fittedReal = useMemo(() => slope(real.map((p) => [Math.log(p.a), Math.log(p.period)])), [real]);
  const newest = placed[placed.length - 1];

  const makeView = (width: number, height: number): View => ({
    cx: width / 2,
    cy: height / 2,
    scale: Math.min(width, height) / 2 / REACH,
  });

  const skyRef = useCanvas(
    (ctx, width, height) => {
      const view = makeView(width, height);
      for (const r of [1, 2, 3, 4]) {
        ring(ctx, view.cx, view.cy, r * view.scale, INK.grid, 1);
        label(ctx, `${r} AU`, view.cx + r * view.scale * 0.707 + 3, view.cy + r * view.scale * 0.707 + 3, INK.dim);
      }
      drawSun(ctx, view.cx, view.cy, 6);
      for (const p of placed) {
        const colour = SERIES[p.id % SERIES.length];
        ctx.globalAlpha = 0.55;
        strokePath(ctx, view, p.path, colour, 1.25);
        ctx.globalAlpha = 1;
        const s = stateOnEllipse(GM_SUN, p.el.a, p.el.eccentricity, p.el.argument, p.M0 + (2 * Math.PI * clock.current) / p.el.period);
        const px = toX(view, s.q);
        const py = toY(view, s.q);
        namedArrow(ctx, px, py, s.v.x * 3.4, -s.v.y * 3.4, INK.velocity, '', 1.5, 60);
        disc(ctx, px, py, 5, colour);
      }
      label(ctx, 'tap to place a planet', 10, 14, INK.dim);
      label(ctx, `${fixed(clock.current, 1)} years`, 10, height - 12, INK.dim);
    },
    [tick, placed],
  );

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.75, 1.75], [-1.2, 2.6], { left: 54, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [Math.log10(0.2), Math.log10(0.5), 0, Math.log10(2), Math.log10(5), 1, Math.log10(20), Math.log10(50)], [-1, 0, 1, 2], {
        xLabel: 'semi-major axis a (AU)',
        yLabel: 'period T (years)',
        fmtX: (v) => String(Number((10 ** v).toPrecision(2))),
        fmtY: (v) => String(Number((10 ** v).toPrecision(2))),
      });
      drawCurve(
        ctx,
        plot,
        [
          [-0.8, -1.2],
          [1.8, 2.7],
        ],
        INK.exact,
        1.5,
        [6, 4],
      );
      label(ctx, 'T^2 = a^3: slope 3/2', plot.x(0.2), plot.y(1.05), INK.exact, 'right');
      if (showReal) {
        for (const p of real) {
          const px = plot.x(Math.log10(p.a));
          const py = plot.y(Math.log10(p.period));
          ring(ctx, px, py, 4.5, INK.text, 1.5);
          const left = p.name === 'Neptune' || p.name === HALLEY.name;
          label(ctx, p.name, px + (left ? -9 : 9), py + (left ? -9 : 10), INK.dim, left ? 'right' : 'left');
        }
      }
      for (const p of placed) disc(ctx, plot.x(Math.log10(p.a)), plot.y(Math.log10(p.period)), 4.5, SERIES[p.id % SERIES.length]);
      if (newest) {
        const px = plot.x(Math.log10(newest.a));
        const py = plot.y(Math.log10(newest.period));
        line(ctx, px, py, px, plot.top + plot.height, INK.muted, 1, [2, 4]);
        line(ctx, px, py, plot.left, py, INK.muted, 1, [2, 4]);
      }
    },
    [placed, showReal, real],
  );

  const onTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const view = makeView(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [mx, my] = pointerPos(e);
    let x = (mx - view.cx) / view.scale;
    let y = (view.cy - my) / view.scale;
    const r = Math.hypot(x, y);
    if (r < 0.05) return;
    const k = clamp(r, 0.3, 4.6) / r;
    x *= k;
    y *= k;
    const fresh = place(nextId.current++, vec2(x, y), speedFactor);
    // Started now, so its clock offset has to undo the time already run.
    fresh.M0 -= (2 * Math.PI * clock.current) / fresh.el.period;
    setPlaced((list) => [...list.slice(-(MAX_PLACED - 1)), fresh]);
  };

  const newestE = newest ? newest.el.eccentricity : 0;

  return (
    <>
      <div style={{ background: INK.background }} className="grid md:grid-cols-2">
        <canvas
          ref={skyRef}
          className="h-[340px] w-full cursor-crosshair"
          role="img"
          aria-label="Planets going round the Sun, seen from above. Tap to place another planet, thrown sideways."
          onClick={onTap}
        />
        <canvas
          ref={plotRef}
          className="h-[340px] w-full"
          role="img"
          aria-label="Period against semi-major axis on logarithmic axes: the placed planets, the real planets and Halley’s comet all lie on one straight line of slope three halves"
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => {
            clock.current += 1 / 12;
            redraw();
          }}
        >
          <ActionButton onClick={() => setPlaced([])}>Remove all</ActionButton>
          <ActionButton onClick={() => setPlaced(STARTERS)}>Four planets</ActionButton>
          <ToggleButton pressed={showReal} onPressedChange={setShowReal}>
            Real planets and Halley’s comet
          </ToggleButton>
        </SimButtons>
        <LabeledSlider
          label="Throw the next planet sideways at"
          value={speedFactor}
          displayValue={`${fixed(speedFactor, 2)} × the circular speed`}
          min={0.6}
          max={1.25}
          step={0.01}
          onValueChange={setSpeedFactor}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={newest ? `${fixed(newest.a, 4)} AU` : '—'} label="newest planet: measured semi-major axis a" tone="orange" />
          <DemoStat value={newest ? `${fixed(newest.period, 4)} yr` : '—'} label="newest planet: measured period T" tone="orange" />
          <DemoStat value={newest ? fixed(keplerRatio(newest.a, newest.period), 4) : '—'} label={`its T²/a³ (eccentricity ${fixed(newestE, 2)})`} tone="emerald" />
          <DemoStat value={fixed(fitted, 4)} label={`slope of your points (real planets: ${fixed(fittedReal, 4)})`} tone="teal" />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[460px] text-left font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">real body</th>
                <th className="py-1 pr-3 font-normal">a (AU)</th>
                <th className="py-1 pr-3 font-normal">T (years)</th>
                <th className="py-1 pr-3 font-normal">eccentricity</th>
                <th className="py-1 pr-3 font-normal">
                  a<sup>3</sup>
                </th>
                <th className="py-1 pr-3 font-normal">
                  T<sup>2</sup>
                </th>
                <th className="py-1 font-normal">
                  T<sup>2</sup>/a<sup>3</sup>
                </th>
              </tr>
            </thead>
            <tbody>
              {real.map((p) => (
                <tr key={p.name} className="border-t border-border/50">
                  <td className="py-1 pr-3 font-sans">{p.name}</td>
                  <td className="py-1 pr-3">{fixed(p.a, 4)}</td>
                  <td className="py-1 pr-3">{fixed(p.period, 4)}</td>
                  <td className="py-1 pr-3">{fixed(p.e, 4)}</td>
                  <td className="py-1 pr-3">{fixed(p.a ** 3, 3)}</td>
                  <td className="py-1 pr-3">{fixed(p.period ** 2, 3)}</td>
                  <td className="py-1 text-module" data-accent="emerald">
                    {fixed(keplerRatio(p.a, p.period), 4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          A planet twice as far out takes 2√2 ≈ {fixed(2 ** 1.5, 3)} times as long to go round: it has twice as far to travel and also moves more slowly.
          The shape does not matter. Halley’s comet, on the longest, thinnest orbit in the table, obeys the same rule as the nearly
          circular Venus, because only the semi-major axis counts.
        </DemoCallout>
        <Legend>
          <Key colour={SERIES[0]}>planets you placed: measured by stopwatch and tape measure</Key>
          <Key colour={INK.text}>real bodies</Key>
          <Key colour={INK.exact} dashed>
            T² = a³
          </Key>
          <Key colour={INK.velocity}>velocity ({fixed(AU_PER_YEAR_IN_KM_S, 3)} km/s = 1 AU/year)</Key>
        </Legend>
        <DemoNote>
          Your planets feel only the Sun. The real ones also pull on each other and on the Sun, and the remaining differences from 1, all
          below 0.3%, are partly that: Jupiter’s is mostly its own mass, a thousandth of the Sun’s, which the law in the drawer allows for. The
          comet’s period is the time between its returns in 1910 and 1986. Real data: NASA planetary fact sheets and the JPL Small-Body
          Database.
        </DemoNote>
      </DemoControls>
    </>
  );
}
