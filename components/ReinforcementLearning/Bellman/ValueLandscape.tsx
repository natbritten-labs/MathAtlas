'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { clearGroup, useThreeScene, type ThreeContext } from '@/components/Calculus/shared/three';
import { type Cell, type GridSpec, arrivalReward, buildGridMDP, cellXY } from '@/lib/rl/gridworld';
import {
  type ValueWorld,
  countOptimalGreedy,
  solveOptimal,
  sweepsToConverge,
  valueIterationSteps,
  valueWorld,
  type SweepResult,
} from '@/lib/rl/dp';
import { INK, makePlot, drawCurve, label, useAnimationLoop, useCanvas, valueColor } from '../shared/canvas';
import { GridworldCanvas } from '../shared/GridworldCanvas';
import { sci, useInView } from './helpers';

/**
 * Value iteration as a landscape. Every cell of a gridworld is a column whose
 * height is the current estimate Vₖ(s); each Bellman sweep
 *   Vₖ₊₁(s) = maxₐ Σ P(s′|s, a)[R + γ Vₖ(s′)]
 * raises the landscape out of the goal and lets it flow outward. Goals and pits
 * are drawn at their reward, so the landscape reads as one surface. A 2D
 * mini-map shows the same values and doubles as the editor.
 */

const HEIGHT_3D = 400;
const BOARD = 10; // world units across the longer side of the board
const COLUMN_HEIGHT = 3; // world units for |V| = scale
const CONVERGED = 1e-6;

const WORLDS: { value: ValueWorld; label: string }[] = [
  { value: 'maze', label: 'Maze' },
  { value: 'classic', label: 'Classic 4×3' },
  { value: 'room', label: 'Open room' },
  { value: 'big', label: 'Big maze 15×15' },
];

type Tool = 'wall' | 'pit' | 'goal' | 'floor';
const TOOLS: { value: Tool; label: string }[] = [
  { value: 'wall', label: 'Wall' },
  { value: 'pit', label: 'Pit' },
  { value: 'goal', label: 'Goal' },
  { value: 'floor', label: 'Floor' },
];

/** Height shown for each cell: V for floor cells, the arrival reward for goals and pits. */
function surfaceValues(spec: GridSpec, V: ArrayLike<number>): Float64Array {
  const out = new Float64Array(spec.cells.length);
  for (let s = 0; s < out.length; s++) {
    const c = spec.cells[s];
    out[s] = c === 'goal' || c === 'pit' ? arrivalReward(spec, s) : c === 'wall' ? 0 : V[s];
  }
  return out;
}

