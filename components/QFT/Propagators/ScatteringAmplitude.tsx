'use client';

import React, { useMemo, useState } from 'react';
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
  bornAmplitude,
  channelPropagators,
  contactAmplitude,
  differentialCrossSection,
  mandelstam,
  rutherfordCrossSection,
  scatteringLength,
  totalCrossSection,
  treeAmplitude,
  type Channels,
  type ExchangeTheory,
} from '@/lib/qft/propagators';
import { cabs } from '@/lib/qft/complex';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { fixed, sig, verticalMarker } from '../Vacuum/plot';
import { MARGIN, arrow, complexText, logTicks, powerOfTen } from './shared';

/**
 * Two scalars of mass m = 1 scatter by exchanging a scalar of mass M. The
 * three tree diagrams are evaluated live; their sum gives the angular
 * distribution and the total cross-section, and three limits are checked
 * against independent formulas: Rutherford's, the Born approximation for a
 * Yukawa potential, and a contact interaction.
 */

const SQRT_S_MIN = 2.02;
const SQRT_S_MAX = 10;
const BORN_MIN_MASS = 0.1;
const CHANNEL_KEYS = ['s', 't', 'u'] as const;
type ChannelKey = (typeof CHANNEL_KEYS)[number];
const CHANNEL_COLOUR: Record<ChannelKey, string> = { s: SERIES[0], t: SERIES[1], u: SERIES[2] };

type Compare = 'none' | 'rutherford' | 'born' | 'contact';

interface Setup {
  sqrtS: number;
  theta: number;
  M: number;
  width: number;
  channels: Channels;
  compare: Compare;
}

const ONLY_T: Channels = { s: false, t: true, u: false };
const ALL: Channels = { s: true, t: true, u: true };

const PRESETS: { name: string; setup: Setup }[] = [
  { name: 'Resonance', setup: { sqrtS: 3.6, theta: Math.PI / 3, M: 4, width: 0.4, channels: ALL, compare: 'none' } },
  { name: 'Massless exchange', setup: { sqrtS: 2.4, theta: Math.PI / 3, M: 0, width: 0.4, channels: ONLY_T, compare: 'rutherford' } },
  { name: 'Slow particles', setup: { sqrtS: 2.02, theta: Math.PI / 3, M: 0.3, width: 0.4, channels: ONLY_T, compare: 'born' } },
  { name: 'Heavy exchange', setup: { sqrtS: 3, theta: Math.PI / 3, M: 20, width: 0.4, channels: ALL, compare: 'contact' } },
];

const log10 = (v: number) => (v > 0 ? Math.log10(v) : NaN);

function logRange(values: number[], maxSpan = 7): [number, number] {
  const finite = values.filter(Number.isFinite);
  if (!finite.length) return [-1, 1];
  const hi = Math.max(...finite);
  const lo = Math.max(Math.min(...finite), hi - maxSpan);
  const pad = Math.max(0.25, 0.08 * (hi - lo));
  return hi - lo < 0.6 ? [hi - 0.8, hi + 0.4] : [lo - pad, hi + pad];
}

function ChannelDiagram({ kind }: { kind: ChannelKey }) {
  const leg = { stroke: INK.particle, strokeWidth: 2.5, strokeLinecap: 'round' as const, fill: 'none' };
  const inner = { stroke: INK.text, strokeWidth: 2, strokeDasharray: '5 4' };
  const text = { fill: INK.dim, fontSize: 10, textAnchor: 'middle' as const };
  const vertices: [number, number][] = kind === 's' ? [[44, 40], [76, 40]] : [[60, 22], [60, 58]];
  return (
    <svg viewBox="0 0 120 80" className="h-auto w-full" aria-hidden="true">
      {kind === 's' ? (
        <>
          <path d="M12 14 L44 40 L12 66" {...leg} />
          <path d="M108 14 L76 40 L108 66" {...leg} />
          <line x1={44} y1={40} x2={76} y2={40} {...inner} />
        </>
      ) : (
        <>
          <path d={kind === 't' ? 'M12 14 L60 22 L108 14' : 'M12 14 L60 22 L108 66'} {...leg} />
          <path d={kind === 't' ? 'M12 66 L60 58 L108 66' : 'M12 66 L60 58 L108 14'} {...leg} />
          <line x1={60} y1={22} x2={60} y2={58} {...inner} />
        </>
      )}
      {vertices.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill={INK.vertex} />
      ))}
      <text x={5} y={17} {...text}>1</text>
      <text x={5} y={69} {...text}>2</text>
      <text x={115} y={17} {...text}>3</text>
      <text x={115} y={69} {...text}>4</text>
    </svg>
  );
}

