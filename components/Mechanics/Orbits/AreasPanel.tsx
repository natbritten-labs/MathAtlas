'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { verletStep } from '@/lib/mechanics/integrators';
import {
  AU_PER_YEAR_IN_KM_S,
  GM_SUN,
  YEAR_DAYS,
  centralAcceleration,
  circularSpeed,
  orbitAngularMomentum,
  orbitStep,
  powerForce,
  springForce,
  sweptTriangle,
  type CentralForce,
} from '@/lib/mechanics/orbits';
import { type Vec2, vec2 } from '@/lib/mechanics/vec';
import { INK, SERIES, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, type View, clamp, drawSun, namedArrow, ring, strokePath, toX, toY, useRedraw } from './shared';

/**
 * Kepler's second law by measurement, for gravity and for other central
 * forces. Stepped with velocity Verlet; the area is the sum of the thin
 * triangles between successive positions, which is Newton's own argument
 * (Principia, Book I, Proposition 1): a kick towards the centre does not
 * change the area of the next triangle.
 */

type Law = 'gravity' | 'steep' | 'cube' | 'spring';

const LAWS: { value: Law; label: string }[] = [
  { value: 'gravity', label: 'Gravity, 1/r²' },
  { value: 'steep', label: 'Steeper, 1/r^2.4' },
  { value: 'cube', label: 'Steeper still, 1/r³' },
  { value: 'spring', label: 'A spring' },
];

const WEDGES = 12;
const YEAR_SECONDS = 9; // one year on screen

interface Wedge {
  /** Which interval this is, counting from 1. */
  index: number;
  points: Vec2[];
  area: number;
  distance: number;
}

interface Run {
  q: number[];
  v: number[];
  force: CentralForce;
  h: number;
  steps: number;
  wedges: Wedge[];
  current: Wedge;
  trail: Vec2[];
  L: number;
}

/** Every law starts at the perihelion of the Kepler orbit of semi-major axis 1 AU, with the Sun's true pull there. */
function start(law: Law, e: number): Run {
  const r0 = 1 - e;
  let force: CentralForce;
  let boost = Math.sqrt(1 + e);
  if (law === 'spring') force = springForce(GM_SUN / r0 ** 3);
  else if (law === 'steep') force = powerForce(GM_SUN, 2.4, r0);
  else if (law === 'cube') {
    force = powerForce(GM_SUN, 3, r0);
    boost = Math.sqrt(1 + e / 25); // a wide spiral rather than an immediate escape
  } else force = powerForce(GM_SUN);
  const speed = boost * circularSpeed(force, r0);
  // 1/r^2.4 launched harder swings far out of the picture, and would soon escape.
  const v0 = law === 'steep' ? Math.min(speed, 1.07 * circularSpeed(force, r0)) : speed;
  const q = [r0, 0];
  const v = [0, v0];
  return {
    q,
    v,
    force,
    h: orbitStep(GM_SUN, r0, 4000),
    steps: 0,
    wedges: [],
    current: { index: 1, points: [vec2(q[0], q[1])], area: 0, distance: 0 },
    trail: [vec2(q[0], q[1])],
    L: orbitAngularMomentum(q, v),
  };
}

