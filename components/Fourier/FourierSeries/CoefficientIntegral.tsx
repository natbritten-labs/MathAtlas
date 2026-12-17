'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { useLoop } from '@/components/Fourier/shared/kit';
import { runningCoefficient, samplePoints } from '@/lib/fourier/series';
import { DrawSurface, PI_TICKS, SOURCE_OPTIONS, VIEW, VIEW_TICKS, formatPi, useWave } from './WavePad';

/**
 * A Fourier coefficient is an integral: multiply the wave by cos nx or sin nx and add up the
 * signed area. The product is drawn shaded, the running integral sweeps across, and the final
 * value is compared with the closed form for the preset waves.
 */

const M = 512;
const W = 600;
type Kind = 'cos' | 'sin';

export function CoefficientIntegral() {
  const wave = useWave('square', M);
  const [kind, setKind] = useState<Kind>('sin');
  const [n, setN] = useState(1);
  const [sweep, setSweep] = useState(1); // fraction of the interval swept, 0–1
  const [running, setRunning] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useLoop(ref, running, (dt) =>
    setSweep((s) => {
      const next = s + dt / 3;
      if (next >= 1) {
        setRunning(false);
        return 1;
      }
      return next;
    }),
  );

  const xs = useMemo(() => samplePoints(M), []);
  const basis = (x: number) => (kind === 'cos' ? Math.cos(n * x) : Math.sin(n * x));
  const product = useMemo(() => Float64Array.from(wave.samples, (v, j) => v * (kind === 'cos' ? Math.cos(n * xs[j]) : Math.sin(n * xs[j]))), [wave.samples, kind, n, xs]);
  const running_ = useMemo(() => runningCoefficient(wave.samples, n, kind), [wave.samples, n, kind]);
  const value = running_[M - 1];
  const upto = Math.max(0, Math.min(M - 1, Math.floor(sweep * (M - 1))));
  const partial = running_[upto];
  const exact = wave.wave ? (kind === 'cos' ? wave.wave.a(n) : n === 0 ? 0 : wave.wave.b(n)) : null;

  const top = makeFrame(W, 226, [-Math.PI, Math.PI], VIEW, { left: 36, top: 26 });
  const pMax = Math.max(1, ...Array.from(product, Math.abs));
  const mid = makeFrame(W, 166, [-Math.PI, Math.PI], [-pMax * 1.05, pMax * 1.05], { left: 36, top: 26 });
  const rMax = Math.max(0.5, ...Array.from(running_, Math.abs), Math.abs(exact ?? 0)) * 1.15;
  const bot = makeFrame(W, 146, [-Math.PI, Math.PI], [-rMax, rMax], { left: 36, top: 26 });

  // Shaded product up to the sweep point: positive in sky blue, negative in rose.
  const area = (sign: 1 | -1) => {
    const ys = Array.from(product.slice(0, upto + 1), (v) => (sign * v > 0 ? v : 0));
    const x = Array.from(xs.slice(0, upto + 1));
    if (x.length < 2) return '';
    return `${linePath(x, ys, mid)}L${mid.x(x[x.length - 1]).toFixed(1)},${mid.y(0).toFixed(1)}L${mid.x(x[0]).toFixed(1)},${mid.y(0).toFixed(1)}Z`;
  };

  const name = kind === 'cos' ? `a${sub(n)}` : `b${sub(n)}`;
  const cancels = Math.abs(value) < 1e-3;
  const parity = useMemo(() => {
    let odd = true;
    let even = true;
    const v = wave.samples;
    for (let j = 1; j < M; j++) {
      if (Math.abs(v[j] + v[M - j]) > 1e-9) odd = false;
      if (Math.abs(v[j] - v[M - j]) > 1e-9) even = false;
    }
    return odd ? 'odd' : even ? 'even' : 'neither';
  }, [wave.samples]);
  let message: string;
  if (kind === 'sin' && n === 0) message = 'sin 0x is zero everywhere, so b₀ is always 0; the constant term comes from a₀, with cos 0x = 1.';
  else if (wave.flat) message = 'The drawing is flat, so it has no wiggles to match: every coefficient but a₀ is zero. Draw on the top panel.';
  else if (sweep < 1) message = `Sweeping: the area so far is ${fmt(partial, 3)}. Sky-blue regions add, rose regions subtract.`;
  else if (cancels)
    message = `${name} = ${fmt(value, 4)}: the sky-blue and rose areas cancel. ${
      kind === 'cos' && parity === 'odd'
        ? 'The wave is odd, f(−x) = −f(x), and cos nx is even, so the product is odd and its two halves cancel: an odd wave has no cosines.'
        : kind === 'sin' && parity === 'even'
          ? 'The wave is even, f(−x) = f(x), and sin nx is odd, so the product is odd and its two halves cancel: an even wave has no sines.'
          : `The wave has no ${kind} ${n}x in it.`
    }`;
  else if (kind === 'cos' && n === 0)
    message = `a₀ = ${fmt(value, 4)}: with cos 0x = 1 the integral is just (1/π) times the area under the wave, twice its average value. The series starts from the constant a₀/2 = ${fmt(value / 2, 4)}${
      exact !== null ? `; the formula gives a₀ = ${fmt(exact, 4)}` : ''
    }.`;
  else
    message = `${name} = ${fmt(value, 4)}. The product leans ${value > 0 ? 'positive' : 'negative'}, so the wave contains ${fmt(Math.abs(value), 3)} of ${kind} ${n}x${
      exact !== null ? `; the formula gives ${fmt(exact, 4)}` : ''
    }. Try other n: only the frequencies the wave really has leave area behind.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-4">
        <DrawSurface frame={top} onPaint={wave.paint} label="The wave, which you can draw on, with the basis wave">
          <Axes frame={top} xTicks={PI_TICKS} formatX={formatPi} yTicks={VIEW_TICKS} />
          <path d={linePath(xs, Float64Array.from(xs, basis), top)} fill="none" stroke={INK.spectrum} strokeWidth={1.3} strokeOpacity={0.8} strokeDasharray="4 3" />
          <path d={linePath(xs, wave.samples, top)} fill="none" stroke={INK.signal} strokeWidth={2.2} />
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            <tspan fill={INK.signal}>f(x)</tspan>, drag to draw · <tspan fill={INK.spectrum}>{`${kind} ${n}x`}</tspan>
          </text>
        </DrawSurface>
        <svg viewBox={`0 0 ${W} ${mid.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The product of the wave and the basis wave, with its area shaded">
          <Axes frame={mid} xTicks={PI_TICKS} formatX={formatPi} yTicks={[]} />
          <path d={area(1)} fill={INK.spectrum} fillOpacity={0.45} />
          <path d={area(-1)} fill={INK.error} fillOpacity={0.45} />
          <path d={linePath(xs, product, mid)} fill="none" stroke={INK.text} strokeWidth={1.2} strokeOpacity={0.7} />
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            {`f(x) · ${kind} ${n}x`}
          </text>
        </svg>
        <svg viewBox={`0 0 ${W} ${bot.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The running integral, which ends at the coefficient">
          <Axes frame={bot} xTicks={PI_TICKS} formatX={formatPi} />
          {exact !== null && <line x1={bot.left} x2={bot.right} y1={bot.y(exact)} y2={bot.y(exact)} stroke={INK.exact} strokeDasharray="5 3" />}
          <path d={linePath(Array.from(xs.slice(0, upto + 1)), Array.from(running_.slice(0, upto + 1)), bot)} fill="none" stroke={INK.approx} strokeWidth={2.2} />
          <circle cx={bot.x(xs[upto])} cy={bot.y(partial)} r={4.5} fill={INK.approx} />
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            <tspan fill={INK.approx}>(1/π) × area so far</tspan>
            {exact !== null && <tspan fill={INK.exact}> · formula</tspan>}
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(value, 4)} label={`${name}, integrated`} />
          <DemoStat value={exact === null ? '—' : fmt(exact, 4)} label="closed form" />
          <DemoStat value={exact === null ? '—' : Math.abs(value - exact).toExponential(1)} label="difference" />
        </div>
        <DemoCallout tone={sweep >= 1 && !wave.flat && !cancels ? 'emerald' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Wave" options={SOURCE_OPTIONS(['square', 'sawtooth', 'triangle', 'pulse'])} value={wave.source} onValueChange={wave.choose} />
        <OptionGroup
          aria-label="Basis"
          options={[
            { value: 'cos', label: 'cos nx → aₙ' },
            { value: 'sin', label: 'sin nx → bₙ' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        <LabeledSlider label="harmonic n" value={n} min={0} max={20} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setSweep(0);
              setRunning(true);
            }}
          >
            Sweep the integral
          </ActionButton>
          <ActionButton onClick={wave.clear}>Clear the drawing</ActionButton>
        </div>
        <DemoNote>
          aₙ = (1/π)∫ f(x) cos nx dx and bₙ = (1/π)∫ f(x) sin nx dx over one period, computed with {M} equally spaced points (the rectangle rule, which for
          periodic functions is as accurate as the trapezoid rule). The difference from the formula is the error of that rule, mostly from the jumps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** A small number as Unicode subscript digits. */
function sub(n: number): string {
  return String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);
}
