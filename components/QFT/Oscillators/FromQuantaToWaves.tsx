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
} from '@/components/shared/DemoControls';
import {
  coherentAmplitude,
  coherentDensity,
  coherentFieldAmplitude,
  coherentMeanQ,
  groupVelocity,
  makeChain,
  makeQuantumPacket,
  oscillatorEigenfunctions,
  packetEnergyDensity,
  poissonWeights,
  vacuumFieldSigma,
} from '@/lib/qft/oscillators';
import { INK, MONO, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { num } from './shared';

/**
 * One mode in two kinds of state: a number state, whose amplitude distribution
 * never moves, and a coherent state, a Gaussian of the vacuum's width that
 * swings like a classical oscillator. Underneath, the same contrast for the
 * field on a ring: a coherent travelling wave against a one-quantum packet.
 */

const SPEED = 3; // time units per second
const N_MAX = 12;
const NBAR_MAX = 40;
const Q_NUMBER = 7;
const Q_COHERENT = 12;
const DENSITY_TOP = 0.62;
const RING = 64;
const RING_M2 = 0.25;
const SIGMA_K = 0.12;
const PACKET_START = 12;
const PANEL_H = 300;
const STRIP_H = 340;

function fillUnder(
  ctx: CanvasRenderingContext2D,
  plot: ReturnType<typeof makePlot>,
  pts: [number, number][],
  colour: string,
  base = 0
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(plot.x(pts[0][0]), plot.y(base));
  for (const [x, y] of pts) ctx.lineTo(plot.x(x), plot.y(y));
  ctx.lineTo(plot.x(pts[pts.length - 1][0]), plot.y(base));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function verticalMarker(
  ctx: CanvasRenderingContext2D,
  plot: ReturnType<typeof makePlot>,
  x: number,
  colour: string,
  dash: number[] = []
) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(plot.x(x), plot.top);
  ctx.lineTo(plot.x(x), plot.top + plot.height);
  ctx.stroke();
  ctx.restore();
}

export function FromQuantaToWaves() {
  const [level, setLevel] = useState(3);
  const [nbar, setNbar] = useState(9);
  const [j, setJ] = useState(5);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(true);

  useAnimationLoop((dt) => setT((v) => v + dt * SPEED), running);

  const chain = useMemo(() => makeChain(RING, RING_M2, 'ring'), []);
  const modeIndex = Math.floor((RING - 1) / 2) + j;
  const mode = chain.modes[modeIndex];
  const packet = useMemo(() => makeQuantumPacket(chain, mode.k, SIGMA_K, PACKET_START), [chain, mode.k]);
  const packetPeak = useMemo(() => Math.max(...Array.from(packetEnergyDensity(chain, packet, 0))), [chain, packet]);
  const vGroup = groupVelocity(mode.k, RING_M2);
  const vPhase = mode.omega / mode.k;
  const sigmaAll = useMemo(() => vacuumFieldSigma(chain), [chain]);

  const amplitude = coherentAmplitude(nbar, 1);
  const meanQ = coherentMeanQ(nbar, 1, t);
  const spreadN = Math.sqrt(nbar);

  // ---- a number state ------------------------------------------------------
  const numberRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-Q_NUMBER, Q_NUMBER], [0, DENSITY_TOP], {
        left: 40,
        right: 12,
        top: 34,
        bottom: 36,
      });
      drawAxes(ctx, plot, [-6, -3, 0, 3, 6], [0, 0.2, 0.4, 0.6], {
        xLabel: 'amplitude of the mode, q',
        fmtX: (v) => num(v, 0),
      });
      const pts: [number, number][] = [];
      for (let i = 0; i <= 280; i++) {
        const q = -Q_NUMBER + (2 * Q_NUMBER * i) / 280;
        pts.push([q, oscillatorEigenfunctions(level, q, 1)[level] ** 2]);
      }
      const turning = Math.sqrt(2 * level + 1);
      verticalMarker(ctx, plot, -turning, INK.grid, [3, 3]);
      verticalMarker(ctx, plot, turning, INK.grid, [3, 3]);
      fillUnder(ctx, plot, pts, INK.particleSoft);
      drawCurve(ctx, plot, pts, INK.particle, 2);
      verticalMarker(ctx, plot, 0, INK.exact);
      label(ctx, `Number state: exactly ${level} ${level === 1 ? 'quantum' : 'quanta'}`, 12, 14, INK.particle);
      label(ctx, `t = ${num(t, 1)}`, width - 12, 14, INK.dim, 'right', MONO);
      label(ctx, '⟨q⟩ = 0, always', plot.x(0) + 6, plot.top + 10, INK.exact, 'left');
    },
    [level, t]
  );

  // ---- a coherent state ----------------------------------------------------
  const nShow = Math.min(72, Math.max(12, Math.ceil(nbar + 4 * spreadN + 3)));
  const weights = useMemo(() => poissonWeights(nbar, nShow), [nbar, nShow]);

  const coherentRef = useCanvas(
    (ctx, width, height) => {
      const split = Math.round(height * 0.58);
      const top = makePlot(width, height, [-Q_COHERENT, Q_COHERENT], [0, DENSITY_TOP], {
        left: 40,
        right: 12,
        top: 34,
        bottom: height - split,
      });
      drawAxes(ctx, top, [-10, -5, 0, 5, 10], [0, 0.3, 0.6], { fmtX: (v) => num(v, 0) });
      const pts: [number, number][] = [];
      for (let i = 0; i <= 320; i++) {
        const q = -Q_COHERENT + (2 * Q_COHERENT * i) / 320;
        pts.push([q, coherentDensity(q, nbar, 1, t)]);
      }
      verticalMarker(ctx, top, -amplitude, INK.grid, [3, 3]);
      verticalMarker(ctx, top, amplitude, INK.grid, [3, 3]);
      fillUnder(ctx, top, pts, INK.gaugeSoft);
      drawCurve(ctx, top, pts, INK.gauge, 2);
      verticalMarker(ctx, top, meanQ, INK.exact);
      label(ctx, `Coherent state: ${num(nbar, 1)} quanta on average`, 12, 14, INK.gauge);
      label(ctx, `⟨q⟩ = ${num(meanQ, 2)}`, width - 12, 14, INK.exact, 'right', MONO);

      const peak = Math.max(...weights);
      const bottom = makePlot(width, height, [-0.7, nShow + 0.7], [0, peak * 1.2], {
        left: 40,
        right: 12,
        top: split + 22,
        bottom: 34,
      });
      const step = nShow > 40 ? 20 : nShow > 20 ? 10 : 4;
      const ticks: number[] = [];
      for (let v = 0; v <= nShow; v += step) ticks.push(v);
      drawAxes(ctx, bottom, ticks, [], { xLabel: 'number of quanta found, n' });
      const barW = Math.max(1.5, (bottom.width / (nShow + 1.4)) * 0.7);
      weights.forEach((w, n) => {
        const y = bottom.y(w);
        ctx.fillStyle = INK.particle;
        ctx.fillRect(bottom.x(n) - barW / 2, y, barW, bottom.y(0) - y);
      });
      // the spread √n̄ about the mean
      const yBar = bottom.top + 4;
      ctx.strokeStyle = INK.exact;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bottom.x(Math.max(-0.5, nbar - spreadN)), yBar);
      ctx.lineTo(bottom.x(nbar + spreadN), yBar);
      ctx.moveTo(bottom.x(nbar), yBar - 4);
      ctx.lineTo(bottom.x(nbar), yBar + 4);
      ctx.stroke();
      label(ctx, 'n̄ ± √n̄', bottom.x(nbar + spreadN) + 6, yBar, INK.exact, 'left');
    },
    [nbar, t, weights, nShow]
  );

  // ---- the field on a ring -------------------------------------------------
  const fieldAmp = coherentFieldAmplitude(nbar, mode.omega, RING);
  // this mode's own zero-point spread: the amplitude a quarter of a quantum would give
  const fieldFuzz = coherentFieldAmplitude(0.25, mode.omega, RING);
  const fieldTop = coherentFieldAmplitude(NBAR_MAX, chain.modes[Math.floor((RING - 1) / 2) + 2].omega, RING) * 1.2;

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const split = Math.round(height * 0.5);
      const xTicks = [0, 16, 32, 48, 64];
      const top = makePlot(width, height, [0, RING], [-fieldTop, fieldTop], {
        left: 40,
        right: 12,
        top: 30,
        bottom: height - split + 8,
      });
      drawAxes(ctx, top, xTicks, [0], { fmtX: () => '' });
      const upper: [number, number][] = [];
      const lower: [number, number][] = [];
      const centre: [number, number][] = [];
      for (let i = 0; i <= 256; i++) {
        const x = (RING * i) / 256;
        const v = fieldAmp * Math.cos(mode.k * x - mode.omega * t);
        centre.push([x, v]);
        upper.push([x, v + fieldFuzz]);
        lower.push([x, v - fieldFuzz]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(top.left, top.top, top.width, top.height);
      ctx.clip();
      ctx.fillStyle = INK.gaugeSoft;
      ctx.beginPath();
      upper.forEach(([x, y], i) => (i ? ctx.lineTo(top.x(x), top.y(y)) : ctx.moveTo(top.x(x), top.y(y))));
      for (let i = lower.length - 1; i >= 0; i--) ctx.lineTo(top.x(lower[i][0]), top.y(lower[i][1]));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawCurve(ctx, top, centre, INK.gauge, 2);
      label(ctx, 'Coherent wave: expected field ⟨φ⟩ ± its fuzz', 12, 14, INK.gauge);

      const bottom = makePlot(width, height, [0, RING], [0, packetPeak * 1.15], {
        left: 40,
        right: 12,
        top: split + 26,
        bottom: 36,
      });
      drawAxes(ctx, bottom, xTicks, [], { xLabel: 'position x on a ring of 64 sites' });
      const h = packetEnergyDensity(chain, packet, t);
      const pts: [number, number][] = [];
      for (let x = 0; x <= RING; x++) pts.push([x, h[x % RING]]);
      fillUnder(ctx, bottom, pts, INK.particleSoft);
      drawCurve(ctx, bottom, pts, INK.particle, 2);
      const where = (((PACKET_START + vGroup * t) % RING) + RING) % RING;
      verticalMarker(ctx, bottom, where, INK.exact, [4, 3]);
      label(ctx, 'x_0 + (dω/dk) t', bottom.x(where) + 6, bottom.top + 10, INK.exact, where > RING * 0.7 ? 'right' : 'left');
      label(ctx, 'One quantum: energy density (its ⟨φ⟩ is 0 everywhere)', 12, split + 12, INK.particle);
    },
    [t, nbar, j, chain, packet, packetPeak, fieldAmp, fieldFuzz, fieldTop, vGroup]
  );

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <div className="grid md:grid-cols-2">
          <canvas
            ref={numberRef}
            className="block w-full"
            style={{ height: PANEL_H }}
            role="img"
            aria-label="Probability distribution of the mode’s amplitude in a state with a definite number of quanta. It does not change with time."
          />
          <canvas
            ref={coherentRef}
            className="block w-full"
            style={{ height: PANEL_H }}
            role="img"
            aria-label="Probability distribution of the mode’s amplitude in a coherent state, swinging from side to side, above the distribution of the number of quanta."
          />
        </div>
        <canvas
          ref={stripRef}
          className="block w-full"
          style={{ height: STRIP_H }}
          role="img"
          aria-label="Top: the expected field of a coherent travelling wave on a ring, with a band showing its quantum spread. Bottom: the energy density of a single-quantum wave packet moving along the ring."
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              setT((v) => v + 0.25);
            }}
          >
            Step
          </ActionButton>
          <ActionButton onClick={() => setT(0)}>Reset</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Number state: quanta n"
            value={level}
            min={0}
            max={N_MAX}
            onValueChange={setLevel}
            tone="amber"
          />
          <LabeledSlider
            label="Coherent state: mean number n̄"
            value={nbar}
            displayValue={num(nbar, 1)}
            min={0}
            max={NBAR_MAX}
            step={0.5}
            onValueChange={setNbar}
          />
          <LabeledSlider
            label="Wavenumber of the travelling wave"
            value={j}
            displayValue={`k = ${num(mode.k, 2)}`}
            min={2}
            max={12}
            onValueChange={(v) => {
              setJ(v);
              setT(0);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={num(nbar, 1)} label="mean number of quanta n̄" />
          <DemoStat value={num(spreadN, 2)} label="spread in the number, Δn = √n̄" />
          <DemoStat
            value={nbar > 0 ? num(1 / (2 * spreadN), 3) : '—'}
            label="fuzz ÷ amplitude = 1/(2√n̄)"
          />
          <DemoStat value={num(vGroup, 3)} label="packet speed dω/dk (light = 1)" tone="amber" />
          <DemoStat value={num(vPhase, 3)} label="speed of the wave crests ω/k" />
        </div>
        <DemoCallout>
          {nbar === 0 ? (
            <>
              With n̄ = 0 the coherent state is the vacuum: a Gaussian sitting still, the same as the number state with n
              = 0. This is the one state the two families share.
            </>
          ) : nbar < 1 ? (
            <>
              With less than one quantum on average the swing is smaller than the fuzz around it. Nothing here deserves
              to be called a classical wave yet.
            </>
          ) : (
            <>
              The Gaussian swings out to ±{num(amplitude, 2)} exactly as a classical oscillator would, and its width
              never changes, so the fuzz is {num(100 / (2 * spreadN), 1)}% of the swing. The price is an uncertain
              count: {num(nbar, 1)} ± {num(spreadN, 1)} quanta.
            </>
          )}{' '}
          The number state on the left has an exact count and no swing at all.
        </DemoCallout>
        <DemoNote>
          Units: ħ = 1; the single mode in the upper panels has frequency ω = 1, and the ring has 64 sites with spacing 1
          and pinning strength m<sup>2</sup> = 0.25. Amber is a definite number of quanta, violet a coherent state, emerald an
          exact expectation value. Every curve is computed from the exact wavefunctions, not sampled, and the
          distributions are what repeated measurements on identically prepared modes would give: the number state’s
          curve is not a blur of something moving underneath. The violet band is the zero-point spread of the chosen
          mode alone, {num(fieldFuzz, 3)}, whatever n̄ is; all 64 modes together give the field at one site a spread of{' '}
          {num(sigmaAll, 3)}, also independent of n̄. The packet shares one quantum among modes within about{' '}
          {num(SIGMA_K, 2)} of k.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
