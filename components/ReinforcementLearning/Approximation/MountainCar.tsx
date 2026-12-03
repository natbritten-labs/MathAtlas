'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { mulberry32, type Rng } from '@/lib/rl/random';
import {
  GOAL_X,
  SarsaMountainCar,
  THROTTLE,
  V_MAX,
  V_MIN,
  X_MAX,
  X_MIN,
  hillHeight,
  mcReset,
  mcStep,
  type CarState,
} from '@/lib/rl/mountain-car';
import {
  FONT,
  INK,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  prepareCanvas,
  smooth,
  useAnimationLoop,
  useCanvas,
  valueColor,
} from '../shared/canvas';
import { useInView, withAlpha } from './helpers';

/**
 * Mountain car with episodic semi-gradient SARSA and tile coding (Sutton and
 * Barto's Example 10.1 settings). Four linked views: the car on the hill, a
 * three.js surface of the learned cost-to-go −maxₐ q̂(x, v, a) over the phase
 * plane (their Figure 10.1), the same surface seen from above with the
 * trajectories, and steps per episode on a log scale. In "You drive" mode the
 * reader works the throttle and their trajectory is drawn beside the agent's.
 */

const HUMAN = '#38bdf8'; // the reader's car and trajectory (sky), distinct from the agent's orange
const H_CAR = 200;
const H_3D = 400;
const H_PHASE = 200;
const H_CURVE = 190;
const SURF_N = 48;
const MAX_TRAJ = 4000;
const WATCH_STEPS_PER_SEC = 60;
const FAST_STEPS_PER_SEC = 1500;
const DRIVE_STEPS_PER_SEC = 40;

type Speed = 'watch' | 'fast' | 'max';
type Mode = 'agent' | 'drive';

// world coordinates of the 3D plot
const WX = (x: number) => ((x - (X_MIN + X_MAX) / 2) / ((X_MAX - X_MIN) / 2)) * 4;
const WY = (v: number) => (v / V_MAX) * 4;
const Z_HEIGHT = 3.2;

interface Human {
  state: CarState;
  throttle: number;
  steps: number;
  running: boolean;
  finished: boolean;
  trajectory: CarState[];
  last: CarState[];
  best: number | null;
  attempts: number;
  acc: number;
}

function newHuman(rng: Rng, prev?: Human): Human {
  const state = mcReset(rng);
  return {
    state,
    throttle: 0,
    steps: 0,
    running: false,
    finished: false,
    trajectory: [{ ...state }],
    last: prev?.last ?? [],
    best: prev?.best ?? null,
    attempts: prev?.attempts ?? 0,
    acc: 0,
  };
}

// ---------------------------------------------------------------------------
// 2D drawing helpers
// ---------------------------------------------------------------------------

function drawCarScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  car: CarState,
  throttle: number,
  colour: string,
  time: number,
  caption: string
) {
  const left = 18;
  const right = 18;
  const top = 34;
  const bottom = 18;
  const sx = (w - left - right) / (X_MAX - X_MIN);
  const sy = (h - top - bottom) / 2.15;
  const px = (x: number) => left + (x - X_MIN) * sx;
  const py = (y: number) => top + (1.05 - y) * sy;

  // hill
  const grad = ctx.createLinearGradient(0, top, 0, h);
  grad.addColorStop(0, 'rgba(99, 102, 241, 0.32)');
  grad.addColorStop(1, 'rgba(30, 27, 75, 0.15)');
  ctx.beginPath();
  ctx.moveTo(px(X_MIN), h);
  for (let i = 0; i <= 160; i++) {
    const x = X_MIN + ((X_MAX - X_MIN) * i) / 160;
    ctx.lineTo(px(x), py(hillHeight(x)));
  }
  ctx.lineTo(px(X_MAX), h);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i <= 160; i++) {
    const x = X_MIN + ((X_MAX - X_MIN) * i) / 160;
    if (i === 0) ctx.moveTo(px(x), py(hillHeight(x)));
    else ctx.lineTo(px(x), py(hillHeight(x)));
  }
  ctx.strokeStyle = 'rgba(165, 180, 252, 0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // left wall
  ctx.fillStyle = INK.wall;
  ctx.fillRect(px(X_MIN) - 8, py(hillHeight(X_MIN)) - 46, 8, 46 + h);

  // flag at the goal
  const gx = px(GOAL_X);
  const gy = py(hillHeight(GOAL_X));
  ctx.strokeStyle = INK.truth;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx - 2, gy);
  ctx.lineTo(gx - 2, gy - 30);
  ctx.stroke();
  ctx.fillStyle = INK.reward;
  ctx.beginPath();
  ctx.moveTo(gx - 2, gy - 30);
  const wave = Math.sin(time * 4) * 2;
  ctx.quadraticCurveTo(gx - 10, gy - 27 + wave, gx - 18, gy - 25);
  ctx.lineTo(gx - 2, gy - 20);
  ctx.closePath();
  ctx.fill();

  // valley marker
  label(ctx, 'goal', gx - 4, gy - 38, INK.reward, 'right');

  // the car, tilted to the slope in screen space
  const x = car.x;
  const slopeScreen = (-sy * 3 * Math.cos(3 * x)) / sx;
  const ang = Math.atan(slopeScreen);
  const cx = px(x);
  const cy = py(hillHeight(x));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  // thrust: arrow ahead, exhaust behind
  if (throttle !== 0) {
    const dir = throttle;
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dir * 22, -9);
    ctx.lineTo(dir * 40, -9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dir * 47, -9);
    ctx.lineTo(dir * 38, -14);
    ctx.lineTo(dir * 38, -4);
    ctx.closePath();
    ctx.fill();
    for (let k = 0; k < 3; k++) {
      const t = (time * 6 + k / 3) % 1;
      ctx.fillStyle = `rgba(226, 232, 240, ${0.45 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(-dir * (20 + 14 * t), -5 - 3 * t, 2 + 3 * t, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // body
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(-16, -16, 32, 10, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-8, -23, 16, 8, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(10, 10, 26, 0.6)';
  ctx.fillRect(-5, -21, 10, 4);
  // wheels
  for (const wxp of [-10, 10]) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wxp, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK.truth;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();

  label(ctx, caption, 10, 14, INK.text);
  // velocity gauge
  const gw = 90;
  const gx0 = w - gw - 12;
  ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.fillRect(gx0, 10, gw, 6);
  const frac = car.v / V_MAX;
  ctx.fillStyle = colour;
  ctx.fillRect(gx0 + gw / 2, 10, (frac * gw) / 2, 6);
  ctx.fillStyle = INK.truth;
  ctx.fillRect(gx0 + gw / 2 - 0.5, 8, 1, 10);
  label(ctx, 'velocity', gx0 - 6, 13, INK.dim, 'right');
}

function phasePlot(w: number, h: number) {
  return makePlot(w, h, [X_MIN, X_MAX], [V_MIN, V_MAX], { left: 52, right: 14, top: 14, bottom: 38 });
}

function drawTrajectory2D(ctx: CanvasRenderingContext2D, plot: ReturnType<typeof phasePlot>, traj: CarState[], colour: string, width: number) {
  if (traj.length < 2) return;
  drawCurve(
    ctx,
    plot,
    traj.map((s) => [s.x, s.v]),
    colour,
    width
  );
}

// ---------------------------------------------------------------------------

export function MountainCar() {
  const [mode, setMode] = useState<Mode>('agent');
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('fast');
  const [nTilings, setNTilings] = useState(8);
  const [alphaTotal, setAlphaTotal] = useState(0.5);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  // Built once: useRef(expr) would rebuild it on every render, i.e. every training frame.
  const [initialAgent] = useState(() => new SarsaMountainCar(mulberry32(seed), { nTilings, alphaTotal }));
  const agentRef = useRef<SarsaMountainCar>(initialAgent);
  const humanRngRef = useRef<Rng>(mulberry32(seed + 1000));
  const humanRef = useRef<Human>(newHuman(humanRngRef.current));
  const lastActionRef = useRef(1);
  const accRef = useRef(0);
  const lastTickRef = useRef(0);
  const surfaceDirtyRef = useRef(true);
  const phaseDirtyRef = useRef(true);
  const phaseOffRef = useRef<HTMLCanvasElement | null>(null);
  const phaseStampRef = useRef(-1);
  const zMaxRef = useRef(20);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const carCanvasRef = useRef<HTMLCanvasElement>(null);
  const phaseCanvasRef = useRef<HTMLCanvasElement>(null);

  const bump = useCallback(() => setTick((t) => t + 1), []);

  // New learner when the tiling or seed changes.
  useEffect(() => {
    agentRef.current = new SarsaMountainCar(mulberry32(seed), { nTilings, alphaTotal });
    zMaxRef.current = 20;
    surfaceDirtyRef.current = true;
    phaseDirtyRef.current = true;
    phaseStampRef.current = -1;
    setPlaying(false);
    bump();
    // α is applied live below, without a reset
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nTilings, seed, bump]);

  useEffect(() => {
    agentRef.current.alphaTotal = alphaTotal;
  }, [alphaTotal]);

  const resetAll = useCallback(() => {
    agentRef.current = new SarsaMountainCar(mulberry32(seed), { nTilings, alphaTotal });
    zMaxRef.current = 20;
    surfaceDirtyRef.current = true;
    phaseDirtyRef.current = true;
    phaseStampRef.current = -1;
    setPlaying(false);
    bump();
  }, [seed, nTilings, alphaTotal, bump]);

  const stepAgent = useCallback(() => {
    const info = agentRef.current.step();
    lastActionRef.current = info.done ? 1 : agentRef.current.action;
    surfaceDirtyRef.current = true;
    phaseDirtyRef.current = true;
  }, []);

  // ---------------------------------------------------------------------------
  // Driving
  // ---------------------------------------------------------------------------
  const setThrottle = useCallback(
    (t: number) => {
      const hmn = humanRef.current;
      if (hmn.finished) humanRef.current = newHuman(humanRngRef.current, hmn);
      humanRef.current.throttle = t;
      humanRef.current.running = true;
      bump();
    },
    [bump]
  );

  const restartDrive = useCallback(() => {
    humanRef.current = newHuman(humanRngRef.current, humanRef.current);
    bump();
  }, [bump]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (mode !== 'drive') return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') setThrottle(-1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') setThrottle(1);
    else if (k === 'ArrowDown' || k === 's' || k === 'S' || k === ' ') setThrottle(0);
    else if (k === 'r' || k === 'R') restartDrive();
    else return;
    e.preventDefault();
  };
  const onKeyUp = (e: React.KeyboardEvent) => {
    if (mode !== 'drive') return;
    const k = e.key;
    if (['ArrowLeft', 'ArrowRight', 'a', 'A', 'd', 'D'].includes(k) && humanRef.current.running) {
      humanRef.current.throttle = 0;
      bump();
    }
  };

  // ---------------------------------------------------------------------------
  // The main loop: advance the learner or the reader's car, redraw the 2D views.
  // ---------------------------------------------------------------------------
  const timeRef = useRef(0);
  useAnimationLoop((dt) => {
    timeRef.current += dt;
    const agent = agentRef.current;
    if (mode === 'agent' && playing) {
      if (speed === 'max') {
        const start = performance.now();
        let n = 0;
        while (performance.now() - start < 9) {
          for (let i = 0; i < 200; i++) agent.step();
          n += 200;
          if (n > 200000) break;
        }
        lastActionRef.current = agent.action;
        surfaceDirtyRef.current = true;
        phaseDirtyRef.current = true;
      } else {
        accRef.current += dt * (speed === 'watch' ? WATCH_STEPS_PER_SEC : FAST_STEPS_PER_SEC);
        const start = performance.now();
        while (accRef.current >= 1) {
          accRef.current -= 1;
          stepAgent();
          if (performance.now() - start > 9) {
            accRef.current = 0;
            break;
          }
        }
      }
    }
    if (mode === 'drive') {
      const hmn = humanRef.current;
      if (hmn.running && !hmn.finished) {
        hmn.acc += dt * DRIVE_STEPS_PER_SEC;
        while (hmn.acc >= 1 && !hmn.finished) {
          hmn.acc -= 1;
          const r = mcStep(hmn.state, hmn.throttle);
          hmn.state = r.state;
          hmn.steps++;
          if (hmn.trajectory.length < MAX_TRAJ) hmn.trajectory.push({ ...r.state });
          if (r.done) {
            hmn.finished = true;
            hmn.running = false;
            hmn.attempts++;
            hmn.last = hmn.trajectory;
            hmn.best = hmn.best === null ? hmn.steps : Math.min(hmn.best, hmn.steps);
            bump();
          }
        }
      }
    }
    drawCar();
    drawPhase();
    const now = performance.now();
    if (now - lastTickRef.current > 200) {
      lastTickRef.current = now;
      bump();
    }
  }, inView);

  const drawCar = () => {
    const c = carCanvasRef.current;
    const prepared = c && prepareCanvas(c);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    const agent = agentRef.current;
    if (modeRef.current === 'agent') {
      drawCarScene(
        ctx,
        width,
        height,
        agent.state,
        playing ? THROTTLE[lastActionRef.current] : 0,
        INK.agent,
        timeRef.current,
        `Agent · episode ${agent.episode + 1} · step ${agent.stepInEpisode}`
      );
    } else {
      const hmn = humanRef.current;
      drawCarScene(
        ctx,
        width,
        height,
        hmn.state,
        hmn.running ? hmn.throttle : 0,
        HUMAN,
        timeRef.current,
        hmn.finished ? `You reached the flag in ${hmn.steps} steps` : `You · step ${hmn.steps}`
      );
    }
  };

  const drawPhase = () => {
    const c = phaseCanvasRef.current;
    const prepared = c && prepareCanvas(c);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    const agent = agentRef.current;
    const plot = phasePlot(width, height);
    // cost-to-go heatmap, recomputed a few times a second
    const stamp = Math.floor(performance.now() / 300);
    if (!phaseOffRef.current) phaseOffRef.current = document.createElement('canvas');
    const off = phaseOffRef.current;
    if (phaseStampRef.current === -1 || off.width === 0 || (phaseDirtyRef.current && phaseStampRef.current !== stamp)) {
      phaseDirtyRef.current = false;
      phaseStampRef.current = stamp;
      const NX = 85;
      const NV = 60;
      off.width = NX;
      off.height = NV;
      const octx = off.getContext('2d');
      if (octx) {
        const img = octx.createImageData(NX, NV);
        const zMax = zMaxRef.current;
        for (let j = 0; j < NV; j++)
          for (let i = 0; i < NX; i++) {
            const x = X_MIN + ((i + 0.5) / NX) * (X_MAX - X_MIN);
            const v = V_MAX - ((j + 0.5) / NV) * (V_MAX - V_MIN);
            const col = valueColor(-agent.costToGo(x, v), zMax).match(/\d+/g)!;
            const k = (j * NX + i) * 4;
            img.data[k] = +col[0];
            img.data[k + 1] = +col[1];
            img.data[k + 2] = +col[2];
            img.data[k + 3] = 255;
          }
        octx.putImageData(img, 0, 0);
      }
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, plot.left, plot.top, plot.width, plot.height);
    ctx.restore();
    drawAxes(ctx, plot, [-1.2, -0.8, -0.4, 0, 0.4], [-0.07, 0, 0.07], {
      xLabel: 'position x',
      yLabel: 'velocity v',
      fmtX: (v) => v.toFixed(1),
      fmtY: (v) => (v === 0 ? '0' : v.toFixed(2)),
    });
    // goal line
    ctx.strokeStyle = INK.reward;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(plot.x(GOAL_X) - 1, plot.top);
    ctx.lineTo(plot.x(GOAL_X) - 1, plot.top + plot.height);
    ctx.stroke();
    const hmn = humanRef.current;
    // the reader's runs
    if (hmn.last.length && hmn.last !== hmn.trajectory) drawTrajectory2D(ctx, plot, hmn.last, withAlpha(HUMAN, 0.45), 1.5);
    if (modeRef.current === 'drive') drawTrajectory2D(ctx, plot, hmn.trajectory, HUMAN, 2.2);
    // the agent's
    const watching = modeRef.current === 'agent' && speedRef.current === 'watch';
    const agentTraj = watching || agent.lastTrajectory.length === 0 ? agent.trajectory : agent.lastTrajectory;
    drawTrajectory2D(ctx, plot, agentTraj, modeRef.current === 'agent' ? INK.agent : withAlpha(INK.agent, 0.45), 2);
    const cur = modeRef.current === 'agent' ? agent.state : hmn.state;
    ctx.fillStyle = modeRef.current === 'agent' ? INK.agent : HUMAN;
    ctx.beginPath();
    ctx.arc(plot.x(cur.x), plot.y(cur.v), 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK.background;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    label(ctx, 'Phase plane, cost-to-go from above', plot.left + 6, plot.top + 10, INK.text);
  };

  // Redraw static views when paused or the mode changes.
  useEffect(() => {
    drawCar();
    drawPhase();
  });

  // ---------------------------------------------------------------------------
  // three.js: the cost-to-go surface
  // ---------------------------------------------------------------------------
  const threeRef = useThreeScene(
    { height: H_3D, cameraPosition: [-7.5, -10.5, 8.5], target: [0, 0, 1.2], minDistance: 6, maxDistance: 30 },
    ({ scene }) => {
      const n = SURF_N;
      const positions = new Float32Array((n + 1) * (n + 1) * 3);
      const colors = new Float32Array((n + 1) * (n + 1) * 3);
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const k = (j * (n + 1) + i) * 3;
          positions[k] = WX(X_MIN + ((X_MAX - X_MIN) * i) / n);
          positions[k + 1] = WY(V_MIN + ((V_MAX - V_MIN) * j) / n);
        }
      const index: number[] = [];
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const a = j * (n + 1) + i;
          index.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
        }
      const geom = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(positions, 3);
      const colAttr = new THREE.BufferAttribute(colors, 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      colAttr.setUsage(THREE.DynamicDrawUsage);
      geom.setAttribute('position', posAttr);
      geom.setAttribute('color', colAttr);
      geom.setIndex(index);
      const surface = new THREE.Mesh(
        geom,
        new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 35, specular: 0x222244 })
      );
      scene.add(surface);
      const wire = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color: 0xc7d2fe, wireframe: true, transparent: true, opacity: 0.07 }));
      scene.add(wire);

      // floor frame, goal line and labels
      const frame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(8, 8)),
        new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.6 })
      );
      scene.add(frame);
      const zeroV = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-4, 0, 0), new THREE.Vector3(4, 0, 0)]),
        new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.4 })
      );
      scene.add(zeroV);
      const goal = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(WX(GOAL_X), -4, 0.01), new THREE.Vector3(WX(GOAL_X), 4, 0.01)]),
        new THREE.LineBasicMaterial({ color: INK.reward })
      );
      scene.add(goal);
      const lx = textSprite('position', { size: 0.4 });
      lx.position.set(0, -4.8, 0);
      const lv = textSprite('velocity', { size: 0.4 });
      lv.position.set(-4.9, 0, 0);
      const lz = textSprite('cost-to-go', { size: 0.4 });
      lz.position.set(-4.3, 4.3, Z_HEIGHT + 0.4);
      const lg = textSprite('goal', { size: 0.35, color: INK.reward });
      lg.position.set(WX(GOAL_X), 4.5, 0.2);
      scene.add(lx, lv, lz, lg);
      const zAxis = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-4, 4, 0), new THREE.Vector3(-4, 4, Z_HEIGHT)]),
        new THREE.LineBasicMaterial({ color: 0x64748b })
      );
      scene.add(zAxis);

      const makeTrail = (colour: string) => {
        const g = new THREE.BufferGeometry();
        const arr = new Float32Array(MAX_TRAJ * 3);
        const attr = new THREE.BufferAttribute(arr, 3);
        attr.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('position', attr);
        g.setDrawRange(0, 0);
        const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: colour, linewidth: 2 }));
        line.frustumCulled = false;
        scene.add(line);
        return { g, arr, attr, line };
      };
      const agentTrail = makeTrail(INK.agent);
      const humanTrail = makeTrail(HUMAN);
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: INK.agent }));
      scene.add(marker);

      const color = new THREE.Color();
      let lastSurface = -1;

      const zOf = (c: number) => (Math.max(0, c) / zMaxRef.current) * Z_HEIGHT;
      const fillTrail = (trail: ReturnType<typeof makeTrail>, traj: CarState[], agent: SarsaMountainCar) => {
        const m = Math.min(traj.length, MAX_TRAJ);
        const start = traj.length - m;
        for (let i = 0; i < m; i++) {
          const s = traj[start + i];
          trail.arr[3 * i] = WX(s.x);
          trail.arr[3 * i + 1] = WY(s.v);
          trail.arr[3 * i + 2] = zOf(agent.costToGo(s.x, s.v)) + 0.06;
        }
        trail.attr.needsUpdate = true;
        trail.g.setDrawRange(0, m);
      };

      return (time) => {
        const agent = agentRef.current;
        // surface, at most ~5 times a second
        if (surfaceDirtyRef.current && time - lastSurface > 0.2) {
          lastSurface = time;
          surfaceDirtyRef.current = false;
          let zMax = 0;
          const costs = new Float64Array((n + 1) * (n + 1));
          for (let j = 0; j <= n; j++)
            for (let i = 0; i <= n; i++) {
              const c = agent.costToGo(X_MIN + ((X_MAX - X_MIN) * i) / n, V_MIN + ((V_MAX - V_MIN) * j) / n);
              costs[j * (n + 1) + i] = c;
              if (c > zMax) zMax = c;
            }
          zMaxRef.current = Math.max(zMaxRef.current, zMax);
          const zm = zMaxRef.current;
          for (let v = 0; v < costs.length; v++) {
            positions[3 * v + 2] = (Math.max(0, costs[v]) / zm) * Z_HEIGHT;
            color.setStyle(valueColor(-costs[v], zm));
            // lift the darkest values so the surface stays visible on the dark background
            colors[3 * v] = color.r * 0.85 + 0.08;
            colors[3 * v + 1] = color.g * 0.85 + 0.08;
            colors[3 * v + 2] = color.b * 0.85 + 0.14;
          }
          posAttr.needsUpdate = true;
          colAttr.needsUpdate = true;
          geom.computeVertexNormals();
          geom.computeBoundingSphere();
        }
        const m = modeRef.current;
        const watching = m === 'agent' && speedRef.current === 'watch';
        const traj = watching || agent.lastTrajectory.length === 0 ? agent.trajectory : agent.lastTrajectory;
        fillTrail(agentTrail, traj, agent);
        const hmn = humanRef.current;
        const htraj = m === 'drive' ? hmn.trajectory : hmn.last;
        fillTrail(humanTrail, htraj, agent);
        const cur = m === 'agent' ? agent.state : hmn.state;
        marker.position.set(WX(cur.x), WY(cur.v), zOf(agent.costToGo(cur.x, cur.v)) + 0.12);
        (marker.material as THREE.MeshBasicMaterial).color.set(m === 'agent' ? INK.agent : HUMAN);
      };
    }
  );

  // ---------------------------------------------------------------------------
  // Learning curve
  // ---------------------------------------------------------------------------
  const agent = agentRef.current;
  const lengths = agent.episodeLengths;
  const hmn = humanRef.current;
  const curveRef = useCanvas(
    (ctx, w, h) => {
      const nEp = lengths.length;
      const xMax = Math.max(20, nEp);
      const yLo = 2;
      const yHi = Math.max(4, Math.log10(Math.max(10, ...lengths.slice(0, 5))) + 0.1);
      const plot = makePlot(w, h, [1, xMax], [yLo, yHi], { left: 52, right: 14, top: 14, bottom: 38 });
      const yTicks = [2, 3, 4].filter((t) => t <= yHi);
      drawAxes(ctx, plot, niceTicks(xMax), yTicks, {
        xLabel: 'episode',
        yLabel: 'steps (log scale)',
        fmtY: (v) => String(Math.round(10 ** v)),
      });
      if (hmn.best !== null) {
        drawCurve(ctx, plot, [[1, Math.log10(hmn.best)], [xMax, Math.log10(hmn.best)]], HUMAN, 1.5, [6, 4]);
        label(ctx, `your best ${hmn.best}`, plot.left + plot.width - 4, plot.y(Math.log10(hmn.best)) - 9, HUMAN, 'right');
      }
      if (!nEp) {
        label(ctx, 'Steps per episode will appear here', plot.left + 10, plot.top + plot.height / 2, INK.muted);
        return;
      }
      ctx.fillStyle = withAlpha(INK.agent, 0.45);
      lengths.forEach((L, i) => {
        ctx.beginPath();
        ctx.arc(plot.x(i + 1), plot.y(Math.log10(L)), 2, 0, Math.PI * 2);
        ctx.fill();
      });
      const sm = smooth(lengths.map((L) => Math.log10(L)), 0.15);
      drawCurve(ctx, plot, sm.map((v, i) => [i + 1, v]), INK.agent, 2);
      ctx.font = FONT;
    },
    [lengths.length, hmn.best]
  );

  // ---------------------------------------------------------------------------
  // Readouts
  // ---------------------------------------------------------------------------
  const last = lengths.at(-1);
  const recent = lengths.slice(-10);
  const avg10 = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : null;

  let callout: string;
  if (mode === 'drive') {
    callout = hmn.finished
      ? `${hmn.steps} steps. ${hmn.best !== null && agent.episodeLengths.length ? `The agent’s last episode took ${last}.` : ''} Your trajectory (sky blue) spirals outward in the phase plane: each swing adds energy until the car can clear the hill. Press any throttle to go again.`
      : hmn.running
        ? 'Holding full throttle up the right slope stalls about halfway. Try pushing in whichever direction you are already moving.'
        : 'Pick Reverse, Coast or Throttle (or use the arrow keys after clicking the demo) to start the clock. Reach the flag in as few steps as you can.';
  } else if (agent.totalSteps === 0) {
    callout =
      'Press Play. Every action value starts at 0, but every real step costs −1, so whatever the car has already tried looks worse than what it has not. That optimism alone makes it explore, even though ε = 0.';
  } else if (agent.episode === 0) {
    callout = `First episode, step ${agent.stepInEpisode}. The car cannot drive straight up. Watch the surface: each visited region sinks into a cost of a few steps, pushing the greedy choice elsewhere until a swing happens to build up enough speed.`;
  } else if (avg10 !== null && avg10 > 400) {
    callout = `Episode ${agent.episode + 1}: the last ten took ${Math.round(avg10)} steps on average. The surface is filling in, and the car is learning to back up first.`;
  } else if (avg10 !== null && avg10 > 200) {
    callout = `Down to ${Math.round(avg10)} steps per episode. The cost-to-go surface is forming its spiral: states with more energy, higher up the swing, are cheaper.`;
  } else {
    callout = `Solved: about ${Math.round(avg10 ?? 0)} steps per episode, from over a thousand at first. The car rocks back up the left slope, then throttles through the valley. In the phase plane its trajectory spirals outward; on the surface, the spiral of Sutton and Barto’s Figure 10.1.`;
  }

  return (
    <DemoFrame>
      <div
        ref={frameRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        className="outline-none"
        style={{ background: INK.background }}
        aria-label="Mountain car demo"
      >
        <div className="grid gap-0 md:grid-cols-2">
          <canvas ref={carCanvasRef} className="block w-full" style={{ height: H_CAR }} aria-label="The car on the hill" />
          <div className="relative md:row-span-2">
            <div ref={threeRef} className="w-full touch-none" style={{ height: H_3D }} />
            <div className="pointer-events-none absolute left-3 top-2 text-xs text-slate-300">
              Cost-to-go −maxₐ q̂(x, v, a) · drag to orbit
            </div>
          </div>
          <canvas ref={phaseCanvasRef} className="block w-full" style={{ height: H_PHASE }} aria-label="Phase plane" />
        </div>
        <canvas ref={curveRef} className="block w-full border-t border-slate-800" style={{ height: H_CURVE }} aria-label="Steps per episode" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Who drives"
            options={[
              { value: 'agent', label: 'Agent learns' },
              { value: 'drive', label: 'You drive' },
            ]}
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              setPlaying(false);
              if (m === 'drive') {
                restartDrive();
                frameRef.current?.focus({ preventScroll: true });
              }
            }}
          />
          {mode === 'agent' ? (
            <>
              <ActionButton primary onClick={() => setPlaying((p) => !p)}>
                {playing ? 'Pause' : 'Play'}
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setPlaying(false);
                  stepAgent();
                  bump();
                }}
              >
                Step
              </ActionButton>
              <ActionButton onClick={resetAll}>Reset</ActionButton>
              <ActionButton onClick={() => setSeed((s) => s + 1)}>New seed</ActionButton>
              <OptionGroup
                aria-label="Speed"
                options={[
                  { value: 'watch', label: 'Watch every step' },
                  { value: 'fast', label: 'Fast' },
                  { value: 'max', label: 'Fast-forward' },
                ]}
                value={speed}
                onValueChange={setSpeed}
              />
            </>
          ) : (
            <>
              <OptionGroup
                aria-label="Throttle"
                options={[
                  { value: -1, label: '← Reverse' },
                  { value: 0, label: 'Coast' },
                  { value: 1, label: 'Throttle →' },
                ]}
                value={hmn.running ? hmn.throttle : 99}
                onValueChange={(t) => setThrottle(t)}
              />
              <ActionButton onClick={restartDrive}>Restart</ActionButton>
            </>
          )}
        </div>
        {mode === 'agent' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <DemoStat value={agent.episode + 1} label="episode" />
            <DemoStat value={agent.stepInEpisode} label="steps this episode" />
            <DemoStat value={last ?? '—'} label="steps last episode" />
            <DemoStat value={avg10 === null ? '—' : Math.round(avg10)} label="mean of last 10 episodes" tone="emerald" />
            <DemoStat value={agent.totalSteps.toLocaleString('en-GB')} label="total steps learned from" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={hmn.steps} label="your steps" tone="cyan" />
            <DemoStat value={hmn.best ?? '—'} label="your best" tone="cyan" />
            <DemoStat value={hmn.attempts} label="attempts" />
            <DemoStat value={last ?? '—'} label="agent’s last episode" />
          </div>
        )}
        <DemoCallout>{callout}</DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Number of tilings (resets the learner)"
            aria-label="Number of tilings"
            value={nTilings}
            min={1}
            max={16}
            step={1}
            onValueChange={setNTilings}
          />
          <LabeledSlider
            label="Step size α (× 1/tilings)"
            aria-label="Step size alpha times number of tilings"
            value={alphaTotal}
            min={0.1}
            max={1}
            step={0.05}
            onValueChange={setAlphaTotal}
            displayValue={`${alphaTotal.toFixed(2)}/${nTilings}`}
          />
        </div>
        <DemoNote>
          Semi-gradient SARSA, γ = 1, ε = 0, one weight vector per action over {nTilings} tilings of 8 × 8 tiles with
          asymmetric offsets. The surface and the phase-plane heatmap show the learned cost-to-go (deeper rose = more steps
          expected; dark = still at the optimistic starting value of 0). The orange line is the agent’s latest episode, sky blue
          is yours. Episodes are cut off at 10,000 steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function niceTicks(xMax: number): number[] {
  const step = xMax <= 20 ? 5 : xMax <= 60 ? 10 : xMax <= 150 ? 25 : xMax <= 400 ? 50 : 100;
  const out = [1];
  for (let t = step; t <= xMax; t += step) out.push(t);
  return out;
}
