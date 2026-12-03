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
} from '@/components/shared/DemoControls';
import {
  fluctuationSpectrum,
  hatCurvatures,
  hatPotential,
  hatVacuum,
  stepHatBall,
  type ChainMode,
  type HatBall,
  type HatParams,
  type ModeKind,
} from '@/lib/qft/symmetry';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { fixed, niceTicks } from '../Vacuum/plot';
import { PanelHeading } from './shared';

/**
 * The Mexican-hat potential and what it does to the particle spectrum. The
 * reader picks a vacuum on the circle of minima; the Hessian there is
 * diagonalised and a ball is rolled along each of its two directions. Then
 * the field is put on a chain of 64 sites, the energy expanded to second
 * order about the vacuum and diagonalised, three times: with a global
 * symmetry, with a gauge symmetry in the symmetric phase, and with a gauge
 * symmetry in the broken phase.
 */

const SITES = 64;
const FIELD_AXIS = 2.5;
const HAT_PIXELS = 96;
const BALL_DT = 0.005;
const BALL_SPEED = 3; // simulated time units per second
const TRAIL = 260;

const HIGGS = INK.particle;
const GOLDSTONE = INK.ir;
const GAUGE = INK.gauge;

const KIND_COLOUR: Record<ModeKind, string> = {
  higgs: HIGGS,
  matter: HIGGS,
  goldstone: GOLDSTONE,
  gauge: GAUGE,
  'pure-gauge': INK.open,
  'wilson-line': INK.open,
};

type Push = 'valley' | 'wall';

interface Roll {
  ball: HatBall;
  trail: [number, number][];
  t: number;
}

function countKinds(modes: ChainMode[]): Record<ModeKind, number> {
  const counts: Record<ModeKind, number> = { higgs: 0, matter: 0, goldstone: 0, gauge: 0, 'pure-gauge': 0, 'wilson-line': 0 };
  for (const m of modes) counts[m.kind]++;
  return counts;
}

function gapOf(modes: ChainMode[], kind: ModeKind): number {
  let gap = Infinity;
  for (const m of modes) if (m.kind === kind) gap = Math.min(gap, m.omega);
  return gap;
}

function Spectrum({
  modes,
  curves,
  omegaMax,
  ariaLabel,
}: {
  modes: ChainMode[];
  curves: { mass2: number; text: string }[];
  omegaMax: number;
  ariaLabel: string;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.12, Math.PI + 0.08], [-0.06 * omegaMax, omegaMax], {
        left: 40,
        right: 10,
        top: 12,
        bottom: 38,
      });
      drawAxes(ctx, plot, [0, Math.PI / 2, Math.PI], niceTicks(0, omegaMax, 4), {
        xLabel: 'wavenumber |k|',
        yLabel: 'frequency ω',
        fmtX: (v) => (v === 0 ? '0' : v > 3 ? 'π' : 'π/2'),
        fmtY: (v) => fixed(v, omegaMax < 3 ? 1 : 0),
      });
      // Exact dispersion relations ω² = 4 sin²(k/2) + m².
      for (const curve of curves) {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 80; i++) {
          const k = (Math.PI * i) / 80;
          pts.push([k, Math.sqrt(4 * Math.sin(k / 2) ** 2 + curve.mass2)]);
        }
        drawCurve(ctx, plot, pts, INK.exact, 1.25);
      }
      // The computed modes: zero-frequency gauge directions as open rings, the rest as dots.
      for (const m of modes) {
        const px = plot.x(m.k);
        const py = plot.y(m.omega);
        if (m.kind === 'pure-gauge' || m.kind === 'wilson-line') {
          ctx.strokeStyle = INK.open;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, 2.6, 0, 2 * Math.PI);
          ctx.stroke();
        } else {
          disc(ctx, px, py, 2.3, KIND_COLOUR[m.kind]);
        }
      }
      for (const curve of curves) {
        const k = 0.62 * Math.PI;
        label(ctx, curve.text, plot.x(k), plot.y(Math.sqrt(4 * Math.sin(k / 2) ** 2 + curve.mass2)) - 11, INK.text, 'center');
      }
    },
    [modes, curves, omegaMax],
  );
  return <canvas ref={ref} className="h-[250px] w-full" role="img" aria-label={ariaLabel} />;
}

function Dot({ colour, open = false }: { colour: string; open?: boolean }) {
  return (
    <span
      className="mr-1 inline-block h-2 w-2 rounded-full align-middle"
      style={open ? { border: `1px solid ${colour}` } : { background: colour }}
    />
  );
}

