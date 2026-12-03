'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { arrowMesh, setArrow, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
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
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { rk4Step } from '@/lib/mechanics/integrators';
import { type Vec3, length3, vec3 } from '@/lib/mechanics/vec';
import {
  type FlipWatch,
  type Triple,
  angleBetween,
  blockMoments,
  bodyMomentum,
  bodyOmega,
  flipDelayPerDecade,
  flipInterval,
  freeBodyDerivative,
  lastFlipInterval,
  measureFlipInterval,
  newFlipWatch,
  orientation,
  rotateBy,
  rotationalEnergy,
  spaceMomentum,
  spinAbout,
  symmetricWobbleRate,
  watchFlip,
} from '@/lib/mechanics/rigid-body';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { DEG, Key, Legend, STEP, SimButtons, Trail, project, pushLimited, three, useSimulation } from './shared';

/**
 * A rectangular block tumbling with no torque on it: Euler's equations and a
 * quaternion, stepped with RK4 at 960 steps a second and never renormalised.
 * Body axes are sorted as (longest, middle, shortest edge), so the moments
 * are in increasing order.
 */

const MASS = 1; // kg
const TWO_PI = 2 * Math.PI;
const HISTORY_SECONDS = 24;
/** Scene length of the L arrow, and of ω when it is at its starting size. */
const ARROW = 1.75;
/** Loss of the not-quite-rigid body, as a multiple of 1/|L|. */
const FLEX = 0.12;

const PRESETS: { value: string; label: string; size: [number, number, number] }[] = [
  { value: 'book', label: 'Book', size: [24, 16, 3] },
  { value: 'phone', label: 'Phone', size: [15, 7, 1] },
  { value: 'racket', label: 'Racket-sized board', size: [68, 26, 2] },
  { value: 'brick', label: 'Brick', size: [21, 10, 6] },
  { value: 'tile', label: 'Square tile', size: [20, 20, 2] },
  { value: 'post', label: 'Square post', size: [30, 8, 8] },
];

const AXES = [
  { value: 0, label: 'Longest axis' },
  { value: 1, label: 'Middle axis' },
  { value: 2, label: 'Shortest axis' },
];
const AXIS_NAMES = ['longest', 'middle', 'shortest'];
const UNIT: Vec3[] = [vec3(1, 0, 0), vec3(0, 1, 0), vec3(0, 0, 1)];

/** Initial tilts (log₁₀ of degrees) simulated for the flip-time chart. */
const SCAN = [-3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.3];
const TILT_MIN = -3;
const TILT_MAX = 1.3;

function tiltText(degrees: number): string {
  return `${degrees >= 1 ? fixed(degrees, 1) : String(Number(degrees.toPrecision(2)))}°`;
}

/** Corners and edges of a box with the given half-sizes. */
const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
const FACES: { corners: number[]; normal: Vec3; colour: string }[] = [
  { corners: [0, 1, 3, 2], normal: vec3(0, 0, -1), colour: '71, 85, 105' },
  { corners: [4, 5, 7, 6], normal: vec3(0, 0, 1), colour: '251, 146, 60' },
  { corners: [0, 1, 5, 4], normal: vec3(0, -1, 0), colour: '203, 213, 225' },
  { corners: [2, 3, 7, 6], normal: vec3(0, 1, 0), colour: '203, 213, 225' },
  { corners: [0, 2, 6, 4], normal: vec3(-1, 0, 0), colour: '148, 163, 184' },
  { corners: [1, 3, 7, 5], normal: vec3(1, 0, 0), colour: '148, 163, 184' },
];

interface Sim {
  y: number[];
  t: number;
  flips: number;
  watch: FlipWatch;
  counter: number;
  /** [t, angle in degrees between the chosen body axis and L]. */
  history: [number, number][];
  bodyTrail: Vec3[];
  omegaTrail: Vec3[];
}

function newSim(I: Triple, axis: number, spin: number, tilt: number): Sim {
  const y = spinAbout(I, axis, spin, tilt);
  return { y, t: 0, flips: 0, watch: newFlipWatch(y[axis]), counter: 0, history: [], bodyTrail: [], omegaTrail: [] };
}

