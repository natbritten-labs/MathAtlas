'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import type { Vec2 } from '@/lib/mechanics/vec';
import {
  BEAD_DT,
  beadEnergy,
  beadSpeed,
  dropSpeed,
  makeBead,
  normalForce,
  normalForceFromRelease,
  splineCurve,
  stepBead,
  type BeadState,
} from '@/lib/mechanics/energy';
import { INK, MONO, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp, dashedLine, useStepBudget } from './shared';

/**
 * A roller-coaster track through draggable control points, with a cart
 * released from rest. The physics is `stepBead` in lib/mechanics/energy.ts:
 * the constraint is exact (x is the coordinate), the integrator is classical
 * Runge–Kutta at 0.1 ms, and nothing is renormalised, so the flat total in the
 * readout is a measurement.
 */

const WORLD_W = 20; // metres
const WORLD_H = 7.5;
const X_LEFT = 0.5;
const X_RIGHT = 19.5;
const MASS_MAX = 4;
const BINS = 320;
const SCAN = 400;

type PresetId = 'valley' | 'hills' | 'bump' | 'three';

// Real carts cannot take sharp corners at speed, so the shapes are gentle: the
// push of the track stays under about five times the cart's weight, and only
// the bump is sharp enough that the rails would have to pull.
const PRESETS: { value: PresetId; label: string; points: Vec2[]; release: number }[] = [
  {
    value: 'valley',
    label: 'A valley',
    points: [
      { x: 0.5, y: 7 },
      { x: 5, y: 3.4 },
      { x: 10, y: 1.4 },
      { x: 15, y: 3.4 },
      { x: 19.5, y: 7 },
    ],
    release: 1.5,
  },
  {
    value: 'hills',
    label: 'Hill, valley, hill',
    points: [
      { x: 0.5, y: 6.2 },
      { x: 3.5, y: 3.6 },
      { x: 7, y: 2.6 },
      { x: 10.5, y: 4.6 },
      { x: 14, y: 2.6 },
      { x: 17.5, y: 3.6 },
      { x: 19.5, y: 6.2 },
    ],
    release: 2.2,
  },
  {
    value: 'bump',
    label: 'Ramp into a bump',
    points: [
      { x: 0.5, y: 7 },
      { x: 5, y: 3.2 },
      { x: 9, y: 2.2 },
      { x: 11.5, y: 3.4 },
      { x: 14.5, y: 2.2 },
      { x: 19.5, y: 6 },
    ],
    release: 1,
  },
  {
    value: 'three',
    label: 'Small hill, then a bigger one',
    points: [
      { x: 0.5, y: 5.8 },
      { x: 4, y: 3.8 },
      { x: 7, y: 3.3 },
      { x: 10, y: 4.7 },
      { x: 13, y: 3.2 },
      { x: 17.3, y: 6.9 },
      { x: 19.5, y: 6.3 },
    ],
    release: 1.5,
  },
];

interface View {
  scale: number;
  px: (x: number) => number;
  py: (y: number) => number;
  wx: (px: number) => number;
  wy: (py: number) => number;
}

function makeView(width: number, height: number): View {
  const left = 30;
  const scale = Math.min((width - left - 8) / WORLD_W, (height - 22) / WORLD_H);
  const ox = left + (width - left - 8 - scale * WORLD_W) / 2;
  const oy = height - 12;
  return {
    scale,
    px: (x) => ox + scale * x,
    py: (y) => oy - scale * y,
    wx: (px) => (px - ox) / scale,
    wy: (py) => (oy - py) / scale,
  };
}

type Drag = { kind: 'point'; index: number } | { kind: 'cart' } | { kind: 'probe' };