/** A soft round glow texture for goals and pits. */
function glowTexture(color: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface Board {
  spec: GridSpec;
  cs: number;
  columns: THREE.InstancedMesh;
  arrows: THREE.InstancedMesh;
  glows: { sprite: THREE.Sprite; phase: number }[];
  /** Floor states drawn as columns, in instance order. */
  floorStates: number[];
  display: Float64Array;
}

function worldXY(spec: GridSpec, cs: number, s: number): [number, number] {
  const [x, y] = cellXY(spec, s);
  return [(x - (spec.width - 1) / 2) * cs, ((spec.height - 1) / 2 - y) * cs];
}

/** Rotation about z that turns a +y cone into each grid action (up, right, down, left). */
const ARROW_ROT = [0, -Math.PI / 2, Math.PI, Math.PI / 2];

export function ValueLandscape() {
  const [world, setWorld] = useState<ValueWorld>('maze');
  const [gamma, setGamma] = useState(0.95);
  const [slip, setSlip] = useState(0);
  const [stepReward, setStepReward] = useState(0);
  const [inPlace, setInPlace] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(4);
  const [showArrows, setShowArrows] = useState(true);
  const [tool, setTool] = useState<Tool>('wall');
  const [cells, setCells] = useState<Cell[] | null>(null);
  const [, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  const baseSpec = useMemo(() => valueWorld(world, { slip, stepReward }), [world, slip, stepReward]);
  const spec = useMemo<GridSpec>(() => (cells && cells.length === baseSpec.cells.length ? { ...baseSpec, cells } : baseSpec), [baseSpec, cells]);
  const mdp = useMemo(() => buildGridMDP(spec), [spec]);
  const Vstar = useMemo(() => solveOptimal(mdp, gamma), [mdp, gamma]);
  const scale = useMemo(() => {
    let m = 1;
    for (let s = 0; s < mdp.nStates; s++) m = Math.max(m, Math.abs(Vstar[s]), Math.abs(arrivalReward(spec, s)));
    return m;
  }, [mdp, Vstar, spec]);
  const sweepCounts = useMemo(
    () => ({ sync: sweepsToConverge(mdp, gamma, false, CONVERGED), inPlace: sweepsToConverge(mdp, gamma, true, CONVERGED) }),
    [mdp, gamma]
  );
  const active = useMemo(() => spec.cells.map((c) => c === 'floor' || c === 'start'), [spec]);

  // Learner state lives in refs; React re-renders on a tick.
  const genRef = useRef<Generator<SweepResult, never, void> | null>(null);
  const VRef = useRef<Float64Array>(new Float64Array(mdp.nStates));
  const kRef = useRef(0);
  const residualsRef = useRef<number[]>([]);
  const accRef = useRef(0);

  const reset = useCallback(() => {
    genRef.current = valueIterationSteps(mdp, gamma, { inPlace });
    VRef.current = new Float64Array(mdp.nStates);
    kRef.current = 0;
    residualsRef.current = [];
    accRef.current = 0;
    setTick((t) => t + 1);
  }, [mdp, gamma, inPlace]);

  useEffect(() => {
    reset();
    setPlaying(false);
  }, [reset]);

  const converged = kRef.current > 0 && (residualsRef.current.at(-1) ?? Infinity) < CONVERGED;

  const sweep = useCallback(() => {
    if (!genRef.current) return;
    const r = genRef.current.next().value;
    VRef.current = r.V;
    kRef.current = r.k;
    residualsRef.current.push(r.residual);
    if (r.residual < CONVERGED) setPlaying(false);
    setTick((t) => t + 1);
  }, []);

  useAnimationLoop((dt) => {
    accRef.current += dt * speed;
    if (accRef.current >= 1) {
      accRef.current = Math.min(accRef.current - 1, 1);
      sweep();
    }
  }, playing && inView);

  const Vcur = VRef.current;
  const V = useMemo(() => (Vcur.length === mdp.nStates ? Vcur : new Float64Array(mdp.nStates)), [Vcur, mdp]);
  const greedy = useMemo(() => countOptimalGreedy(mdp, V, Vstar, gamma, active), [mdp, V, Vstar, gamma, active]);
  const nonOptimal = kRef.current === 0 ? [] : greedy.nonOptimal;

  const editCell = useCallback(
    (s: number) => {
      const current = spec.cells[s];
      if (current === 'start') return;
      const next: Cell = current === tool ? 'floor' : tool;
      const nextCells = [...spec.cells];
      nextCells[s] = next;
      setCells(nextCells);
      setPlaying(false);
    },
    [spec, tool]
  );

  // ---------------------------------------------------------------------------
  // three.js scene
  // ---------------------------------------------------------------------------
  const ctxRef = useRef<ThreeContext | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const boardRef = useRef<Board | null>(null);
  const targetRef = useRef<Float64Array>(new Float64Array(0));
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const arrowsRef = useRef<{ show: boolean; policy: number[] }>({ show: true, policy: [] });
  arrowsRef.current = { show: showArrows && kRef.current > 0, policy: greedy.policy };
  const clickRef = useRef(editCell);
  clickRef.current = editCell;

  const containerRef = useThreeScene({ height: HEIGHT_3D, cameraPosition: [0, -11.5, 10.5], target: [0, 0, 0.3], minDistance: 6, maxDistance: 30 }, (ctx) => {
    ctxRef.current = ctx;
    const group = new THREE.Group();
    ctx.scene.add(group);
    groupRef.current = group;

    // Click (not drag) on the board edits a cell.
    const el = ctx.renderer.domElement;
    let down: [number, number] | null = null;
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hit = new THREE.Vector3();
    el.addEventListener('pointerdown', (e) => {
      down = [e.clientX, e.clientY];
    });
    el.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]);
      down = null;
      const board = boardRef.current;
      if (moved > 5 || !board) return;
      const rect = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, ctx.camera);
      if (!raycaster.ray.intersectPlane(plane, hit)) return;
      const { spec: sp, cs } = board;
      const x = Math.round(hit.x / cs + (sp.width - 1) / 2);
      const y = Math.round((sp.height - 1) / 2 - hit.y / cs);
      if (x < 0 || y < 0 || x >= sp.width || y >= sp.height) return;
      clickRef.current(y * sp.width + x);
    });

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const color = new THREE.Color();

    return (time, dt) => {
      const board = boardRef.current;
      if (!board) return;
      const target = targetRef.current;
      const { display, cs, spec: sp } = board;
      const k = 1 - Math.exp(-dt * 9);
      const sc = scaleRef.current;
      const hPer = COLUMN_HEIGHT / sc;
      const foot = cs * 0.86;
      const { show, policy } = arrowsRef.current;
      board.floorStates.forEach((s, i) => {
        const t = target.length === display.length ? target[s] : 0;
        display[s] += (t - display[s]) * k;
        const v = display[s];
        const h = v * hPer;
        const [wx, wy] = worldXY(sp, cs, s);
        const hh = Math.max(Math.abs(h), 0.02);
        pos.set(wx, wy, h >= 0 ? hh / 2 : -hh / 2);
        scl.set(foot, foot, hh);
        q.identity();
        m.compose(pos, q, scl);
        board.columns.setMatrixAt(i, m);
        color.setStyle(valueColor(v, sc));
        board.columns.setColorAt(i, color);
        // policy arrow above the column
        const a = policy[s] ?? 0;
        q.setFromAxisAngle(zAxis, ARROW_ROT[a]);
        pos.set(wx, wy, Math.max(h, 0) + 0.28 + 0.04 * Math.sin(time * 3 + s));
        scl.setScalar(show ? 1 : 0);
        m.compose(pos, q, scl);
        board.arrows.setMatrixAt(i, m);
      });
      board.columns.instanceMatrix.needsUpdate = true;
      if (board.columns.instanceColor) board.columns.instanceColor.needsUpdate = true;
      board.arrows.instanceMatrix.needsUpdate = true;
      for (const g of board.glows) {
        const pulse = 1 + 0.12 * Math.sin(time * 2.4 + g.phase);
        g.sprite.scale.set(cs * 2.2 * pulse, cs * 2.2 * pulse, 1);
      }
    };
  });

  // Rebuild the board when the grid changes.
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    clearGroup(group);
    const cs = BOARD / Math.max(spec.width, spec.height);
    const hPer = COLUMN_HEIGHT / scale;
    const floorStates: number[] = [];
    for (let s = 0; s < spec.cells.length; s++) if (spec.cells[s] === 'floor' || spec.cells[s] === 'start') floorStates.push(s);

    // Base plate.
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.width * cs + 0.3, spec.height * cs + 0.3),
      new THREE.MeshBasicMaterial({ color: 0x1e1b4b, transparent: true, opacity: 0.35, depthWrite: false })
    );
    plate.position.z = -0.01;
    group.add(plate);

    const columns = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 30, specular: 0x222244 }),
      Math.max(1, floorStates.length)
    );
    columns.count = floorStates.length;
    columns.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const c0 = new THREE.Color(INK.floor);
    for (let i = 0; i < floorStates.length; i++) columns.setColorAt(i, c0);
    group.add(columns);

    const arrows = new THREE.InstancedMesh(
      new THREE.ConeGeometry(cs * 0.16, cs * 0.42, 12),
      new THREE.MeshBasicMaterial({ color: 0xf1f5f9 }),
      Math.max(1, floorStates.length)
    );
    arrows.count = floorStates.length;
    arrows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(arrows);

    const glows: Board['glows'] = [];
    const goalTex = glowTexture('rgba(52, 211, 153, 0.85)');
    const pitTex = glowTexture('rgba(251, 113, 133, 0.8)');
    spec.cells.forEach((c, s) => {
      const [wx, wy] = worldXY(spec, cs, s);
      if (c === 'wall') {
        const h = 0.55;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, h), new THREE.MeshPhongMaterial({ color: INK.wall, shininess: 5 }));
        wall.position.set(wx, wy, h / 2);
        group.add(wall);
      } else if (c === 'goal' || c === 'pit') {
        const r = arrivalReward(spec, s);
        const h = Math.max(Math.abs(r * hPer), 0.05);
        const col = c === 'goal' ? INK.reward : INK.penalty;
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(cs * 0.86, cs * 0.86, h),
          new THREE.MeshPhongMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, transparent: true, opacity: 0.92 })
        );
        mesh.position.set(wx, wy, r >= 0 ? h / 2 : -h / 2);
        group.add(mesh);
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: c === 'goal' ? goalTex : pitTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        sprite.position.set(wx, wy, r >= 0 ? h + 0.1 : 0.1);
        group.add(sprite);
        glows.push({ sprite, phase: s });
      }
    });

    boardRef.current = { spec, cs, columns, arrows, glows, floorStates, display: new Float64Array(spec.cells.length) };
  }, [spec, scale]);

  // Push the current values to the scene.
  useEffect(() => {
    targetRef.current = surfaceValues(spec, V);
  });

  // Residual sparkline (log scale).
  const residuals = residualsRef.current;
  const sparkRef = useCanvas(
    (ctx, w, h) => {
      const rs = residuals.filter((r) => r > 0);
      if (!rs.length) {
        label(ctx, 'The residual after each sweep will appear here (log scale)', 8, h / 2, INK.muted);
        return;
      }
      const logs = rs.map((r) => Math.log10(r));
      const lo = Math.min(-6, ...logs);
      const hi = Math.max(0, ...logs);
      const plot = makePlot(w, h, [1, Math.max(2, rs.length)], [lo, hi], { left: 6, right: 6, top: 6, bottom: 6 });
      drawCurve(ctx, plot, logs.map((v, i) => [i + 1, v]), INK.agent, 1.5);
      ctx.strokeStyle = INK.grid;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(-6));
      ctx.lineTo(plot.left + plot.width, plot.y(-6));
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'log residual', 8, 12, INK.muted);
    },
    [residuals.length]
  );

  const k = kRef.current;
  const residual = residuals.at(-1);

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid gap-0 md:grid-cols-[1fr_260px]">
        <div className="relative" style={{ background: INK.background }}>
          <div ref={containerRef} className="w-full touch-none" style={{ height: HEIGHT_3D }} />
          <div className="pointer-events-none absolute left-3 top-2 text-xs text-slate-300">
            Drag to orbit · click a cell to edit
          </div>
        </div>
        <div className="space-y-2 border-t p-3 md:border-l md:border-t-0" style={{ background: INK.background }}>
          <GridworldCanvas
            spec={spec}
            values={V}
            valueScale={scale}
            policy={showArrows && k > 0 ? greedy.policy : undefined}
            highlight={{ cells: nonOptimal, color: INK.agent }}
            height={220}
            onCellDown={(s) => editCell(s)}
          />
          <canvas ref={sparkRef} className="block h-16 w-full" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={converged}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              sweep();
            }}
            disabled={converged}
          >
            Step one sweep
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              reset();
            }}
          >
            Reset values
          </ActionButton>
          <ToggleButton pressed={showArrows} onPressedChange={setShowArrows}>
            Greedy arrows
          </ToggleButton>
          <OptionGroup
            aria-label="Sweep type"
            options={[
              { value: 'sync', label: 'Synchronous' },
              { value: 'inplace', label: 'In place' },
            ]}
            value={inPlace ? 'inplace' : 'sync'}
            onValueChange={(v) => setInPlace(v === 'inplace')}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={k} label="sweep k" />
          <DemoStat value={residual === undefined ? '—' : sci(residual)} label="residual ‖Vₖ − Vₖ₋₁‖∞" />
          <DemoStat value={`${greedy.optimal} / ${greedy.total}`} label="states whose greedy action is optimal" tone="emerald" />
          <DemoStat value={`${sweepCounts.sync} vs ${sweepCounts.inPlace}`} label="sweeps to converge: synchronous vs in place" />
        </div>
        <DemoCallout>
          {k === 0
            ? 'All values start at zero. Each sweep replaces every value by the best one-step lookahead: reward now plus γ times the value of where you land.'
            : converged
              ? `Converged after ${k} sweeps: the values no longer change (residual below 10⁻⁶). This is V*.`
              : greedy.optimal === greedy.total
                ? `After ${k} sweeps the values are still moving, but every greedy arrow already points an optimal way — the policy has converged before the values.`
                : `Sweep ${k}: the greedy arrow is already optimal in ${greedy.optimal} of ${greedy.total} states. Orange outlines on the map mark the rest.`}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">World</div>
            <OptionGroup
              aria-label="World"
              options={WORLDS}
              value={world}
              onValueChange={(w) => {
                setWorld(w);
                setCells(null);
              }}
            />
            <div className="text-xs text-muted-foreground">Click a cell to place</div>
            <OptionGroup aria-label="Edit tool" options={TOOLS} value={tool} onValueChange={setTool} />
          </div>
          <div className="space-y-3">
            <LabeledSlider label="Discount γ" value={gamma} min={0.5} max={0.99} step={0.01} onValueChange={setGamma} displayValue={gamma.toFixed(2)} />
            <LabeledSlider label="Slip probability" value={slip} min={0} max={0.5} step={0.05} onValueChange={setSlip} displayValue={slip.toFixed(2)} />
            <LabeledSlider
              label="Reward per step"
              value={stepReward}
              min={-0.2}
              max={0.05}
              step={0.01}
              onValueChange={setStepReward}
              displayValue={stepReward.toFixed(2)}
            />
            <LabeledSlider label="Speed (sweeps per second)" value={speed} min={1} max={30} step={1} onValueChange={setSpeed} />
          </div>
        </div>
        <DemoNote>
          Column height and colour are Vₖ(s): emerald above zero, rose below. Goals (glowing emerald) and pits (rose) are drawn at
          their reward. In-place sweeps overwrite each value as soon as it is computed, alternating direction, so news from the goal
          can cross the whole maze in one sweep. Changing a slider or the grid resets the values to zero.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
