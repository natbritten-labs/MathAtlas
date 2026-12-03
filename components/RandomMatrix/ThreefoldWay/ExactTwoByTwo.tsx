'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { gaussian, makeSeededRandom } from '@/lib/random-matrix/ensembles';
import {
  densityHistogram,
  distanceToDensity,
  poissonSpacing,
  wignerSurmise,
} from '@/lib/random-matrix/statistics';
import { PLOT, SYMMETRY_CLASSES, logLogSlope, prepareCanvas } from './surmise';
import { ActionButton, DemoFrame, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Where the exponent actually comes from, for 2x2 matrices, by counting.
 *
 * Every class here has the same eigenvalue formula. Writing the off-diagonal
 * entry as a vector v with beta real components,
 *
 *     lambda± = (a + d)/2 ± (1/2) sqrt( (a - d)^2 + 4 |v|^2 )
 *
 * so the gap s = sqrt((a - d)^2 + 4|v|^2) is the Euclidean length of a vector
 * with beta + 1 independent components. A degeneracy needs every one of them to
 * vanish: that is beta + 1 simultaneous conditions, a codimension-(beta+1)
 * subset of the parameter space.
 *
 * The exponent follows from the codimension by a volume argument. If the gap is
 * the radius in a (beta+1)-dimensional space and the density of parameters is
 * smooth and nonzero at the origin, then
 *
 *     P(gap < eps) ~ volume of a ball of radius eps ~ eps^(beta+1)
 *
 * and differentiating, p(s) ~ s^beta. Codimension beta + 1, exponent beta.
 *
 * The Monte Carlo panel below samples actual matrices and fits the exponent, so
 * the counting is checked rather than asserted.
 */

const TRIALS = 120000;
const CHUNK = 8000;

interface Step {
  title: string;
  body: React.ReactNode;
}

export function ExactTwoByTwo() {
  const [beta, setBeta] = useState<1 | 2 | 4>(1);
  const [step, setStep] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gaps, setGaps] = useState<number[]>([]);
  const [running, setRunning] = useState(true);

  const klass = SYMMETRY_CLASSES.find((c) => c.beta === beta)!;

  /* Sample 2x2 gaps in chunks, cancelling on unmount or on a class change. */
  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const random = makeSeededRandom(1030 + beta * 7);
    const collected: number[] = [];
    setGaps([]);
    setRunning(true);

    const tick = () => {
      if (cancelled) return;
      for (let t = 0; t < CHUNK && collected.length < TRIALS; t++) {
        const a = gaussian(random);
        const d = gaussian(random);
        // Off-diagonal components carry half the diagonal variance, so that
        // (a − d) and each 2vₖ are iid Gaussians and the gap is exactly
        // chi-distributed with β + 1 degrees of freedom.
        let vSquared = 0;
        for (let k = 0; k < beta; k++) {
          const g = gaussian(random) / Math.SQRT2;
          vSquared += g * g;
        }
        collected.push(Math.sqrt((a - d) ** 2 + 4 * vSquared));
      }
      const done = collected.length >= TRIALS;
      setGaps(collected.slice());
      setRunning(!done);
      if (!done) timer = window.setTimeout(tick, 0);
    };

    timer = window.setTimeout(tick, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [beta]);

  const measured = useMemo(() => {
    if (gaps.length < 5000) return null;
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const scaled = gaps.map((g) => g / mean);
    const sorted = [...scaled].sort((a, b) => a - b);
    const cdf = (s: number) => {
      let lo = 0;
      let hi = sorted.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sorted[mid] < s) lo = mid + 1;
        else hi = mid;
      }
      return lo / sorted.length;
    };
    // A window with enough counts but not enough curvature to bias the fit.
    const [wLo, wHi] = beta === 1 ? [0.01, 0.1] : beta === 2 ? [0.03, 0.2] : [0.12, 0.4];
    const points = Array.from({ length: 25 }, (_, i) => {
      const s = wLo * Math.pow(wHi / wLo, i / 24);
      return { x: s, y: cdf(s) };
    }).filter((p) => p.y * sorted.length >= 25);
    const histogram = densityHistogram(scaled, 3, 30);
    return {
      scaled,
      histogram,
      cdfExponent: logLogSlope(points),
      toSurmise: distanceToDensity(histogram, (s) => wignerSurmise(s, beta)),
      toPoisson: distanceToDensity(histogram, poissonSpacing),
      window: [wLo, wHi] as const,
    };
  }, [gaps, beta]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const prepared = prepareCanvas(canvas);
      if (!prepared) return;
      const { ctx, width, height } = prepared;
      const padLeft = 42;
      const padRight = 12;
      const padTop = 12;
      const padBottom = 28;
      const plotW = width - padLeft - padRight;
      const plotH = height - padTop - padBottom;
      const sMax = 3;
      // The β = 4 surmise peaks at ≈ 1.225, so the ceiling must sit above that
      // or the drawn curve flattens into a false plateau.
      const yMax = 1.3;
      const px = (s: number) => padLeft + (s / sMax) * plotW;
      const py = (p: number) => padTop + (1 - Math.min(p, yMax) / yMax) * plotH;

      ctx.font = '10px ui-monospace, monospace';
      ctx.strokeStyle = PLOT.grid;
      ctx.fillStyle = PLOT.label;
      ctx.lineWidth = 1;
      for (let g = 0; g <= 1; g += 0.5) {
        ctx.beginPath();
        ctx.moveTo(padLeft, py(g));
        ctx.lineTo(width - padRight, py(g));
        ctx.stroke();
        ctx.textAlign = 'right';
        ctx.fillText(g.toFixed(1), padLeft - 6, py(g) + 3);
      }
      for (let s = 0; s <= sMax + 1e-9; s += 1) {
        ctx.textAlign = 'center';
        ctx.fillText(s.toFixed(0), px(s), height - 8);
      }
      ctx.textAlign = 'center';
      ctx.fillText('gap between the two eigenvalues, rescaled to mean 1', padLeft + plotW / 2, height - 18);

      if (measured) {
        const bins = measured.histogram.density.length;
        const barW = plotW / bins;
        for (let i = 0; i < bins; i++) {
          const top = py(measured.histogram.density[i]);
          ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
          ctx.fillRect(px(measured.histogram.centres[i]) - barW / 2, top, barW, padTop + plotH - top);
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.6)';
          ctx.strokeRect(px(measured.histogram.centres[i]) - barW / 2, top, barW, padTop + plotH - top);
        }
      }

      ctx.beginPath();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = klass.colour;
      for (let i = 0; i <= 400; i++) {
        const s = (i / 400) * sMax;
        const q = py(wignerSurmise(s, beta));
        if (i === 0) ctx.moveTo(px(s), q);
        else ctx.lineTo(px(s), q);
      }
      ctx.stroke();
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [measured, beta, klass.colour]);

  const steps = useMemo<Step[]>(() => buildSteps(beta), [beta]);
  const shown = steps[Math.min(step, steps.length - 1)];

  return (
    <DemoFrame>
      <div className="p-4 border-b border-border flex flex-wrap gap-2">
        {SYMMETRY_CLASSES.map((c) => (
          <ToggleButton
            pressed={beta === c.beta}
            onPressedChange={() => {
              setBeta(c.beta);
              setStep(0);
            }}
            key={c.beta}
          >
            {c.entries}
          </ToggleButton>
        ))}
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-foreground">
            Step {step + 1} of {steps.length}: {shown.title}
          </h4>
          <div className="flex gap-2 shrink-0">
            <ActionButton onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
              Back
            </ActionButton>
            <ActionButton
              primary
              onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
              disabled={step === steps.length - 1}
            >
              Next
            </ActionButton>
          </div>
        </div>
        <div className="rounded-lg bg-muted/50 p-4 min-h-[9.5rem] text-sm text-foreground/80">
          {shown.body}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Cell value={String(klass.parameters)} label="real parameters in a 2×2 matrix" />
          <Cell value={String(beta + 1)} label="conditions for a degeneracy — the codimension" />
          <Cell value={`s${superscript(beta)}`} label="resulting behaviour of p(s) near zero" />
        </div>
      </div>

      <canvas ref={canvasRef} className="w-full block border-t border-border" style={{ height: 240 }} />

      <div className="p-4 border-t border-border space-y-3">
        <p className="text-xs text-muted-foreground">
          {running
            ? `Sampling 2×2 ${klass.entries} matrices… ${gaps.length.toLocaleString()} of ${TRIALS.toLocaleString()}.`
            : `${TRIALS.toLocaleString()} random 2×2 ${klass.entries} matrices, gaps rescaled to mean 1, against the β = ${beta} surmise.`}
        </p>
        {measured && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <Cell
              value={measured.cdfExponent.toFixed(2)}
              label={`fitted exponent of P(gap < s), over ${measured.window[0]} ≤ s ≤ ${measured.window[1]} — predicted ${beta + 1}`}
              accent
            />
            <Cell value={measured.toSurmise.toFixed(3)} label={`L1 distance to the β = ${beta} surmise`} />
            <Cell value={measured.toPoisson.toFixed(3)} label="L1 distance to Poisson" />
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          For 2×2 matrices the surmise is not an approximation — it is the exact
          answer, which is why the histogram lies on the curve rather than near
          it. The remarkable part is that the same curve survives to large
          matrices, where the derivation above no longer applies at all and the
          true answer needs a Fredholm determinant. Even there the surmise is
          wrong by under two percent.
        </p>
      </div>
    </DemoFrame>
  );
}

