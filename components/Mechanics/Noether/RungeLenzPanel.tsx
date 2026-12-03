'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { rk4Step } from '@/lib/mechanics/integrators';
import { GM_SUN } from '@/lib/mechanics/orbits';
import { type Vec2, vec2 } from '@/lib/mechanics/vec';
import { apsidalAdvance, areal, cubeAdvance, lawDerivative, perihelionBetween, rungeLenz, type CentralLaw } from '@/lib/mechanics/noether';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, clamp, drawSun, line, namedArrow, strokePath, toX, toY, useRedraw } from './shared';

/**
 * The Laplace–Runge–Lenz vector drawn on an orbit. It is computed from the
 * position and velocity alone at each instant; nothing holds it still but the
 * force law. Stepped with RK4: Verlet's own error would make the ellipse turn.
 */

type LawId = 'kepler' | 'cube' | 'power';
const H = 1 / 3000; // years
const SPEED = 0.35; // years per second
const REACH = 2; // AU
const ARROW = 0.055; // AU of arrow per AU/year
const E_SHOWN = 0.95; // AU of arrow per unit of A/mk
const TRAIL_EVERY = 10;
const MAX_TRAIL = 6000;

const START = [0.5, 0, 0, Math.sqrt(GM_SUN * 3)]; // perihelion of a = 1 AU, e = 0.5

interface Sim {
  y: number[];
  /** The state the present motion was started from, for the prediction. */
  y0: number[];
  t: number;
  steps: number;
  trail: Vec2[];
  angles: [number, number][];
  perihelia: { t: number; angle: number; at: Vec2 }[];
  angle0: number;
}

const lenz = (y: ArrayLike<number>) => rungeLenz(GM_SUN, y);

