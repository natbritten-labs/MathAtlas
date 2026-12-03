'use client';

import React, { useMemo, useState } from 'react';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import { INK } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend, SimButtons } from '@/components/LinearAlgebra/shared/ui';
import { MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import { useStepper } from '@/components/LinearAlgebra/Determinants/stepper';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fmt, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { eigen2, orbit, orbitType, rotationScaling, withEigen, type Eigen2, type OrbitType } from '@/lib/linear-algebra/eigen-explore';
import { fmtComplex } from './common';

/**
 * Where repeated multiplication goes. From a start x₀ the reader drags, the orbit x₀, Ax₀, A²x₀, … is
 * played out step by step with a fading trail. With real eigenvalues the orbit is pulled onto the
 * eigenvector whose |λ| is largest (into the origin if both |λ| < 1, outward if both > 1, in along one
 * and out along the other for a saddle); a complex pair a ± bi turns every step by arg λ and scales by
 * |λ|, so orbits spiral, or go round for ever when |λ| = 1. A phase portrait of many short orbits,
 * coloured by step length, shows the whole flow at once.
 */

type Family = 'real' | 'complex' | 'morph';

const VIEW = { xMin: -3.2, xMax: 3.2, yMin: -3.2, yMax: 3.2 };
const STEPS = 40;
const BEAT = 0.28;
const U: Vec = [2, 1];
const W: Vec = [-1, 1];
/** The morph runs from a symmetric matrix with real eigenvalues (a saddle) to a rotation-and-shrink. */
const MORPH_FROM: Matrix = [
  [1.08, 0],
  [0, 0.78],
];
const MORPH_TO: Matrix = rotationScaling(0.97, 0.45);

interface Settings {
  family: Family;
  /** Eigenvalues along U and W (real family). */
  lu: number;
  lw: number;
  /** |λ| and the turn per step in degrees (complex family). */
  r: number;
  deg: number;
  /** Morph parameter in [0, 1]. */
  t: number;
}

const BASE: Settings = { family: 'real', lu: 0.92, lw: 0.6, r: 0.93, deg: 25, t: 0.5 };

const PRESETS: { id: string; label: string; settings: Partial<Settings> }[] = [
  { id: 'sink', label: 'Sink', settings: { family: 'real', lu: 0.92, lw: 0.6 } },
  { id: 'source', label: 'Source', settings: { family: 'real', lu: 1.1, lw: 1.04 } },
  { id: 'saddle', label: 'Saddle', settings: { family: 'real', lu: 1.1, lw: 0.6 } },
  { id: 'spiral-in', label: 'Spiral in', settings: { family: 'complex', r: 0.93, deg: 25 } },
  { id: 'spiral-out', label: 'Spiral out', settings: { family: 'complex', r: 1.04, deg: 25 } },
  { id: 'centre', label: 'Centre (rotation)', settings: { family: 'complex', r: 1, deg: 25 } },
];

function matrixFor(s: Settings): Matrix {
  if (s.family === 'complex') return rotationScaling(s.r, (s.deg * Math.PI) / 180);
  if (s.family === 'morph') return MORPH_FROM.map((row, i) => row.map((x, j) => x + (MORPH_TO[i][j] - x) * s.t));
  return withEigen(s.lu, s.lw, U, W) ?? [
    [1, 0],
    [0, 1],
  ];
}

const TYPE_NAME: Record<OrbitType, string> = {
  sink: 'sink',
  source: 'source',
  saddle: 'saddle',
  'spiral-in': 'spiral in',
  'spiral-out': 'spiral out',
  centre: 'centre',
  neutral: 'neutral line',
};

function explain(type: OrbitType, e: Eigen2): string {
  const negative = e.kind !== 'complex' && (e.values[0].re < 0 || e.values[1].re < 0);
  const hop = negative ? ' A negative eigenvalue flips that part of x to the other side at every step, so the orbit hops back and forth across a line.' : '';
  const turn = e.kind === 'complex' ? fmt((Math.atan2(e.values[0].im, e.values[0].re) * 180) / Math.PI, 1) : '';
  const size = e.kind === 'complex' ? fmt(Math.hypot(e.values[0].re, e.values[0].im), 3) : '';
  if (e.kind === 'repeated-full' && type !== 'neutral') {
    const l = e.values[0].re;
    return `A is ${fmt(l, 2)} times the identity, so every direction is an eigenvector: each orbit runs straight along its own line, ${Math.abs(l) < 1 ? 'into the origin' : 'outward'}.${l < 0 ? ' The negative sign makes it hop across the origin at every step.' : ''}`;
  }
  switch (type) {
    case 'sink':
      return `Sink: both |λ| < 1, so every orbit shrinks into the origin. The part along the eigenvector with smaller |λ| dies away first, so orbits arrive along the other yellow line.${hop}`;
    case 'source':
      return `Source: both |λ| > 1, so orbits run outward, and the part with the larger |λ| grows fastest: far out, they line up with that eigenvector.${hop}`;
    case 'saddle':
      return `Saddle: one |λ| is above 1 and one below, so orbits come in along one yellow line and leave along the other. Only starts exactly on the incoming line reach the origin.${hop}`;
    case 'spiral-in':
      return `Spiral in: the eigenvalues are complex with |λ| = ${size} < 1. Each step turns x by ${turn}° (the angle of λ) and shrinks it by the factor ${size}.`;
    case 'spiral-out':
      return `Spiral out: complex eigenvalues with |λ| = ${size} > 1. Each step turns x by ${turn}° and stretches it by ${size}.`;
    case 'centre':
      return `Centre: complex eigenvalues with |λ| = 1. Each step turns x by ${turn}° without changing its size, so orbits go round for ever.`;
    default:
      return `An eigenvalue has size exactly 1, so the part of x along its eigenvector never grows or shrinks.${hop}`;
  }
}

/** Colour for a step of length `len`: slow steps dim indigo, fast ones bright sky-white. */
function speedColour(len: number): string {
  const t = Math.min(1, len / 1.1);
  const light = 42 + 40 * t;
  const hue = 238 - 40 * t;
  return `hsla(${hue}, 85%, ${light}%, ${0.45 + 0.4 * t})`;
}

/** Starting points of the phase portrait: a grid avoiding the origin. */
const PORTRAIT: Vec[] = [];
for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i !== 0 || j !== 0) PORTRAIT.push([i * 0.95, j * 0.95]);