export function AreasPanel() {
  const [law, setLaw] = useState<Law>('gravity');
  const [e, setE] = useState(0.5);
  const [days, setDays] = useState(30);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [tick, redraw] = useRedraw();
  const run = useRef<Run | null>(null);
  if (!run.current) run.current = start('gravity', 0.5);
  const carry = useRef(0);

  const restart = (nextLaw = law, nextE = e) => {
    run.current = start(nextLaw, nextE);
    carry.current = 0;
    redraw();
  };

  const h = run.current.h;
  // A whole number of steps per interval, so that every interval is exactly the same length.
  const perWedge = useMemo(() => Math.max(8, Math.round(days / YEAR_DAYS / h)), [days, h]);

  // Fewer than one lap's worth, so that old sectors do not lie under new ones.
  const keep = clamp(Math.floor(0.98 / (perWedge * h)), 4, WEDGES);

  const advance = (dt: number) => {
    const s = run.current!;
    const acc = centralAcceleration(s.force);
    carry.current += (dt * rate) / YEAR_SECONDS / s.h;
    let guard = 0;
    while (carry.current >= 1 && guard++ < 8000) {
      carry.current -= 1;
      const x0 = s.q[0];
      const y0 = s.q[1];
      verletStep(acc, s.q, s.v, s.h);
      s.steps++;
      s.current.area += sweptTriangle([x0, y0], s.q);
      s.current.distance += Math.hypot(s.q[0] - x0, s.q[1] - y0);
      const lastPoint = s.current.points[s.current.points.length - 1];
      const moved = Math.hypot(s.q[0] - lastPoint.x, s.q[1] - lastPoint.y);
      if (moved > 0.012) {
        s.current.points.push(vec2(s.q[0], s.q[1]));
        s.trail.push(vec2(s.q[0], s.q[1]));
        if (s.trail.length > 1500) s.trail.shift();
      }
      if (s.steps % perWedge === 0) {
        s.current.points.push(vec2(s.q[0], s.q[1]));
        s.wedges.push(s.current);
        while (s.wedges.length > keep) s.wedges.shift();
        s.current = { index: s.current.index + 1, points: [vec2(s.q[0], s.q[1])], area: 0, distance: 0 };
      }
      if (law === 'cube' && Math.hypot(s.q[0], s.q[1]) > 2.4) {
        // The 1/r³ spiral has left the picture: start it again.
        run.current = start(law, e);
        break;
      }
    }
    if (guard >= 8000) carry.current = 0;
    redraw();
  };
  useAnimationLoop(advance, running);

  const s = run.current;
  const interval = perWedge * s.h;
  const predicted = (s.L / 2) * interval;
  const L = orbitAngularMomentum(s.q, s.v);
  const speed = Math.hypot(s.v[0], s.v[1]) * AU_PER_YEAR_IN_KM_S;
  const r = Math.hypot(s.q[0], s.q[1]);
  const complete = s.wedges;
  const areas = complete.map((w) => w.area);
  const spread = areas.length > 1 ? (Math.max(...areas) - Math.min(...areas)) / areas[0] : NaN;

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const reach = law === 'cube' ? 2.2 : law === 'gravity' ? 1 + e : law === 'spring' ? (1 - e) * Math.sqrt(1 + e) : Math.max(1 + e, 1.9 * (1 - e));
      const centred = law !== 'gravity';
      const half = centred ? reach * 1.12 : 1.12;
      const scale = Math.min(width, height * 1.25) / 2 / half;
      const view: View = { cx: width / 2 + (centred ? 0 : e * scale), cy: height / 2, scale: Math.min(scale, (height - 24) / 2 / (centred ? half : Math.sqrt(1 - e * e) * 1.1)) };
      strokePath(ctx, view, s.trail, INK.bodySoft, 1.5);
      const fill = (wedge: Wedge, colour: string, alpha: number) => {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(view.cx, view.cy);
        for (const p of wedge.points) ctx.lineTo(toX(view, p), toY(view, p));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      complete.forEach((wedge) => fill(wedge, SERIES[wedge.index % SERIES.length], 0.28));
      fill({ ...s.current, points: [...s.current.points, vec2(s.q[0], s.q[1])] }, '#e2e8f0', 0.3);
      complete.forEach((wedge) => {
        strokePath(ctx, view, wedge.points, SERIES[wedge.index % SERIES.length], 2.5);
        const mid = wedge.points[Math.floor(wedge.points.length / 2)];
        label(ctx, String(wedge.index), toX(view, vec2(mid.x * 0.75, mid.y * 0.75)), toY(view, vec2(mid.x * 0.75, mid.y * 0.75)), INK.text, 'center');
      });
      if (law === 'spring') {
        disc(ctx, view.cx, view.cy, 5, INK.text);
        ring(ctx, view.cx, view.cy, 9, INK.muted);
      } else drawSun(ctx, view.cx, view.cy, 7);
      const px = toX(view, vec2(s.q[0], s.q[1]));
      const py = toY(view, vec2(s.q[0], s.q[1]));
      const k = 40 / circularSpeed(s.force, 1 - e);
      namedArrow(ctx, px, py, s.v[0] * k, -s.v[1] * k, INK.velocity, 'v', 2.5);
      const g = (34 * s.force.pull(r)) / s.force.pull(1 - e);
      namedArrow(ctx, px, py, (-s.q[0] / r) * g, (s.q[1] / r) * g, INK.force, '', 2.5, 60);
      disc(ctx, px, py, 6.5, INK.body);
    },
    [tick, law, e],
  );

  const barsRef = useCanvas(
    (ctx, width, height) => {
      const left = 18;
      const right = 14;
      const w = (width - left - right) / WEDGES;
      const base = height - 30;
      const top = 30;
      const scale = (base - top) / (predicted * 1.25);
      label(ctx, 'area swept in each interval', left, 12, INK.dim);
      complete.forEach((wedge, i) => {
        const bar = Math.max(1, wedge.area * scale);
        ctx.fillStyle = SERIES[wedge.index % SERIES.length];
        ctx.globalAlpha = 0.75;
        ctx.fillRect(left + i * w + 3, base - bar, Math.max(2, w - 6), bar);
        ctx.globalAlpha = 1;
        label(ctx, String(wedge.index), left + (i + 0.5) * w, base + 12, INK.dim, 'center');
      });
      ctx.strokeStyle = INK.exact;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(left, base - predicted * scale);
      ctx.lineTo(width - right, base - predicted * scale);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, '½ L × interval', width - right, base - predicted * scale - 10, INK.exact, 'right');
    },
    [tick, predicted],
  );

  return (
    <>
      <div style={{ background: INK.background }} className="grid md:grid-cols-[1.5fr_1fr]">
        <canvas
          ref={sceneRef}
          className="h-[350px] w-full"
          role="img"
          aria-label="A planet on its orbit, with the sector swept out in each equal interval of time shaded: long and thin far from the Sun, short and wide near it"
        />
        <canvas
          ref={barsRef}
          className="h-[190px] w-full md:h-[350px]"
          role="img"
          aria-label="Bars showing the area of each sector, all the same height"
        />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1 / 15)} rate={rate} onRate={setRate} />
        <OptionGroup
          options={LAWS}
          value={law}
          onValueChange={(value) => {
            setLaw(value);
            restart(value, e);
          }}
          aria-label="Force towards the centre"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Eccentricity (for gravity; sets the launch for the others)"
            value={e}
            displayValue={fixed(e, 2)}
            min={0.05}
            max={0.8}
            step={0.01}
            onValueChange={(value) => {
              setE(value);
              restart(law, value);
            }}
          />
          <LabeledSlider
            label="Length of each interval"
            value={days}
            displayValue={`${fixed(interval * YEAR_DAYS, 2)} days`}
            min={10}
            max={60}
            step={1}
            onValueChange={(value) => {
              setDays(value);
              restart();
            }}
          />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[420px] text-left font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">interval</th>
                <th className="py-1 pr-3 font-normal">path length (AU)</th>
                <th className="py-1 pr-3 font-normal">average speed (km/s)</th>
                <th className="py-1 font-normal">area swept (AU²)</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }, (_, i) => {
                const offset = Math.max(0, complete.length - 6);
                const wedge = complete[offset + i];
                return (
                  <tr key={i} className="border-t border-border/50">
                    <td className="py-1 pr-3" style={{ color: wedge ? SERIES[wedge.index % SERIES.length] : undefined }}>
                      {wedge ? wedge.index : '—'}
                    </td>
                    <td className="py-1 pr-3">{wedge ? fixed(wedge.distance, 4) : '—'}</td>
                    <td className="py-1 pr-3">{wedge ? fixed((wedge.distance / interval) * AU_PER_YEAR_IN_KM_S, 2) : '—'}</td>
                    <td className="py-1 text-module" data-accent="emerald">
                      {wedge ? fixed(wedge.area, 8) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(predicted, 8)} AU²`} label="predicted area, ½ × angular momentum × interval" tone="teal" />
          <DemoStat
            value={Number.isFinite(spread) ? (spread < 1e-9 ? 'below 10⁻⁹' : fixed(spread, 9)) : '—'}
            label="largest difference between the areas, as a fraction"
            tone="emerald"
          />
          <DemoStat value={`${fixed(L, 6)} AU²/yr`} label="angular momentum per kilogram, r × v⊥" tone="fuchsia" />
          <DemoStat value={`${fixed(speed, 2)} km/s`} label={`speed now, at ${fixed(r, 3)} AU`} tone="blue" />
        </div>
        <DemoCallout>
          {law === 'gravity' && (
            <>
              The wedges are different shapes and the same size. Close to the Sun the planet hurries, and covers a short fat wedge; far out it
              dawdles, and covers a long thin one.
            </>
          )}
          {law === 'spring' && (
            <>
              With a spring the orbit is an ellipse again, and closes, but the centre of force is now at the middle of the ellipse instead of a
              focus. The areas are still equal.
            </>
          )}
          {law === 'steep' && <>The orbit is not an ellipse and never closes, and the areas are still equal.</>}
          {law === 'cube' && (
            <>
              With this force the planet cannot settle: it spirals away and is started again each time. The areas are equal all the way out.
            </>
          )}{' '}
          Equal areas say nothing about how strong the pull is. They only say that it points at the centre, so it has no turning effect and the
          angular momentum cannot change.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>planet</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force}>pull, always towards the centre</Key>
          <Key colour={INK.exact} dashed>
            predicted area
          </Key>
        </Legend>
        <DemoNote>
          Distances in AU, time in years of 365.256 days. Every law starts {fixed(1 - e, 2)} AU out, with the Sun’s real pull at that distance. Each
          area is a sum of thin triangles between successive steps of the simulation (velocity Verlet). That is how Newton proved the law
          in 1687: a kick aimed at the centre leaves the area of the next triangle unchanged, so the areas agree to rounding error.
        </DemoNote>
      </DemoControls>
    </>
  );
}