function begin(y: number[]): Sim {
  const A = lenz(y);
  return { y, y0: y, t: 0, steps: 0, trail: [vec2(y[0], y[1])], angles: [[0, 0]], perihelia: [], angle0: Math.atan2(A.y, A.x) };
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function RungeLenzPanel() {
  const [lawId, setLawId] = useState<LawId>('kepler');
  const [extra, setExtra] = useState(0.04);
  const [power, setPower] = useState(2.06);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [tick, redraw] = useRedraw();
  const sim = useRef<Sim>(begin(START));
  const owed = useRef(0);
  const aiming = useRef(false);

  const law = useMemo<CentralLaw>(
    () => ({ k: GM_SUN, n: lawId === 'power' ? power : 2, beta: lawId === 'cube' ? extra * GM_SUN : 0 }),
    [lawId, extra, power],
  );
  const f = useMemo(() => lawDerivative(law), [law]);

  const restart = (y: number[] = START) => {
    sim.current = begin(y);
    redraw();
  };

  const advance = (years: number) => {
    const s = sim.current;
    owed.current += years / H;
    let steps = Math.floor(owed.current);
    owed.current -= steps;
    while (steps-- > 0) {
      const next = rk4Step(f, s.t, s.y, H);
      const hit = perihelionBetween(s.y, next, s.t, H);
      if (hit) s.perihelia.push({ ...hit, at: vec2(next[0], next[1]) });
      s.y = next;
      s.t += H;
      if (++s.steps % TRAIL_EVERY === 0) {
        s.trail.push(vec2(next[0], next[1]));
        if (s.trail.length > MAX_TRAIL) s.trail.shift();
        const A = lenz(next);
        const last = s.angles[s.angles.length - 1][1];
        s.angles.push([s.t, last + wrap(Math.atan2(A.y, A.x) - s.angle0 - last)]);
        if (s.angles.length > MAX_TRAIL) s.angles.shift();
      }
    }
    redraw();
  };

  useAnimationLoop((dt) => advance(dt * SPEED * rate), running);

  const steady = lawId === 'kepler';
  const s = sim.current;
  const A = lenz(s.y);
  const L = areal(s.y);
  const sense = Math.sign(L) || 1;
  const predicted = useMemo(() => apsidalAdvance(law, s.y0), [law, s.y0]);
  const laps = s.perihelia.slice(1).map((p, i) => sense * wrap(p.angle - s.perihelia[i].angle));
  const measured = laps.length ? laps.reduce((a, b) => a + b, 0) / laps.length : NaN;
  const e0 = lenz(s.y0);

  const makeView = (width: number, height: number) => ({ cx: width / 2, cy: height / 2, scale: Math.min(width, height) / 2 / REACH });

  const skyRef = useCanvas(
    (ctx, width, height) => {
      const view = makeView(width, height);
      const sim_ = sim.current;
      strokePath(ctx, view, sim_.trail, 'rgba(251, 146, 60, 0.55)', 1.25);
      for (const p of sim_.perihelia) disc(ctx, toX(view, p.at), toY(view, p.at), 2.5, INK.text);
      drawSun(ctx, view.cx, view.cy, 6);
      const a = lenz(sim_.y);
      namedArrow(ctx, view.cx, view.cy, (a.x / GM_SUN) * E_SHOWN * view.scale, (-a.y / GM_SUN) * E_SHOWN * view.scale, steady ? INK.conserved : INK.momentum, 'A', 3.5, 400);
      const planet = vec2(sim_.y[0], sim_.y[1]);
      const px = toX(view, planet);
      const py = toY(view, planet);
      line(ctx, view.cx, view.cy, px, py, INK.grid, 1);
      namedArrow(ctx, px, py, sim_.y[2] * ARROW * view.scale, -sim_.y[3] * ARROW * view.scale, INK.velocity, 'v', 2, 200);
      disc(ctx, px, py, 6, INK.body);
      label(ctx, aiming.current ? 'let go to throw' : 'press on the planet and drag to throw it again', 10, height - 12, INK.dim);
      label(ctx, `${fixed(sim_.t, 2)} years`, 10, 14, INK.text);
      line(ctx, width - 12 - view.scale, 14, width - 12, 14, INK.axis, 2);
      label(ctx, '1 AU', width - 12 - view.scale / 2, 26, INK.dim, 'center');
    },
    [tick, steady],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const sim_ = sim.current;
      const span = Math.max(5, sim_.t);
      const from = sim_.angles[0][0];
      let lo = -20;
      let hi = 20;
      for (const [, a] of sim_.angles) {
        lo = Math.min(lo, a / DEG - 10);
        hi = Math.max(hi, a / DEG + 10);
      }
      const plot = makePlot(width, height, [from, span], [lo, hi], { left: 54, right: 14, top: 30, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(from, span, 5), niceTicks(lo, hi, 5), {
        xLabel: 'time (years)',
        yLabel: 'direction of A (degrees)',
        fmtY: (x) => `${fixed(x, 0)}°`,
      });
      // The predicted turn, from lap to lap.
      if (Number.isFinite(predicted) && sim_.perihelia.length >= 2) {
        const period = (sim_.perihelia[sim_.perihelia.length - 1].t - sim_.perihelia[0].t) / (sim_.perihelia.length - 1);
        const slope = (sense * predicted) / DEG / period;
        drawCurve(ctx, plot, [[from, slope * from], [span, slope * span]], INK.exact, 1.5, [6, 4]);
      } else if (lawId === 'kepler') {
        drawCurve(ctx, plot, [[from, 0], [span, 0]], INK.exact, 1.5, [6, 4]);
      }
      const pts: [number, number][] = sim_.angles.map(([t, a]) => [t, a / DEG]);
      drawCurve(ctx, plot, pts, lawId === 'kepler' ? INK.conserved : INK.momentum, 2);
      label(ctx, 'Which way does A point?', 54, 14, INK.text);
    },
    [tick, lawId, predicted],
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = makeView(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [mx, my] = pointerPos(e);
    const planet = vec2(sim.current.y[0], sim.current.y[1]);
    const tip = vec2(planet.x + sim.current.y[2] * ARROW, planet.y + sim.current.y[3] * ARROW);
    const near = (p: Vec2) => Math.hypot(mx - toX(view, p), my - toY(view, p)) < 30;
    if (!near(planet) && !near(tip)) return;
    aiming.current = true;
    setRunning(false);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!aiming.current) return;
    const view = makeView(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [mx, my] = pointerPos(e);
    const { y } = sim.current;
    const r = Math.hypot(y[0], y[1]);
    let vx = ((mx - view.cx) / view.scale - y[0]) / ARROW;
    let vy = ((view.cy - my) / view.scale - y[1]) / ARROW;
    const speed = Math.hypot(vx, vy);
    const limit = clamp(speed, 0.3 * Math.sqrt(GM_SUN / r), 1.22 * Math.sqrt(GM_SUN / r)) / (speed || 1);
    vx *= limit;
    vy *= limit;
    const next = [y[0], y[1], vx, vy];
    const ecc = lenz(next);
    // Keep to orbits that stay in view and do not graze the Sun.
    const semi = 1 / (2 / r - (vx * vx + vy * vy) / GM_SUN);
    const e1 = Math.hypot(ecc.x, ecc.y) / GM_SUN;
    if (e1 < 0.8 && semi * (1 + e1) < 2.4) sim.current = begin(next);
    redraw();
  };
  const onUp = () => {
    if (!aiming.current) return;
    aiming.current = false;
    setRunning(true);
  };

  return (
    <>
      <div style={{ background: INK.background }} className="grid md:grid-cols-2">
        <canvas
          ref={skyRef}
          className="h-[360px] w-full touch-none cursor-crosshair"
          role="img"
          aria-label="A planet on its orbit with the Runge–Lenz vector drawn from the Sun. Drag from the planet to throw it again."
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        <canvas
          ref={chartRef}
          className="h-[360px] w-full"
          role="img"
          aria-label="The direction of the Runge–Lenz vector against time: flat for an inverse-square force, a climbing staircase otherwise"
        />
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'kepler', label: 'exactly 1/r²' },
            { value: 'cube', label: '1/r² plus a little 1/r³' },
            { value: 'power', label: 'change the power' },
          ]}
          value={lawId}
          onValueChange={(id) => {
            setLawId(id);
            restart();
          }}
          aria-label="The law of force"
        />
        {lawId === 'cube' && (
          <LabeledSlider
            label="Extra pull: force × (1 + b/r), with r in AU"
            value={extra}
            displayValue={`b = ${fixed(extra, 3)} AU`}
            min={-0.05}
            max={0.1}
            step={0.002}
            onValueChange={(b) => {
              setExtra(b);
              restart(sim.current.y0);
            }}
          />
        )}
        {lawId === 'power' && (
          <LabeledSlider
            label="Force proportional to 1 over r to the power"
            value={power}
            displayValue={fixed(power, 2)}
            min={1.85}
            max={2.15}
            step={0.01}
            onValueChange={(p) => {
              setPower(p);
              restart(sim.current.y0);
            }}
          />
        )}
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(0.02)}
          rate={rate}
          onRate={setRate}
        >
          <ActionButton
            onClick={() => {
              restart();
              setRunning(true);
            }}
          >
            Reset
          </ActionButton>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(A.x / GM_SUN, 5)} label="A along x, in units of mk" tone={steady ? 'emerald' : 'rose'} />
          <DemoStat value={fixed(A.y / GM_SUN, 5)} label="A along y, in units of mk" tone={steady ? 'emerald' : 'rose'} />
          <DemoStat value={fixed(Math.hypot(A.x, A.y) / GM_SUN, 5)} label="length of A, in units of mk" tone={steady ? 'emerald' : 'rose'} />
          <DemoStat value={fixed(Math.hypot(e0.x, e0.y) / GM_SUN, 5)} label="the same at the start: the eccentricity" tone="teal" />
          <DemoStat value={fixed(sense * L, 4)} label="angular momentum per kg (AU²/year): constant for every law here" tone="emerald" />
          <DemoStat value={laps.length ? `${fixed(measured / DEG, 3)}°` : '—'} label={`turn of the orbit per lap, measured over ${laps.length} ${laps.length === 1 ? 'lap' : 'laps'}`} tone="orange" />
          <DemoStat value={Number.isFinite(predicted) ? `${fixed(predicted / DEG, 3)}°` : '—'} label="turn per lap, exact radial integral" tone="teal" />
          <DemoStat
            value={lawId === 'cube' ? `${fixed(cubeAdvance(law.beta, L) / DEG, 3)}°` : lawId === 'kepler' ? '0.000°' : `${fixed(360 * (1 / Math.sqrt(3 - power) - 1), 3)}°`}
            label={lawId === 'power' ? 'simple formula for nearly circular orbits' : 'closed formula'}
            tone="teal"
          />
        </div>
        <DemoCallout>
          {lawId === 'kepler' &&
            'A is worked out afresh at every instant from where the planet is and how it is moving, and it always comes out the same: pointing at the closest approach, with length mk times the eccentricity. Since it cannot turn, neither can the ellipse. Now change the law.'}
          {lawId === 'cube' &&
            'The same recipe no longer gives a constant. A swings back and forth within each lap and does not come all the way back, and the ellipse turns into a rosette. Energy and angular momentum are as constant as before: only the extra law was special to 1/r².'}
          {lawId === 'power' &&
            'Any power other than 2 makes the orbit turn: forwards when the force falls off faster than 1/r², backwards when it falls off more slowly. The fixed ellipses of the planets are a sensitive test of the 2.'}
        </DemoCallout>
        <DemoCallout tone="teal">
          The perihelion of Mercury advances by about 574 seconds of arc per century, seen against the
          stars. The pulls of the other planets account for about 531. The remaining 43 were unexplained until general relativity (1915), in which the Sun’s attraction is not quite inverse-square.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>planet and its path</Key>
          <Key colour={INK.conserved}>
            A = p × L − mk r̂, drawn from the Sun (k = GMm), where it is conserved; fuchsia where it is not
          </Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.text}>each closest approach</Key>
          <Key colour={INK.exact} dashed>
            predicted turn
          </Key>
        </Legend>
        <DemoNote>
          One point planet and a fixed Sun of the true mass; the altered laws are exaggerated so that the turn can be seen, and the changed
          power keeps the true strength at 1 AU. With a planet of mass m the force is k/r² with k = GMm, and the readouts divide A by mk, which leaves a pure number. Stepped with RK4 at 1/3000 of a
          year.
        </DemoNote>
      </DemoControls>
    </>
  );
}
