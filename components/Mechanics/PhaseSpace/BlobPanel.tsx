'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  type Blob,
  type BlobShape,
  type Grid,
  type System,
  advanceBlob,
  blobOutline,
  blobReturnError,
  cellsTouched,
  levelCurves,
  hamiltonianOf,
  makeBlob,
  polygonArea,
  polygonLength,
  refineBlob,
  springSystem,
} from '@/lib/mechanics/hamiltonian';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp, useRedraw, useStepBudget } from '../Oscillations/shared';
import { CONTOUR, DEG, PENDULUM, PENDULUM_OMEGA, PENDULUM_TOP, SEPARATRIX, TWO_PI, clipped, degrees, strokeCurves, yInv } from './shared';

/**
 * Liouville's theorem: a blob of initial states carried by Hamilton's
 * equations. Vertices are leapfrogged (exactly area-preserving and
 * reversible); where the boundary stretches, new vertices are placed on the
 * original outline and run forward from the start. Friction uses Runge–Kutta.
 */

const H = 1 / 240;
const LIMIT = 10000;
const MARGIN = { left: 50, right: 24, top: 12, bottom: 38 };
const COARSE = INK.other;

type Which = 'pendulum' | 'spring';
type Tool = BlobShape | 'draw';

interface Scene {
  system: System;
  unitP: number;
  q: [number, number];
  p: [number, number];
  qTicks: number[];
  pTicks: number[];
  fmtQ: (q: number) => string;
  qLabel: string;
  pLabel: string;
  areaUnit: string;
  period: number;
  contours: number[][][];
  separatrix: number[][];
  grid: Grid;
  places: { label: string; q: number; p: number }[];
}

function makeScene(which: Which): Scene {
  const pendulum = which === 'pendulum';
  const system = pendulum ? PENDULUM : springSystem(4, 1);
  const q: [number, number] = pendulum ? [-Math.PI, Math.PI] : [-2, 2];
  const p: [number, number] = pendulum ? [-27, 27] : [-4, 4];
  const energy = hamiltonianOf(system);
  const spacing = pendulum ? PENDULUM_TOP / 4 : 1.5;
  const levels: number[] = [];
  for (let k = 1; k <= 12; k++) if (!pendulum || k !== 4) levels.push(k * spacing);
  const unitP = pendulum ? PENDULUM.inertia * PENDULUM_OMEGA : 2;
  return {
    system,
    unitP,
    q,
    p,
    qTicks: pendulum ? [-180, -90, 0, 90, 180].map((d) => d * DEG) : [-2, -1, 0, 1, 2],
    pTicks: pendulum ? [-20, -10, 0, 10, 20] : [-4, -2, 0, 2, 4],
    fmtQ: pendulum ? degrees : (v) => fixed(v, 0),
    qLabel: pendulum ? 'angle θ' : 'position q (m)',
    pLabel: pendulum ? 'angular momentum p (kg·m²/s)' : 'momentum p (kg·m/s)',
    areaUnit: 'J·s',
    period: pendulum ? TWO_PI : 0,
    contours: levelCurves(energy, q, p, 110, 100, levels),
    separatrix: pendulum ? levelCurves(energy, q, p, 200, 160, [PENDULUM_TOP])[0] : [],
    grid: pendulum
      ? { qLo: q[0], qHi: q[1], nq: 48, pLo: p[0], pHi: p[1], np: 40 }
      : { qLo: q[0], qHi: q[1], nq: 48, pLo: p[0], pHi: p[1], np: 40 },
    places: pendulum
      ? [
          { label: 'Off centre', q: 1.3, p: 0 },
          { label: 'At the bottom', q: 0, p: 0 },
          { label: 'Straddling the separatrix', q: 0, p: 2 * unitP },
          { label: 'At the top', q: Math.PI, p: 0 },
          { label: 'Whirling', q: -1.5, p: 22.5 },
        ]
      : [
          { label: 'Off centre', q: 1.1, p: 0 },
          { label: 'At the centre', q: 0, p: 0 },
        ],
  };
}

const SCENES: Record<Which, Scene> = { pendulum: makeScene('pendulum'), spring: makeScene('spring') };

/** Does a closed outline cross itself? */
function crossesItself(points: [number, number][]): boolean {
  const n = points.length;
  const side = (a: [number, number], b: [number, number], c: [number, number]) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const a = points[i];
      const b = points[i + 1];
      const c = points[j];
      const d = points[(j + 1) % n];
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
    }
  }
  return false;
}

