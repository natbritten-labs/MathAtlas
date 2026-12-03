'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  createdQuanta,
  gaussianDensity,
  profileFinalFrequency,
  pumpDepth,
  suddenQuanta,
  tanhStepQuanta,
  traceMode,
  type Profile,
  type ProfileKind,
} from '@/lib/qft/bogoliubov';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, sig, verticalMarker } from '../Vacuum/plot';
import { ExpandingUniverse } from './ExpandingUniverse';
import { Legend, PanelHeading, powerOfTen } from './shared';

/**
 * One mode of a field is one oscillator. It starts in its ground state, its
 * frequency is changed, and the mode equation is integrated to read off the
 * Bogoliubov coefficients. The wavefunction is drawn from the same mode
 * function, and |β|² is scanned against the duration of the change.
 */

const KINDS: Array<{ value: ProfileKind; label: string }> = [
  { value: 'step', label: 'Smooth step' },
  { value: 'bounce', label: 'Bounce' },
  { value: 'pump', label: 'Periodic pumping' },
];

const LOG_TAU_MIN = -1.5;
const LOG_TAU_MAX = 1.8;
const SCAN_POINTS = 45;
const SCAN_LOG_TAU = Array.from(
  { length: SCAN_POINTS },
  (_, i) => LOG_TAU_MIN + ((LOG_TAU_MAX - LOG_TAU_MIN) * i) / (SCAN_POINTS - 1),
);
/** Smallest |β|² drawn: below this the integration's own error takes over. */
const FLOOR = -12;
const PLAY_SECONDS = 9;

