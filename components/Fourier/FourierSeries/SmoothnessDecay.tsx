'use client';

import React, { useMemo } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK, colourOf } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { WAVES, coefficients, decayExponent, geometricRatio, harmonicSize, sampleFunction, samplePoints, type WaveId } from '@/lib/fourier/series';
import { DrawSurface, PI_TICKS, SOURCE_OPTIONS, VIEW, formatPi, useWave } from './WavePad';

/**
 * How fast the coefficients shrink depends on how smooth the wave is. On log–log axes a power law
 * 1/nᵖ is a straight line of slope −p: a jump gives p = 1, a corner p = 2, a jump in curvature
 * p = 3, and a smooth wave bends down faster than any straight line.
 */

const M = 4096;
const MAX_N = 64;
const FIT: [number, number] = [3, 48];
const W = 600;
const IDS: WaveId[] = ['square', 'triangle', 'cubic', 'poisson'];
const LOG_FLOOR = -7;

const sizesFor = (samples: Float64Array) => {
  const c = coefficients(samples, MAX_N);
  return Array.from({ length: MAX_N + 1 }, (_, n) => harmonicSize(c, n));
};

export function SmoothnessDecay() {
  const wave = useWave('square', M);

  // Every preset's measured spectrum, for the faint background lines.
  const presets = useMemo(() => IDS.map((id) => ({ id, sizes: sizesFor(sampleFunction(WAVES[id].f, M)) })), []);
  const sizes = useMemo(() => sizesFor(wave.samples), [wave.samples]);
  const p = decayExponent(sizes, FIT[0], FIT[1], 1e-9);
  const rho = geometricRatio(sizes, 1, 30, 1e-12);

  const xs = useMemo(() => samplePoints(512), []);
  const thumb = makeFrame(W, 170, [-Math.PI, Math.PI], VIEW, { left: 36 });
  const thumbYs = useMemo(() => Float64Array.from({ length: 512 }, (_, j) => wave.samples[j * (M / 512)]), [wave.samples]);

  const plot = makeFrame(W, 316, [0, Math.log10(MAX_N)], [LOG_FLOOR, 0.5], { left: 40, top: 26, bottom: 34 });
  const logPoints = (s: number[]) => {
    const lx: number[] = [];
    const ly: number[] = [];
    for (let n = 1; n <= MAX_N; n++) {
      if (s[n] > 10 ** LOG_FLOOR) {
        lx.push(Math.log10(n));
        ly.push(Math.log10(s[n]));
      }
    }
    return { lx, ly };
  };
  const mine = logPoints(sizes);
  // The fitted power law through the middle of the fitting range.
  const fitLine = (() => {
    if (!Number.isFinite(p)) return '';
    let sx = 0;
    let sy = 0;
    let c = 0;
    for (let n = FIT[0]; n <= FIT[1]; n++)
      if (sizes[n] > 1e-9) {
        sx += Math.log10(n);
        sy += Math.log10(sizes[n]);
        c++;
      }
    if (!c) return '';
    const mx = sx / c;
    const my = sy / c;
    const at = (x: number) => my - p * (x - mx);
    return linePath([0, Math.log10(MAX_N)], [at(0), at(Math.log10(MAX_N))], plot);
  })();

  const isSmooth = wave.source === 'poisson' || (wave.source === 'drawn' && Number.isFinite(rho) && rho < 0.85 && p > 3.5);
  let message: string;
  if (wave.flat) message = 'A flat drawing has no harmonics at all: nothing to plot. Draw a wave in the top panel.';
  else if (wave.source === 'poisson')
    message = `No straight line fits: the dots bend down ever more steeply. Each coefficient is ${fmt(rho, 3)} times the last, geometric decay, which beats 1/nᵖ for every p. This wave is smooth: it has derivatives of every order.`;
  else if (wave.wave)
    message = `Measured slope ${fmt(-p, 2)}: the coefficients fall like 1/n${p > 0 ? supDigit(Math.round(p)) : ''}. The ${wave.wave.label.toLowerCase()} wave ${wave.wave.smoothness}${
      wave.wave.decay === 1 ? ', the slowest decay of the four' : wave.wave.decay === 2 ? ': the wave is continuous but its slope jumps, which gains one power of n' : ': the wave and its slope are both continuous, so the decay gains two powers of n'
    }.`;
  else if (!Number.isFinite(p)) message = 'Too few harmonics are present to fit a slope. Draw something with more wiggle.';
  else
    message = `Your drawing’s coefficients fall like 1/n to the power ${fmt(p, 2)}. ${
      isSmooth
        ? 'That is faster than any power law in this range, the sign of a smooth curve.'
        : p < 1.5
          ? 'That is the rate of a jump: somewhere your drawing changes almost instantly. (Drawn waves are joined by short ramps, so at high n the rate creeps up towards 2.)'
          : p < 2.5
            ? 'That is the rate of a corner: the drawing is continuous but its slope jumps.'
            : 'That is faster than a corner allows: your curve is smoother than it looks.'
    }`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <DrawSurface frame={thumb} onPaint={wave.paint} label="The wave, which you can draw on">
          <Axes frame={thumb} xTicks={PI_TICKS} formatX={formatPi} yTicks={[]} />
          <path d={linePath(xs, thumbYs, thumb)} fill="none" stroke={INK.signal} strokeWidth={2} />
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.signal}>
            {wave.wave ? `${wave.wave.label} (drag to draw your own)` : 'your drawing'}
          </text>
        </DrawSurface>
        <svg viewBox={`0 0 ${W} ${plot.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Coefficient size against harmonic number on logarithmic axes">
          <Axes
            frame={plot}
            xTicks={[0, Math.log10(2), Math.log10(5), 1, Math.log10(20), Math.log10(50)]}
            formatX={(v) => String(Math.round(10 ** v))}
            yTicks={[-6, -4, -2, 0]}
            formatY={(v) => (v === 0 ? '1' : `10${supDigit(v)}`)}
          />
          <text x={plot.right} y={plot.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            harmonic n
          </text>
          {presets.map(({ id, sizes: s }, i) => {
            if (id === wave.source) return null;
            const { lx, ly } = logPoints(s);
            return <path key={id} d={linePath(lx, ly, plot)} fill="none" stroke={colourOf(i + 1)} strokeOpacity={0.3} strokeWidth={1.2} />;
          })}
          {fitLine && !isSmooth && <path d={fitLine} stroke={INK.exact} strokeWidth={1.5} strokeDasharray="6 4" fill="none" />}
          {mine.lx.map((x, i) => (
            <circle key={i} cx={plot.x(x)} cy={plot.y(mine.ly[i])} r={3} fill={wave.source === 'drawn' ? INK.highlight : INK.spectrum} />
          ))}
          {presets.map(({ id, sizes: s }, i) => {
            const n = 40;
            if (id === wave.source || !(s[n - 1] > 10 ** LOG_FLOOR || s[n] > 10 ** LOG_FLOOR)) return null;
            const v = Math.max(s[n], s[n - 1]);
            // Below and to the left of the falling line, so the label never sits on it or runs off the right edge.
            return (
              <text key={id} x={plot.x(Math.log10(n))} y={plot.y(Math.log10(v)) + 14} fontSize={10} fill={colourOf(i + 1)} fillOpacity={0.8} textAnchor="end">
                {WAVES[id].label.toLowerCase()}
              </text>
            );
          })}
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            <tspan fill={wave.source === 'drawn' ? INK.highlight : INK.spectrum}>√(aₙ² + bₙ²)</tspan> · <tspan fill={INK.exact}>fitted power law</tspan>
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={Number.isFinite(p) ? fmt(p, 2) : '—'} label={`decay exponent p, fitted on n = ${FIT[0]}–${FIT[1]}`} />
          <DemoStat value={wave.wave ? (Number.isFinite(wave.wave.decay) ? String(wave.wave.decay) : '∞') : '—'} label="exponent from the formula" />
          <DemoStat value={sizes[MAX_N - 1] > 0 ? sizes[MAX_N - 1].toExponential(1) : '0'} label={`size of harmonic ${MAX_N - 1}`} />
        </div>
        <DemoCallout tone={wave.wave && Number.isFinite(p) && Math.abs(p - wave.wave.decay) < 0.1 ? 'emerald' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Wave" options={SOURCE_OPTIONS(IDS)} value={wave.source} onValueChange={wave.choose} />
        <ActionButton onClick={wave.clear}>Clear the drawing</ActionButton>
        <DemoNote>
          Coefficients are integrated from {M} samples and plotted on logarithmic axes, where 1/nᵖ is a straight line of slope −p. The exponent is a
          least-squares fit over the harmonics that are not zero by symmetry. The faint lines are the other waves, for comparison.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function supDigit(n: number): string {
  return String(n).replace(/[-\d]/g, (d) => (d === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]));
}
