'use client';

import React, { useMemo, useState } from 'react';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { INK, useAnimationLoop } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import {
  GATES,
  abs2,
  applyGate,
  canonicalQubit,
  measurementProbabilities,
  normaliseQubit,
  qubitFromAngle,
  rotationGate,
  simulateMeasurements,
  unitarityError,
  type C,
  type Gate,
  type Qubit,
} from '@/lib/linear-algebra/function-spaces';

/**
 * Quantum states are vectors. A qubit α|0⟩ + β|1⟩ with real amplitudes is a unit arrow in the plane
 * (drag its tip). Measuring in a basis b₀, b₁ (turn it with the slider) gives outcome 0 with
 * probability |⟨b₀, ψ⟩|², the squared length of the projection onto b₀. Gates are 2 × 2 unitary
 * matrices; pressing one multiplies the state by it and the arrow moves. A relative phase on β makes
 * the amplitudes complex: the arrow then shows only their sizes, and the probabilities (computed
 * from the complex amplitudes) are read from the bars.
 */

const VIEW = { xMin: -1.55, xMax: 1.55, yMin: -1.35, yMax: 1.35 };
const DEG = Math.PI / 180;
const SHOTS = 1000;
const ANIM_SECONDS = 0.45;
const START: Qubit = qubitFromAngle(Math.PI / 6);

const isReal = (q: Qubit) => Math.abs(q[0].im) < 1e-9 && Math.abs(q[1].im) < 1e-9;

/** Where to draw the state: its real amplitudes, or (for a complex state) the sizes |α|, |β| after removing the global phase. */
function drawable(q: Qubit): { x: number; y: number; real: boolean; phase: number } {
  const k = canonicalQubit(q);
  if (isReal(q)) return { x: q[0].re, y: q[1].re, real: true, phase: k.phase };
  if (Math.abs(k.beta.im) < 1e-9) return { x: k.alpha, y: k.beta.re, real: true, phase: k.phase };
  return { x: k.alpha, y: Math.sqrt(abs2(k.beta)), real: false, phase: k.phase };
}

/** A complex number as text: 0.5, −0.707i, 0.5 + 0.5i. */
function fmtC(z: C): string {
  const re = fmt(z.re, 3);
  const im = fmt(Math.abs(z.im), 3);
  if (im === '0') return re;
  const sign = z.im < 0 ? '−' : '+';
  if (re === '0') return `${sign === '−' ? '−' : ''}${im}i`;
  return `${re} ${sign} ${im}i`;
}

const hue = (phase: number) => `hsl(${Math.round((phase * 180) / Math.PI)}, 85%, 62%)`;

/** The colour wheel for the relative phase of β, in the corner of the board. */
function phaseWheel(b: Board, phase: number, active: boolean) {
  const { ctx, width } = b;
  const cx = width - 34;
  const cy = 34;
  const r = 20;
  ctx.save();
  ctx.globalAlpha = active ? 1 : 0.45;
  for (let i = 0; i < 36; i++) {
    ctx.beginPath();
    ctx.strokeStyle = `hsl(${i * 10}, 85%, 62%)`;
    ctx.lineWidth = 6;
    // phase measured anticlockwise, as on the board (screen y points down)
    ctx.arc(cx, cy, r, -(i + 1) * 10 * DEG, -i * 10 * DEG);
    ctx.stroke();
  }
  ctx.strokeStyle = INK.text;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + (r + 4) * Math.cos(phase), cy - (r + 4) * Math.sin(phase));
  ctx.stroke();
  ctx.restore();
  b.text(b.toWorld(cx, cy + r + 14), 'phase of β', { colour: INK.dim, align: 'center' });
}

