'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { latticeVector, plucker, torusIntegral, torusSurface, triangulatedIntegral, type C2 } from '@/lib/hodge/cycles';
import { cx, type Complex } from '@/lib/hodge/lattice';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { SurfaceProjection } from './SurfaceProjection';
import { fmt, fmtComplex, small } from './format';

/**
 * Integrate the holomorphic 2-form dz₁ ∧ dz₂ over a surface in E × E: a complex curve (a fibre or a
 * graph w = nz) or a real 2-torus spanned by two lattice vectors U, V of Λ² ⊂ ℂ². The quadrature sums
 * the form over the flat triangles of a triangulated parameter square; the exact value is the
 * determinant U₁V₂ − U₂V₁. A bend (a periodic bump) moves the surface without changing its class, and
 * a sweep adds the triangles one batch at a time to watch the running sum settle.
 */

type TauKey = 'square' | 'hexagonal' | 'general';
const TAUS: Record<TauKey, { tau: Complex; label: string }> = {
  square: { tau: cx(0, 1), label: 'τ = i' },
  hexagonal: { tau: cx(0.5, Math.sqrt(3) / 2), label: 'τ = ½ + (√3/2)i' },
  general: { tau: cx(0.3, 1.2), label: 'τ = 0.3 + 1.2i' },
};

type Kind = 'curve' | 'torus';
type CurveChoice = 'G0' | 'G1' | 'G2' | 'G3' | 'F2' | 'Gi';
const CURVE_VECTORS: Record<CurveChoice, { u: number[]; v: number[]; label: string; words: string }> = {
  G0: { u: [1, 0, 0, 0], v: [0, 1, 0, 0], label: 'w = 0 (F₁)', words: 'the horizontal fibre F₁, the graph w = 0' },
  G1: { u: [1, 0, 1, 0], v: [0, 1, 0, 1], label: 'w = z (Δ)', words: 'the diagonal, the graph w = z' },
  G2: { u: [1, 0, 2, 0], v: [0, 1, 0, 2], label: 'w = 2z', words: 'the graph w = 2z' },
  G3: { u: [1, 0, 3, 0], v: [0, 1, 0, 3], label: 'w = 3z', words: 'the graph w = 3z' },
  F2: { u: [0, 0, 1, 0], v: [0, 0, 0, 1], label: 'z = 0 (F₂)', words: 'the vertical fibre F₂, z = 0' },
  Gi: { u: [1, 0, 0, 1], v: [0, 1, -1, 0], label: 'w = iz', words: 'the graph w = iz, a curve only when τ = i' },
};

const TORUS_PRESETS: { label: string; u: number[]; v: number[] }[] = [
  { label: 'Real parts: U = (1, 0), V = (0, 1)', u: [1, 0, 0, 0], v: [0, 0, 1, 0] },
  { label: 'Slanted: U = (1, 1), V = (τ, −τ)', u: [1, 0, 1, 0], v: [0, 1, 0, -1] },
  { label: 'U = (1, 0), V = (0, τ)', u: [1, 0, 0, 0], v: [0, 0, 0, 1] },
  { label: 'U = (1, τ), V = (τ, −1)', u: [1, 0, 0, 1], v: [0, 1, -1, 0] },
];

const RANGE = 3;

/** "a + bτ" for integers, written briefly. */
function latticeEntry(a: number, b: number): string {
  const m = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
  if (b === 0) return m(a);
  const bt = b === 1 ? 'τ' : b === -1 ? '−τ' : `${m(b)}τ`;
  if (a === 0) return bt;
  return `${m(a)} ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? 'τ' : `${Math.abs(b)}τ`}`;
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        className="h-7 w-7 rounded border border-border text-sm hover:bg-muted disabled:opacity-40"
        onClick={() => onChange(value - 1)}
        disabled={value <= -RANGE}
        aria-label={`Decrease ${label}`}
      >
        −
      </button>
      <span className="w-7 text-center font-mono text-sm tabular-nums" aria-label={label}>
        {value < 0 ? `−${-value}` : value}
      </span>
      <button
        type="button"
        className="h-7 w-7 rounded border border-border text-sm hover:bg-muted disabled:opacity-40"
        onClick={() => onChange(value + 1)}
        disabled={value >= RANGE}
        aria-label={`Increase ${label}`}
      >
        +
      </button>
    </div>
  );
}