function Cell({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className={`rounded p-2 ${accent ? 'bg-primary/10' : 'bg-muted/50'}`}>
      <div
        className={`text-lg font-mono font-bold ${
          accent ? 'text-module' : 'text-foreground'
        }`}
      >
        {value}
      </div>
      <div className="text-[10px] leading-tight text-muted-foreground">{label}</div>
    </div>
  );
}

function Mono({ children }: { children: React.ReactNode }) {
  return <span className="font-mono text-module">{children}</span>;
}

function buildSteps(beta: 1 | 2 | 4): Step[] {
  const shape =
    beta === 1
      ? { entry: 'b', components: '1 real number b', matrix: '[[a, b], [b, d]]' }
      : beta === 2
        ? { entry: 'b + ic', components: '2 real numbers b, c', matrix: '[[a, b + ic], [b − ic, d]]' }
        : {
            entry: 'q',
            components: '4 real numbers — a quaternion q = q₀ + q₁i + q₂j + q₃k',
            matrix: '[[a, q], [q̄, d]]',
          };

  return [
    {
      title: 'Write down the matrix',
      body: (
        <div className="space-y-2">
          <p>
            The general 2×2 matrix of this class is <Mono>{shape.matrix}</Mono>,
            with <Mono>a</Mono> and <Mono>d</Mono> real — that is forced, since
            the diagonal of a self-adjoint matrix has to be real — and the
            off-diagonal entry carrying {shape.components}.
          </p>
          <p>
            So the whole class is described by <Mono>2 + {beta} = {2 + beta}</Mono>{' '}
            real numbers. Draw each of them from a Gaussian and you have a random
            matrix of this symmetry class.
          </p>
        </div>
      ),
    },
    {
      title: 'Solve for the gap',
      body: (
        <div className="space-y-2">
          <p>
            The eigenvalues are{' '}
            <Mono>λ± = (a + d)/2 ± ½√((a − d)² + 4|v|²)</Mono>, where{' '}
            <Mono>v</Mono> is the off-diagonal entry viewed as a vector of{' '}
            <Mono>{beta}</Mono> real components and <Mono>|v|²</Mono> is the sum
            of their squares. The gap between them is
          </p>
          <p className="text-center">
            <Mono>s = √( (a − d)² + 4|v|² )</Mono>
          </p>
          <p>
            Notice what that is: the length of a vector with{' '}
            <Mono>1 + {beta} = {1 + beta}</Mono> independent components — one for
            the difference of the diagonal entries, {beta} for the off-diagonal
            one. The sum <Mono>a + d</Mono> never enters; it only shifts both
            eigenvalues together.
          </p>
        </div>
      ),
    },
    {
      title: 'Count what a collision costs',
      body: (
        <div className="space-y-2">
          <p>
            For the two eigenvalues to be equal, that length must be zero, and a
            length is zero only when every component is. So a degeneracy demands{' '}
            <Mono>a − d = 0</Mono> and all <Mono>{beta}</Mono> component
            {beta === 1 ? '' : 's'} of <Mono>v</Mono> to vanish at once:{' '}
            <strong>{beta + 1} independent conditions</strong>.
          </p>
          <p>
            In the <Mono>{2 + beta}</Mono>-dimensional space of matrices, the
            degenerate ones therefore form a surface of dimension{' '}
            <Mono>{2 + beta} − {beta + 1} = 1</Mono> — the codimension is{' '}
            <Mono>{beta + 1}</Mono>. That single number is the whole difference
            between the three classes. Real symmetric matrices need two
            coincidences, complex Hermitian ones three, quaternionic ones five.
          </p>
        </div>
      ),
    },
    {
      title: 'Turn codimension into an exponent',
      body: (
        <div className="space-y-2">
          <p>
            The gap is the radius in a space of <Mono>{beta + 1}</Mono>{' '}
            dimensions, and the matrix entries have a smooth density that is not
            zero at the origin. So the chance of landing within <Mono>ε</Mono> of
            a degeneracy is the volume of a small ball:
          </p>
          <p className="text-center">
            <Mono>P(s &lt; ε) ∝ ε{superscript(beta + 1)}</Mono>
          </p>
          <p>
            Differentiate and the density itself goes like{' '}
            <Mono>p(s) ∝ s{superscript(beta)}</Mono>. The codimension is{' '}
            <Mono>β + 1</Mono>; the exponent is <Mono>β</Mono>, one less, because
            differentiating a power drops it by one. Working the constants out —
            the radial part of a Gaussian in <Mono>{beta + 1}</Mono> dimensions —
            gives the Wigner surmise exactly.
          </p>
        </div>
      ),
    },
  ];
}

const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
};

function superscript(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUPERSCRIPTS[c] ?? c)
    .join('');
}
