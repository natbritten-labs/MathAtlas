'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  checkLP,
  evaluateF,
  evaluateFHat,
  optimalTwoTermCoefficients,
} from '@/lib/sphere-packing/lpbound';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Why The Conditions Work
// ---------------------------------------------------------------------------
// A visual sketch of the Cohn–Elkies argument for lattice packings. Poisson
// summation says a sum of f over a lattice equals a sum of f-hat over the dual
// lattice, divided by the covolume. Condition (1) caps the left-hand side at
// f(0); condition (2) floors the right-hand side at f-hat(0)/covolume. Chain
// them and the covolume — and therefore the density — is pinned.
//
// Every number on screen is computed, not quoted: the two sums really are
// evaluated over the lattice and its dual, and they really do agree.
// ---------------------------------------------------------------------------

const DIMENSION = 2;
/** How far out the sums run. The Gaussian envelope makes this more than enough. */
const SUM_RADIUS = 6;
const SUM_RANGE = 22;

type LatticeId = 'hexagonal' | 'square' | 'stretched';

interface LatticeChoice {
  id: LatticeId;
  label: string;
  /** Second basis vector as a multiple of r; the first is always (r, 0). */
  basis: (r: number) => [[number, number], [number, number]];
  note: string;
}

const LATTICES: LatticeChoice[] = [
  {
    id: 'hexagonal',
    label: 'Hexagonal',
    basis: (r) => [
      [r, 0],
      [r / 2, (r * Math.sqrt(3)) / 2],
    ],
    note: 'the densest packing in the plane',
  },
  {
    id: 'square',
    label: 'Square',
    basis: (r) => [
      [r, 0],
      [0, r],
    ],
    note: 'the obvious arrangement, and not the best one',
  },
  {
    id: 'stretched',
    label: 'Stretched',
    basis: (r) => [
      [r, 0],
      [0, 1.45 * r],
    ],
    note: 'deliberately wasteful, still obeying the same inequality',
  },
];

interface LatticePoint {
  x: number;
  y: number;
  distance: number;
  value: number;
  /** Rank by distance, used to stagger the reveal animation. */
  rank: number;
}

function buildPoints(
  b1: [number, number],
  b2: [number, number],
  value: (distance: number) => number
): LatticePoint[] {
  const points: LatticePoint[] = [];
  for (let i = -SUM_RANGE; i <= SUM_RANGE; i++) {
    for (let j = -SUM_RANGE; j <= SUM_RANGE; j++) {
      const x = i * b1[0] + j * b2[0];
      const y = i * b1[1] + j * b2[1];
      const distance = Math.hypot(x, y);
      if (distance > SUM_RADIUS) continue;
      points.push({ x, y, distance, value: value(distance), rank: 0 });
    }
  }
  points.sort((a, b) => a.distance - b.distance);
  points.forEach((p, index) => {
    p.rank = index;
  });
  return points;
}

const STEPS = [
  'One identity, two sums',
  'Condition ① kills the left side',
  'Condition ② props up the right side',
  'Chain the two inequalities',
  'Out falls the covolume',
  'And therefore the density',
] as const;

const PANEL = 250;

function fmt(value: number, digits = 4): string {
  return value.toFixed(digits);
}