function drawScene(b: Board, tip: P, real: boolean, phase: number, basisAngle: number) {
  const o = { x: 0, y: 0 };
  b.grid(0.5);
  b.circle(o, 1, { colour: 'rgba(148, 163, 184, 0.45)', width: 1.5 });
  // the standard basis, faint
  b.segment({ x: -1.3, y: 0 }, { x: 1.3, y: 0 }, { colour: INK.axis, width: 1 });
  b.segment({ x: 0, y: -1.3 }, { x: 0, y: 1.3 }, { colour: INK.axis, width: 1 });
  // the measurement basis b₀, b₁
  const a = basisAngle * DEG;
  const b0 = { x: Math.cos(a), y: Math.sin(a) };
  const b1 = { x: -Math.sin(a), y: Math.cos(a) };
  b.line(o, b0, { colour: 'rgba(56, 189, 248, 0.35)', width: 1 });
  b.line(o, b1, { colour: 'rgba(251, 191, 36, 0.35)', width: 1 });
  b.arrow(o, b0, INK.e1, 2);
  b.arrow(o, b1, INK.e2, 2);
  const standard = Math.abs(basisAngle) < 1e-9;
  const diagonal = Math.abs(basisAngle - 45) < 1e-9;
  const n0 = standard ? '|0⟩' : diagonal ? '|+⟩' : 'b_0';
  const n1 = standard ? '|1⟩' : diagonal ? '|−⟩' : 'b_1';
  b.text({ x: b0.x * 1.12, y: b0.y * 1.12 }, n0, { colour: INK.e1, align: 'center' });
  b.text({ x: b1.x * 1.12, y: b1.y * 1.12 }, n1, { colour: INK.e2, align: 'center' });
  // ψ and −ψ are the same state: the whole line through the arrow
  b.line(o, tip, { colour: 'rgba(226, 232, 240, 0.2)', width: 1, dash: [4, 5] });
  if (real) {
    const d0 = tip.x * b0.x + tip.y * b0.y;
    const d1 = tip.x * b1.x + tip.y * b1.y;
    const f0 = { x: d0 * b0.x, y: d0 * b0.y };
    const f1 = { x: d1 * b1.x, y: d1 * b1.y };
    b.segment(tip, f0, { colour: INK.projectionSoft, width: 1.5, dash: [4, 4] });
    b.segment(tip, f1, { colour: INK.projectionSoft, width: 1.5, dash: [4, 4] });
    b.segment(o, f0, { colour: INK.projection, width: 5 });
    b.segment(o, f1, { colour: INK.projection, width: 5 });
    // each length written beside its projection, on the side away from the arrow
    const name = (foot: P, dir: P, d: number) => {
      if (Math.abs(d) <= 0.08) return;
      const n = { x: -dir.y, y: dir.x };
      const side = tip.x * n.x + tip.y * n.y > 0 ? -1 : 1;
      b.text({ x: foot.x / 2, y: foot.y / 2 }, fmt(Math.abs(d), 2), { colour: INK.projection, align: 'center', dx: side * n.x * 14, dy: -side * n.y * 14 });
    };
    name(f0, b0, d0);
    name(f1, b1, d1);
  }
  b.arrow(o, tip, real ? INK.vector : hue(phase), 3);
  b.handle(tip, undefined, INK.handle);
  b.text(tip, real ? 'ψ' : 'ψ (sizes |α|, |β|)', { colour: INK.text, dx: 12, dy: -12 });
  phaseWheel(b, phase, !real || phase !== 0);
}

interface Anim {
  from: number;
  to: number;
  t: number;
}