interface Sample {
  t: number;
  area: number;
  coarse: number;
}

export function BlobPanel() {
  const [which, setWhich] = useState<Which>('pendulum');
  const [tool, setTool] = useState<Tool>('disc');
  const [size, setSize] = useState(0.4);
  const [running, setRunning] = useState(false);
  const [back, setBack] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [friction, setFriction] = useState(false);
  const [gamma, setGamma] = useState(0.1);
  const [coarse, setCoarse] = useState(false);
  const [message, setMessage] = useState('');
  const [tick, redraw] = useRedraw();

  const scene = SCENES[which];
  const { system, unitP } = scene;
  const rate = friction ? gamma : 0;
  const outline = useRef<[number, number][]>(blobOutline('disc', 1.3, 0, 0.4, 0.4 * SCENES.pendulum.unitP));
  const centre = useRef({ q: 1.3, p: 0 });
  const blob = useRef<Blob>(makeBlob(outline.current));
  const history = useRef<Sample[]>([]);
  const longest = useRef(0);
  const pending = useRef(false);
  const sketch = useRef<[number, number][] | null>(null);
  const dragging = useRef(false);
  const budget = useStepBudget(H);

  /** Start again from the current outline. */
  const restart = (points = outline.current) => {
    outline.current = points;
    blob.current = makeBlob(points);
    history.current = [];
    longest.current = 0;
    pending.current = false;
    setBack(false);
    setMessage('');
    redraw();
  };

  const setShape = (shape: Tool, q: number, p: number, half: number, target: Scene = scene) => {
    if (shape === 'draw') return;
    centre.current = { q, p };
    restart(blobOutline(shape, q, p, half, half * target.unitP));
  };

  const step = (n: number) => {
    const b = blob.current;
    let steps = n;
    if (back) {
      steps = -Math.min(n, b.steps);
      advanceBlob(b, system, H, steps, rate);
      const t = b.steps * H;
      while (history.current.length && history.current[history.current.length - 1].t > t) history.current.pop();
      if (b.steps === 0) {
        setRunning(false);
        setBack(false);
        const error = blobReturnError(b, 1, unitP);
        setMessage(
          error < 1e-6
            ? 'Back at the start: every point of the tangle has returned to the outline it came from, to better than one part in a million. Nothing had been lost; it had only been spread out.'
            : `Back at the start, to within ${sig(error, 2)} of the original outline. ${
                rate ? 'Running friction backwards' : 'Stretching as violent as this'
              } magnifies the rounding in the last digits.`,
        );
      }
      redraw();
      return;
    }
    // Do not move on until the boundary has enough vertices to be trusted.
    if (!pending.current) advanceBlob(b, system, H, steps, rate);
    const from = performance.now();
    const perVertex = Math.max(1e-4, b.steps * 2e-5 * (rate ? 3 : 1)); // ms
    let again = true;
    while (again && performance.now() - from < 5) {
      const n0 = b.q.length;
      const maxEdge = n0 < 4000 ? 0.015 : n0 < 7000 ? 0.03 : 0.06;
      const r = refineBlob(b, system, H, 1, unitP, maxEdge, {
        gamma: rate,
        budget: Math.max(8, Math.round(2 / perVertex)),
        limit: LIMIT,
      });
      if (r.exhausted || b.q.length >= LIMIT) {
        setRunning(false);
        setMessage(
          r.exhausted
            ? 'Stopped: neighbouring points have been pulled apart from a first separation smaller than the sixteen digits a computer keeps, so the finest filaments can no longer be followed. The theorem has no such limit. Reverse time, or reset.'
            : 'Stopped: the boundary now needs more points than this page is willing to move. The area below is still the one you started with. Reverse time, or reset.',
        );
        again = false;
        pending.current = false;
        break;
      }
      again = r.more;
    }
    pending.current = again;
    const t = b.steps * H;
    longest.current = Math.max(longest.current, t);
    const last = history.current[history.current.length - 1];
    if (!pending.current && (!last || t - last.t > 0.1)) {
      history.current.push({
        t,
        area: polygonArea(b.q, b.p) / b.area0,
        coarse: cellsTouched(b.q, b.p, scene.grid, scene.period).count,
      });
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    if (dragging.current) return;
    const n = budget(dt * speed);
    if (n > 0) step(n);
  }, running);

  const b = blob.current;
  const t = b.steps * H;
  const area = polygonArea(b.q, b.p);
  const predicted = b.area0 * Math.exp(-rate * t);
  const stretch = polygonLength(b.q, b.p, 1, unitP) / polygonLength(outline.current.map((v) => v[0]), outline.current.map((v) => v[1]), 1, unitP);
  const { grid } = scene;
  const cellArea = ((grid.qHi - grid.qLo) / grid.nq) * ((grid.pHi - grid.pLo) / grid.np);
  const touched = coarse ? cellsTouched(b.q, b.p, grid, scene.period) : null;

  const planeRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, scene.q, scene.p, MARGIN);
      drawAxes(ctx, plot, scene.qTicks, scene.pTicks, {
        xLabel: scene.qLabel,
        yLabel: scene.pLabel,
        fmtX: scene.fmtQ,
        fmtY: (p) => fixed(p, 0),
      });
      for (const curves of scene.contours) strokeCurves(ctx, plot, curves, CONTOUR, 1);
      if (scene.separatrix.length) strokeCurves(ctx, plot, scene.separatrix, SEPARATRIX, 1, [6, 4]);
      if (touched) {
        const w = plot.width / grid.nq;
        const h = plot.height / grid.np;
        ctx.fillStyle = 'rgba(163, 230, 53, 0.2)';
        for (let j = 0; j < grid.np; j++) {
          for (let i = 0; i < grid.nq; i++) {
            if (touched.cells[j * grid.nq + i]) ctx.fillRect(plot.left + i * w + 0.5, plot.top + plot.height - (j + 1) * h + 0.5, w - 1, h - 1);
          }
        }
      }
      const path = (qs: ArrayLike<number>, ps: ArrayLike<number>) => {
        const shape = new Path2D();
        for (let i = 0; i < qs.length; i++) {
          if (i) shape.lineTo(plot.x(qs[i]), plot.y(ps[i]));
          else shape.moveTo(plot.x(qs[i]), plot.y(ps[i]));
        }
        shape.closePath();
        return shape;
      };
      const paint = (shape: Path2D, lo: number, hi: number, fill: string, stroke: string, dash: number[] = []) => {
        clipped(ctx, plot, () => {
          const turns: number[] = [];
          if (scene.period) {
            for (let k = Math.ceil((lo - scene.q[1]) / scene.period); k <= Math.floor((hi - scene.q[0]) / scene.period); k++) turns.push(k);
          } else turns.push(0);
          for (const k of turns) {
            ctx.save();
            ctx.translate(-(k * scene.period * plot.width) / (scene.q[1] - scene.q[0]), 0);
            ctx.fillStyle = fill;
            ctx.fill(shape);
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 1;
            ctx.setLineDash(dash);
            ctx.stroke(shape);
            ctx.restore();
          }
        });
      };
      const extent = (qs: ArrayLike<number>): [number, number] => {
        let lo = Infinity;
        let hi = -Infinity;
        for (let i = 0; i < qs.length; i++) {
          lo = Math.min(lo, qs[i]);
          hi = Math.max(hi, qs[i]);
        }
        return [lo, hi];
      };
      const q0 = outline.current.map((v) => v[0]);
      const p0 = outline.current.map((v) => v[1]);
      if (b.steps) paint(path(q0, p0), ...extent(q0), 'transparent', INK.dim, [4, 4]);
      paint(path(b.q, b.p), ...extent(b.q), 'rgba(251, 146, 60, 0.55)', INK.body);
      if (sketch.current && sketch.current.length > 1) {
        const points = sketch.current;
        drawCurve(ctx, plot, points, INK.text, 2);
        disc(ctx, plot.x(points[0][0]), plot.y(points[0][1]), 4, INK.text);
      }
      label(ctx, `t = ${fixed(t, 1)} s${back ? ', running backwards' : ''}`, plot.left + 8, plot.top + 14, INK.text);
    },
    [tick, which, coarse, back],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const list = history.current;
      const cells0 = Math.max(1, cellsTouched(outline.current.map((v) => v[0]), outline.current.map((v) => v[1]), grid, scene.period).count);
      const most = coarse ? list.reduce((m, s) => Math.max(m, s.coarse / cells0), 1.25) * 1.1 : 1.25;
      const end = Math.max(20, longest.current);
      const plot = makePlot(width, height, [0, end], [0, most], { left: 50, right: 24, top: 12, bottom: 38 });
      const everyT = end > 80 ? 20 : end > 40 ? 10 : 5;
      const xTicks = Array.from({ length: Math.floor(end / everyT) + 1 }, (_, i) => i * everyT);
      const yTicks = most < 2 ? [0, 0.5, 1] : Array.from({ length: Math.floor(most) + 1 }, (_, i) => i).filter((i) => most < 8 || i % 5 === 0);
      drawAxes(ctx, plot, xTicks, yTicks, {
        xLabel: 'time (s)',
        yLabel: 'area ÷ area at start',
        fmtX: (v) => `${v}`,
        fmtY: (v) => fixed(v, most < 2 ? 1 : 0),
      });
      const formula: [number, number][] = Array.from({ length: 81 }, (_, i) => [(end * i) / 80, Math.exp((-rate * end * i) / 80)]);
      if (coarse) drawCurve(ctx, plot, [[0, 1], ...list.map((s): [number, number] => [s.t, s.coarse / cells0])], COARSE, 2);
      drawCurve(ctx, plot, [[0, 1], ...list.map((s): [number, number] => [s.t, s.area])], INK.conserved, 3);
      drawCurve(ctx, plot, formula, INK.exact, 1.5, [5, 5]);
    },
    [tick, which, coarse, friction, gamma],
  );

  const where = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [x, y] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, scene.q, scene.p, MARGIN);
    return [clamp(plot.xInv(x), scene.q[0], scene.q[1]), clamp(yInv(plot, y), scene.p[0] * 0.97, scene.p[1] * 0.97)];
  };

  const ratio = area / b.area0;
  let story: React.ReactNode;
  if (message) story = message;
  else if (b.steps === 0)
    story = 'The blob is everything you are unsure about: any state inside it could be the true one. Press Play and let every state in it move by Hamilton’s equations.';
  else if (friction)
    story = `With friction the area is ${fixed(ratio * 100, 2)}% of what it was; the rule e^(−γt) says ${fixed((predicted / b.area0) * 100, 2)}%. Friction squeezes phase space, and everything drains towards the stable points.`;
  else if (which === 'spring')
    story = 'Every state on a spring takes the same time to go round, so the blob turns about the centre without changing shape, let alone area.';
  else if (coarse)
    story = `The boundary is ${fixed(stretch, 1)} times as long as it was and the blob touches more and more cells, yet its true area has not changed. Looked at coarsely it seems to spread; looked at exactly it never does.`;
  else story = `The boundary is ${fixed(stretch, 1)} times as long as it was, and the area, compared with the start, is ${fixed(ratio, 4)}. The flow shears and winds like an incompressible fluid.`;

  return (
    <div>
      <canvas
        ref={planeRef}
        className="h-[380px] w-full cursor-crosshair touch-none sm:h-[440px]"
        role="img"
        aria-label={`Phase plane with a blob of initial states after ${fixed(t, 1)} seconds. ${tool === 'draw' ? 'Draw a closed outline.' : 'Drag to place the blob.'}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          const at = where(e);
          if (tool === 'draw') {
            sketch.current = [at];
            redraw();
          } else setShape(tool, at[0], at[1], size);
        }}
        onPointerMove={(e) => {
          if (!dragging.current) return;
          const at = where(e);
          if (tool === 'draw') {
            const points = sketch.current;
            if (!points) return;
            const last = points[points.length - 1];
            if (Math.hypot(at[0] - last[0], (at[1] - last[1]) / unitP) > 0.03 && points.length < 600) points.push(at);
            redraw();
          } else setShape(tool, at[0], at[1], size);
        }}
        onPointerUp={() => {
          if (!dragging.current) return;
          dragging.current = false;
          if (tool === 'draw') {
            const points = sketch.current ?? [];
            sketch.current = null;
            if (points.length < 8) {
              setMessage('Draw a closed outline: press, go round, and let go near where you began.');
              redraw();
              return;
            }
            if (crossesItself(points)) {
              setMessage('That outline crosses itself, so it has no clear inside. Try again without crossing your own line.');
              redraw();
              return;
            }
            centre.current = { q: points[0][0], p: points[0][1] };
            restart(points);
          }
          setRunning(true);
        }}
        onPointerCancel={() => {
          dragging.current = false;
          sketch.current = null;
        }}
      />
      <canvas
        ref={chartRef}
        className="h-[190px] w-full border-t border-white/10"
        role="img"
        aria-label="Area of the blob divided by its starting area, against time"
      />
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup
            options={[
              { value: 'pendulum', label: 'Pendulum' },
              { value: 'spring', label: 'Mass on a spring' },
            ]}
            value={which}
            onValueChange={(next: Which) => {
              setWhich(next);
              setRunning(false);
              const at = SCENES[next].places[0];
              setShape(tool === 'draw' ? 'disc' : tool, at.q, at.p, size, SCENES[next]);
              if (tool === 'draw') setTool('disc');
            }}
            aria-label="System"
          />
          <OptionGroup
            options={[
              { value: 'disc', label: 'Disc' },
              { value: 'square', label: 'Square' },
              { value: 'strip', label: 'Thin strip' },
              { value: 'draw', label: 'Draw your own' },
            ]}
            value={tool}
            onValueChange={(next: Tool) => {
              setTool(next);
              if (next === 'draw') {
                setRunning(false);
                setMessage('Now draw a closed outline on the phase plane.');
              } else setShape(next, centre.current.q, centre.current.p, size);
            }}
            aria-label="Shape of the blob"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {scene.places.map((at) => (
            <ActionButton
              key={at.label}
              onClick={() => {
                const shape = tool === 'draw' ? 'disc' : tool;
                setTool(shape);
                setShape(shape, at.q, at.p, size);
                setRunning(true);
              }}
            >
              {at.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} primary={!running}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => step(24)} disabled={running}>
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setMessage('');
              pending.current = false;
              setBack((v) => !v);
              setRunning(true);
            }}
            disabled={b.steps === 0}
          >
            {back ? 'Run forwards' : 'Reverse time'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              restart();
            }}
          >
            Reset
          </ActionButton>
          <OptionGroup
            options={[
              { value: 0.25, label: '¼×' },
              { value: 1, label: '1×' },
              { value: 4, label: '4×' },
            ]}
            value={speed}
            onValueChange={setSpeed}
            aria-label="Playback speed"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={coarse} onPressedChange={setCoarse} tone="emerald">
            Coarse grid
          </ToggleButton>
          <ToggleButton
            pressed={friction}
            onPressedChange={(on) => {
              setFriction(on);
              restart();
            }}
            tone="rose"
          >
            Friction
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Size of the blob"
            value={size}
            displayValue={`± ${fixed(size, 2)} ${which === 'pendulum' ? 'rad' : 'm'}`}
            min={0.1}
            max={0.7}
            step={0.05}
            onValueChange={(value) => {
              setSize(value);
              setShape(tool, centre.current.q, centre.current.p, value);
            }}
            disabled={tool === 'draw'}
          />
          {friction && (
            <LabeledSlider
              label="Friction rate γ"
              value={gamma}
              displayValue={`${fixed(gamma, 2)} per second`}
              min={0.02}
              max={0.5}
              step={0.02}
              onValueChange={(value) => {
                setGamma(value);
                restart();
              }}
            />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(area, 4)} ${scene.areaUnit}`} label="area of the blob now" tone="emerald" />
          <DemoStat
            value={`${fixed(predicted, 4)} ${scene.areaUnit}`}
            label={friction ? 'predicted: starting area × e^(−γt)' : 'predicted: the starting area'}
            tone="teal"
          />
          <DemoStat value={`× ${fixed(stretch, 2)}`} label="length of its boundary since the start" tone="orange" />
          <DemoStat value={b.q.length.toLocaleString('en-US')} label="points on the boundary" />
          {touched && (
            <DemoStat value={`${fixed(touched.count * cellArea, 2)} ${scene.areaUnit}`} label={`area of the ${touched.count} cells it touches`} tone="emerald" />
          )}
        </div>
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.body}>the blob of states</Key>
          <Key colour={INK.dim} dashed>
            where it began
          </Key>
          <Key colour={INK.conserved}>its area</Key>
          <Key colour={INK.exact} dashed>
            prediction
          </Key>
          {coarse && <Key colour={COARSE}>cells touched, compared with the start</Key>}
        </Legend>
        <DemoNote>
          Position times momentum has the units of joule-seconds, so that is the unit of area. The pendulum is 1 kg on a massless 2 m rod; the
          spring is 4 N/m with a 1 kg mass. Every point of the boundary is stepped 240 times a second, by leapfrog without friction and
          Runge–Kutta with it, and where the boundary stretches new points are put on the original outline and run forward from the start. The
          area is that of the polygon they make, good to a part in a thousand or better; its last digits flicker because a polygon cuts the corners
          of a curve. Friction is a force −γp.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