export function ScatteringAmplitude() {
  const [setup, setSetup] = useState<Setup>(PRESETS[0].setup);
  const { sqrtS, theta, M, width, channels, compare } = setup;
  const change = (patch: Partial<Setup>) => setSetup((old) => ({ ...old, ...patch }));

  const theory: ExchangeTheory = useMemo(() => ({ m: 1, M, g: 1, width }), [M, width]);
  const k = mandelstam(sqrtS, theta, theory.m);
  const p = Math.sqrt(k.s / 4 - 1);
  const propagators = channelPropagators(k, theory);
  const amplitude = treeAmplitude(k, theory, channels);
  const here = differentialCrossSection(sqrtS, theta, theory, channels);
  const total = useMemo(() => totalCrossSection(sqrtS, theory, channels), [sqrtS, theory, channels]);
  const anyChannel = channels.s || channels.t || channels.u;
  const bornAvailable = M >= BORN_MIN_MASS;

  /* ---------------- curves ---------------- */
  const angular = useMemo(() => {
    const rows: { theta: number; all: number; s: number; t: number; u: number }[] = [];
    for (let i = 0; i <= 240; i++) {
      const th = 0.02 + ((Math.PI - 0.04) * i) / 240;
      rows.push({
        theta: th,
        all: differentialCrossSection(sqrtS, th, theory, channels),
        s: differentialCrossSection(sqrtS, th, theory, { s: true, t: false, u: false }),
        t: differentialCrossSection(sqrtS, th, theory, { s: false, t: true, u: false }),
        u: differentialCrossSection(sqrtS, th, theory, { s: false, t: false, u: true }),
      });
    }
    return rows;
  }, [sqrtS, theory, channels]);

  const overlay = useMemo(() => {
    if (compare === 'rutherford') {
      return angular.map((row) => [Math.cos(row.theta), rutherfordCrossSection(sqrtS, row.theta, theory)] as [number, number]);
    }
    if (compare === 'contact' && M > 0) {
      const flat = contactAmplitude(theory, channels) ** 2 / (64 * Math.PI * Math.PI * sqrtS * sqrtS);
      return angular.map((row) => [Math.cos(row.theta), flat] as [number, number]);
    }
    if (compare === 'born' && bornAvailable) {
      const pts: [number, number][] = [];
      for (let i = 0; i <= 36; i++) {
        const th = 0.06 + ((Math.PI - 0.12) * i) / 36;
        pts.push([Math.cos(th), bornAmplitude(sqrtS, th, theory) ** 2]);
      }
      return pts;
    }
    return null;
  }, [compare, angular, sqrtS, theory, channels, M, bornAvailable]);

  const energyScan = useMemo(() => {
    const xs: number[] = [];
    for (let i = 0; i <= 200; i++) xs.push(SQRT_S_MIN + ((SQRT_S_MAX - SQRT_S_MIN) * i) / 200);
    if (channels.s) for (let j = -40; j <= 40; j++) xs.push(M + (j * width) / 8);
    return xs
      .filter((x) => x >= SQRT_S_MIN && x <= SQRT_S_MAX)
      .sort((a, b) => a - b)
      .map((x) => [x, totalCrossSection(x, theory, channels, 120)] as [number, number]);
  }, [theory, channels, M, width]);

  /* ---------------- kinematics picture ---------------- */
  const kinematicsRef = useCanvas(
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2 + 4;
      const R = Math.min(w * 0.42, h * 0.4);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.moveTo(cx - R - 14, cy);
      ctx.lineTo(cx + R + 14, cy);
      ctx.stroke();
      const dx = R * Math.cos(theta);
      const dy = -R * Math.sin(theta);
      arrow(ctx, cx - R, cy, cx - 8, cy, INK.particle);
      arrow(ctx, cx + R, cy, cx + 8, cy, INK.particle);
      arrow(ctx, cx, cy, cx + dx, cy + dy, INK.accent, 3);
      arrow(ctx, cx, cy, cx - dx, cy - dy, INK.particle);
      // The angle.
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 26, -theta, 0);
      ctx.stroke();
      disc(ctx, cx, cy, 4, INK.vertex);
      disc(ctx, cx + dx, cy + dy, 8, INK.accentSoft);
      label(ctx, 'p_1', cx - R * 0.6, cy - 13, INK.particle, 'center');
      label(ctx, 'p_2', cx + R * 0.6, cy + 14, INK.particle, 'center');
      label(ctx, 'p_3', cx + dx * 1.13, cy + dy * 1.13 - 4, INK.accent, 'center');
      label(ctx, 'p_4', cx - dx * 1.13, cy - dy * 1.13 + 4, INK.particle, 'center');
      label(ctx, `θ = ${fixed((theta * 180) / Math.PI, 0)}°`, cx + 34, cy - 12 - 10 * Math.sin(theta), INK.accent);
      label(ctx, 'centre-of-mass frame: drag p_3', 10, 14, INK.text);
      label(ctx, `each particle: energy ${fixed(sqrtS / 2, 2)}, momentum ${fixed(p, 2)}`, 10, h - 12, INK.dim);
    },
    [theta, sqrtS, p],
  );

  const dragAngle = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0 && e.pointerType === 'mouse') return;
    const [px, py] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const angle = Math.abs(Math.atan2(-(py - (box.height / 2 + 4)), px - box.width / 2));
    change({ theta: Math.max(0.03, Math.min(Math.PI - 0.03, angle)) });
  };

  /* ---------------- polar plot ---------------- */
  const polarRef = useCanvas(
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2 + 6;
      const R = Math.min(w * 0.45, h * 0.4);
      const logs = angular.map((row) => log10(row.all));
      const [lo, hi] = logRange(logs, 4);
      const radius = (value: number) => (R * Math.max(0, Math.min(1, (log10(value) - lo) / (hi - lo)))) || 0;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (const decade of logTicks(lo, hi, 4)) {
        const r = (R * (decade - lo)) / (hi - lo);
        if (r <= 0) continue;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, powerOfTen(decade), cx + 3, cy - r + 8, INK.dim);
      }
      ctx.beginPath();
      ctx.moveTo(cx - R - 10, cy);
      ctx.lineTo(cx + R + 10, cy);
      ctx.stroke();
      if (anyChannel) {
        ctx.beginPath();
        angular.forEach((row, i) => {
          const r = radius(row.all);
          const x = cx + r * Math.cos(row.theta);
          const y = cy - r * Math.sin(row.theta);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        for (let i = angular.length - 1; i >= 0; i--) {
          const r = radius(angular[i].all);
          ctx.lineTo(cx + r * Math.cos(angular[i].theta), cy + r * Math.sin(angular[i].theta));
        }
        ctx.closePath();
        ctx.fillStyle = INK.exactSoft;
        ctx.fill();
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 2;
        ctx.stroke();
        const r = radius(here);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + R * Math.cos(theta), cy - R * Math.sin(theta));
        ctx.stroke();
        disc(ctx, cx + r * Math.cos(theta), cy - r * Math.sin(theta), 4.5, INK.accent);
      }
      arrow(ctx, cx - R - 10, cy, cx - R * 0.55, cy, INK.particle, 2, 7);
      label(ctx, 'where the particles go: dσ/dΩ by direction', 10, 14, INK.exact);
      label(ctx, 'radius on a log scale; beam along the axis', 10, h - 12, INK.dim);
    },
    [angular, here, theta, anyChannel],
  );

  /* ---------------- dσ/dΩ against cos θ ---------------- */
  const angularRef = useCanvas(
    (ctx, w, h) => {
      const logs = angular.map((row) => log10(row.all));
      const extra = overlay ? overlay.map(([, v]) => log10(v)) : [];
      const [lo, hi] = logRange([...logs, ...extra]);
      const plot = makePlot(w, h, [-1, 1], [lo, hi], MARGIN);
      drawAxes(ctx, plot, [-1, -0.5, 0, 0.5, 1], logTicks(lo, hi), {
        xLabel: 'cos θ (backward ← → forward)',
        yLabel: 'dσ/dΩ, log scale',
        fmtX: (v) => String(v).replace('-', '−'),
        fmtY: powerOfTen,
      });
      for (const key of CHANNEL_KEYS) {
        if (!channels[key]) continue;
        drawCurve(ctx, plot, angular.map((row) => [Math.cos(row.theta), log10(row[key])] as [number, number]), CHANNEL_COLOUR[key], 1.25, [3, 3]);
      }
      if (anyChannel) drawCurve(ctx, plot, angular.map((row) => [Math.cos(row.theta), log10(row.all)] as [number, number]), INK.exact, 2.25);
      if (overlay && compare === 'born') {
        for (const [c, v] of overlay) {
          const y = log10(v);
          if (y >= lo && y <= hi) disc(ctx, plot.x(c), plot.y(y), 3, INK.sampled);
        }
      } else if (overlay) {
        drawCurve(ctx, plot, overlay.map(([c, v]) => [c, log10(v)] as [number, number]), INK.sampled, 2, [7, 5]);
      }
      verticalMarker(ctx, plot, Math.cos(theta), INK.accent);
      label(ctx, 'diagrams switched on', plot.left + 2, plot.top - 13, INK.exact);
      const names: Record<Compare, string> = {
        none: 'dotted: each channel',
        rutherford: 'dashed: Rutherford',
        born: bornAvailable ? 'dots: Born approximation' : 'Born needs M ≥ 0.1',
        contact: M > 0 ? 'dashed: contact' : 'contact needs M > 0',
      };
      label(ctx, names[compare], plot.left + plot.width - 4, plot.top - 13, compare === 'none' ? INK.dim : INK.sampled, 'right');
    },
    [angular, overlay, compare, channels, theta, anyChannel, bornAvailable, M],
  );

  /* ---------------- σ against √s ---------------- */
  const finiteTotal = Number.isFinite(total);
  const energyRef = useCanvas(
    (ctx, w, h) => {
      const logs = energyScan.map(([, v]) => log10(v));
      const [lo, hi] = logRange(logs);
      const plot = makePlot(w, h, [2, SQRT_S_MAX], [lo, hi], MARGIN);
      drawAxes(ctx, plot, [2, 4, 6, 8, 10], logTicks(lo, hi), {
        xLabel: 'centre-of-mass energy √s',
        yLabel: 'total cross-section σ, log scale',
        fmtY: powerOfTen,
      });
      if (channels.s && M > 2) {
        verticalMarker(ctx, plot, M, INK.vertex);
        label(ctx, '√s = M', plot.x(M) + 5, plot.top + 12, INK.vertex);
      }
      verticalMarker(ctx, plot, sqrtS, INK.accent);
      if (!anyChannel) {
        label(ctx, 'every diagram is switched off', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
      } else if (!finiteTotal) {
        label(ctx, 'infinite: a massless field reaches', plot.left + plot.width / 2, plot.top + plot.height / 2 - 9, INK.dim, 'center');
        label(ctx, 'particles however far apart they pass', plot.left + plot.width / 2, plot.top + plot.height / 2 + 9, INK.dim, 'center');
      } else {
        drawCurve(ctx, plot, energyScan.map(([x, v]) => [x, log10(v)] as [number, number]), INK.exact, 2.25);
        const y = log10(total);
        if (y >= lo && y <= hi) disc(ctx, plot.x(sqrtS), plot.y(y), 4.5, INK.accent);
      }
      label(ctx, 'total cross-section against energy', plot.left + 2, plot.top - 13, INK.exact);
    },
    [energyScan, sqrtS, total, finiteTotal, channels, M, anyChannel],
  );

  /* ---------------- live comparison ---------------- */
  const comparison = (() => {
    if (compare === 'rutherford') {
      const ratio = here / rutherfordCrossSection(sqrtS, theta, theory);
      return M === 0 && channels.t && !channels.s && !channels.u
        ? `With M = 0 and only the t channel, the computed dσ/dΩ divided by Rutherford’s g^4/(1024 π^2 s p^4 sin^4(θ/2)) is ${fixed(ratio, 6)} at every angle: one massless particle exchanged once gives the formula Rutherford found for alpha particles on gold. Now give the exchanged particle a mass and watch the forward peak flatten: a force of finite range cannot deflect particles that pass far away.`
        : `Here the computed dσ/dΩ is ${sig(ratio, 3)} times Rutherford’s formula. They agree exactly only for M = 0 with the t channel alone.`;
    }
    if (compare === 'born') {
      if (!bornAvailable) return 'The Born integral is done numerically out to 40/M, so it needs M of at least 0.1.';
      const born = bornAmplitude(sqrtS, theta, theory);
      const relativistic = scatteringLength(treeAmplitude(k, theory, ONLY_T), sqrtS).re;
      return `Quantum mechanics, no fields: scatter two particles of mass m off the Yukawa potential V(r) = −(g/2m)^2 e^(−Mr)/(4πr) of the first demo, in the first Born approximation. The Fourier integral, done numerically, gives f = ${sig(born, 4)}; the t-channel diagram gives 𝓜/(8π√s) = ${sig(relativistic, 4)}, a ratio of ${fixed(relativistic / born, 4)}. At speed v = ${fixed(p / Math.sqrt(1 + p * p), 2)} they differ by about p^2/(2m^2) = ${sig((p * p) / 2, 2)}; raise √s and they part company.`;
    }
    if (compare === 'contact') {
      if (!(M > 0) || !anyChannel) return 'A contact interaction needs a heavy exchanged particle: raise M.';
      const flat = contactAmplitude(theory, channels);
      return `When M is far above every energy in the problem each propagator is just −1/M^2, and the amplitude is the constant ${sig(flat, 3)}: no angle, no energy, as if the particles touched at a point. The full amplitude here is ${complexText(amplitude)}, which is ${sig(cabs(amplitude) / flat, 4)} times that. Lower M towards √s and the structure of the exchange reappears.`;
    }
    const onResonance = channels.s && Math.abs(sqrtS - M) < width;
    return onResonance
      ? `√s is within one width of M: the two particles have just the energy to make the exchanged particle for real, and the s-channel term dominates. It has no angle in it, so the pattern is nearly round.`
      : `The t-channel term is largest when p_3 leaves along p_1 (forward), the u-channel term when it leaves backward. Slide √s through M = ${fixed(M, 1)} to pass over the resonance.`;
  })();

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={kinematicsRef}
          className="h-[260px] w-full cursor-grab touch-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragAngle(e);
          }}
          onPointerMove={dragAngle}
          role="img"
          aria-label={`The four momenta in the centre-of-mass frame. Scattering angle ${fixed((theta * 180) / Math.PI, 0)} degrees, momentum ${fixed(p, 2)} each.`}
        />
        <canvas
          ref={polarRef}
          className="h-[260px] w-full"
          role="img"
          aria-label="Polar plot of the differential cross-section by direction, on a logarithmic radial scale"
        />
        <div className="grid grid-cols-3 gap-2 p-3 lg:col-span-2">
          {CHANNEL_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={channels[key]}
              onClick={() => change({ channels: { ...channels, [key]: !channels[key] } })}
              className="rounded-lg border p-2 text-left transition-opacity"
              style={{
                borderColor: channels[key] ? CHANNEL_COLOUR[key] : INK.grid,
                background: INK.panel,
                opacity: channels[key] ? 1 : 0.4,
              }}
            >
              <div className="mx-auto max-w-[170px]">
                <ChannelDiagram kind={key} />
              </div>
              <div className="mt-1 text-[11px] leading-tight" style={{ color: INK.dim }}>
                {key} channel {channels[key] ? '' : '(off)'}
              </div>
              <div className="font-mono text-[11px] leading-tight sm:text-xs" style={{ color: CHANNEL_COLOUR[key] }}>
                1/({key} − M<sup>2</sup>)
                <br />= {complexText(propagators[key], 3)}
              </div>
            </button>
          ))}
        </div>
        <canvas
          ref={angularRef}
          className="h-[270px] w-full"
          role="img"
          aria-label={`Differential cross-section against the cosine of the scattering angle. At the chosen angle it is ${sig(here, 3)}.`}
        />
        <canvas
          ref={energyRef}
          className="h-[270px] w-full"
          role="img"
          aria-label={
            finiteTotal
              ? `Total cross-section against centre-of-mass energy; at the chosen energy it is ${sig(total, 3)}.`
              : 'Total cross-section against centre-of-mass energy: infinite for massless exchange.'
          }
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <ActionButton key={preset.name} onClick={() => setSetup(preset.setup)}>
              {preset.name}
            </ActionButton>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Centre-of-mass energy √s"
            value={sqrtS}
            displayValue={`√s = ${sqrtS.toFixed(2)}`}
            min={SQRT_S_MIN}
            max={SQRT_S_MAX}
            step={0.02}
            onValueChange={(value) => change({ sqrtS: value })}
          />
          <LabeledSlider
            label="Scattering angle θ"
            value={Math.round((theta * 180) / Math.PI)}
            displayValue={`θ = ${fixed((theta * 180) / Math.PI, 0)}°`}
            min={2}
            max={178}
            step={1}
            onValueChange={(value) => change({ theta: (value * Math.PI) / 180 })}
          />
          <LabeledSlider
            label="Mass M of the exchanged particle"
            value={M}
            displayValue={`M = ${M.toFixed(1)}`}
            min={0}
            max={20}
            step={0.1}
            onValueChange={(value) => change({ M: value })}
          />
          <LabeledSlider
            label="Width Γ of the exchanged particle"
            value={width}
            displayValue={`Γ = ${width.toFixed(2)}`}
            min={0.05}
            max={1.5}
            step={0.05}
            onValueChange={(value) => change({ width: value })}
          />
        </div>

        <OptionGroup
          aria-label="Compare with"
          value={compare}
          onValueChange={(value) => change({ compare: value })}
          options={[
            { value: 'none', label: 'Each channel alone' },
            { value: 'rutherford', label: 'Compare: Rutherford' },
            { value: 'born', label: 'Born approximation' },
            { value: 'contact', label: 'Contact interaction' },
          ]}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(k.s, 3)} label="s = (p_1 + p_2)^2, the energy squared" tone="cyan" />
          <DemoStat value={fixed(k.t, 3)} label="t = (p_1 − p_3)^2, minus the momentum transfer squared" tone="amber" />
          <DemoStat value={fixed(k.u, 3)} label="u = (p_1 − p_4)^2" tone="rose" />
          <DemoStat value={fixed(k.s + k.t + k.u, 6)} label="s + t + u, which must equal 4m^2 = 4" tone="emerald" />
          <DemoStat value={complexText(amplitude, 3)} label="amplitude 𝓜, the sum of the diagrams switched on" />
          <DemoStat value={sig(here, 3)} label="dσ/dΩ = |𝓜|^2/(64π^2 s) at this angle" />
          <DemoStat value={finiteTotal ? sig(total, 3) : 'infinite'} label="total cross-section σ" />
          <DemoStat value={fixed(p, 3)} label="momentum p of each particle" />
        </div>

        <DemoCallout tone="violet">{comparison}</DemoCallout>

        <DemoNote>
          Natural units ħ = c = 1, with the scattered particles’ mass m = 1 as the unit of energy and the coupling g = 1
          (every cross-section scales as g<sup>4</sup>). Time runs left to right in the diagrams; amber lines are the
          particles, the dashed line is the exchanged one, rose dots are vertices. Tap a diagram to switch it off or
          on. Emerald is the tree-level result; lime is an independent formula it is being checked against. The width Γ
          enters only in the s channel, the one place the exchanged particle can be real; in the full theory it is not
          a free knob but follows from g through loop diagrams, and without it the peak at √s = M would be infinite.
          The total cross-section carries a factor ½ because the two outgoing particles are identical. This is lowest
          order only: two vertices, no loops.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