export function QubitStates() {
  const [psi, setPsi] = useState<Qubit>(START);
  const [basisAngle, setBasisAngle] = useState(0);
  const [theta, setTheta] = useState(30);
  const [lastGate, setLastGate] = useState<{ name: string; gate: Gate } | null>(null);
  const [counts, setCounts] = useState<{ zeros: number; ones: number; key: string } | null>(null);
  const [anim, setAnim] = useState<Anim | null>(null);

  const shown = drawable(psi);
  const [p0, p1] = useMemo(() => measurementProbabilities(psi, basisAngle * DEG), [psi, basisAngle]);
  const key = `${psi.map((z) => `${z.re.toFixed(9)},${z.im.toFixed(9)}`).join(';')}|${basisAngle}`;
  const freshCounts = counts && counts.key === key ? counts : null;
  const canon = canonicalQubit(psi);
  const betaSize = Math.sqrt(abs2(canon.beta));

  const tipOf = (q: Qubit): P => {
    const d = drawable(q);
    return { x: d.x, y: d.y };
  };

  const { ref, setPoints, bind } = useBoard<'psi'>({
    view: VIEW,
    initial: { psi: tipOf(START) },
    constrain: (_, p) => {
      let t = Math.atan2(p.y, p.x);
      if (!Number.isFinite(t)) t = 0;
      // snap to whole degrees, and to the axes and diagonals when close
      let deg = Math.round(t / DEG);
      const near45 = Math.round(deg / 45) * 45;
      if (Math.abs(deg - near45) <= 2) deg = near45;
      if (!shown.real) deg = Math.max(0, Math.min(90, deg)); // complex state: drag the sizes |α|, |β|
      t = deg * DEG;
      setPsi(shown.real ? qubitFromAngle(t) : qubitFromAngle(t, shown.phase));
      setAnim(null);
      return { x: Math.cos(t), y: Math.sin(t) };
    },
    deps: [shown.real, shown.phase, basisAngle, anim],
    draw: (b, pts) => {
      const tip = anim ? { x: Math.cos(anim.from + (anim.to - anim.from) * anim.t), y: Math.sin(anim.from + (anim.to - anim.from) * anim.t) } : pts.psi;
      drawScene(b, tip, shown.real, shown.phase, basisAngle);
    },
  });

  useAnimationLoop(
    (dt) => {
      setAnim((a) => {
        if (!a) return null;
        const t = a.t + dt / ANIM_SECONDS;
        return t >= 1 ? null : { ...a, t };
      });
    },
    anim !== null,
  );

  const setState = (q: Qubit, animateFrom?: { angle: number; delta?: number }) => {
    const n = normaliseQubit(q);
    if (!n) return;
    setPsi(n);
    const d = drawable(n);
    setPoints({ psi: { x: d.x, y: d.y } });
    if (animateFrom && d.real && shown.real) {
      const to = Math.atan2(d.y, d.x);
      let delta = animateFrom.delta ?? to - animateFrom.angle;
      if (animateFrom.delta === undefined) delta = Math.atan2(Math.sin(delta), Math.cos(delta)); // the short way round
      setAnim({ from: animateFrom.angle, to: animateFrom.angle + delta, t: 0 });
    } else setAnim(null);
  };

  const apply = (name: string, gate: Gate, delta?: number) => {
    setLastGate({ name, gate });
    setState(applyGate(gate, psi), { angle: Math.atan2(shown.y, shown.x), delta });
  };

  const setPhase = (deg: number) => {
    if (betaSize < 1e-9) return;
    const phi = deg * DEG;
    setState([
      { re: canon.alpha, im: 0 },
      { re: betaSize * Math.cos(phi), im: betaSize * Math.sin(phi) },
    ]);
  };

  const measure = () => {
    const rng = seededRng(freshSeed());
    const [zeros, ones] = simulateMeasurements(p0, SHOTS, rng);
    setCounts({ zeros, ones, key });
  };

  const gateShown = lastGate ?? {
    name: 'I (no gate yet)',
    gate: [
      [
        { re: 1, im: 0 },
        { re: 0, im: 0 },
      ],
      [
        { re: 0, im: 0 },
        { re: 1, im: 0 },
      ],
    ] as Gate,
  };
  const unitErr = unitarityError(gateShown.gate);
  const phaseDeg = Math.round((canon.phase * 180) / Math.PI) % 360;
  const s0 = basisAngle === 0 ? '0' : basisAngle === 45 ? '+' : 'b₀';
  const s1 = basisAngle === 0 ? '1' : basisAngle === 45 ? '−' : 'b₁';
  const b0Name = `|${s0}⟩`;
  const b1Name = `|${s1}⟩`;

  const bar = (label: string, colour: string, p: number, measured: number | null) => (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>
          outcome <span style={{ color: colour }}>{label}</span>
        </span>
        <span className="font-mono tabular-nums">
          predicted {fmt(100 * p, 1)}%{measured !== null ? `, measured ${fmt(measured / 10, 1)}%` : ''}
        </span>
      </div>
      <div className="relative h-5 overflow-hidden rounded bg-slate-800">
        {measured !== null && <div className="absolute inset-y-0 left-0 opacity-70" style={{ width: `${measured / 10}%`, background: colour }} />}
        <div className="absolute inset-y-0 left-0 border-r-2 border-white" style={{ width: `${100 * p}%` }} aria-hidden />
      </div>
    </div>
  );

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="A qubit state drawn as an arrow on the unit circle with its projections onto the measurement basis; drag the indigo handle to change the state"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Gates:</span>
          <ActionButton onClick={() => apply('X', GATES.X)}>X (swap)</ActionButton>
          <ActionButton onClick={() => apply('Z', GATES.Z)}>Z (flip the sign of β)</ActionButton>
          <ActionButton onClick={() => apply('H', GATES.H)}>H (Hadamard)</ActionButton>
          <ActionButton onClick={() => apply(`R(${theta}°)`, rotationGate(theta * DEG), theta * DEG)}>R({theta}°)</ActionButton>
          <span className="mx-1 hidden h-5 w-px bg-slate-700 sm:inline-block" aria-hidden />
          <ActionButton onClick={() => setState(qubitFromAngle(0))}>Set to |0⟩</ActionButton>
          <ActionButton onClick={() => setState(qubitFromAngle(Math.PI / 4))}>Set to |+⟩</ActionButton>
        </div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
          <LabeledSlider label="angle of the measurement basis" value={basisAngle} min={0} max={180} step={1} onValueChange={setBasisAngle} displayValue={`${basisAngle}°`} />
          <LabeledSlider label="rotation gate angle θ" value={theta} min={-180} max={180} step={5} onValueChange={setTheta} displayValue={`${theta}°`} />
          <LabeledSlider
            label={betaSize < 1e-9 ? 'relative phase of β (none: β = 0)' : 'relative phase of β'}
            value={phaseDeg}
            min={0}
            max={359}
            step={1}
            disabled={betaSize < 1e-9}
            onValueChange={setPhase}
            displayValue={`${phaseDeg}°`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
          <MatrixView entries={[[fmtC(psi[0])], [fmtC(psi[1])]]} rowColours={[INK.e1, INK.e2]} size="sm" label="ψ = (α, β) =" />
          <MatrixView
            entries={gateShown.gate.map((r) => r.map(fmtC))}
            size="sm"
            label={lastGate ? `last gate, ${gateShown.name} =` : gateShown.name}
            ariaLabel={`The last gate applied, ${gateShown.name}`}
          />
        </div>
        <div className="space-y-2">
          {bar(b0Name, INK.e1, p0, freshCounts ? freshCounts.zeros : null)}
          {bar(b1Name, INK.e2, p1, freshCounts ? freshCounts.ones : null)}
          <div className="flex flex-wrap items-center gap-3">
            <ActionButton primary onClick={measure}>
              Measure {SHOTS} times
            </ActionButton>
            <span className="text-xs text-muted-foreground" aria-live="polite">
              {freshCounts
                ? `${freshCounts.zeros} times ${b0Name}, ${freshCounts.ones} times ${b1Name}: a fresh random run each press, close to the squared projections.`
                : 'Each run collapses a fresh copy of the state 1000 times.'}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label={`P(${s0}) = |⟨${s0}|ψ⟩|²`} value={fmt(p0, 3)} tone="cyan" />
          <DemoStat label={`P(${s1}) = |⟨${s1}|ψ⟩|²`} value={fmt(p1, 3)} tone="amber" />
          <DemoStat label="|α|² + |β|², the length squared" value={fmt(abs2(psi[0]) + abs2(psi[1]), 3)} />
          <DemoStat label="largest entry of U*U − I (0: unitary)" value={fmt(unitErr, 3)} />
        </div>
        {!shown.real && (
          <DemoCallout tone="fuchsia">
            {`β = ${fmtC(canon.beta)} is complex (phase ${phaseDeg}°), so the state no longer fits in the real plane: the arrow shows only the sizes |α| and |β|, coloured by the phase. In the standard basis the probabilities ignore the phase, but turn the basis and they change in ways the flat picture cannot show (see the Bloch sphere in the Quantum module).`}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.vector}>the state ψ (drag)</Key>
          <Key colour={INK.e1}>measurement direction {b0Name}</Key>
          <Key colour={INK.e2}>measurement direction {b1Name}</Key>
          <Key colour={INK.projection}>projections: their squared lengths are the probabilities</Key>
        </Legend>
        <DemoNote>
          The horizontal axis is the amplitude α of |0⟩ and the vertical axis the amplitude β of |1⟩, so a state is a unit vector. ψ and −ψ give the same probabilities in
          every basis (the dashed line), and so do ψ and any multiple of it by a complex number of size 1. R(θ) turns the arrow by θ; quantum computing calls it
          R<sub>y</sub>(2θ).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
