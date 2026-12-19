'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { seededRandom } from '@/lib/fourier/random';
import { ELEMENTARY_CHARGE, PLANCK, fitLine, maxKineticEnergy, photonEnergyEv, photonRate, thresholdWavelength } from '@/lib/waves/quanta';
import { SPEED_OF_LIGHT } from '@/lib/waves/data/speed-of-light';
import { WORK_FUNCTIONS } from '@/lib/waves/data/work-functions';
import { wavelengthColour } from '@/lib/waves/colour';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Light on a metal plate. Each photon brings hf; an electron needs the work function φ to get out, so
 * the fastest leave with hf − φ and, below the threshold frequency, none leave however bright the
 * light. The reader takes noisy readings and fits a line whose slope is Planck's constant.
 */

const freq = (nm: number) => SPEED_OF_LIGHT / (nm * 1e-9) / 1e15; // PHz
const NOISE = 0.04; // volts

interface Electron {
  x: number;
  y: number;
  v: number;
  angle: number;
}

export function PhotoelectricDemo() {
  const [metal, setMetal] = useState(2); // sodium
  const [nm, setNm] = useState(380);
  const [power, setPower] = useState(1); // mW
  const [running, setRunning] = useState(true);
  const [readings, setReadings] = useState<{ metal: number; points: [number, number][] }>({ metal: 2, points: [] });
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const rand = useRef(seededRandom(1905));
  const electrons = useRef<Electron[]>([]);
  const photons = useRef<number[][]>([]);
  const due = useRef(0);

  const phi = WORK_FUNCTIONS[metal].phi;
  const E = photonEnergyEv(nm);
  const K = maxKineticEnergy(nm, phi);
  const limit = thresholdWavelength(phi);

  useSimLoop(
    (dt) => {
      const r = rand.current;
      // One dot for a fixed, huge number of photons: more power or redder light means more photons.
      due.current += dt * 9 * power * (nm / 380);
      while (due.current >= 1) {
        due.current -= 1;
        photons.current.push([0, 0.2 + 0.6 * r()]);
      }
      const next: number[][] = [];
      for (const [s, y] of photons.current) {
        const s2 = s + dt * 1.3;
        if (s2 < 1) next.push([s2, y]);
        else if (K > 0 && r() < 0.6) {
          // Electrons start from different depths, so they leave with anything up to the maximum.
          const share = 1 - 0.6 * r();
          electrons.current.push({ x: 0, y, v: 0.22 + 0.55 * Math.sqrt(K * share), angle: (r() - 0.5) * 0.9 });
        }
      }
      photons.current = next.slice(-200);
      electrons.current = electrons.current.map((e) => ({ ...e, x: e.x + e.v * Math.cos(e.angle) * dt, y: e.y + e.v * Math.sin(e.angle) * dt })).filter((e) => e.x < 1.2 && e.y > -0.1 && e.y < 1.1).slice(-200);
      redraw();
    },
    running,
    box,
  );

  const points = readings.metal === metal ? readings.points : [];
  const take = (wavelengths: number[]) => {
    const add = wavelengths
      .filter((w) => maxKineticEnergy(w, phi) > 0.05)
      .map((w) => [freq(w), maxKineticEnergy(w, phi) + NOISE * (rand.current() + rand.current() + rand.current() - 1.5) * 2 * 0.58] as [number, number]);
    setReadings({ metal, points: [...points, ...add].slice(-40) });
  };
  const distinct = new Set(points.map((p) => p[0])).size;
  const fit = distinct >= 2 ? fitLine(points) : null;
  const hMeasured = fit ? (fit.slope * ELEMENTARY_CHARGE) / 1e15 : NaN;

  const light = nm < 400 ? 'rgb(167, 139, 250)' : wavelengthColour(nm);
  const ref = useCanvas(
    (ctx, width, height) => {
      const ph = 150;
      const plateX = width * 0.42;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(plateX - 8, 26, 8, ph - 34);
      label(ctx, WORK_FUNCTIONS[metal].metal, plateX - 4, 14, INK.matter, 'center');
      for (const [s, y] of photons.current) {
        const x = s * (plateX - 8);
        const py = 26 + y * (ph - 34);
        ctx.strokeStyle = light;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let j = 0; j <= 14; j++) {
          const xx = x - 18 + (18 * j) / 14;
          const yy = py + 4 * Math.sin((j / 14) * Math.PI * 4);
          if (j) ctx.lineTo(xx, yy);
          else ctx.moveTo(xx, yy);
        }
        ctx.stroke();
      }
      for (const e of electrons.current) disc(ctx, plateX + e.x * (width - plateX), 26 + e.y * (ph - 34), 3.5, INK.other);
      label(ctx, nm < 400 ? 'ultraviolet light' : 'light', 8, 14, light);
      label(ctx, K > 0 ? 'electrons' : 'no electrons', width - 8, 14, INK.other, 'right');
      const plot = makePlot(width, height, [0.4, 1.6], [-0.2, 5], { left: 40, right: 16, top: ph + 32, bottom: 40 });
      drawAxes(ctx, plot, [0.4, 0.8, 1.2, 1.6], [0, 2, 4], { xLabel: 'frequency of the light (10^{15} Hz)' });
      WORK_FUNCTIONS.forEach((w, i) => {
        const pts: [number, number][] = [];
        for (let f = 0.4; f <= 1.6; f += 0.01) {
          const k = (PLANCK * f * 1e15) / ELEMENTARY_CHARGE - w.phi;
          if (k >= 0) pts.push([f, k]);
        }
        drawCurve(ctx, plot, pts, i === metal ? INK.exact : INK.muted, i === metal ? 2 : 1, i === metal ? [6, 4] : [2, 4]);
      });
      if (fit) drawCurve(ctx, plot, [[0.4, fit.intercept + 0.4 * fit.slope], [1.6, fit.intercept + 1.6 * fit.slope]].filter((p) => Number.isFinite(p[1])) as [number, number][], INK.measured, 1.5);
      for (const [f, k] of points) disc(ctx, plot.x(f), plot.y(k), 3.5, INK.measured);
      line(ctx, plot.x(freq(nm)), plot.top, plot.x(freq(nm)), plot.top + plot.height, light, 1.5);
      label(ctx, 'stopping voltage (V)', plot.left, ph + 18, INK.measured);
    },
    [tick, metal, nm, points, fit?.slope],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[400px] w-full" role="img" aria-label={`Light of ${nm} nanometres on ${WORK_FUNCTIONS[metal].metal.toLowerCase()}: ${K > 0 ? `electrons leave with up to ${fmt(K, 2)} electronvolts` : 'no electrons leave'}`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={WORK_FUNCTIONS.map((w, i) => ({ value: i, label: w.metal }))}
          value={metal}
          onValueChange={(m) => {
            setMetal(m);
            electrons.current = [];
          }}
          aria-label="Metal"
        />
        <LabeledSlider label="Wavelength of the light" value={nm} displayValue={`${nm} nm`} min={200} max={700} step={5} onValueChange={setNm} />
        <LabeledSlider label="Power of the light" value={power} displayValue={`${fmt(power, 1)} mW`} min={0.1} max={3} step={0.1} onValueChange={setPower} />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)}>
          <ActionButton onClick={() => take([nm])} disabled={K <= 0.05}>
            Measure the stopping voltage
          </ActionButton>
          <ActionButton onClick={() => take([200, 205, 212, 220, 230, 240, 270, 300, 340, 400, 450, 500])}>Measure at many colours</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(E, 2)} eV`} label="energy of each photon" />
          <DemoStat value={K > 0 ? `${fmt(K, 2)} eV` : 'none leave'} label="fastest electrons, hf − φ" tone="teal" />
          <DemoStat value={<>{fmt(photonRate(power / 1000, nm) / 1e15, 1)} × 10<sup>15</sup></>} label="photons a second" />
          <DemoStat value={fit ? <>{fmt(hMeasured * 1e34, 2)} × 10<sup>−34</sup></> : '—'} label="Planck’s constant (J s), from your slope" tone="amber" />
        </div>
        <DemoCallout>
          {K <= 0 ? (
            <>
              No electrons, and more power does not help. Each photon carries {fmt(E, 2)} eV and {WORK_FUNCTIONS[metal].metal.toLowerCase()} holds its electrons with {fmt(phi, 2)} eV. Only light shorter than {fmt(limit, 0)} nm frees any.
            </>
          ) : fit ? (
            <>
              Your readings fall on a line. Its slope gives h = {fmt(hMeasured * 1e34, 2)} × 10<sup>−34</sup> J s (the accepted value is 6.63). Change the metal and the line shifts, but its slope stays the same.
            </>
          ) : (
            <>More power frees more electrons, none of them faster. A shorter wavelength makes them faster. Take readings at several colours to find Planck’s constant.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>your readings and their best line</Key>
          <Key colour={INK.exact} dashed>
            Einstein’s equation for this metal
          </Key>
          <Key colour={INK.muted} dashed>
            the other metals
          </Key>
        </Legend>
        <DemoNote>
          Work functions from the CRC Handbook (2008) as listed in Wikipedia, “Work function” (CC BY-SA 4.0), and for sodium in HyperPhysics; real surfaces vary. The readings are simulated: Einstein’s equation with random errors of about {NOISE} V. The photons and electrons drawn stand for very many, and in
          reality only a small share of photons free an electron.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