export function TheTumblingBook() {
  const [size, setSize] = useState<[number, number, number]>(PRESETS[0].size);
  const [axis, setAxis] = useState(1);
  const [logTilt, setLogTilt] = useState(0);
  const [turns, setTurns] = useState(1);
  const [flexes, setFlexes] = useState(false);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);

  const sorted = useMemo(() => [...size].sort((a, b) => b - a) as [number, number, number], [size]);
  const I = useMemo(() => blockMoments(MASS, sorted[0] / 100, sorted[1] / 100, sorted[2] / 100), [sorted]);
  const spin = turns * TWO_PI;
  const tiltDeg = 10 ** logTilt;

  const sim = useRef<Sim>(newSim(I, axis, spin, tiltDeg * DEG));
  const start = useMemo(() => {
    const y = spinAbout(I, axis, spin, tiltDeg * DEG);
    return { energy: rotationalEnergy(I, bodyOmega(y)), L: length3(bodyMomentum(I, y)), w: bodyOmega(y) };
  }, [I, axis, spin, tiltDeg]);
  const derivative = useMemo(() => freeBodyDerivative(I, flexes ? FLEX / start.L : 0), [I, flexes, start.L]);

  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const s = sim.current;
      s.y = rk4Step(derivative, 0, s.y, h);
      s.t += h;
      if (watchFlip(s.watch, h, s.y[axis])) s.flips++;
      if (s.counter++ % 8 === 0) {
        const L = bodyMomentum(I, s.y);
        pushLimited(s.history, [s.t, angleBetween(L, UNIT[axis]) / DEG], HISTORY_SECONDS * 120 + 10);
        pushLimited(s.bodyTrail, L, 700);
        pushLimited(s.omegaTrail, rotateBy(orientation(s.y), bodyOmega(s.y)), 900);
      }
    },
    running,
    slow ? 0.25 : 1,
    STEP,
  );

  /** Throw the body again with new settings. */
  const throwAgain = (
    next: { size?: [number, number, number]; axis?: number; logTilt?: number; turns?: number } = {},
  ) => {
    const edges = [...(next.size ?? size)].sort((a, b) => b - a);
    const moments = blockMoments(MASS, edges[0] / 100, edges[1] / 100, edges[2] / 100);
    if (next.size) setSize(next.size);
    if (next.axis !== undefined) setAxis(next.axis);
    if (next.logTilt !== undefined) setLogTilt(next.logTilt);
    if (next.turns !== undefined) setTurns(next.turns);
    sim.current = newSim(
      moments,
      next.axis ?? axis,
      (next.turns ?? turns) * TWO_PI,
      10 ** (next.logTilt ?? logTilt) * DEG,
    );
    redraw();
  };

  const s = sim.current;
  const omegaBody = bodyOmega(s.y);
  const LBody = bodyMomentum(I, s.y);
  const energy = rotationalEnergy(I, omegaBody);
  const LSpace = spaceMomentum(I, s.y);
  const measured = axis === 1 ? lastFlipInterval(s.watch) : null;
  const angleNow = angleBetween(LBody, UNIT[axis]) / DEG;
  const lowEqual = (I[1] - I[0]) / I[2] < 1e-3;
  const highEqual = (I[2] - I[1]) / I[2] < 1e-3;
  const hasMiddle = !lowEqual && !highEqual;
  const exact = flipInterval(I, axis === 1 ? start.w : bodyOmega(spinAbout(I, 1, spin, tiltDeg * DEG)));
  const perDecade = flipDelayPerDecade(I, spin);

  // Time between flips, simulated afresh for ten initial tilts (one tilt per animation frame).
  const scanKey = `${I.join()}|${spin}`;
  const [scan, setScan] = useState<{ key: string; points: [number, number][] }>({ key: scanKey, points: [] });
  useEffect(() => setScan({ key: scanKey, points: [] }), [scanKey]);
  useChunkedLoop(
    () => {
      const i = scan.points.length;
      if (scan.key !== scanKey || i >= SCAN.length) return;
      const gap = measureFlipInterval(I, spin, 10 ** SCAN[i] * DEG, 0.02 / spin, 400 / spin);
      setScan({ key: scanKey, points: [...scan.points, [SCAN[i], gap ?? NaN]] });
    },
    hasMiddle && scan.points.length < SCAN.length,
  );
  const curve = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i <= 80; i++) {
      const x = TILT_MIN + ((TILT_MAX - TILT_MIN) * i) / 80;
      out.push([x, flipInterval(I, bodyOmega(spinAbout(I, 1, spin, 10 ** x * DEG)))]);
    }
    return out;
  }, [I, spin]);

  // ---- space view ----------------------------------------------------------
  const view = useRef({ I, sorted, spin, L: start.L });
  view.current = { I, sorted, spin, L: start.L };
  const sceneRef = useThreeScene(
    { height: 380, cameraPosition: [4.4, -5.2, 2.6], target: [0, 0, 0.5], minDistance: 3.5, maxDistance: 14, fov: 36 },
    ({ scene }) => {
      const edge = new THREE.MeshPhongMaterial({ color: 0xcbd5e1, shininess: 20 });
      const end = new THREE.MeshPhongMaterial({ color: 0x94a3b8, shininess: 20 });
      const block = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [
        end,
        end,
        edge,
        edge,
        new THREE.MeshPhongMaterial({ color: 0xfb923c, shininess: 50, transparent: true, opacity: 0.92 }),
        new THREE.MeshPhongMaterial({ color: 0x475569, shininess: 50, transparent: true, opacity: 0.92 }),
      ]);
      scene.add(block);
      const outline = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
        new THREE.LineBasicMaterial({ color: 0x0f172a }),
      );
      block.add(outline);

      const LArrow = arrowMesh(INK.momentum, 0.04);
      const omegaArrow = arrowMesh(INK.acceleration, 0.034);
      scene.add(LArrow, omegaArrow);
      const LTag = textSprite('L', { color: INK.momentum, size: 0.32 });
      const omegaTag = textSprite('ω', { color: INK.acceleration, size: 0.32 });
      scene.add(LTag, omegaTag);
      const trail = new Trail(900, INK.acceleration, 0.7);
      scene.add(trail.line);
      // The fixed plane on which the tip of ω moves, at right angles to L.
      const plane = new THREE.GridHelper(4, 10, 0x475569, 0x1e293b);
      plane.rotation.x = Math.PI / 2;
      (plane.material as THREE.Material).transparent = true;
      (plane.material as THREE.Material).opacity = 0.55;
      scene.add(plane);

      const origin = new THREE.Vector3();
      return () => {
        const now = sim.current;
        const v = view.current;
        const scale = 2.2 / v.sorted[0];
        block.scale.set(v.sorted[0] * scale, v.sorted[1] * scale, Math.max(0.06, v.sorted[2] * scale));
        const q = orientation(now.y);
        block.quaternion.set(q[1], q[2], q[3], q[0]);
        const k = ARROW / v.spin;
        const w = rotateBy(q, bodyOmega(now.y));
        const L = spaceMomentum(v.I, now.y);
        const LTip = three(L, (1.2 * ARROW) / v.L);
        const wTip = three(w, k);
        setArrow(LArrow, origin, LTip);
        setArrow(omegaArrow, origin, wTip);
        LTag.position.copy(LTip).addScaledVector(LTip.clone().normalize(), 0.2);
        omegaTag.position.copy(wTip).add(new THREE.Vector3(0.18, 0, 0.12));
        trail.set(now.omegaTrail, k);
        plane.position.z = w.z * k;
      };
    },
  );

  // ---- the body's own view -------------------------------------------------
  const insetRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 8;
      const R = Math.min(width, height) / 2 - 46;
      const at = (v: Vec3, k = R): [number, number] => {
        const p = project(v);
        return [cx + p.right * k, cy - p.up * k];
      };
      label(ctx, 'riding on the body: it is still, and L moves', 10, 16, INK.dim);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TWO_PI);
      ctx.stroke();

      // Far half of the trail, then the block, then the near half.
      const drawTrail = (near: boolean) => {
        const trail = s.bodyTrail;
        ctx.lineWidth = 2;
        for (let i = 1; i < trail.length; i++) {
          const a = project(trail[i - 1]);
          const b = project(trail[i]);
          if (a.depth + b.depth >= 0 !== near) continue;
          const k = R / start.L;
          ctx.globalAlpha = (near ? 0.9 : 0.3) * (0.2 + (0.8 * i) / trail.length);
          ctx.strokeStyle = INK.momentum;
          ctx.beginPath();
          ctx.moveTo(cx + a.right * k, cy - a.up * k);
          ctx.lineTo(cx + b.right * k, cy - b.up * k);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      };
      drawTrail(false);

      const LDir = project(LBody);
      const drawL = () => {
        const [x, y] = at(LBody, R / start.L);
        arrow(ctx, cx, cy, x - cx, y - cy, INK.momentum, 3);
        label(ctx, 'L', x + 8, y - 10, INK.momentum);
      };
      const drawOmega = () => {
        const [x, y] = at(omegaBody, (0.92 * R) / spin);
        arrow(ctx, cx, cy, x - cx, y - cy, INK.acceleration, 2.5);
        label(ctx, 'ω', x - 14, y + 8, INK.acceleration);
      };
      if (LDir.depth < 0) drawL();
      if (project(omegaBody).depth < 0) drawOmega();
      const half = (0.62 * R) / Math.hypot(...sorted);
      const corners = CORNERS.map((c) => at(vec3(c[0] * sorted[0], c[1] * sorted[1], c[2] * sorted[2]), half * 1.15));
      for (const face of FACES) {
        const facing = project(face.normal).depth;
        if (facing <= 0) continue;
        ctx.beginPath();
        face.corners.forEach((c, i) => (i ? ctx.lineTo(corners[c][0], corners[c][1]) : ctx.moveTo(corners[c][0], corners[c][1])));
        ctx.closePath();
        ctx.fillStyle = `rgba(${face.colour}, ${0.35 + 0.35 * facing})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      UNIT.forEach((u, i) => {
        const [x, y] = at(u, R * 1.08);
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = INK.muted;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.restore();
        label(ctx, AXIS_NAMES[i], x, y + (i === 2 ? -8 : 10), i === axis ? INK.accent : INK.dim, 'center');
      });
      drawTrail(true);
      if (LDir.depth >= 0) drawL();
      if (project(omegaBody).depth >= 0) drawOmega();
    },
    [tick, I, axis, start],
  );

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const t1 = Math.max(HISTORY_SECONDS, s.t);
      const t0 = t1 - HISTORY_SECONDS;
      const plot = makePlot(width, height, [t0, t1], [0, 180], { left: 44, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 6), [0, 90, 180], { xLabel: 'time (s)', fmtY: (v) => `${v}°` });
      label(ctx, `angle between the body’s ${AXIS_NAMES[axis]} axis and L`, plot.left, 12, INK.dim);
      drawCurve(ctx, plot, s.history, INK.body, 2);
    },
    [tick, axis],
  );

  const flipRef = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(1, ...curve.map((p) => p[1]).filter(Number.isFinite)) * 1.08;
      const plot = makePlot(width, height, [TILT_MIN - 0.15, TILT_MAX + 0.15], [0, hasMiddle ? top : 1], {
        left: 44,
        right: 12,
        top: 26,
        bottom: 38,
      });
      const marks = [-3, -2, -1, 0, 1];
      drawAxes(ctx, plot, marks, hasMiddle ? niceTicks(0, top, 4) : [], {
        xLabel: 'initial tilt (log scale)',
        fmtX: (v) => `${10 ** v}°`,
      });
      label(ctx, 'time between flips, middle axis (s)', plot.left, 12, INK.dim);
      if (!hasMiddle) {
        label(ctx, 'two edges are equal: there is no', plot.left + plot.width / 2, plot.top + plot.height / 2 - 9, INK.text, 'center');
        label(ctx, 'middle axis, and nothing flips', plot.left + plot.width / 2, plot.top + plot.height / 2 + 9, INK.text, 'center');
        return;
      }
      drawCurve(ctx, plot, curve, INK.exact, 1.75, [6, 4]);
      for (const [x, gap] of scan.points) if (Number.isFinite(gap)) disc(ctx, plot.x(x), plot.y(gap), 3.5, INK.body);
      if (axis === 1) {
        const px = plot.x(logTilt);
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, plot.y(exact), 7, 0, TWO_PI);
        ctx.stroke();
        if (measured !== null) disc(ctx, px, plot.y(measured), 4, INK.other);
      }
    },
    [curve, scan, axis, logTilt, measured, hasMiddle],
  );

  const preset = PRESETS.find((p) => p.size.every((v, i) => v === size[i]))?.value ?? '';
  const setEdge = (i: number, v: number) => {
    const next: [number, number, number] = [...size];
    next[i] = v;
    throwAgain({ size: next });
  };

  let story: React.ReactNode;
  if (flexes) {
    story = (
      <>
        The body is bending a little and turning kinetic energy into heat, but bending cannot change <strong>L</strong>. The
        least energy it can have with this much angular momentum is L²/2I for the greatest moment, so whatever it was doing to
        begin with it ends up spinning flat, about its shortest axis. It has lost{' '}
        {fixed((100 * (start.energy - energy)) / start.energy, 2)}% of its energy so far.
      </>
    );
  } else if (axis === 1 && hasMiddle) {
    story = (
      <>
        About the middle axis the body turns steadily, then goes right over, turns steadily upside down, and comes back, for
        ever. Starting {tiltText(tiltDeg)} off the axis it waits {fixed(exact, 2)} s between flips. Throw it ten times more
        accurately and you gain only {fixed(perDecade, 2)} s.
      </>
    );
  } else if (lowEqual || highEqual) {
    story = (
      <>
        Two edges are equal, so two of the moments are equal too and there is no middle axis. Nothing grows and nothing flips.{' '}
        {axis === 2 && lowEqual && !highEqual ? (
          <>
            A flat square tile does wobble: its axis circles <strong>L</strong> at L/I ={' '}
            {fixed(symmetricWobbleRate(I[0], start.L) / TWO_PI, 2)} times a second while it spins {fixed(s.y[2] / TWO_PI, 2)}{' '}
            times a second, close to two wobbles per turn.
          </>
        ) : (
          <>A small tilt stays as a steady wobble or a slow roll, as slow as the tilt is small.</>
        )}
      </>
    );
  } else {
    story = (
      <>
        The {AXIS_NAMES[axis]} edge is the axis of {axis === 0 ? 'least' : 'greatest'} moment of inertia. The{' '}
        {tiltText(tiltDeg)} error just makes a small wobble that stays small. Now try the middle axis.
      </>
    );
  }

  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <div
          ref={sceneRef}
          className="h-[380px] w-full overflow-hidden"
          role="img"
          aria-label={`A block tumbling in space. Its angular momentum arrow stays fixed while its angular velocity arrow wanders. The ${AXIS_NAMES[axis]} axis is ${fixed(angleNow, 0)} degrees from the angular momentum. Drag to look round`}
        />
        <canvas
          ref={insetRef}
          className="h-[300px] w-full border-t border-white/10 sm:h-[380px] sm:border-l sm:border-t-0"
          role="img"
          aria-label="The same motion seen by someone riding on the block: the block is still and the angular momentum arrow moves round it"
        />
      </div>
      <div className="grid border-t border-white/10 sm:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={stripRef}
          className="h-[210px] w-full"
          role="img"
          aria-label={`Angle between the ${AXIS_NAMES[axis]} axis and the angular momentum against time, now ${fixed(angleNow, 0)} degrees`}
        />
        <canvas
          ref={flipRef}
          className="h-[210px] w-full border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label="Time between flips against the logarithm of the initial tilt: a straight line for small tilts"
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(1 / 30)}
          onReset={() => throwAgain()}
          resetLabel="Reset"
          slow={slow}
          onSlow={setSlow}
        >
          <ActionButton
            primary
            onClick={() => {
              throwAgain();
              setRunning(true);
            }}
          >
            Spin
          </ActionButton>
          <ToggleButton pressed={flexes} onPressedChange={setFlexes} tone="rose">
            Let it bend and lose energy
          </ToggleButton>
        </SimButtons>
        <OptionGroup
          options={AXES}
          value={axis}
          onValueChange={(v) => {
            throwAgain({ axis: v });
            setRunning(true);
          }}
          aria-label="Axis to spin about"
        />
        <OptionGroup
          options={PRESETS}
          value={preset}
          onValueChange={(v) => throwAgain({ size: PRESETS.find((p) => p.value === v)!.size })}
          aria-label="Shape of the block"
        />
        <div className="grid gap-4 sm:grid-cols-3">
          {['Length', 'Width', 'Thickness'].map((name, i) => (
            <LabeledSlider
              key={name}
              label={name}
              value={size[i]}
              displayValue={`${size[i]} cm`}
              min={1}
              max={i === 2 ? 30 : 70}
              step={1}
              onValueChange={(v) => setEdge(i, v)}
            />
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="How far off the exact axis the throw is"
            value={logTilt}
            displayValue={tiltText(tiltDeg)}
            min={TILT_MIN}
            max={TILT_MAX}
            step={0.1}
            onValueChange={(v) => throwAgain({ logTilt: Number(v.toFixed(1)) })}
          />
          <LabeledSlider
            label="Spin"
            value={turns}
            displayValue={`${fixed(turns, 1)} turns per second`}
            min={0.3}
            max={3}
            step={0.1}
            tone="violet"
            onValueChange={(v) => throwAgain({ turns: v })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat
            value={`${fixed(energy, 7)} J`}
            label={`kinetic energy (started at ${fixed(start.energy, 7)})`}
            tone={flexes ? 'amber' : 'emerald'}
          />
          <DemoStat value={fixed(length3(LBody), 8)} label={`|L|, kg·m²/s (started at ${fixed(start.L, 8)})`} tone="emerald" />
          <DemoStat
            value={`${fixed(angleBetween(LSpace, UNIT[2]) / DEG, 6)}°`}
            label="how far L has turned in space since the throw"
            tone="fuchsia"
          />
          <DemoStat
            value={axis === 1 && hasMiddle ? String(s.flips) : `${fixed(angleNow, 2)}°`}
            label={axis === 1 && hasMiddle ? 'flips so far' : 'tilt of the axis from L now'}
          />
          <DemoStat value={measured === null || !hasMiddle ? '—' : `${fixed(measured, 4)} s`} label="time between flips, simulated" />
          <DemoStat
            value={axis === 1 && hasMiddle && !flexes ? `${fixed(exact, 4)} s` : '—'}
            label="predicted by the exact solution"
            tone="teal"
          />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.momentum}>angular momentum L</Key>
          <Key colour={INK.acceleration}>angular velocity ω and the path of its tip</Key>
          <Key colour={INK.body}>simulated</Key>
          <Key colour={INK.exact} dashed>
            exact flip time
          </Key>
          <Key colour={INK.other}>this throw</Key>
        </Legend>
        <DemoNote>
          A uniform block of mass {MASS} kg with nothing pushing on it, so we ride along with its centre. Moments about the
          longest, middle and shortest axes: {fixed(1e4 * I[0], 2)}, {fixed(1e4 * I[1], 2)} and {fixed(1e4 * I[2], 2)} × 10⁻⁴
          kg·m². Mass cancels out of every time shown. Integrated with fixed-step Runge–Kutta and never corrected back, so the
          steady digits are a real check. The tip of ω stays on the faint grid, a fixed plane at right angles to L. The bending
          switch uses a simple stand-in for internal friction that drains energy and leaves L alone.
        </DemoNote>
        <DemoNote>
          This is called the tennis racket theorem, and also the Dzhanibekov effect after the cosmonaut Vladimir Dzhanibekov, who
          noticed it with a wing nut in orbit in 1985. It does not mean the Earth will turn over: the Earth spins about its axis of
          greatest moment, which is a stable one, and it is not a rigid body in any case.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