/** Four steppers for a lattice vector (a + bτ, c + dτ). */
function VectorSteppers({ name, colour, n, onChange }: { name: string; colour: string; n: number[]; onChange: (n: number[]) => void }) {
  const set = (k: number, v: number) => onChange(n.map((x, i) => (i === k ? v : x)));
  return (
    <div className="space-y-1">
      <div className="text-xs" style={{ color: colour }}>
        {name} = ({latticeEntry(n[0], n[1])}, {latticeEntry(n[2], n[3])})
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          first: <Stepper label={`${name} first coordinate, whole part`} value={n[0]} onChange={(v) => set(0, v)} /> +
          <Stepper label={`${name} first coordinate, multiple of τ`} value={n[1]} onChange={(v) => set(1, v)} />τ
        </span>
        <span className="flex items-center gap-1">
          second: <Stepper label={`${name} second coordinate, whole part`} value={n[2]} onChange={(v) => set(2, v)} /> +
          <Stepper label={`${name} second coordinate, multiple of τ`} value={n[3]} onChange={(v) => set(3, v)} />τ
        </span>
      </div>
    </div>
  );
}

export function WhyBalanced() {
  const [tauKey, setTauKey] = useState<TauKey>('general');
  const [kind, setKind] = useState<Kind>('curve');
  const [curve, setCurve] = useState<CurveChoice>('G2');
  const [u, setU] = useState<number[]>([1, 0, 0, 0]);
  const [v, setV] = useState<number[]>([0, 0, 1, 0]);
  const [bend, setBend] = useState(0);
  const [N, setN] = useState(12);
  const [phi, setPhi] = useState(0);
  const [swept, setSwept] = useState<number | null>(null);
  const [running, setRunning] = useState(false);

  const tau = TAUS[tauKey].tau;
  const curveOk = (c: CurveChoice) => c !== 'Gi' || tauKey === 'square';
  const activeCurve: CurveChoice = curveOk(curve) ? curve : 'G1';
  const [uu, vv] = kind === 'curve' ? [CURVE_VECTORS[activeCurve].u, CURVE_VECTORS[activeCurve].v] : [u, v];

  const U = useMemo<C2>(() => latticeVector(uu, tau), [uu, tau]);
  const V = useMemo<C2>(() => latticeVector(vv, tau), [vv, tau]);
  const cls = useMemo(() => plucker(uu, vv), [uu, vv]);
  const flat = cls.every((x) => x === 0);
  const quadrature = useMemo(() => (flat ? null : triangulatedIntegral(torusSurface(U, V, bend), N)), [U, V, bend, N, flat]);
  const exact = flat ? null : torusIntegral(U, V);

  const total = quadrature?.triangles ?? 0;
  const done = swept === null ? total : Math.min(swept, total);
  const partial = useMemo(() => {
    if (!quadrature) return null;
    let re = 0;
    let im = 0;
    for (let k = 0; k < done; k++) {
      re += quadrature.faces[k].value.re;
      im += quadrature.faces[k].value.im;
    }
    return cx(re, im);
  }, [quadrature, done]);

  useAnimationLoop((dt) => {
    const next = (swept ?? 0) + Math.max(1, Math.round((total / 5) * dt));
    if (next >= total) {
      setRunning(false);
      setSwept(null);
    } else setSwept(next);
  }, running && total > 0);

  const resetSweep = () => {
    setRunning(false);
    setSwept(null);
  };
  const play = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (swept === null) setSwept(0);
    setRunning(true);
  };

  const value = quadrature?.value ?? null;
  const diff = value && exact ? Math.hypot(value.re - exact.re, value.im - exact.im) : null;
  const exactSize = exact ? Math.hypot(exact.re, exact.im) : null;
  const isZero = exactSize !== null && exactSize < 1e-12;
  const surfaceWords = kind === 'curve' ? CURVE_VECTORS[activeCurve].words : `the real torus spanned by U and V`;
  const classText = cls.map((x) => (x < 0 ? `−${-x}` : `${x}`)).join(', ');

  return (
    <DemoFrame>
      <SurfaceProjection quadrature={quadrature} phi={phi} swept={swept} U={U} V={V} />
      <DemoControls>
        <Legend>
          <Key colour={INK.algebraic}>a triangle where dz₁ ∧ dz₂ is zero</Key>
          <Key colour="hsl(40, 85%, 55%)">bright: a nonzero share (hue shows its phase)</Key>
          <Key colour={INK.loopA}>U</Key>
          <Key colour={INK.loopB}>V</Key>
        </Legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <OptionGroup
            options={[
              { value: 'curve' as Kind, label: 'A complex curve' },
              { value: 'torus' as Kind, label: 'A real torus' },
            ]}
            value={kind}
            onValueChange={(k) => {
              setKind(k);
              resetSweep();
            }}
            aria-label="Kind of surface"
          />
          <OptionGroup
            options={(Object.keys(TAUS) as TauKey[]).map((k) => ({ value: k, label: TAUS[k].label }))}
            value={tauKey}
            onValueChange={(k) => {
              setTauKey(k);
              resetSweep();
            }}
            aria-label="Shape of the lattice"
          />
        </div>
        {kind === 'curve' ? (
          <OptionGroup
            options={(Object.keys(CURVE_VECTORS) as CurveChoice[]).map((c) => ({ value: c, label: CURVE_VECTORS[c].label, disabled: !curveOk(c) }))}
            value={activeCurve}
            onValueChange={(c) => {
              setCurve(c);
              resetSweep();
            }}
            aria-label="Which complex curve"
          />
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {TORUS_PRESETS.map((p) => (
                <ActionButton
                  key={p.label}
                  size="sm"
                  onClick={() => {
                    setU(p.u);
                    setV(p.v);
                    resetSweep();
                  }}
                >
                  {p.label}
                </ActionButton>
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <VectorSteppers name="U" colour={INK.loopA} n={u} onChange={(n) => {
                  setU(n);
                  resetSweep();
                }} />
              <VectorSteppers name="V" colour={INK.loopB} n={v} onChange={(n) => {
                  setV(n);
                  resetSweep();
                }} />
            </div>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider
            label="Grid (triangles = 2 × grid²)"
            value={N}
            min={2}
            max={40}
            step={1}
            displayValue={`${N} × ${N}`}
            onValueChange={(x) => {
              setN(Math.round(x));
              resetSweep();
            }}
          />
          <LabeledSlider
            label="Bend the surface (same class)"
            value={bend}
            min={0}
            max={0.3}
            step={0.01}
            displayValue={fmt(bend, 2)}
            onValueChange={(x) => {
              setBend(x);
              resetSweep();
            }}
            tone="fuchsia"
          />
          <LabeledSlider label="Turn the projection" value={phi} min={-1.5} max={1.5} step={0.01} displayValue={`${fmt(phi, 2)} rad`} onValueChange={setPhi} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={play} primary={!running} disabled={!quadrature}>
            {running ? 'Pause' : swept === null ? 'Sum the triangles one by one' : 'Continue'}
          </ActionButton>
          <ActionButton onClick={resetSweep} disabled={swept === null && !running}>
            Show the whole sum
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={flat ? '—' : `${done} of ${total}`} label="triangles summed" />
          <DemoStat value={flat ? '—' : fmtComplex(partial, 4)} label={swept === null ? 'quadrature: sum over the triangles' : 'running sum so far'} tone="fuchsia" />
          <DemoStat value={flat ? '—' : fmtComplex(exact, 4)} label="exact: U₁V₂ − U₂V₁" tone="amber" />
          <DemoStat value={flat ? '—' : small(diff)} label="|quadrature − exact|" />
          <DemoStat value={flat ? '—' : small(quadrature?.largest)} label="largest share of one triangle" />
          <DemoStat value={`(${classText})`} label="class: e₁₂, e₁₃, e₁₄, e₂₃, e₂₄, e₃₄" />
        </div>
        {flat ? (
          <DemoCallout>U and V are parallel (or zero), so they do not span a surface, and there is nothing to integrate over. Change one of them.</DemoCallout>
        ) : isZero ? (
          <DemoCallout tone="fuchsia">
            On {surfaceWords}, ∫ dz₁ ∧ dz₂ = 0, so its class is of type (1, 1).{' '}
            {quadrature && quadrature.largest < 1e-12
              ? kind === 'torus'
                ? 'Every single triangle gives 0: here V is a complex multiple of U, so this torus is in fact a complex curve.'
                : 'Every single triangle gives 0: on a complex curve the form vanishes at every point, which is the reason.'
              : bend > 0
                ? 'Bent, the surface is no longer complex and single triangles give nonzero shares, but they cancel: the integral depends only on the class.'
                : 'Here the shares of single triangles are not zero, but they cancel: the integral sees only the class.'}
          </DemoCallout>
        ) : (
          <DemoCallout tone="amber">
            On {surfaceWords}, ∫ dz₁ ∧ dz₂ = {fmtComplex(exact, 3)} ≠ 0. No curve, and no rational combination of curves, has this
            class: a complex curve would give 0.{tauKey !== 'square' && kind === 'torus' && u.join() === '1,0,0,1' && v.join() === '0,1,-1,0' ? ' Switch to τ = i and this same torus becomes the complex curve w = iz.' : ''}
          </DemoCallout>
        )}
        <DemoNote>
          The surface is drawn by a projection of the four real dimensions of ℂ² onto the screen (the key in the corner shows where
          each axis goes), so it can look folded or flat when it is not. U and V are lattice vectors (a + bτ, c + dτ) of Λ², and the
          torus they span closes up in E × E. On each flat triangle the integral of dz₁ ∧ dz₂ is exact, so the quadrature matches the
          determinant to rounding; values below 10⁻¹² are shown as 0. The class is written in the basis e<sub>ij</sub> of H₂ used in
          the first demo.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
