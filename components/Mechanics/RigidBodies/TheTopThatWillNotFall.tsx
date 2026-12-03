'use client';

import React, { useMemo, useRef, useState } from 'react';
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
import { type Vec3, add3, length3, scale3, sub3 } from '@/lib/mechanics/vec';
import {
  type Top,
  type TopFriction,
  type TopWatch,
  discTop,
  fastPrecession,
  measuredPrecession,
  newTopWatch,
  nutationLimits,
  releaseTop,
  sleepingSpin,
  steadyPrecession,
  topAxis,
  topConserved,
  topDerivative,
  topMomentum,
  topTilt,
  topTorque,
  watchTop,
  wheelTop,
} from '@/lib/mechanics/rigid-body';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, STEP, SimButtons, Trail, pushLimited, three, useSimulation } from './shared';

/**
 * A heavy symmetric top on a fixed pivot, or a spinning wheel hung by one end
 * of its axle. The state is the direction of the axle and the angular
 * momentum about the pivot, stepped with RK4 at 960 steps a second, so the
 * fast spin itself never has to be resolved and upright is not a special case.
 */

type Kind = 'top' | 'wheel';

interface Rig {
  radius: number;
  make: (mass: number, radius: number, distance: number) => Top;
  /** Scene units per metre. */
  scale: number;
  friction: TopFriction;
  mass: [number, number, number];
  distance: [number, number, number];
  spin: [number, number, number];
  tilt: [number, number, number];
}

/** [least, most, starting value] for each slider. */
const RIGS: Record<Kind, Rig> = {
  top: {
    radius: 0.1,
    make: discTop,
    scale: 13,
    friction: { tip: 0.04, drag: 0.03, tipping: 0.3 },
    mass: [0.1, 2, 0.5],
    distance: [2, 6, 4],
    spin: [0, 15, 6],
    tilt: [0, 60, 25],
  },
  wheel: {
    radius: 0.3,
    make: wheelTop,
    scale: 4.6,
    friction: { tip: 0, drag: 0.05, tipping: 0.3 },
    mass: [0.5, 5, 2],
    distance: [10, 30, 20],
    spin: [0, 8, 3],
    tilt: [60, 120, 90],
  },
};

const KINDS: { value: Kind; label: string }[] = [
  { value: 'top', label: 'Top on a post' },
  { value: 'wheel', label: 'Bicycle wheel on a string' },
];

const SPEEDS = [
  { value: 1, label: 'Real time' },
  { value: 0.25, label: '¼×' },
  { value: 0.05, label: '1/20×' },
];

const PUSHES = [
  { value: 1, label: 'Steady' },
  { value: 0, label: 'Let go from rest' },
  { value: 0.5, label: 'Half the steady push' },
  { value: -1.5, label: 'Backward push' },
];

const FALLEN = 100 * DEG;
const TWO_PI = 2 * Math.PI;
const HISTORY_SECONDS = 8;
/** Scene length of the starting L arrow, and the radius at which the axis is traced. */
const L_ARROW = 1.75;
const TRACE = 2.05;

interface Settings {
  kind: Kind;
  mass: number;
  /** cm */
  distance: number;
  /** turns per second */
  spin: number;
  /** degrees */
  tilt: number;
  /** initial circling as a multiple of the steady rate */
  push: number;
}

const defaults = (kind: Kind): Settings => ({
  kind,
  mass: RIGS[kind].mass[2],
  distance: RIGS[kind].distance[2],
  spin: RIGS[kind].spin[2],
  tilt: RIGS[kind].tilt[2],
  push: 1,
});

interface Kick {
  before: Vec3;
  torque: Vec3;
  dt: number;
  after: Vec3;
}

interface Sim {
  y: number[];
  t: number;
  watch: TopWatch;
  /** Precession rate from the last complete window, used while friction changes it. */
  rate: number | null;
  counter: number;
  history: [number, number][];
  trace: Vec3[];
  kicks: Kick[];
}