export function GoldstoneAndHiggs() {
  const [lambda, setLambda] = useState(0.5);
  const [v, setV] = useState(1.2);
  const [epsilon, setEpsilon] = useState(0);
  const [charge, setCharge] = useState(0.6);
  const [angle, setAngle] = useState(0.7);
  const [push, setPush] = useState<Push>('valley');
  const [rolling, setRolling] = useState(true);
  const [kickCount, setKickCount] = useState(0);
  const [tick, setTick] = useState(0);

  const hat: HatParams = useMemo(() => ({ lambda, v, epsilon }), [lambda, v, epsilon]);
  const vacuum = useMemo(() => hatVacuum(hat, angle), [hat, angle]);
  const curvature = useMemo(() => hatCurvatures(hat, vacuum[0], vacuum[1]), [hat, vacuum]);
  const radius = Math.hypot(vacuum[0], vacuum[1]);
  const valleyFrequency = Math.sqrt(Math.max(0, curvature.values[0]));
  const wallFrequency = Math.sqrt(curvature.values[1]);

  // A ball pushed off the vacuum along one of the two eigen-directions of the Hessian.
  const roll: Roll = useMemo(() => {
    const direction = curvature.vectors[push === 'valley' ? 0 : 1];
    const speed = push === 'wall' ? 0.22 * v * wallFrequency : epsilon > 0 ? 0.7 * radius * valleyFrequency : 0.25 * v;
    return {
      ball: { x: vacuum[0], y: vacuum[1], vx: speed * direction[0], vy: speed * direction[1] },
      trail: [],
      t: 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hat, vacuum, curvature, push, kickCount]);

  useAnimationLoop((dt) => {
    const steps = Math.max(1, Math.round((dt * BALL_SPEED) / BALL_DT));
    stepHatBall(roll.ball, hat, BALL_DT, steps);
    roll.t += steps * BALL_DT;
    roll.trail.push([roll.ball.x, roll.ball.y]);
    if (roll.trail.length > TRAIL) roll.trail.shift();
    setTick((t) => t + 1);
  }, rolling);

  // The three spectra, each diagonalised numerically momentum by momentum.
  const spectra = useMemo(() => {
    const symmetric: HatParams = { lambda, v, epsilon: 0 };
    const bowl: HatParams = { lambda, v, epsilon: 0, bowl: true };
    return {
      global: fluctuationSpectrum({ potential: hat, vacuum, charge: null, sites: SITES }),
      unbroken: fluctuationSpectrum({ potential: bowl, vacuum: hatVacuum(bowl), charge, sites: SITES }),
      higgsed: fluctuationSpectrum({ potential: symmetric, vacuum: hatVacuum(symmetric, angle), charge, sites: SITES }),
    };
  }, [hat, vacuum, lambda, v, charge, angle]);
  const omegaMax = useMemo(() => {
    let top = 1;
    for (const list of Object.values(spectra)) for (const m of list) top = Math.max(top, m.omega);
    return 1.1 * top;
  }, [spectra]);
  const counts = useMemo(
    () => ({
      global: countKinds(spectra.global),
      unbroken: countKinds(spectra.unbroken),
      higgsed: countKinds(spectra.higgsed),
    }),
    [spectra],
  );

  const higgsGap = gapOf(spectra.global, 'higgs');
  const goldstoneGap = gapOf(spectra.global, 'goldstone');
  const softModes = spectra.global.filter((m) => m.omega < 1e-6).length;
  const gaugeGap = charge > 0 ? gapOf(spectra.higgsed, 'gauge') : 0;
  const higgsMass2 = 2 * lambda * v * v;
  const pionMass2 = epsilon > 0 ? epsilon / (Math.SQRT2 * radius) : 0;

  const curves = useMemo(
    () => ({
      global: [
        { mass2: curvature.values[1], text: 'Higgs' },
        { mass2: Math.max(0, curvature.values[0]), text: epsilon > 0 ? 'pseudo-Goldstone' : 'Goldstone' },
      ],
      unbroken: [
        { mass2: lambda * v * v, text: 'charged scalar (× 2)' },
        { mass2: 0, text: 'photon (× 2)' },
      ],
      higgsed:
        charge > 0
          ? [
              { mass2: higgsMass2, text: 'Higgs' },
              { mass2: (charge * v) ** 2, text: 'massive photon (× 3)' },
            ]
          : [
              { mass2: higgsMass2, text: 'Higgs' },
              { mass2: 0, text: 'Goldstone + photon (× 2)' },
            ],
    }),
    [curvature, epsilon, lambda, v, charge, higgsMass2],
  );

  // The potential as a top-down map, cached until the parameters change.
  const hatImage = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const hatRef = useCanvas(
    (ctx, width, height) => {
      const side = Math.min(width, height);
      const x0 = (width - side) / 2;
      const y0 = (height - side) / 2;
      const toX = (f: number) => x0 + ((f + FIELD_AXIS) / (2 * FIELD_AXIS)) * side;
      const toY = (f: number) => y0 + ((FIELD_AXIS - f) / (2 * FIELD_AXIS)) * side;

      const key = `${lambda}|${v}|${epsilon}`;
      if (!hatImage.current || hatImage.current.key !== key) {
        const tile = document.createElement('canvas');
        tile.width = HAT_PIXELS;
        tile.height = HAT_PIXELS;
        const tctx = tile.getContext('2d');
        if (tctx) {
          const image = tctx.createImageData(HAT_PIXELS, HAT_PIXELS);
          const floor = hatPotential(hat, radius, 0);
          const reference = 2.5 * (hatPotential(hat, 0, 0) - floor) + 1e-9;
          for (let j = 0; j < HAT_PIXELS; j++) {
            for (let i = 0; i < HAT_PIXELS; i++) {
              const fx = -FIELD_AXIS + ((i + 0.5) / HAT_PIXELS) * 2 * FIELD_AXIS;
              const fy = FIELD_AXIS - ((j + 0.5) / HAT_PIXELS) * 2 * FIELD_AXIS;
              const s = Math.min(1, Math.max(0, (hatPotential(hat, fx, fy) - floor) / reference)) ** 0.45;
              const band = (s * 9) % 1 < 0.09 ? 1.18 : 1;
              const at = 4 * (i + HAT_PIXELS * j);
              image.data[at] = Math.min(255, (10 + 96 * s) * band);
              image.data[at + 1] = Math.min(255, (10 + 84 * s) * band);
              image.data[at + 2] = Math.min(255, (26 + 150 * s) * band);
              image.data[at + 3] = 255;
            }
          }
          tctx.putImageData(image, 0, 0);
          hatImage.current = { key, canvas: tile };
        }
      }
      if (hatImage.current) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(hatImage.current.canvas, x0, y0, side, side);
        ctx.restore();
      }

      // The circle of minima of the untilted hat.
      ctx.strokeStyle = epsilon > 0 ? INK.open : INK.exact;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(toX(0), toY(0), (v / (2 * FIELD_AXIS)) * side, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);

      // The two eigen-directions of the Hessian at the vacuum.
      const vx = toX(vacuum[0]);
      const vy = toY(vacuum[1]);
      const arm = 0.16 * side;
      const directions: [number[], string][] = [
        [curvature.vectors[0], GOLDSTONE],
        [curvature.vectors[1], HIGGS],
      ];
      for (const [d, colour] of directions) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(vx - arm * d[0], vy + arm * d[1]);
        ctx.lineTo(vx + arm * d[0], vy - arm * d[1]);
        ctx.stroke();
      }

      // The rolling ball and its trail.
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      roll.trail.forEach(([fx, fy], i) => {
        if (i === 0) ctx.moveTo(toX(fx), toY(fy));
        else ctx.lineTo(toX(fx), toY(fy));
      });
      ctx.stroke();
      disc(ctx, vx, vy, 6.5, INK.background);
      disc(ctx, vx, vy, 5, INK.accent);
      disc(ctx, toX(roll.ball.x), toY(roll.ball.y), 4.5, '#f8fafc');

      label(ctx, 'φ₁ →', x0 + side - 8, toY(0) - 10, INK.dim, 'right');
      label(ctx, 'φ₂ ↑', toX(0) + 6, y0 + 12, INK.dim);
      label(ctx, epsilon > 0 ? 'the tilt has picked the vacuum' : 'drag the violet dot round the valley', x0 + 8, y0 + side - 12, INK.text);
    },
    [tick, roll, hat, vacuum, curvature, lambda, v, epsilon, radius],
  );

  const pickVacuum = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0 && e.pointerType === 'mouse') return;
    if (epsilon > 0) return;
    const [px, py] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const dx = px - box.width / 2;
    const dy = box.height / 2 - py;
    if (Math.hypot(dx, dy) < 6) return;
    setAngle(Math.atan2(dy, dx));
  };

  const sliceRef = useCanvas(
    (ctx, width, height) => {
      const span = 0.9;
      const floor = hatPotential(hat, vacuum[0], vacuum[1]);
      const along = (d: number[], s: number) => hatPotential(hat, vacuum[0] + s * d[0], vacuum[1] + s * d[1]) - floor;
      const top = Math.max(0.2, 0.5 * curvature.values[1] * span * span * 1.25);
      const plot = makePlot(width, height, [-span, span], [-0.06 * top, top], { left: 46, right: 12, top: 30, bottom: 38 });
      drawAxes(ctx, plot, [-0.8, -0.4, 0, 0.4, 0.8], niceTicks(0, top, 4), {
        xLabel: 'distance s from the vacuum',
        yLabel: 'V − V(vacuum)',
        fmtX: (x) => fixed(x, 1),
        fmtY: (y) => fixed(y, top < 2 ? 1 : 0),
      });
      const xs = Array.from({ length: 91 }, (_, i) => -span + (2 * span * i) / 90);
      // Quadratic approximations ½κs² from the Hessian's eigenvalues.
      for (const kappa of curvature.values) {
        drawCurve(ctx, plot, xs.map((s) => [s, 0.5 * kappa * s * s] as [number, number]), INK.exact, 1.25, [5, 4]);
      }
      drawCurve(ctx, plot, xs.map((s) => [s, along(curvature.vectors[1], s)] as [number, number]), HIGGS, 2.25);
      drawCurve(ctx, plot, xs.map((s) => [s, along(curvature.vectors[0], s)] as [number, number]), GOLDSTONE, 2.25);
      // Where the ball is, projected on the direction it was pushed in.
      const d = curvature.vectors[push === 'valley' ? 0 : 1];
      const s = (roll.ball.x - vacuum[0]) * d[0] + (roll.ball.y - vacuum[1]) * d[1];
      if (Math.abs(s) <= span) disc(ctx, plot.x(s), plot.y(along(d, s)), 4.5, '#f8fafc');
      label(ctx, `up the wall: curvature ${fixed(curvature.values[1], 3)}`, plot.left + 2, 11, HIGGS);
      label(ctx, `along the valley: curvature ${fixed(curvature.values[0], 3)}`, plot.left + plot.width - 2, 11, GOLDSTONE, 'right');
    },
    [tick, roll, hat, vacuum, curvature, push],
  );

  const physical = (c: Record<ModeKind, number>) => (c.higgs + c.matter + c.goldstone + c.gauge) / SITES;
  const redundant = (c: Record<ModeKind, number>) => c['pure-gauge'] + c['wilson-line'];

  return (
    <DemoFrame>
      <PanelHeading step="1" title="Pick a vacuum and feel its two directions">
        The map shows the potential from above: dark is low. The Hessian at the vacuum you pick is diagonalised, and a
        ball is pushed along one of its two directions and left to roll.
      </PanelHeading>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={hatRef}
          className={`h-[330px] w-full touch-none sm:h-[380px] ${epsilon > 0 ? '' : 'cursor-grab'}`}
          onPointerDown={pickVacuum}
          onPointerMove={pickVacuum}
          role="img"
          aria-label={`The Mexican-hat potential seen from above, with the vacuum at (${fixed(vacuum[0], 2)}, ${fixed(vacuum[1], 2)}) and a ball rolling ${push === 'valley' ? 'along the valley' : 'up and down the wall'}`}
        />
        <canvas
          ref={sliceRef}
          className="h-[300px] w-full sm:h-[380px]"
          role="img"
          aria-label={`The potential along the two eigen-directions of the Hessian at the vacuum: curvature ${fixed(curvature.values[1], 3)} up the wall and ${fixed(curvature.values[0], 3)} along the valley`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 'valley', label: 'Push along the valley', tone: 'teal' },
              { value: 'wall', label: 'Push up the wall', tone: 'amber' },
            ]}
            value={push}
            onValueChange={(value: Push) => {
              setPush(value);
              setRolling(true);
            }}
            aria-label="Direction of the push"
          />
          <ActionButton onClick={() => setRolling((r) => !r)}>{rolling ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton
            onClick={() => {
              setKickCount((k) => k + 1);
              setTick((t) => t + 1);
            }}
          >
            Reset the ball
          </ActionButton>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Coupling λ (steepness of the wall)"
            value={lambda}
            displayValue={`λ = ${lambda.toFixed(2)}`}
            min={0.1}
            max={1.5}
            step={0.05}
            onValueChange={setLambda}
          />
          <LabeledSlider
            label="Radius v of the circle of minima"
            value={v}
            displayValue={`v = ${v.toFixed(2)}`}
            min={0.5}
            max={1.6}
            step={0.05}
            onValueChange={setV}
          />
          <LabeledSlider
            label="Explicit breaking: tilt ε (adds −ε Re φ)"
            value={epsilon}
            displayValue={`ε = ${epsilon.toFixed(3)}`}
            min={0}
            max={0.3}
            step={0.005}
            tone="teal"
            onValueChange={setEpsilon}
          />
          <LabeledSlider
            label="Gauge coupling e (panels B and C)"
            value={charge}
            displayValue={`e = ${charge.toFixed(2)}`}
            min={0}
            max={1.5}
            step={0.05}
            onValueChange={setCharge}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={fixed(wallFrequency, 4)}
            label={`frequency up the wall = √(curvature); √(2λ)·v = ${fixed(Math.sqrt(2 * lambda) * v, 4)} at ε = 0`}
            tone="amber"
          />
          <DemoStat
            value={fixed(valleyFrequency, 4)}
            label={
              epsilon > 0
                ? `frequency along the valley; √(ε/(√2 r)) = ${fixed(Math.sqrt(pionMass2), 4)}`
                : 'frequency along the valley: no restoring force'
            }
            tone="teal"
          />
          <DemoStat value={`${fixed(vacuum[0], 2)}, ${fixed(vacuum[1], 2)}`} label="the vacuum (φ₁, φ₂)" />
          <DemoStat value={fixed(roll.t, 1)} label="time the ball has rolled" />
        </div>
      </DemoControls>

      <PanelHeading step="2" title="The spectrum of small waves, three ways">
        The field is put on a ring of {SITES} sites and the energy expanded to second order about the vacuum. Each dot
        is one normal mode found by diagonalising that quadratic form; the emerald curves are ω² = 4 sin²(k/2) + m²
        for the masses named. Open rings are gauge directions, not particles.
      </PanelHeading>
      <div className="grid lg:grid-cols-3" style={{ background: INK.background }}>
        <div>
          <Spectrum
            modes={spectra.global}
            curves={curves.global}
            omegaMax={omegaMax}
            ariaLabel={`Spectrum with a broken global symmetry: a Higgs branch with gap ${fixed(higgsGap, 3)} and a Goldstone branch with gap ${fixed(goldstoneGap, 3)}`}
          />
          <div className="space-y-1 px-4 pb-4 text-xs text-slate-300">
            <div className="font-semibold text-slate-100">A. Global symmetry, broken</div>
            <div>
              <Dot colour={HIGGS} />
              Higgs {counts.global.higgs / SITES} + <Dot colour={GOLDSTONE} />
              {epsilon > 0 ? 'pseudo-Goldstone' : 'Goldstone'} {counts.global.goldstone / SITES} ={' '}
              {physical(counts.global)} branches
            </div>
            <div className="text-slate-400">
              {softModes} mode{softModes === 1 ? '' : 's'} at ω = 0{softModes === 1 ? ': the Goldstone wave of infinite length' : ''}
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 lg:border-l lg:border-t-0">
          <Spectrum
            modes={spectra.unbroken}
            curves={curves.unbroken}
            omegaMax={omegaMax}
            ariaLabel="Spectrum with a gauge symmetry in the symmetric phase: a massive charged scalar and a massless photon with two polarisations"
          />
          <div className="space-y-1 px-4 pb-4 text-xs text-slate-300">
            <div className="font-semibold text-slate-100">B. Gauge symmetry, symmetric phase</div>
            <div>
              <Dot colour={HIGGS} />
              scalar {counts.unbroken.matter / SITES} + <Dot colour={GAUGE} />
              photon {counts.unbroken.gauge / SITES} = {physical(counts.unbroken)} branches
            </div>
            <div className="text-slate-400">
              <Dot colour={INK.open} open />
              {redundant(counts.unbroken)} modes at ω = 0 that are not waves: {counts.unbroken['pure-gauge']} gauge
              directions and the uniform A<sub>x</sub>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 lg:border-l lg:border-t-0">
          <Spectrum
            modes={spectra.higgsed}
            curves={curves.higgsed}
            omegaMax={omegaMax}
            ariaLabel={`Spectrum with a gauge symmetry in the broken phase: a Higgs branch and three gauge branches with gap ${fixed(gaugeGap, 3)}; no gapless branch`}
          />
          <div className="space-y-1 px-4 pb-4 text-xs text-slate-300">
            <div className="font-semibold text-slate-100">C. Gauge symmetry, broken phase</div>
            <div>
              <Dot colour={HIGGS} />
              Higgs {counts.higgsed.higgs / SITES} +{' '}
              {counts.higgsed.goldstone > 0 && (
                <>
                  <Dot colour={GOLDSTONE} />
                  Goldstone {counts.higgsed.goldstone / SITES} +{' '}
                </>
              )}
              <Dot colour={GAUGE} />
              {charge > 0 ? 'massive photon' : 'photon'} {counts.higgsed.gauge / SITES} = {physical(counts.higgsed)}{' '}
              branches
            </div>
            <div className="text-slate-400">
              <Dot colour={INK.open} open />
              {redundant(counts.higgsed)} modes at ω = 0, one per site:{' '}
              {charge > 0 ? (
                'every one a gauge transformation'
              ) : (
                <>
                  gauge directions and the uniform A<sub>x</sub>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={fixed(higgsGap, 4)}
            label={`Higgs gap in A, computed (radial curvature gives ${fixed(Math.sqrt(curvature.values[1]), 4)})`}
            tone="amber"
          />
          <DemoStat
            value={fixed(goldstoneGap, 4)}
            label={
              epsilon > 0
                ? `Goldstone gap in A, computed; √(ε/(√2 r)) = ${fixed(Math.sqrt(pionMass2), 4)}`
                : 'Goldstone gap in A, computed: exactly gapless'
            }
            tone="teal"
          />
          <DemoStat
            value={charge > 0 ? fixed(gaugeGap, 4) : '0'}
            label={`gauge-field gap in C, computed; e·v = ${fixed(charge * v, 4)}`}
            tone="violet"
          />
          <DemoStat
            value={`${physical(counts.unbroken)} = ${physical(counts.higgsed)}`}
            label="physical branches in B and in C: nothing is lost, one is moved"
            tone="emerald"
          />
        </div>

        <DemoCallout tone="violet">
          {charge > 0 ? (
            <>
              Between B and C the count does not change: 2 + 2 = 1 + 3. The Goldstone branch of panel A has no
              counterpart in C. The motion along the valley is still there, but with a gauge field present it is a
              gauge transformation (the open rings), and the gauge field has gained a third polarisation and a gap m
              <sub>A</sub> = e·v = {fixed(charge * v, 3)}. Drag the vacuum round the valley: no spectrum moves.
            </>
          ) : (
            <>
              With e = 0 the gauge field does not talk to the matter: panel C is panel A plus two free photon
              polarisations, Goldstone branch included. Raise e and watch that branch leave ω = 0 and join the photon.
            </>
          )}{' '}
          {epsilon > 0 && (
            <>
              The tilt has given the Goldstone branch of panel A a gap {fixed(goldstoneGap, 3)}, which grows as √ε: a
              pseudo-Goldstone boson. The pion is the real example, light because the quark masses tilt the potential
              of the strong interaction only slightly. The tilt is left out of B and C, since it is not gauge
              invariant.{' '}
            </>
          )}
          In the Standard Model v = 246 GeV; the W boson’s mass is g·v/2 = 80.4 GeV with g ≈ 0.65 (the factor ½ is the
          charge of the Higgs doublet), and the Higgs boson, found at the LHC in 2012, has a mass of about 125 GeV,
          which in this demo’s convention is λ ≈ 0.13.
        </DemoCallout>

        <DemoNote>
          Natural units ħ = c = 1 and lattice units (spacing 1). The field is φ = (φ₁ + iφ₂)/√2 with V = λ(|φ|² −
          v²/2)², so the circle of minima has radius v in the (φ₁, φ₂) plane drawn on the map. Amber is the Higgs mode
          (a change in the size of φ) and matter generally, teal the Goldstone mode (the low-energy one), violet the
          gauge field, emerald an exact formula, and grey rings zero-frequency gauge directions. This is a classical
          small-oscillation calculation, not a simulation. The fields depend on one coordinate only, as for plane
          waves travelling along one axis of three-dimensional space, so the gauge field (in the gauge A₀ = 0) has one
          component along the ring and two across it; that is why the counts are those of 3 + 1 dimensions. In a world
          with one space dimension a photon has no polarisations and the count would read 2 + 0 = 1 + 1. Panel B flips
          the sign of the quadratic term of V so that its minimum is at φ = 0, with the same λ and v.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
