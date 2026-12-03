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
  jacobiTheta,
  poissonFunction,
  poissonSpaceSum,
  poissonTransformPartial,
  poissonTransformSum,
  poissonTransformTerm,
  thetaTerm,
  thetaTermCount,
  type PoissonFamily,
} from '@/lib/rh/functional-equation';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, PanelHeading, cleanTicks, grouped } from '../Continuation/shared';
import { clamp, manyDigits, panePlot, panes, type Rect } from './shared';

/**
 * Jacobi's identity θ(1/x) = √x θ(x), seen as two sums of very different
 * lengths with the same value, and the reason for it: Poisson summation,
 * which the reader can try on functions other than the Gaussian.
 */

const LOG_X_MIN = Math.log10(0.002);
const LOG_X_MAX = Math.log10(20);
const LOG_W_MIN = Math.log10(0.2);
const LOG_W_MAX = Math.log10(5);
/** Terms smaller than this are below the rounding error of a sum of size 1. */
const THRESHOLD = 1e-16;
/** How many terms each side of zero the "first terms" readout takes of a slowly converging transform sum. */
const PARTIAL = 20;

const FAMILIES: { value: PoissonFamily; label: string }[] = [
  { value: 'gaussian', label: 'Gaussian' },
  { value: 'exponential', label: 'Two-sided exponential' },
  { value: 'triangle', label: 'Triangle' },
];

/** The terms e^(−πn²x) as bars over the integers n, with the Gaussian they sample. */
function drawTerms(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rect: Rect,
  x: number,
  colour: string,
  soft: string,
  heading: string,
) {
  const count = thetaTermCount(x, THRESHOLD);
  const reach = (count - 1) / 2;
  const R = Math.max(5, Math.ceil(reach * 1.2) + 1);
  const plot = panePlot(width, height, rect, [-R - 0.5, R + 0.5], [0, 1.08]);
  const ticks = cleanTicks(niceTicks(-R, R, 5)).filter((v) => Number.isInteger(v));
  drawAxes(ctx, plot, ticks, [0, 0.5, 1], { xLabel: 'n', fmtY: (v) => fixed(v, 1) });

  // The terms that are above rounding error: the ones the sum needs.
  ctx.fillStyle = soft;
  const a = plot.x(-reach - 0.5);
  const b = plot.x(reach + 0.5);
  ctx.globalAlpha = 0.35;
  ctx.fillRect(a, plot.top, b - a, plot.height);
  ctx.globalAlpha = 1;

  const curve: [number, number][] = [];
  for (let i = 0; i <= 240; i++) {
    const u = -R - 0.5 + ((2 * R + 1) * i) / 240;
    curve.push([u, Math.exp(-Math.PI * u * u * x)]);
  }
  drawCurve(ctx, plot, curve, INK.muted, 1, [3, 3]);

  const slot = plot.width / (2 * R + 1);
  const bar = Math.max(1, Math.min(18, slot * 0.7));
  ctx.fillStyle = colour;
  for (let n = -R; n <= R; n++) {
    const value = thetaTerm(n, x);
    const top = plot.y(value);
    ctx.fillRect(plot.x(n) - bar / 2, top, bar, plot.top + plot.height - top);
  }

  label(ctx, heading, rect.x + 12, rect.y + 14, colour);
  label(
    ctx,
    count === 1 ? 'only n = 0 matters' : `${count} terms matter`,
    plot.left + plot.width - 4,
    plot.top + 12,
    INK.text,
    'right',
  );
}