function drawPortrait(b: Board, A: Matrix) {
  for (const s of PORTRAIT) {
    const pts = orbit(A, s, 8, 40);
    for (let k = 0; k + 1 < pts.length; k++) {
      const p = { x: pts[k][0], y: pts[k][1] };
      const q = { x: pts[k + 1][0], y: pts[k + 1][1] };
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      if (k + 2 === pts.length) b.arrow(p, q, speedColour(len), 1.25);
      else b.segment(p, q, { colour: speedColour(len), width: 1.25 });
    }
    b.point({ x: s[0], y: s[1] }, 'rgba(203, 213, 225, 0.5)', 1.8);
  }
}

export function RepeatedMultiplication() {
  const [settings, setSettings] = useState<Settings>(BASE);
  const [preset, setPreset] = useState('sink');
  const [portrait, setPortrait] = useState(false);
  const stepper = useStepper(STEPS, BEAT);

  const A = useMemo(() => matrixFor(settings), [settings]);
  const e = useMemo(() => eigen2(A), [A]);
  const type = useMemo(() => orbitType(A), [A]);

  const { ref, points, bind } = useBoard<'x0'>({
    view: VIEW,
    initial: { x0: { x: -1, y: 2.4 } },
    constrain: (_id, p) => ({ x: Math.round(Math.max(-3, Math.min(3, p.x)) * 20) / 20, y: Math.round(Math.max(-3, Math.min(3, p.y)) * 20) / 20 }),
    deps: [A, e, stepper.k, portrait],
    draw: (b, pts) => {
      const o = { x: 0, y: 0 };
      b.grid(1, INK.gridBefore);
      b.axes(undefined, 'rgba(148, 163, 184, 0.35)');
      if (portrait) drawPortrait(b, A);
      // Real eigen-directions, labelled with their eigenvalues.
      if (e.kind === 'distinct' || e.kind === 'repeated-defective') {
        e.vectors.forEach((v, i) => {
          const u = { x: v[0], y: v[1] };
          b.line(o, u, { colour: INK.eigen, width: 1.5, dash: [7, 5] });
          const tag = { x: u.x * 2.75 * (u.y < -0.2 ? -1 : 1), y: u.y * 2.75 * (u.y < -0.2 ? -1 : 1) };
          b.text(tag, `λ = ${fmt(e.values[i].re, 3)}`, { colour: INK.eigen, dx: 6, dy: -8 });
        });
      }
      const start: Vec = [pts.x0.x, pts.x0.y];
      const path = orbit(A, start, STEPS);
      const k = Math.min(stepper.k, path.length - 1);
      // The whole orbit as a faint preview…
      for (let j = 0; j + 1 < path.length; j++) {
        b.segment({ x: path[j][0], y: path[j][1] }, { x: path[j + 1][0], y: path[j + 1][1] }, { colour: 'rgba(163, 230, 53, 0.14)', width: 1 });
      }
      path.forEach((q) => b.point({ x: q[0], y: q[1] }, 'rgba(163, 230, 53, 0.28)', 2));
      // …and the steps taken so far, newest brightest.
      for (let j = 1; j <= k; j++) {
        const age = (k - j) / Math.max(1, Math.min(k, 14));
        const alpha = Math.max(0.15, 1 - age);
        b.segment({ x: path[j - 1][0], y: path[j - 1][1] }, { x: path[j][0], y: path[j][1] }, { colour: `rgba(163, 230, 53, ${alpha * 0.8})`, width: 2 });
        b.point({ x: path[j][0], y: path[j][1] }, `rgba(163, 230, 53, ${alpha})`, j === k ? 5.5 : 3.5);
      }
      if (k > 0) b.text({ x: path[k][0], y: path[k][1] }, `x_{${k}}`, { colour: INK.image, dx: 8, dy: 14 });
      b.handle(pts.x0, undefined, INK.vector);
      b.text(pts.x0, 'x_0', { colour: INK.vector, dx: 10, dy: -10 });
      b.point(o, INK.text, 3);
    },
  });

  const path = useMemo(() => orbit(A, [points.x0.x, points.x0.y], STEPS), [A, points.x0]);
  const k = Math.min(stepper.k, path.length - 1);
  const xk = path[k];
  const escaped = path.length - 1 < STEPS;

  const update = (patch: Partial<Settings>) => {
    setPreset('');
    setSettings((old) => ({ ...old, ...patch }));
  };
  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setSettings((old) => ({ ...old, ...p.settings }));
    stepper.reset();
  };

  const [l1, l2] = e.values;
  const modulus = (c: { re: number; im: number }) => fmt(Math.hypot(c.re, c.im), 3);

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[420px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="The plane: drag the white start point x zero. Play draws the orbit x zero, A x zero, A squared x zero and so on."
      />
      <DemoControls>
        <SimButtons running={stepper.running} onToggle={stepper.toggle} onStep={stepper.step} onReset={stepper.reset}>
          <span className="mr-1 font-mono text-sm tabular-nums text-slate-300">
            step {k} of {STEPS}
          </span>
        </SimButtons>
        <OptionGroup aria-label="Choose a kind of matrix" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Sliders for:</span>
          <OptionGroup<Family>
            aria-label="Which family of matrices the sliders control"
            options={[
              { value: 'real', label: 'Real eigenvalues' },
              { value: 'complex', label: 'Complex pair' },
              { value: 'morph', label: 'Real → complex' },
            ]}
            value={settings.family}
            onValueChange={(family) => update({ family })}
          />
          <ToggleButton pressed={portrait} onPressedChange={setPortrait}>
            Phase portrait
          </ToggleButton>
        </div>
        {settings.family === 'real' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="λ along (2, 1)" value={settings.lu} displayValue={fmt(settings.lu, 2)} min={-1.4} max={1.4} step={0.01} onValueChange={(lu) => update({ lu })} />
            <LabeledSlider label="λ along (−1, 1)" value={settings.lw} displayValue={fmt(settings.lw, 2)} min={-1.4} max={1.4} step={0.01} onValueChange={(lw) => update({ lw })} />
          </div>
        )}
        {settings.family === 'complex' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="|λ|, the scale per step" value={settings.r} displayValue={fmt(settings.r, 2)} min={0.7} max={1.3} step={0.01} onValueChange={(r) => update({ r })} />
            <LabeledSlider label="turn per step" value={settings.deg} displayValue={`${settings.deg}°`} min={5} max={90} step={1} onValueChange={(deg) => update({ deg })} />
          </div>
        )}
        {settings.family === 'morph' && (
          <LabeledSlider
            label="t: from a symmetric matrix (t = 0) to a rotation (t = 1)"
            value={settings.t}
            displayValue={fmt(settings.t, 2)}
            min={0}
            max={1}
            step={0.01}
            onValueChange={(t) => update({ t })}
          />
        )}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixView label="A =" entries={A} digits={3} />
          <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat label="λ₁" value={fmtComplex(l1)} tone="amber" />
            <DemoStat label="λ₂" value={fmtComplex(l2)} tone="amber" />
            <DemoStat label="|λ₁|, |λ₂|" value={`${modulus(l1)}, ${modulus(l2)}`} />
            <DemoStat label="type" value={TYPE_NAME[type]} />
            <DemoStat label={k === 0 ? 'the start x₀' : `the point after ${k} steps`} value={`(${fmt(xk[0], 2)}, ${fmt(xk[1], 2)})`} />
            <DemoStat label="its length" value={fmt(Math.hypot(xk[0], xk[1]), 3)} />
          </div>
        </div>
        <DemoCallout tone={type === 'source' || type === 'spiral-out' ? 'rose' : undefined}>{explain(type, e)}</DemoCallout>
        {escaped && k === path.length - 1 && k > 0 && (
          <DemoCallout tone="rose">The orbit has run far off the picture (its length passed 10,000), so it stops here.</DemoCallout>
        )}
        <Legend>
          <Key colour={INK.vector}>
            start x<sub>0</sub>
          </Key>
          <Key colour={INK.image}>
            x<sub>1</sub>, x<sub>2</sub>, … (each is A times the last)
          </Key>
          <Key colour={INK.eigen} dashed>
            eigen-directions
          </Key>
          {portrait && <Key colour={speedColour(1.1)}>portrait: brighter = bigger step</Key>}
        </Legend>
        <DemoNote>
          Faint dots preview the next {STEPS} steps; Play walks along them, leaving a fading trail. Drag x<sub>0</sub> onto a yellow line and the orbit stays on it,
          since there A only scales. The phase portrait starts a short orbit (8 steps) from each point of a grid; arrowheads show the direction of travel. See also
          the continuous version, x′ = Ax, in Differential Equations.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