export function BuildATrack() {
  const [preset, setPreset] = useState<PresetId | 'custom'>('three');
  const [points, setPoints] = useState<Vec2[]>(PRESETS[3].points);
  const [releaseX, setReleaseX] = useState(PRESETS[3].release);
  const [mass, setMass] = useState(2);
  const [friction, setFriction] = useState(0);
  const [zero, setZero] = useState(0);
  const [showVelocity, setShowVelocity] = useState(true);
  const [showNormal, setShowNormal] = useState(true);
  const [showWeight, setShowWeight] = useState(false);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [probe, setProbe] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [frame, setFrame] = useState(0);

  const bead = useRef<BeadState>(makeBead(PRESETS[3].release));
  const turns = useRef<Vec2[]>([]);
  const passSpeed = useRef<Float32Array>(new Float32Array(BINS).fill(NaN));
  const drag = useRef<Drag | null>(null);
  const budget = useStepBudget(BEAD_DT);

  const track = useMemo(() => splineCurve(points), [points]);
  const params = { mass, friction };
  const releaseHeight = track.y(releaseX);

  const restart = (x: number) => {
    bead.current = makeBead(x);
    turns.current = [];
    passSpeed.current.fill(NaN);
    setFrame((f) => f + 1);
  };

  const advance = (steps: number) => {
    const b = bead.current;
    for (let i = 0; i < steps; i++) {
      const before = b.v;
      stepBead(track, b, params, BEAD_DT);
      if (before !== 0 && before * b.v <= 0) {
        turns.current.push({ x: b.x, y: track.y(b.x) });
        if (turns.current.length > 12) turns.current.shift();
      }
      if ((i & 7) === 0) {
        const bin = Math.round(((b.x - X_LEFT) / (X_RIGHT - X_LEFT)) * (BINS - 1));
        if (bin >= 0 && bin < BINS) passSpeed.current[bin] = beadSpeed(track, b);
      }
    }
    setFrame((f) => f + 1);
  };

  useAnimationLoop(
    (dt) => advance(Math.min(4000, budget(dt * (slow ? 0.25 : 1)))),
    running && !dragging && !bead.current.atRest,
  );

  // What energy conservation alone says about the track, before the cart has moved:
  // where the rails would have to pull, and where they push hardest.
  const forecast = useMemo(() => {
    const pulls: [number, number][] = [];
    let open: number | null = null;
    let hardest = { x: releaseX, force: 0 };
    for (let i = 0; i <= SCAN; i++) {
      const x = X_LEFT + ((X_RIGHT - X_LEFT) * i) / SCAN;
      const n = normalForceFromRelease(track, x, releaseHeight, 1);
      if (n > hardest.force) hardest = { x, force: n };
      if (n < 0 && open === null) open = x;
      if (!(n < 0) && open !== null) {
        pulls.push([open, x]);
        open = null;
      }
    }
    if (open !== null) pulls.push([open, X_RIGHT]);
    return { pulls, hardest };
  }, [track, releaseX, releaseHeight]);

  const b = bead.current;
  const energy = beadEnergy(track, b, params, zero);
  const speed = beadSpeed(track, b);
  const height = track.y(b.x);
  const predicted = dropSpeed(releaseHeight - height);
  const push = normalForce(track, b.x, b.v, mass);
  const weight = mass * G_EARTH;
  const startEnergy = mass * G_EARTH * (releaseHeight - zero);

  // --- The scene -------------------------------------------------------------------------

  const sceneRef = useCanvas(
    (ctx, width, heightPx) => {
      const view = makeView(width, heightPx);
      const { px, py, scale } = view;
      const x0 = px(0);
      const x1 = px(WORLD_W);

      // Height scale.
      ctx.font = MONO;
      for (let h = 0; h <= WORLD_H; h += 2) {
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, py(h));
        ctx.lineTo(x1, py(h));
        ctx.stroke();
        label(ctx, `${h} m`, x0 - 4, py(h), INK.dim, 'right');
      }

      // The zero of potential energy and the release height.
      dashedLine(ctx, x0, py(zero), x1, py(zero), INK.potential, 1, [2, 4]);
      label(ctx, 'U = 0 here', x1 - 4, py(zero) - 8, INK.potential, 'right');
      dashedLine(ctx, x0, py(releaseHeight), x1, py(releaseHeight), INK.conserved, 1.5);
      label(
        ctx,
        `release height ${fixed(releaseHeight, 2)} m`,
        x1 - 4,
        py(releaseHeight) - 9,
        INK.conserved,
        'right',
      );

      // The track, filled underneath.
      const outline = (from: number, to: number) => {
        ctx.beginPath();
        const n = Math.max(2, Math.ceil(((to - from) / (X_RIGHT - X_LEFT)) * 240));
        for (let i = 0; i <= n; i++) {
          const x = from + ((to - from) * i) / n;
          if (i === 0) ctx.moveTo(px(x), py(track.y(x)));
          else ctx.lineTo(px(x), py(track.y(x)));
        }
      };
      outline(X_LEFT, X_RIGHT);
      ctx.lineTo(px(X_RIGHT), py(0));
      ctx.lineTo(px(X_LEFT), py(0));
      ctx.closePath();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
      ctx.fill();
      outline(X_LEFT, X_RIGHT);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Stretches where the rails would have to pull the cart down.
      for (const [from, to] of forecast.pulls) {
        outline(from, to);
        ctx.strokeStyle = INK.heat;
        ctx.lineWidth = 5;
        ctx.stroke();
        const mid = (from + to) / 2;
        label(ctx, 'track would have to pull', px(mid), py(track.y(mid)) - 16, INK.heat, 'center');
      }
      if (forecast.hardest.force > 1.05 * G_EARTH) {
        const hx = forecast.hardest.x;
        label(
          ctx,
          `pushes hardest: ${fixed(forecast.hardest.force / G_EARTH, 1)} × weight`,
          clamp(px(hx), x0 + 80, x1 - 80),
          py(track.y(hx)) + 16,
          INK.force,
          'center',
        );
      }

      // Where the cart has turned round so far.
      for (const turn of turns.current) {
        ctx.strokeStyle = INK.conserved;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px(turn.x) - 7, py(turn.y));
        ctx.lineTo(px(turn.x) + 7, py(turn.y));
        ctx.stroke();
      }

      // Control points.
      points.forEach((p) => {
        disc(ctx, px(p.x), py(p.y), 6, INK.background);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px(p.x), py(p.y), 6, 0, 2 * Math.PI);
        ctx.stroke();
      });

      // The probe: a place on the track to compare prediction with what the cart did there.
      if (probe !== null) {
        const hy = track.y(probe);
        dashedLine(ctx, px(probe), py(WORLD_H), px(probe), py(hy), INK.exact, 1, [3, 3]);
        disc(ctx, px(probe), py(hy), 4, INK.exact);
        const drop = releaseHeight - hy;
        const bin = Math.round(((probe - X_LEFT) / (X_RIGHT - X_LEFT)) * (BINS - 1));
        const seen = passSpeed.current[bin];
        const align: CanvasTextAlign = px(probe) > (x0 + x1) / 2 ? 'right' : 'left';
        const tx = px(probe) + (align === 'left' ? 8 : -8);
        const ty = Math.max(py(WORLD_H) + 10, py(releaseHeight) - 44);
        label(
          ctx,
          drop >= 0 ? `drop ${fixed(drop, 2)} m → √(2gΔh) = ${fixed(dropSpeed(drop), 3)} m/s` : 'above the release height: out of reach',
          tx,
          ty,
          INK.exact,
          align,
        );
        label(
          ctx,
          Number.isFinite(seen) ? `cart’s speed here: ${fixed(seen, 3)} m/s` : 'the cart has not been here yet',
          tx,
          ty + 16,
          INK.body,
          align,
        );
      }

      // The cart, with its arrows.
      const p = track.dy(b.x);
      const root = Math.sqrt(1 + p * p);
      const nx = -p / root;
      const ny = 1 / root;
      const cx = px(b.x) + nx * 9;
      const cy = py(height) - ny * 9;
      const perG = 0.8 * scale; // pixels of arrow per weight of force
      if (showWeight) arrow(ctx, cx, cy, 0, perG, INK.force, 2);
      if (showNormal) {
        const n = push / weight;
        arrow(ctx, cx, cy, nx * n * perG, -ny * n * perG, push < 0 ? INK.heat : INK.force, 2);
      }
      if (showVelocity) {
        const perSpeed = 0.14 * scale;
        arrow(ctx, cx, cy, b.v * perSpeed, -b.v * p * perSpeed, INK.velocity, 2.5);
      }
      disc(ctx, cx, cy, 9, INK.bodySoft);
      disc(ctx, cx, cy, 6.5, INK.body);
      if (push < 0) label(ctx, 'the rails are pulling', cx, cy - 22, INK.heat, 'center');
      if (b.t === 0) label(ctx, 'drag the cart to choose where it starts', cx + 14, cy - 14, INK.dim);
    },
    [frame, points, releaseX, zero, mass, probe, showVelocity, showNormal, showWeight, forecast],
  );

  // --- The energy bars -------------------------------------------------------------------

  const barsRef = useCanvas(
    (ctx, width, heightPx) => {
      const top = 26;
      const bottom = heightPx - 40;
      const lo = -MASS_MAX * G_EARTH * zero;
      const hi = MASS_MAX * G_EARTH * (WORLD_H - zero);
      const y = (joules: number) => bottom - ((joules - lo) / (hi - lo)) * (bottom - top);
      const left = 44;
      const slot = (width - left - 8) / 4;
      ctx.font = MONO;
      for (const tick of [-200, -100, 0, 100, 200]) {
        if (tick < lo - 1 || tick > hi + 1) continue;
        ctx.strokeStyle = tick === 0 ? INK.axis : INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, y(tick));
        ctx.lineTo(width - 8, y(tick));
        ctx.stroke();
        label(ctx, `${tick < 0 ? '−' : ''}${Math.abs(tick)}`, left - 5, y(tick), INK.dim, 'right');
      }
      label(ctx, 'energy, J', left, 12, INK.dim);
      const bars: { name: string; value: number; colour: string }[] = [
        { name: 'kinetic', value: energy.kinetic, colour: INK.kinetic },
        { name: 'potential', value: energy.potential, colour: INK.potential },
        { name: 'heat', value: energy.heat, colour: INK.heat },
      ];
      bars.forEach((bar, i) => {
        const cx = left + slot * (i + 0.5);
        const w = Math.min(46, slot * 0.62);
        const y0 = y(0);
        const y1 = y(bar.value);
        ctx.fillStyle = bar.colour;
        ctx.fillRect(cx - w / 2, Math.min(y0, y1), w, Math.max(1, Math.abs(y1 - y0)));
        label(ctx, bar.name, cx, bottom + 14, bar.colour, 'center');
        label(ctx, fixed(bar.value, 1), cx, bottom + 29, INK.text, 'center', MONO);
      });
      // The total: an outline, and a level line across all the bars.
      const cx = left + slot * 3.5;
      const w = Math.min(46, slot * 0.62);
      const yt = y(energy.total);
      ctx.strokeStyle = INK.conserved;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - w / 2, Math.min(y(0), yt), w, Math.max(1, Math.abs(yt - y(0))));
      dashedLine(ctx, left, yt, width - 8, yt, INK.conserved, 1.5);
      label(ctx, 'total', cx, bottom + 14, INK.conserved, 'center');
      label(ctx, fixed(energy.total, 1), cx, bottom + 29, INK.text, 'center', MONO);
    },
    [frame, zero, mass, friction],
  );

  // --- Pointer ---------------------------------------------------------------------------

  const worldAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [mx, my] = pointerPos(e);
    const view = makeView(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    return { view, mx, my, x: view.wx(mx), y: view.wy(my) };
  };

  const moveCart = (x: number) => {
    const next = clamp(x, X_LEFT + 0.05, X_RIGHT - 0.05);
    setReleaseX(next);
    restart(next);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { view, mx, my, x } = worldAt(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    const near = (wx: number, wy: number, r: number) => Math.hypot(view.px(wx) - mx, view.py(wy) - my) < r;
    const index = points.findIndex((p) => near(p.x, p.y, 18));
    if (near(bead.current.x, track.y(bead.current.x), 26) || near(releaseX, releaseHeight, 20)) {
      drag.current = { kind: 'cart' };
      setDragging(true);
      moveCart(x);
    } else if (index >= 0) {
      drag.current = { kind: 'point', index };
      setDragging(true);
    } else {
      drag.current = { kind: 'probe' };
      setProbe(clamp(x, X_LEFT, X_RIGHT));
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = worldAt(e);
    const d = drag.current;
    if (!d) {
      if (e.pointerType === 'mouse') setProbe(x >= X_LEFT && x <= X_RIGHT ? x : null);
      return;
    }
    if (d.kind === 'probe') setProbe(clamp(x, X_LEFT, X_RIGHT));
    else if (d.kind === 'cart') moveCart(x);
    else {
      const i = d.index;
      const last = points.length - 1;
      const nx = i === 0 ? X_LEFT : i === last ? X_RIGHT : clamp(x, points[i - 1].x + 1, points[i + 1].x - 1);
      const next = points.map((p, j) => (j === i ? { x: nx, y: clamp(y, 0.4, WORLD_H - 0.4) } : p));
      setPoints(next);
      setPreset('custom');
      restart(releaseX);
    }
  };

  const onPointerUp = () => {
    if (drag.current && drag.current.kind !== 'probe') setRunning(true);
    drag.current = null;
    setDragging(false);
  };

  const choosePreset = (id: PresetId) => {
    const chosen = PRESETS.find((p) => p.value === id) ?? PRESETS[0];
    setPreset(id);
    setPoints(chosen.points);
    setReleaseX(chosen.release);
    restart(chosen.release);
    setRunning(true);
  };

  const changeMass = (next: number) => {
    // The motion does not depend on the mass; every energy, the heat included, is proportional to it.
    bead.current.heat *= next / mass;
    setMass(next);
  };

  const lastTurns = turns.current.slice(-4).map((t) => fixed(t.y, 2));
  const mechanicalLost = startEnergy - energy.mechanical;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_240px]">
        <canvas
          ref={sceneRef}
          className="h-[220px] w-full cursor-pointer touch-none sm:h-[340px]"
          role="img"
          aria-label={`A roller-coaster track with a ${fixed(mass, 1)} kilogram cart released from ${fixed(releaseHeight, 2)} metres, now at height ${fixed(height, 2)} metres moving at ${fixed(speed, 2)} metres per second`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={() => {
            if (!drag.current) setProbe(null);
          }}
        />
        <canvas
          ref={barsRef}
          className="h-[210px] w-full border-t lg:h-[340px] lg:border-l lg:border-t-0"
          role="img"
          aria-label={`Energy bars: kinetic ${fixed(energy.kinetic, 1)} joules, potential ${fixed(energy.potential, 1)} joules, heat ${fixed(energy.heat, 1)} joules, total ${fixed(energy.total, 1)} joules`}
        />
      </div>

      <DemoControls>
        <OptionGroup options={PRESETS} value={preset as PresetId} onValueChange={choosePreset} aria-label="Track shape" />

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={b.atRest}>
            {running && !b.atRest ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              advance(Math.round(0.05 / BEAD_DT));
            }}
            disabled={b.atRest}
          >
            Step 0.05 s
          </ActionButton>
          <ActionButton
            onClick={() => {
              restart(releaseX);
              setRunning(true);
            }}
          >
            Release again
          </ActionButton>
          <ToggleButton pressed={slow} onPressedChange={setSlow}>
            Slow motion ×¼
          </ToggleButton>
          <ToggleButton pressed={showVelocity} onPressedChange={setShowVelocity} tone="blue">
            Velocity
          </ToggleButton>
          <ToggleButton pressed={showNormal} onPressedChange={setShowNormal} tone="rose">
            Push of the track
          </ToggleButton>
          <ToggleButton pressed={showWeight} onPressedChange={setShowWeight} tone="rose">
            Weight
          </ToggleButton>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Mass of the cart"
            value={mass}
            displayValue={`${fixed(mass, 1)} kg`}
            min={0.5}
            max={MASS_MAX}
            step={0.1}
            onValueChange={changeMass}
          />
          <LabeledSlider
            label="Friction coefficient μ"
            value={friction}
            displayValue={friction === 0 ? 'none' : fixed(friction, 2)}
            min={0}
            max={0.3}
            step={0.01}
            onValueChange={setFriction}
            tone="rose"
          />
          <LabeledSlider
            label="Height counted as zero potential energy"
            value={zero}
            displayValue={`${fixed(zero, 1)} m`}
            min={0}
            max={7}
            step={0.5}
            onValueChange={setZero}
            tone="cyan"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(energy.total, 4)} J`} label="total: kinetic + potential + heat" tone="emerald" />
          <DemoStat value={`${fixed(speed, 3)} m/s`} label="speed of the cart, simulated" tone="orange" />
          <DemoStat
            value={`${fixed(predicted, 3)} m/s`}
            label="√(2gΔh) for the height it has dropped: no mass, no track shape"
            tone="teal"
          />
          <DemoStat
            value={`${fixed(push, 1)} N`}
            label={`push of the track: ${fixed(push / weight, 2)} × the cart’s weight`}
            tone="rose"
            alarming={push < 0}
          />
        </div>

        <DemoCallout tone={b.atRest ? 'rose' : undefined}>
          {b.atRest ? (
            <>
              Friction has stopped the cart at {fixed(height, 2)} m. Of the {fixed(startEnergy, 1)} J it started
              with, {fixed(energy.heat, 1)} J is now heat in the cart and the rails: nothing has been lost, but
              heat will not push the cart back up the hill.
            </>
          ) : friction === 0 && energy.heat === 0 ? (
            <>
              With no friction the total has moved by {fixed(Math.abs(energy.total - startEnergy) * 1e6, 2)}{' '}
              millionths of a joule since release, and the cart turns round at the green line every time
              {lastTurns.length > 0 ? ` (turning heights so far: ${lastTurns.join(', ')} m)` : ''}. It can cross any
              hill lower than the line and no hill higher, whatever lies between.
            </>
          ) : (
            <>
              Friction has turned {fixed(energy.heat, 2)} J into heat. Kinetic plus potential is down by{' '}
              {fixed(mechanicalLost, 2)} J, the same amount, so the total is still level
              {lastTurns.length > 1 ? `; the cart turns lower each time: ${lastTurns.join(' → ')} m` : ''}.
            </>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.body}>the cart</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force}>forces on the cart</Key>
          <Key colour={INK.kinetic}>kinetic energy</Key>
          <Key colour={INK.potential}>potential energy</Key>
          <Key colour={INK.heat}>heat; rails that would have to pull</Key>
          <Key colour={INK.conserved} dashed>
            total energy, and the height it allows
          </Key>
          <Key colour={INK.exact} dashed>
            prediction √(2gΔh)
          </Key>
        </Legend>
        <DemoNote>
          Drag the open circles to reshape the track and drag the cart to choose where it is let go; point at (or
          tap) the track to compare the predicted speed there with the speed the cart had on its last pass. Heights
          in metres, energies in joules, g = 9.81 m/s². Idealisations: the cart is a point that cannot leave the
          rails (where they would have to pull, they are drawn red), friction is a constant coefficient, there is
          no air resistance, and the ends of the track are springy buffers. The motion is computed by fourth-order
          Runge–Kutta in steps of 0.1 ms and nothing is corrected afterwards: the total drifts by a few parts in a
          hundred million per minute.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