export function TheThetaIdentity() {
  const [logX, setLogX] = useState(Math.log10(0.05));
  const [playing, setPlaying] = useState(false);
  const direction = useRef(1);
  const [family, setFamily] = useState<PoissonFamily>('gaussian');
  const [logW, setLogW] = useState(Math.log10(1.6));
  const [shift, setShift] = useState(0);

  const x = 10 ** logX;
  const width = 10 ** logW;

  useAnimationLoop((dt) => {
    setLogX((value) => {
      let next = value + direction.current * dt * 0.7;
      if (next > LOG_X_MAX) {
        next = LOG_X_MAX;
        direction.current = -1;
      }
      if (next < LOG_X_MIN) {
        next = LOG_X_MIN;
        direction.current = 1;
      }
      return next;
    });
  }, playing);

  // --- The identity ---------------------------------------------------------------------

  const thetaX = jacobiTheta(x);
  const thetaInverse = jacobiTheta(1 / x);
  const ratio = thetaInverse / (Math.sqrt(x) * thetaX);
  const termsX = thetaTermCount(x, THRESHOLD);
  const termsInverse = thetaTermCount(1 / x, THRESHOLD);

  const termsRef = useCanvas(
    (ctx, w, h) => {
      const [left, right] = panes(w, h);
      drawTerms(ctx, w, h, left, x, INK.prime, INK.primeSoft, `terms of θ(x),  x = ${sig(x, 3)}`);
      drawTerms(ctx, w, h, right, 1 / x, INK.smooth, INK.smoothSoft, `terms of θ(1/x),  1/x = ${sig(1 / x, 3)}`);
    },
    [x],
  );

  // --- Poisson summation ----------------------------------------------------------------

  const fn = useMemo(() => poissonFunction(family, width, shift), [family, width, shift]);
  const space = useMemo(() => poissonSpaceSum(fn), [fn]);
  const transform = useMemo(() => poissonTransformSum(fn), [fn]);
  const partial = useMemo(() => poissonTransformPartial(fn, PARTIAL), [fn]);

  const poissonRef = useCanvas(
    (ctx, w, h) => {
      const [left, right] = panes(w, h);

      // The function, sampled at the integers.
      const reachX = clamp(Math.ceil(2.4 * width) + 1, 4, 13);
      const plotF = panePlot(w, h, left, [-reachX, reachX + 1], [-0.05, 1.12]);
      drawAxes(ctx, plotF, cleanTicks(niceTicks(-reachX, reachX + 1, 5)), [0, 0.5, 1], {
        xLabel: 'x',
        fmtY: (v) => fixed(v, 1),
      });
      const curveF: [number, number][] = [];
      for (let i = 0; i <= 500; i++) {
        const u = -reachX + ((2 * reachX + 1) * i) / 500;
        curveF.push([u, fn.f(u)]);
      }
      drawCurve(ctx, plotF, curveF, INK.muted, 1.5);
      for (let n = -reachX; n <= reachX + 1; n++) {
        const value = fn.f(n);
        ctx.strokeStyle = INK.primeSoft;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(plotF.x(n), plotF.y(0));
        ctx.lineTo(plotF.x(n), plotF.y(value));
        ctx.stroke();
        disc(ctx, plotF.x(n), plotF.y(value), 3.5, INK.prime);
      }
      label(ctx, 'f(x), sampled at the integers', left.x + 12, left.y + 14, INK.prime);

      // Its Fourier transform, sampled at the integers.
      const reachK = clamp(Math.ceil(2.4 / width) + 1, 4, 13);
      const top = fn.amplitude(0);
      const lowest = shift === 0 ? -0.05 * top : -1.05 * top;
      const plotT = panePlot(w, h, right, [-reachK - 0.5, reachK + 0.5], [lowest, 1.12 * top]);
      drawAxes(ctx, plotT, cleanTicks(niceTicks(-reachK, reachK, 5)), cleanTicks(niceTicks(lowest, 1.1 * top, 3)), {
        xLabel: 'frequency ξ',
        fmtY: (v) => sig(v, 2),
      });
      const envelope: [number, number][] = [];
      const real: [number, number][] = [];
      for (let i = 0; i <= 600; i++) {
        const u = -reachK - 0.5 + ((2 * reachK + 1) * i) / 600;
        envelope.push([u, fn.amplitude(u)]);
        real.push([u, poissonTransformTerm(fn, u)]);
      }
      if (shift !== 0) drawCurve(ctx, plotT, envelope, INK.open, 1, [4, 4]);
      drawCurve(ctx, plotT, real, INK.muted, 1.5);
      for (let k = -reachK; k <= reachK; k++) {
        const value = poissonTransformTerm(fn, k);
        ctx.strokeStyle = INK.smoothSoft;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(plotT.x(k), plotT.y(0));
        ctx.lineTo(plotT.x(k), plotT.y(value));
        ctx.stroke();
        disc(ctx, plotT.x(k), plotT.y(value), 3.5, INK.smooth);
      }
      label(ctx, 'its transform, sampled at the integers', right.x + 12, right.y + 14, INK.smooth);
    },
    [fn],
  );

  const matchTheta = () => {
    setFamily('gaussian');
    setShift(0);
    setLogW(clamp(-logX / 2, LOG_W_MIN, LOG_W_MAX));
  };

  return (
    <DemoFrame>
      <PanelHeading step="1" title="Two sums, one value">
        Each bar is one term e<sup>−πn²x</sup> of θ(x); the shaded band covers the terms larger than 10<sup>−16</sup>.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={termsRef}
          className="h-[460px] w-full sm:h-[270px]"
          role="img"
          aria-label={`Bar charts of the terms of theta of x at x = ${sig(x, 3)}, where ${termsX} terms matter, and at one over x = ${sig(1 / x, 3)}, where ${termsInverse} matter`}
        />
      </div>

      <DemoControls>
        <LabeledSlider
          label="x (logarithmic scale)"
          value={logX}
          displayValue={`x = ${sig(x, 3)},  1/x = ${sig(1 / x, 3)}`}
          min={LOG_X_MIN}
          max={LOG_X_MAX}
          step={0.005}
          onValueChange={(v) => {
            setPlaying(false);
            setLogX(v);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Sweep x'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setLogX(Math.log10(0.05));
            }}
          >
            Reset
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setLogX(0);
            }}
          >
            x = 1, the fixed point
          </ActionButton>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat tone="amber" value={manyDigits(thetaX)} label={`θ(x), from ${grouped(termsX)} term${termsX === 1 ? '' : 's'}`} />
          <DemoStat
            tone="cyan"
            value={manyDigits(thetaInverse)}
            label={`θ(1/x), from ${grouped(termsInverse)} term${termsInverse === 1 ? '' : 's'}`}
          />
          <DemoStat value={ratio.toFixed(15)} label="θ(1/x) ÷ (√x · θ(x))" />
        </div>

        <DemoCallout>
          θ(1/x) = √x · θ(x). At x = {sig(x, 3)} the amber sum needs {grouped(termsX)} term{termsX === 1 ? '' : 's'}{' '}
          and the blue one {grouped(termsInverse)}, and after the factor √x = {sig(Math.sqrt(x), 4)} they agree to
          within {sig(Math.max(Math.abs(ratio - 1), 1.1e-16), 1)}, which is the rounding error of the arithmetic. As heat:
          release a unit of heat at one point of a ring of circumference 1 and wait a time τ = x/4π ={' '}
          {sig(x / (4 * Math.PI), 2)}. The temperature back at that point is θ(x) ={' '}
          {sig(thetaX, 6)}. Added up as decaying modes of the ring that takes {grouped(termsX)} term
          {termsX === 1 ? '' : 's'}; added up as copies of a spreading Gaussian that have gone n times round, it is
          θ(1/x)/√x and takes {grouped(termsInverse)}. Modes are quick for long times, images for short ones.
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="2" title="Why: Poisson summation">
        Add up a function at the integers, then add up its Fourier transform at the integers. The totals are equal.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={poissonRef}
          className="h-[460px] w-full sm:h-[270px]"
          role="img"
          aria-label={`A ${family} function of width ${sig(width, 3)} centred at ${fixed(shift, 2)}, sampled at the integers, beside its Fourier transform sampled at the integers. The two sums are ${sig(space.sum, 8)} and ${sig(transform.sum, 8)}`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={FAMILIES} value={family} onValueChange={setFamily} aria-label="The function f" />
          <ActionButton onClick={matchTheta} title="A Gaussian of width 1/√x, centred at 0: the sum is θ(x)">
            Use the Gaussian of panel 1
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Width w of the function (logarithmic scale)"
            value={logW}
            displayValue={`w = ${sig(width, 3)}`}
            min={LOG_W_MIN}
            max={LOG_W_MAX}
            step={0.005}
            onValueChange={setLogW}
          />
          <LabeledSlider
            label="Shift c of its centre"
            value={shift}
            displayValue={`c = ${fixed(shift, 2)}`}
            min={0}
            max={1}
            step={0.01}
            onValueChange={setShift}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat tone="amber" value={manyDigits(space.sum, 13)} label={`∑ f(n), ${grouped(space.terms)} terms added`} />
          <DemoStat
            tone="cyan"
            value={manyDigits(transform.sum, 13)}
            label={
              family === 'triangle'
                ? '∑ of the transform at the integers, in closed form'
                : family === 'exponential'
                  ? `∑ of the transform, ${grouped(transform.terms)} terms and a closed-form tail`
                  : `∑ of the transform, ${grouped(transform.terms)} terms added`
            }
          />
          <DemoStat value={sig(Math.abs(space.sum - transform.sum), 1)} label="difference between the two sums" />
        </div>

        <DemoCallout>
          {family === 'gaussian' && (
            <>
              The transform of a Gaussian of width w is a Gaussian of width 1/w and height w
              {Math.abs(width - 1) < 0.02 ? ', and at w = 1 it is the same function: e^(−πx²) is its own transform' : ''}.
              Wide on one side means narrow on the other, so one of the two sums is always short.
              {shift === 0 ? (
                <>
                  {' '}
                  With the centre at 0 the two sums are θ(1/w²) and w · θ(w²): Jacobi’s identity at x ={' '}
                  {sig(1 / (width * width), 3)} is this picture.
                </>
              ) : (
                <>
                  {' '}
                  Shifting the function turns its transform into a wave under the dashed envelope, and the totals still
                  agree: on the ring this is the temperature a distance c from the source.
                </>
              )}
            </>
          )}
          {family === 'exponential' && (
            <>
              Poisson summation is not about Gaussians. The transform of e<sup>−|x − c|/w</sup> is 2w/(1 + 4π²w²ξ²) times a
              phase, and the totals agree here too. What is lost is speed on both sides at once: the corner at the peak
              makes the transform fall off only like 1/ξ². Its first {2 * PARTIAL + 1} terms give {sig(partial, 8)},
              still {sig(Math.abs(transform.sum - partial), 1)} from the total.
            </>
          )}
          {family === 'triangle' && (
            <>
              The triangle is zero outside a width 2w, so the left sum has only a few terms, and its transform w ·
              (sin(πwξ)/(πwξ))² has the slow 1/ξ² tail that corners produce: the first {2 * PARTIAL + 1} terms give{' '}
              {sig(partial, 8)}, {sig(Math.abs(transform.sum - partial), 1)} from the total.{' '}
              {Number.isInteger(Number(width.toFixed(2))) && shift === 0
                ? 'At a whole-number width the transform vanishes at every integer except 0, so one term is the whole sum.'
                : 'No other function gives a transform of its own shape: that is special to the Gaussian.'}
            </>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.prime}>the function at the integers, and the terms of θ(x)</Key>
          <Key colour={INK.smooth}>its Fourier transform at the integers, and the terms of θ(1/x)</Key>
          <Key colour={INK.open} dashed>
            the size of the transform, when a shift makes it oscillate
          </Key>
        </Legend>
        <DemoNote>
          The transform is f̂(ξ) = ∫ f(x) e<sup>−2πixξ</sup> dx; a shift c multiplies it by a phase, and since the terms at k and
          −k are conjugates only the real part, drawn here, survives in the sum. The slider for x runs from 0.002 to
          20. A term “matters” if it is larger than 10<sup>−16</sup>, the rounding error of the arithmetic. Sums are
          added in double precision from the smallest terms up; the slowly converging transform sums are completed with
          the exact sum of their 1/k² and 1/k⁴ parts. Agreement to fifteen digits is a check of the arithmetic; the
          identity itself is a theorem.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