const rigTop = (s: Settings): Top => RIGS[s.kind].make(s.mass, RIGS[s.kind].radius, s.distance / 100);

function release(s: Settings): Sim {
  const top = rigTop(s);
  const steady = steadyPrecession(top, s.tilt * DEG, s.spin * TWO_PI) ?? 0;
  const y = releaseTop(top, s.tilt * DEG, s.spin * TWO_PI, s.push * steady);
  return { y, t: 0, watch: newTopWatch(y), rate: null, counter: 0, history: [], trace: [topAxis(y)], kicks: [] };
}

/** A circle of constant tilt on the unit sphere. */
function tiltCircle(theta: number): Vec3[] {
  return Array.from({ length: 97 }, (_, i) => {
    const a = (TWO_PI * i) / 96;
    return { x: Math.sin(theta) * Math.cos(a), y: Math.sin(theta) * Math.sin(a), z: Math.cos(theta) };
  });
}

export function TheTopThatWillNotFall() {
  const [settings, setSettings] = useState<Settings>(() => defaults('top'));
  const [friction, setFriction] = useState(false);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dt, setDt] = useState(0.15);
  const [fallen, setFallen] = useState(false);

  const rig = RIGS[settings.kind];
  const top = useMemo(() => rigTop(settings), [settings]);
  const sim = useRef<Sim>(release(settings));
  const derivative = useMemo(() => topDerivative(top, friction ? rig.friction : undefined), [top, friction, rig]);
  const start = useMemo(() => {
    const y = release(settings).y;
    return { ...topConserved(top, y), L: length3(topMomentum(y)), limits: nutationLimits(top, y) };
  }, [settings, top]);

  const stepOnce = (h: number) => {
    const s = sim.current;
    if (settings.kind === 'top' && topTilt(s.y) > FALLEN) return;
    const next = rk4Step(derivative, 0, s.y, h);
    watchTop(s.watch, s.y, next, h);
    s.y = next;
    s.t += h;
    if (friction && s.watch.t > 1.5) {
      s.rate = measuredPrecession(s.watch);
      s.watch = newTopWatch(next);
    }
    if (s.counter++ % 6 === 0) {
      pushLimited(s.history, [s.t, topTilt(next) / DEG], HISTORY_SECONDS * 160 + 10);
      pushLimited(s.trace, topAxis(next), 3000);
    }
    if (settings.kind === 'top' && topTilt(next) > FALLEN) {
      setFallen(true);
      setRunning(false);
    }
  };
  const { tick, redraw } = useSimulation(stepOnce, running, speed, STEP);

  const letGo = (change: Partial<Settings> = {}, run = true) => {
    const next = { ...settings, ...change };
    setSettings(next);
    sim.current = release(next);
    setFallen(false);
    if (run) setRunning(true);
    redraw();
  };

  /** Advance by Δt and remember the vector triangle. */
  const kick = () => {
    const s = sim.current;
    const before = topMomentum(s.y);
    const torque = topTorque(top, s.y);
    const n = Math.max(1, Math.round(dt / STEP));
    for (let i = 0; i < n; i++) stepOnce(STEP);
    pushLimited(s.kicks, { before, torque, dt: n * STEP, after: topMomentum(s.y) }, 40);
    redraw();
  };

  const s = sim.current;
  const conserved = topConserved(top, s.y);
  const spinNow = conserved.axial / top.axial;
  const tiltNow = topTilt(s.y);
  const L = topMomentum(s.y);
  const tau = topTorque(top, s.y);
  const mgl = top.mass * top.g * top.distance;
  const spinning = Math.abs(spinNow) > 0.05;
  const fast = spinning ? fastPrecession(top, spinNow) : Infinity;
  const steady = steadyPrecession(top, friction ? tiltNow : settings.tilt * DEG, spinNow);
  const measured = friction ? s.rate : measuredPrecession(s.watch);
  const readable = tiltNow > 1 * DEG && measured !== null && spinning && !fallen;
  const asleep = friction && tiltNow < 1.5 * DEG && spinNow > sleepingSpin(top);
  const lastKick = running ? undefined : s.kicks[s.kicks.length - 1];

  // ---- 3D --------------------------------------------------------------
  const refL = Math.max(start.L, top.axial * TWO_PI);
  const view = useRef({ settings, top, refL, limits: start.limits, friction });
  view.current = { settings, top, refL, limits: start.limits, friction };
  const sceneRef = useThreeScene(
    { height: 420, cameraPosition: [5.2, -5.4, 3.2], target: [0, 0, 0.35], minDistance: 3.5, maxDistance: 16, fov: 36 },
    ({ scene }) => {
      const floor = new THREE.GridHelper(6, 12, 0x475569, 0x1e293b);
      floor.rotation.x = Math.PI / 2;
      floor.position.z = -1.8;
      scene.add(floor);

      const steel = new THREE.MeshPhongMaterial({ color: 0xcbd5e1, shininess: 80 });
      const orange = new THREE.MeshPhongMaterial({ color: 0xfb923c, shininess: 50 });
      const dark = new THREE.MeshPhongMaterial({ color: 0x334155, shininess: 20 });
      const cylinder = (r0: number, r1: number, h: number, material: THREE.Material, segments = 32) => {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, segments), material);
        mesh.rotation.x = Math.PI / 2;
        return mesh;
      };

      // The post the top stands on, and the string the wheel hangs by.
      const post = cylinder(0.05, 0.16, 1.8, dark);
      post.position.z = -0.9;
      scene.add(post);
      const string = cylinder(0.012, 0.012, 2.4, steel);
      string.position.z = 1.2;
      scene.add(string);

      const body = new THREE.Group();
      scene.add(body);
      const axle = cylinder(0.032, 0.032, 1, steel);
      body.add(axle);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), steel);
      body.add(tip);

      const discGroup = new THREE.Group();
      const R = RIGS.top.radius * RIGS.top.scale;
      discGroup.add(cylinder(R, R, 0.16, orange, 56));
      for (let i = 0; i < 4; i++) {
        const mark = new THREE.Mesh(new THREE.BoxGeometry(R * 0.55, 0.1, 0.02), i ? dark : steel);
        mark.position.set(R * 0.6 * Math.cos((i * Math.PI) / 2), R * 0.6 * Math.sin((i * Math.PI) / 2), 0.085);
        mark.rotation.z = (i * Math.PI) / 2;
        discGroup.add(mark);
      }
      body.add(discGroup);

      const wheelGroup = new THREE.Group();
      const W = RIGS.wheel.radius * RIGS.wheel.scale;
      wheelGroup.add(new THREE.Mesh(new THREE.TorusGeometry(W, 0.09, 12, 64), orange));
      for (let i = 0; i < 6; i++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, W, 6), steel);
        const a = (i * Math.PI) / 3;
        spoke.position.set((W / 2) * Math.cos(a), (W / 2) * Math.sin(a), 0);
        spoke.rotation.z = a - Math.PI / 2;
        wheelGroup.add(spoke);
      }
      const valve = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), steel);
      valve.position.set(W, 0, 0);
      wheelGroup.add(valve);
      body.add(wheelGroup);

      const LArrow = arrowMesh(INK.momentum, 0.05);
      const tauArrow = arrowMesh(INK.force, 0.04);
      const weightArrow = arrowMesh(INK.force, 0.03);
      scene.add(LArrow, tauArrow, weightArrow);
      const tag = (text: string, colour: string) => {
        const sprite = textSprite(text, { color: colour, size: 0.32 });
        scene.add(sprite);
        return sprite;
      };
      const LTag = tag('L', INK.momentum);
      const tauTag = tag('τ', INK.force);
      const weightTag = tag('mg', INK.force);

      const trace = new Trail(3000, INK.body, 0.95);
      const upper = new Trail(97, INK.exact, 0.6);
      const lower = new Trail(97, INK.exact, 0.6);
      scene.add(trace.line, upper.line, lower.line);
      const Z = new THREE.Vector3(0, 0, 1);
      const turn = new THREE.Quaternion();
      const origin = new THREE.Vector3();
      return () => {
        const now = sim.current;
        const v = view.current;
        const isTop = v.settings.kind === 'top';
        const arm = v.top.distance * RIGS[v.settings.kind].scale;
        post.visible = isTop;
        string.visible = !isTop;
        discGroup.visible = isTop;
        wheelGroup.visible = !isTop;
        discGroup.position.z = arm;
        wheelGroup.position.z = arm;
        const length = arm + (isTop ? 0.75 : 0.25);
        axle.scale.y = length;
        axle.position.z = length / 2;
        const n = three(topAxis(now.y));
        body.quaternion.setFromUnitVectors(Z, n.clone().normalize());
        turn.setFromAxisAngle(Z, now.y[6] % TWO_PI);
        body.quaternion.multiply(turn);

        const centre = n.clone().multiplyScalar(arm);
        const LTip = three(topMomentum(now.y), L_ARROW / v.refL);
        setArrow(LArrow, origin, LTip);
        LTag.visible = LArrow.visible;
        LTag.position.copy(LTip).add(new THREE.Vector3(0, 0, 0.24));
        const most = v.top.mass * v.top.g * v.top.distance;
        const push = three(topTorque(v.top, now.y), 1.15 / most);
        setArrow(tauArrow, LTip, push);
        tauTag.visible = tauArrow.visible;
        tauTag.position.copy(LTip).add(push).add(new THREE.Vector3(0, 0, 0.2));
        setArrow(weightArrow, centre, new THREE.Vector3(0, 0, -1.35));
        weightTag.position.copy(centre).add(new THREE.Vector3(0.1, 0, -1.52));

        trace.set(now.trace, TRACE);
        const showLimits = !v.friction;
        upper.line.visible = showLimits;
        lower.line.visible = showLimits;
        upper.set(tiltCircle(v.limits[0]), TRACE);
        lower.set(tiltCircle(v.limits[1]), TRACE);
      };
    },
  );

  // ---- L seen from above -----------------------------------------------
  const aboveRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 6;
      const R = Math.min(width, height) / 2 - 40;
      const widest = Math.max(1e-9, length3(L) * Math.sin(Math.max(tiltNow, start.limits[1])), Math.hypot(L.x, L.y), 0.25 * refL);
      const k = R / widest;
      const at = (v: Vec3): [number, number] => [cx + v.x * k, cy - v.y * k];
      label(ctx, 'L seen from straight above', 10, 16, INK.dim);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - R - 14, cy);
      ctx.lineTo(cx + R + 14, cy);
      ctx.moveTo(cx, cy - R - 14);
      ctx.lineTo(cx, cy + R + 14);
      ctx.stroke();
      ctx.strokeStyle = INK.muted;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.hypot(L.x, L.y) * k, 0, TWO_PI);
      ctx.stroke();
      ctx.setLineDash([]);

      if (!running && s.kicks.length) {
        for (const step of s.kicks) {
          const [x0, y0] = at(step.before);
          const push = scale3(step.torque, step.dt);
          arrow(ctx, x0, y0, push.x * k, -push.y * k, INK.force, 2);
          const [x1, y1] = at(step.after);
          disc(ctx, x1, y1, 3, INK.momentum);
        }
        const last = s.kicks[s.kicks.length - 1];
        const [x0, y0] = at(last.before);
        const [x1, y1] = at(last.after);
        ctx.globalAlpha = 0.5;
        arrow(ctx, cx, cy, x0 - cx, y0 - cy, INK.momentum, 2.5);
        ctx.globalAlpha = 1;
        arrow(ctx, cx, cy, x1 - cx, y1 - cy, INK.momentum, 3);
        // Each name sits on the outer side of its arrow.
        const beside = (text: string, x: number, y: number, side: 1 | -1, colour: string) => {
          const length = Math.hypot(x - cx, y - cy) || 1;
          label(ctx, text, cx + 0.55 * (x - cx) + (side * 22 * (y - cy)) / length, cy + 0.55 * (y - cy) - (side * 14 * (x - cx)) / length, colour, 'center');
        };
        beside('before', x0, y0, -1, INK.dim);
        beside('after', x1, y1, 1, INK.momentum);
        const push = scale3(last.torque, last.dt);
        label(ctx, 'τ·Δt', x0 + (push.x * k) / 2 + 6, y0 - (push.y * k) / 2 - 10, INK.force);
      } else {
        const [x, y] = at(L);
        arrow(ctx, cx, cy, x - cx, y - cy, INK.momentum, 3);
        label(ctx, 'L', (cx + x) / 2, (cy + y) / 2 - 10, INK.momentum, 'center');
        const size = Math.hypot(tau.x, tau.y);
        if (size > 0.01 * mgl) {
          arrow(ctx, x, y, (tau.x / mgl) * 70, (-tau.y / mgl) * 70, INK.force, 2.5);
          label(ctx, 'τ', x + (tau.x / mgl) * 70 + 8, y - (tau.y / mgl) * 70 - 8, INK.force);
        }
      }
      disc(ctx, cx, cy, 3, INK.text);
      label(ctx, `upright part of L: ${fixed(L.z, 4)} kg·m²/s`, 10, height - 14, INK.conserved);
    },
    [tick, settings, running],
  );

  const tiltRef = useCanvas(
    (ctx, width, height) => {
      const t1 = Math.max(HISTORY_SECONDS, s.t);
      const t0 = t1 - HISTORY_SECONDS;
      const lo = start.limits[0] / DEG;
      const hi = start.limits[1] / DEG;
      const seen = s.history.filter((p) => p[0] >= t0).map((p) => p[1]);
      const least = Math.min(settings.tilt, friction ? 180 : lo, ...seen);
      const most = Math.max(settings.tilt, friction ? 0 : Math.min(hi, settings.kind === 'top' ? FALLEN / DEG : 180), ...seen);
      const pad = Math.max(2, 0.15 * (most - least));
      const y0 = Math.max(-1.5, least - pad);
      const y1 = Math.min(180, most + pad);
      const plot = makePlot(width, height, [t0, t1], [y0, y1], { left: 48, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 5), niceTicks(Math.max(0, y0), y1, 4), {
        xLabel: 'time (s)',
        fmtY: (v) => `${Number(v.toFixed(1))}°`,
      });
      label(ctx, 'tilt of the axle from upright', plot.left, 12, INK.dim);
      if (!friction) {
        drawCurve(ctx, plot, [[t0, lo], [t1, lo]], INK.exact, 1.5, [6, 4]);
        drawCurve(ctx, plot, [[t0, hi], [t1, hi]], INK.exact, 1.5, [6, 4]);
      }
      drawCurve(ctx, plot, s.history, INK.body, 2);
    },
    [tick, settings, friction],
  );

  let story: React.ReactNode;
  if (fallen) {
    story = (
      <>
        It fell. {spinning ? 'The spin was too slow to hold it up.' : 'With no spin there is no angular momentum to turn, so the torque simply tips it over.'}{' '}
        Give it more spin and let go again.
      </>
    );
  } else if (!spinning) {
    story = (
      <>
        Not spinning, it does what anything else would: the torque of its weight builds up angular momentum from nothing, about
        the level axis the torque points along, and it {settings.kind === 'top' ? 'topples' : 'swings down like a pendulum'}.
      </>
    );
  } else if (lastKick) {
    const predicted = add3(lastKick.before, scale3(lastKick.torque, lastKick.dt));
    story = (
      <>
        In {fixed(lastKick.dt, 3)} s the torque adds τ·Δt = {fixed(length3(lastKick.torque) * lastKick.dt, 4)} kg·m²/s to L,
        sideways: at right angles to L, and level. Adding it makes |L| {fixed(length3(predicted), 4)} in place of{' '}
        {fixed(length3(lastKick.before), 4)}; the simulation, which keeps turning the torque as the axle moves, ends{' '}
        {fixed((100 * length3(sub3(lastKick.after, predicted))) / length3(lastKick.before), 2)}% away from that tip. Make Δt smaller
        and the gap closes.
      </>
    );
  } else if (asleep) {
    story = (
      <>
        Rubbing at the tip has stood the top upright, and it is “sleeping”. It can stay like this while it makes more than{' '}
        {fixed(sleepingSpin(top) / TWO_PI, 2)} turns per second; below that the least wobble grows.
      </>
    );
  } else if (steady === null) {
    story = (
      <>
        This is too slow for steady circling. L is small, so the torque swings it round faster than the body can follow, and the
        axle dives a long way before the spin catches it.
      </>
    );
  } else {
    story = (
      <>
        The weight’s torque (rose) is level and at right angles to the axle. It pushes the tip of L sideways, never downward, so
        the axle goes round instead of falling. Double the spin and L is twice as long, so the same push turns it half as far.
        {settings.push !== 1 && !friction && (
          <> Released with the wrong push it nods as it goes: {fixed(start.limits[0] / DEG, 2)}° to {fixed(start.limits[1] / DEG, 2)}°, the range the conserved quantities allow.</>
        )}
      </>
    );
  }

  const change = (patch: Partial<Settings>) => letGo(patch, false);

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={KINDS} value={settings.kind} onValueChange={(v) => letGo(defaults(v))} aria-label="Which spinning body" />
      </div>
      <div className="grid sm:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <div
          ref={sceneRef}
          className="h-[420px] w-full overflow-hidden"
          role="img"
          aria-label={`A ${settings.kind === 'top' ? 'spinning top on a post' : 'spinning wheel hung by one end of its axle'}, leaning ${fixed(tiltNow / DEG, 0)} degrees from upright, with arrows for its weight, its angular momentum and the torque. Drag to look round`}
        />
        <div className="grid grid-rows-[240px_180px] border-t border-white/10 sm:border-l sm:border-t-0">
          <canvas
            ref={aboveRef}
            className="h-[240px] w-full"
            role="img"
            aria-label="The angular momentum seen from above, with the torque pushing its tip sideways round a circle"
          />
          <canvas
            ref={tiltRef}
            className="h-[180px] w-full border-t border-white/10"
            role="img"
            aria-label={`Tilt against time, now ${fixed(tiltNow / DEG, 1)} degrees`}
          />
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            sim.current.kicks = [];
            if (fallen) letGo();
            else setRunning((v) => !v);
          }}
          onStep={kick}
          onReset={() => letGo()}
          resetLabel="Let go again"
        >
          <ToggleButton
            pressed={friction}
            onPressedChange={(on) => {
              setFriction(on);
              letGo();
            }}
            tone="rose"
          >
            {settings.kind === 'top' ? 'Friction at the tip, and air' : 'Bearing friction'}
          </ToggleButton>
          <ActionButton onClick={() => letGo({ spin: 0 })}>No spin</ActionButton>
        </SimButtons>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <OptionGroup options={SPEEDS} value={speed} onValueChange={setSpeed} aria-label="Playback speed" />
          <OptionGroup options={PUSHES} value={settings.push} onValueChange={(v) => letGo({ push: v })} aria-label="How it is released" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <LabeledSlider
            label="Spin"
            value={settings.spin}
            displayValue={`${fixed(settings.spin, 1)} turns per second`}
            min={rig.spin[0]}
            max={rig.spin[1]}
            step={0.1}
            tone="fuchsia"
            onValueChange={(v) => change({ spin: v })}
          />
          <LabeledSlider
            label="Tilt from upright"
            value={settings.tilt}
            displayValue={`${settings.tilt}°`}
            min={rig.tilt[0]}
            max={rig.tilt[1]}
            step={1}
            onValueChange={(v) => change({ tilt: v })}
          />
          <LabeledSlider
            label="Push when released"
            value={settings.push}
            displayValue={`${fixed(settings.push, 1)} × steady rate`}
            min={-3}
            max={3}
            step={0.1}
            onValueChange={(v) => change({ push: Number(v.toFixed(1)) })}
          />
          <LabeledSlider
            label="Mass"
            value={settings.mass}
            displayValue={`${fixed(settings.mass, 1)} kg`}
            min={rig.mass[0]}
            max={rig.mass[1]}
            step={0.1}
            onValueChange={(v) => change({ mass: v })}
          />
          <LabeledSlider
            label="Pivot to centre of mass"
            value={settings.distance}
            displayValue={`${fixed(settings.distance, 1)} cm`}
            min={rig.distance[0]}
            max={rig.distance[1]}
            step={0.5}
            onValueChange={(v) => change({ distance: v })}
          />
          <LabeledSlider
            label="Δt for each press of Step (while paused)"
            value={dt}
            displayValue={`${fixed(dt, 2)} s`}
            min={0.02}
            max={0.5}
            step={0.01}
            onValueChange={setDt}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat value={readable ? `${fixed(measured, 4)} rad/s` : '—'} label="circling rate, simulated (average)" />
          <DemoStat
            value={spinning ? `${fixed(fast, 4)} rad/s` : '—'}
            label="fast-top formula mgl/(Iω)"
            tone="teal"
          />
          <DemoStat
            value={steady === null || !spinning ? '—' : `${fixed(steady, 4)} rad/s`}
            label="exact rate for steady circling at this tilt"
            tone="teal"
          />
          <DemoStat
            value={`${fixed(conserved.energy, 6)} J`}
            label={friction ? `energy (started at ${fixed(start.energy, 4)})` : 'energy, conserved'}
            tone={friction ? 'amber' : 'emerald'}
          />
          <DemoStat value={fixed(conserved.vertical, 7)} label={`L about the vertical, kg·m²/s${friction ? '' : ', conserved'}`} tone="emerald" />
          <DemoStat value={fixed(conserved.axial, 7)} label={`L about the axle, kg·m²/s${friction ? '' : ', conserved'}`} tone="emerald" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.momentum}>angular momentum L about the pivot</Key>
          <Key colour={INK.force}>weight, acting a distance l up the axle, and its torque τ drawn at the tip of L</Key>
          <Key colour={INK.body}>path of the axle on a sphere, and its tilt</Key>
          <Key colour={INK.exact} dashed>
            tilts the conserved quantities allow
          </Key>
        </Legend>
        <DemoNote>
          {settings.kind === 'top' ? (
            <>
              The top is a uniform disc of radius 10 cm on a light axle, its tip held at a fixed point on the post with no friction
              unless you switch it on.{' '}
            </>
          ) : (
            <>
              The wheel has all its mass in a rim of radius 30 cm. The end of the axle is treated as a fixed point, which is close
              enough for a long string.{' '}
            </>
          )}
          I is the moment about the axle and l the distance from pivot to centre of mass. Mass cancels from the circling rate,
          because the torque and the angular momentum are both proportional to it. “Steady” starts the axle circling at just the
          rate that needs no nodding; the push slider multiplies that. The equations are solved in full, with fixed-step
          Runge–Kutta, not with the fast-top formula. {settings.kind === 'top' && 'The friction is a simple model of a rounded tip rubbing on the post, with air drag; leave it on for half a minute to see the whole story.'}
        </DemoNote>
        <DemoNote>
          The Earth is a top too. The Moon and Sun pull on its equatorial bulge, and its axis circles once in about 25,800 years.
          Hipparchus knew of the drift about 130 BC. The Pole Star has not always been Polaris and will not always be.
          A gyroscope with nothing to exert a torque on it keeps pointing the same way, which is how it holds a direction in an
          aircraft or a spacecraft.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