export function StretchingAMode() {
  const [kind, setKind] = useState<ProfileKind>('step');
  const [omega1, setOmega1] = useState(1);
  const [omega2, setOmega2] = useState(2);
  const [logTau, setLogTau] = useState(0);
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);

  const tau = 10 ** logTau;
  const profile: Profile = useMemo(() => ({ kind, omega1, omega2, tau }), [kind, omega1, omega2, tau]);
  const omegaEnd = profileFinalFrequency(profile);

  const result = useMemo(() => createdQuanta(profile), [profile]);

  // The history that is drawn: at least 16 samples per breathing period.
  const trace = useMemo(() => {
    const before = (2 * 2 * Math.PI) / omega1;
    const after = (4 * 2 * Math.PI) / omegaEnd;
    const duration = (kind === 'pump' ? tau : 5 * tau) + before + after;
    const samples = Math.min(8000, Math.max(400, Math.ceil((duration * Math.max(omega1, omega2) * 16) / Math.PI)));
    return traceMode(profile, samples, before, after);
  }, [profile, kind, tau, omega1, omega2, omegaEnd]);

  const last = trace.t.length - 1;
  const index = Math.min(last, Math.max(0, Math.round(progress * last)));

  useAnimationLoop((dt) => {
    setProgress((p) => {
      const next = p + dt / PLAY_SECONDS;
      if (next >= 1) {
        setPlaying(false);
        return 1;
      }
      return next;
    });
  }, playing);

  // The scan of |β|² against τ, a few values per frame.
  const scanKey = `${kind}|${omega1}|${omega2}`;
  const scan = useRef<{ key: string; values: number[] }>({ key: '', values: [] });
  const [scanCount, setScanCount] = useState(0);
  const [scanning, setScanning] = useState(false);
  useEffect(() => {
    scan.current = { key: scanKey, values: [] };
    setScanCount(0);
    setScanning(true);
  }, [scanKey]);
  useChunkedLoop(
    (budgetMs) => {
      const started = performance.now();
      const state = scan.current;
      const [k, w1, w2] = state.key.split('|');
      while (state.values.length < SCAN_POINTS && performance.now() - started < budgetMs) {
        const t = 10 ** SCAN_LOG_TAU[state.values.length];
        state.values.push(createdQuanta({ kind: k as ProfileKind, omega1: Number(w1), omega2: Number(w2), tau: t }).beta2);
      }
      setScanCount(state.values.length);
      return state.values.length < SCAN_POINTS;
    },
    scanning,
    { budgetMs: 8, onDone: () => setScanning(false) },
  );

  const sudden = suddenQuanta(omega1, omega2);
  const widthMax = useMemo(() => Math.max(...trace.width), [trace]);
  const widthMin = useMemo(() => Math.min(...trace.width), [trace]);
  const quantaMax = useMemo(() => Math.max(1e-6, ...trace.quanta), [trace]);

  // --- the wavefunction and the history
  const waveRef = useCanvas(
    (ctx, width, height) => {
      const split = Math.round(height * 0.6);
      // Top: |ψ(x)|².
      const xMax = 3.6 * Math.sqrt(Math.min(widthMax, 6 / Math.min(omega1, omega2)));
      const peak = 1.15 / Math.sqrt(2 * Math.PI * widthMin);
      const top = makePlot(width, split, [-xMax, xMax], [0, peak], { left: 14, right: 14, top: 14, bottom: 22 });
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(top.left, top.y(0));
      ctx.lineTo(top.left + top.width, top.y(0));
      ctx.stroke();
      const variance = trace.width[index];
      const omegaNow = trace.omega[index];
      const xs = Array.from({ length: 161 }, (_, i) => -xMax + (2 * xMax * i) / 160);
      ctx.beginPath();
      ctx.moveTo(top.x(-xMax), top.y(0));
      for (const x of xs) ctx.lineTo(top.x(x), top.y(gaussianDensity(x, variance)));
      ctx.lineTo(top.x(xMax), top.y(0));
      ctx.closePath();
      ctx.fillStyle = INK.particleSoft;
      ctx.fill();
      drawCurve(ctx, top, xs.map((x) => [x, gaussianDensity(x, variance)]), INK.particle, 2);
      drawCurve(ctx, top, xs.map((x) => [x, gaussianDensity(x, 1 / (2 * omegaNow))]), INK.exact, 1.5, [5, 4]);
      label(ctx, 'probability of finding the oscillator at x', top.left + 4, top.top + 6, INK.dim);
      label(ctx, 'x', top.left + top.width - 4, top.y(0) + 12, INK.dim, 'right');

      // Bottom: ω(t) and the number of quanta against time, with the cursor.
      const t0 = trace.t[0];
      const t1 = trace.t[last];
      const omegaTop = 1.15 * Math.max(...trace.omega);
      const bottom = makePlot(width, height - split, [t0, t1], [0, 1], { left: 14, right: 14, top: 8, bottom: 22 });
      const shifted = { ...bottom, top: bottom.top + split, y: (v: number) => bottom.y(v) + split };
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(shifted.left, shifted.top, shifted.width, shifted.height);
      const stride = Math.max(1, Math.floor(trace.t.length / 1200));
      const omegaPts: [number, number][] = [];
      const quantaPts: [number, number][] = [];
      for (let i = 0; i <= last; i += stride) {
        omegaPts.push([trace.t[i], trace.omega[i] / omegaTop]);
        if (i <= index) quantaPts.push([trace.t[i], (0.92 * Math.max(0, trace.quanta[i])) / quantaMax]);
      }
      drawCurve(ctx, shifted, omegaPts, INK.gauge, 1.5);
      drawCurve(ctx, shifted, quantaPts, INK.sampled, 2);
      verticalMarker(ctx, shifted, trace.t[index], INK.text, [3, 3]);
      disc(ctx, shifted.x(trace.t[index]), shifted.y((0.92 * Math.max(0, trace.quanta[index])) / quantaMax), 3.5, INK.sampled);
      label(ctx, 'frequency ω(t)', shifted.left + 4, shifted.top + 9, INK.gauge);
      label(ctx, 'quanta', shifted.left + shifted.width - 4, shifted.top + 9, INK.sampled, 'right');
      label(ctx, 'time →', shifted.left + shifted.width / 2, shifted.top + shifted.height + 11, INK.dim, 'center');
    },
    [trace, index, widthMax, widthMin, quantaMax, omega1, omega2],
  );

  // --- |β|² against τ
  const scanTop = useMemo(() => {
    let top = 0;
    for (let i = 0; i < scanCount; i++) top = Math.max(top, Math.log10(Math.max(scan.current.values[i], 1e-300)));
    return Math.max(0, Math.ceil(top + 0.2));
  }, [scanCount]);

  const scanRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [LOG_TAU_MIN, LOG_TAU_MAX], [FLOOR, scanTop], {
        left: 50,
        right: 14,
        top: 14,
        bottom: 38,
      });
      const yTicks: number[] = [];
      for (let e = FLOOR; e <= scanTop; e += 3) yTicks.push(e);
      drawAxes(ctx, plot, [-1, 0, 1], yTicks, {
        xLabel: 'duration of the change τ',
        fmtX: (v) => (v === -1 ? '0.1' : v === 0 ? '1' : '10'),
        fmtY: (v) => (v === 0 ? '1' : powerOfTen(v)),
      });
      const clamp = (v: number) => Math.max(FLOOR, Math.log10(Math.max(v, 1e-300)));
      if (kind === 'step') {
        const exact: [number, number][] = [];
        for (let i = 0; i <= 200; i++) {
          const lt = LOG_TAU_MIN + ((LOG_TAU_MAX - LOG_TAU_MIN) * i) / 200;
          exact.push([lt, clamp(tanhStepQuanta(omega1, omega2, 2 / 10 ** lt))]);
        }
        drawCurve(ctx, plot, exact, INK.exact, 2);
        if (sudden > 0) {
          drawCurve(ctx, plot, [[LOG_TAU_MIN, clamp(sudden)], [LOG_TAU_MAX, clamp(sudden)]], INK.exact, 1, [5, 4]);
          label(ctx, 'sudden limit', plot.left + plot.width - 4, plot.y(clamp(sudden)) - 9, INK.exact, 'right');
        }
      }
      const values = scan.current.values;
      for (let i = 0; i < Math.min(scanCount, values.length); i++) {
        disc(ctx, plot.x(SCAN_LOG_TAU[i]), plot.y(clamp(values[i])), 2.6, INK.sampled);
      }
      verticalMarker(ctx, plot, logTau, INK.accent);
      disc(ctx, plot.x(logTau), plot.y(clamp(result.beta2)), 4.5, INK.accent);
      label(ctx, 'quanta created |β|²', plot.left + 6, plot.top + 9, INK.dim);
    },
    [scanCount, scanTop, kind, omega1, omega2, logTau, result, sudden],
  );

  const stop = <T,>(set: (v: T) => void) => (v: T) => {
    setPlaying(false);
    setProgress(1);
    set(v);
  };

  const adiabaticity = Math.min(omega1, omega2) * tau;
  // |α|² − |β|² is a difference of two numbers that hard pumping makes enormous;
  // show only the digits that survive the subtraction in double precision.
  const invariantDigits = Math.min(9, 12 - Math.ceil(Math.log10(Math.max(1, result.alpha2))));
  const depth = pumpDepth(profile);

  return (
    <DemoFrame>
      <PanelHeading step="1" title="One oscillator, one change of frequency">
        The filled curve is the oscillator’s wavefunction, squared. Press Play: it starts as the ground state, the
        frequency changes, and the quanta counted afterwards are read from the mode equation.
      </PanelHeading>
      <div className="grid gap-px bg-border md:grid-cols-2">
        <canvas
          ref={waveRef}
          className="block h-[340px] w-full"
          role="img"
          aria-label="The oscillator’s probability density, and below it the frequency and the number of quanta against time"
        />
        <canvas
          ref={scanRef}
          className="block h-[340px] w-full"
          role="img"
          aria-label="Quanta created against the duration of the change, on logarithmic axes"
        />
      </div>
      <DemoControls>
        <OptionGroup options={KINDS} value={kind} onValueChange={stop(setKind)} aria-label="How the frequency changes" />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Starting frequency ω₁"
            value={omega1}
            min={0.5}
            max={3}
            step={0.05}
            displayValue={fixed(omega1, 2)}
            onValueChange={stop(setOmega1)}
          />
          <LabeledSlider
            label={kind === 'step' ? 'Final frequency ω₂' : kind === 'bounce' ? 'Frequency at the turn ω₂' : 'Pump strength, set by ω₂'}
            value={omega2}
            min={0.5}
            max={3}
            step={0.05}
            displayValue={kind === 'pump' ? `ε = ${fixed(depth, 2)}` : fixed(omega2, 2)}
            onValueChange={stop(setOmega2)}
          />
          <LabeledSlider
            label="Duration τ (logarithmic)"
            value={logTau}
            min={LOG_TAU_MIN}
            max={LOG_TAU_MAX}
            step={0.05}
            displayValue={sig(tau, 2)}
            onValueChange={stop(setLogTau)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (playing) setPlaying(false);
              else {
                if (progress >= 1) setProgress(0);
                setPlaying(true);
              }
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setProgress(0);
            }}
          >
            Reset
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            {scanning ? `Scanning durations: ${scanCount} of ${SCAN_POINTS}` : `${SCAN_POINTS} durations scanned`}
          </span>
        </div>
        <LabeledSlider
          label="Time"
          value={index}
          min={0}
          max={last}
          step={1}
          displayValue={`t = ${fixed(trace.t[index], 2)}`}
          onValueChange={(v) => {
            setPlaying(false);
            setProgress(v / last);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(Math.max(0, trace.quanta[index]), 3)} label="quanta of the current frequency, now" />
          <DemoStat
            value={result.beta2 < 1e-12 ? `< ${powerOfTen(FLOOR)}` : sig(result.beta2, 3)}
            label="quanta at the end, |β|²"
          />
          <DemoStat
            value={invariantDigits >= 3 ? (result.alpha2 - result.beta2).toFixed(invariantDigits) : '—'}
            label={
              invariantDigits >= 3
                ? '|α|² − |β|², always 1'
                : '|α|² − |β|² is still 1, but both are too large to subtract in double precision'
            }
            tone="emerald"
          />
          <DemoStat
            value={kind === 'step' ? sig(sudden, 3) : '—'}
            label="sudden-change limit (ω₁ − ω₂)²/(4ω₁ω₂)"
            tone="emerald"
          />
        </div>
        <DemoCallout tone={kind === 'pump' ? 'rose' : adiabaticity > 3 ? 'emerald' : 'amber'}>
          {kind === 'pump' ? (
            <>
              <strong>Shaken at twice its own frequency.</strong> The spring constant wobbles by a fraction ε ={' '}
              {fixed(Math.abs(depth), 2)} and comes back to where it started, yet the count of quanta grows roughly
              exponentially with how long the shaking lasts. Each quantum already present stimulates more: this is
              parametric resonance, the mechanism of an optical parametric amplifier.
            </>
          ) : adiabaticity > 3 ? (
            <>
              <strong>Slow change: the state follows.</strong> The frequency changes over many periods, the Gaussian
              narrows or widens in step with the dashed ground state, and the number of quanta created is
              exponentially small in τ. The oscillator ends in the new ground state.
            </>
          ) : (
            <>
              <strong>Fast change: the state is left behind.</strong> The wavefunction has no time to adjust, so
              afterwards it is the wrong width for the new frequency and it breathes in and out about the dashed
              ground state. A breathing Gaussian is a squeezed state, and measured in quanta of the new frequency it
              is not empty. Nothing was added to the oscillator except a change in its background.
            </>
          )}
        </DemoCallout>
        <Legend
          items={[
            { colour: INK.particle, label: 'the state, |ψ(x)|²' },
            { colour: INK.exact, label: 'ground state of the frequency at that moment', dashed: true },
            { colour: INK.gauge, label: 'frequency ω(t)' },
            { colour: INK.sampled, label: 'quanta from integrating the mode equation' },
            ...(kind === 'step' ? [{ colour: INK.exact, label: 'exact formula for this step' }] : []),
          ]}
        />
        <DemoNote>
          Units ħ = 1 and unit mass; frequencies and times are in the same arbitrary unit. Smooth step: ω² moves from
          ω₁² to ω₂² as tanh(2t/τ). Bounce: ω² goes to ω₂² and back as sech²(2t/τ). Pumping: ω² = ω₁²[1 + ε
          sin²(πt/τ) sin(2ω₁t)] with ε = (ω₂² − ω₁²)/(ω₂² + ω₁²). The mode equation χ″ + ω(t)²χ = 0 is integrated by
          a fourth-order Runge–Kutta method with at least 50 steps per radian; the result is deterministic, and values
          below {powerOfTen(FLOOR)} are drawn at the bottom of the chart because they are smaller than the
          integration error. The quanta counted mid-change use the frequency at that instant, which is a convention;
          only the count after the change is unambiguous.
        </DemoNote>
      </DemoControls>
      <ExpandingUniverse />
    </DemoFrame>
  );
}