export function WhyTheConditionsWork() {
  const [step, setStep] = useState(0);
  const [latticeId, setLatticeId] = useState<LatticeId>('hexagonal');
  const [playing, setPlaying] = useState(false);

  const lattice = LATTICES.find((l) => l.id === latticeId) ?? LATTICES[0];

  const model = useMemo(() => {
    const coefficients = optimalTwoTermCoefficients(DIMENSION);
    const check = checkLP(coefficients, DIMENSION);
    const r = check.r ?? 1;

    const [a1, a2] = lattice.basis(r);
    const covolume = Math.abs(a1[0] * a2[1] - a1[1] * a2[0]);

    // Dual basis: the transpose of the inverse of the basis matrix, whose
    // columns are a1 and a2.
    const inv = [
      [a2[1] / (a1[0] * a2[1] - a1[1] * a2[0]), -a2[0] / (a1[0] * a2[1] - a1[1] * a2[0])],
      [-a1[1] / (a1[0] * a2[1] - a1[1] * a2[0]), a1[0] / (a1[0] * a2[1] - a1[1] * a2[0])],
    ];
    const b1: [number, number] = [inv[0][0], inv[0][1]];
    const b2: [number, number] = [inv[1][0], inv[1][1]];

    const primal = buildPoints(a1, a2, (d) => evaluateF(coefficients, DIMENSION, d));
    const dual = buildPoints(b1, b2, (d) => evaluateFHat(coefficients, DIMENSION, d));

    const sumF = primal.reduce((total, p) => total + p.value, 0);
    const sumFHat = dual.reduce((total, p) => total + p.value, 0) / covolume;

    const f0 = evaluateF(coefficients, DIMENSION, 0);
    const fHat0 = evaluateFHat(coefficients, DIMENSION, 0);

    const minPrimal = primal.find((p) => p.distance > 1e-9)?.distance ?? r;
    const minDual = dual.find((p) => p.distance > 1e-9)?.distance ?? 1;

    const ballArea = Math.PI * (r / 2) * (r / 2);

    return {
      r,
      covolume,
      primal,
      dual,
      sumF,
      sumFHat,
      f0,
      fHat0,
      minPrimal,
      minDual,
      density: ballArea / covolume,
      covolumeFloor: fHat0 / f0,
      densityCeiling: (ballArea * f0) / fHat0,
      maxPrimal: Math.max(...primal.map((p) => Math.abs(p.value))),
      maxDual: Math.max(...dual.map((p) => Math.abs(p.value))),
    };
  }, [lattice]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= STEPS.length - 1) return 0;
        return s + 1;
      });
    }, 3400);
    return () => window.clearInterval(id);
  }, [playing]);

  const leftLit = step >= 1;
  const rightLit = step >= 2;

  const renderPanel = (
    points: LatticePoint[],
    maxAbs: number,
    minDistance: number,
    lit: boolean,
    kind: 'primal' | 'dual'
  ) => {
    const view = minDistance * 3.5;
    const scale = (PANEL / 2 - 10) / view;
    const cx = PANEL / 2;
    const cy = PANEL / 2;
    return (
      <svg
        viewBox={`0 0 ${PANEL} ${PANEL}`}
        className="w-full bg-muted/50 rounded-lg"
        role="img"
        aria-label={
          kind === 'primal'
            ? 'The lattice, with each point shaded by the value of f there'
            : 'The dual lattice, with each point shaded by the value of the Fourier transform there'
        }
      >
        {/* the forbidden radius: every nonzero lattice point lies outside it */}
        {kind === 'primal' && (
          <circle
            cx={cx}
            cy={cy}
            r={model.r * scale}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={1}
            strokeDasharray="3 3"
            opacity={lit ? 0.9 : 0.35}
          />
        )}
        {points
          .filter((p) => p.distance <= view)
          .map((p, index) => {
            const relative = Math.abs(p.value) / maxAbs;
            const radius = 2.6 + 10 * Math.pow(relative, 0.3);
            const positive = p.value > 1e-12;
            const isOrigin = p.distance < 1e-9;
            const colour = kind === 'dual' ? '#22d3ee' : positive ? '#8b5cf6' : '#fb7185';
            return (
              <circle
                key={`${index}-${p.x.toFixed(4)}-${p.y.toFixed(4)}`}
                cx={cx + p.x * scale}
                cy={cy - p.y * scale}
                r={radius}
                fill={lit || isOrigin ? colour : '#94a3b8'}
                fillOpacity={lit || isOrigin ? (isOrigin ? 1 : 0.85) : 0.28}
                stroke={isOrigin ? colour : 'none'}
                strokeWidth={isOrigin ? 1.5 : 0}
                style={{
                  transition: 'fill 420ms ease, fill-opacity 420ms ease',
                  transitionDelay: `${Math.min(p.rank, 30) * 45}ms`,
                }}
              />
            );
          })}
      </svg>
    );
  };

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-xs sm:text-sm font-mono text-muted-foreground">
          Step {step + 1} of {STEPS.length} — {STEPS[step]}
        </span>
        <div className="flex items-center gap-1">
          {LATTICES.map((l) => (
            <ToggleButton
              pressed={l.id === latticeId}
              onPressedChange={() => setLatticeId(l.id)}
              key={l.id}
            >
              {l.label}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* The identity */}
      <div className="px-4 pt-4">
        <div className="rounded-lg bg-primary/10 px-4 py-3 text-center">
          <div className="font-mono text-sm text-foreground">
            <span className={leftLit ? 'text-module font-bold' : ''}>
              Σ<sub>x ∈ Λ</sub> f(x)
            </span>
            <span className="mx-3 text-muted-foreground">=</span>
            <span className={rightLit ? 'text-cyan-700 dark:text-cyan-300 font-bold' : ''}>
              (1 / covol Λ) · Σ<sub>y ∈ Λ*</sub> f̂(y)
            </span>
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">
            Poisson summation — true for every lattice and every well-behaved f
          </div>
        </div>
      </div>

      {/* The two lattices */}
      <div className="grid md:grid-cols-2 gap-4 p-4">
        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-xs font-medium text-foreground">
              Λ — the packing&apos;s lattice
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">
              covol = {fmt(model.covolume)}
            </span>
          </div>
          {renderPanel(model.primal, model.maxPrimal, model.minPrimal, leftLit, 'primal')}
          <div className="mt-2 space-y-0.5 font-mono text-[11px]">
            <div className="flex justify-between text-module">
              <span>f(0)</span>
              <span>+{fmt(model.f0)}</span>
            </div>
            <div className="flex justify-between text-rose-600 dark:text-rose-400">
              <span>every other point</span>
              <span>{fmt(model.sumF - model.f0)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-0.5 text-foreground">
              <span>total</span>
              <span>{fmt(model.sumF)}</span>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-xs font-medium text-foreground">
              Λ* — the dual lattice
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">
              covol = {fmt(1 / model.covolume)}
            </span>
          </div>
          {renderPanel(model.dual, model.maxDual, model.minDual, rightLit, 'dual')}
          <div className="mt-2 space-y-0.5 font-mono text-[11px]">
            <div className="flex justify-between text-cyan-700 dark:text-cyan-300">
              <span>f̂(0) / covol</span>
              <span>+{fmt(model.fHat0 / model.covolume)}</span>
            </div>
            <div className="flex justify-between text-cyan-600 dark:text-cyan-400">
              <span>every other point</span>
              <span>+{fmt(model.sumFHat - model.fHat0 / model.covolume)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-0.5 text-foreground">
              <span>total</span>
              <span>{fmt(model.sumFHat)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* The narration */}
      <div className="px-4 pb-4">
        <div className="rounded-lg bg-muted/50 border border-border p-4 min-h-[152px]">
          {step === 0 && (
            <div className="space-y-2 text-sm text-foreground/80">
              <p>
                Two totals, computed independently over two different sets of
                points, and they agree to every digit shown:{' '}
                <strong className="font-mono">{fmt(model.sumF, 6)}</strong> on the
                left, <strong className="font-mono">{fmt(model.sumFHat, 6)}</strong>{' '}
                on the right. That is Poisson summation, and it is the only fact
                about lattices this argument needs.
              </p>
              <p className="text-xs text-muted-foreground">
                The dot at each lattice point is sized by how much that point
                contributes. Violet is positive, rose is negative, cyan is the
                Fourier side. The lattice shown is the {lattice.label.toLowerCase()}{' '}
                one — {lattice.note}.
              </p>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-2 text-sm text-foreground/80">
              <p>
                In a packing by spheres of radius r/2, no two centres are closer
                than <strong>r = {fmt(model.r, 3)}</strong> — that is what
                non-overlapping means. So every lattice point except the origin
                lies outside the amber circle, and condition ① says{' '}
                <strong>f ≤ 0</strong> out there. Every one of those rose dots
                subtracts.
              </p>
              <p className="font-mono text-sm text-foreground">
                Σ f(x) = {fmt(model.sumF)} ≤ f(0) = {fmt(model.f0)}
              </p>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-2 text-sm text-foreground/80">
              <p>
                Condition ② says <strong>f̂ ≥ 0</strong> everywhere, so on the
                dual side nothing ever subtracts. Throw away every term except
                the one at the origin and the total can only go down.
              </p>
              <p className="font-mono text-sm text-foreground">
                (1/covol) Σ f̂(y) = {fmt(model.sumFHat)} ≥ f̂(0)/covol ={' '}
                {fmt(model.fHat0 / model.covolume)}
              </p>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-2 text-sm text-foreground/80">
              <p>
                The two sums are the same number, so the floor under one is a
                floor under the other, and the ceiling over one is a ceiling over
                the other. The middle drops out entirely.
              </p>
              <p className="font-mono text-sm text-foreground">
                {fmt(model.fHat0 / model.covolume)} ≤ {fmt(model.sumF)} ≤{' '}
                {fmt(model.f0)}
              </p>
              <p className="text-xs text-muted-foreground">
                f̂(0)/covol ≤ f(0). Nothing about the lattice survives except its
                covolume — which is exactly the point.
              </p>
            </div>
          )}
          {step === 4 && (
            <div className="space-y-2 text-sm text-foreground/80">
              <p>
                Rearrange. The covolume of the lattice — the area of one
                fundamental cell, the room each sphere gets to itself — cannot be
                smaller than a number that depends only on f.
              </p>
              <p className="font-mono text-sm text-foreground">
                covol ≥ f̂(0)/f(0) = {fmt(model.covolumeFloor)}
              </p>
              <p className="text-xs text-muted-foreground">
                This {lattice.label.toLowerCase()} lattice has covolume{' '}
                {fmt(model.covolume)} — comfortably above the floor, as it must
                be. No lattice with minimum distance r can dip below it.
              </p>
            </div>
          )}
          {step === 5 && (
            <div className="space-y-2 text-sm text-foreground/80">
              <p>
                Density is one sphere per cell: the area of a disc of radius r/2
                divided by the covolume. A floor on the covolume is a{' '}
                <strong>ceiling on the density</strong>, and that ceiling makes no
                reference to any particular lattice.
              </p>
              <p className="font-mono text-sm text-foreground">
                density = {(model.density * 100).toFixed(2)}% ≤ vol(B<sub>r/2</sub>
                )·f(0)/f̂(0) = {(model.densityCeiling * 100).toFixed(2)}%
              </p>
              <p className="text-xs text-muted-foreground">
                Switch lattices and watch the left number move while the right one
                does not. One function, one bound, every lattice at once.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 mt-3">
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setStep((s) => Math.max(0, s - 1));
            }}
            disabled={step === 0}
          >
            Back
          </ActionButton>
          <ActionButton
            primary
            onClick={() => {
              setPlaying(false);
              setStep((s) => Math.min(STEPS.length - 1, s + 1));
            }}
            disabled={step === STEPS.length - 1}
          >
            Next
          </ActionButton>
          <ToggleButton
            pressed={playing}
            onPressedChange={() => setPlaying((p) => !p)}
            tone="amber"
            className="ml-auto"
          >
            {playing ? 'Pause' : 'Play through'}
          </ToggleButton>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          This is the argument for <strong>lattice</strong> packings, where
          Poisson summation applies directly. Real packings need not be lattices,
          and the general proof is genuinely harder: Cohn and Elkies handle it by
          taking periodic packings with many spheres per cell — which come
          arbitrarily close to any packing — and running a version of this
          calculation with an averaged sum over the translates. The conclusion is
          identical, and so is the pair of sign conditions.
        </p>
      </div>
    </div>
  );
}
