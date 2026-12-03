'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { ISING_TC, createLattice, wolffStep } from '@/lib/thermo/ising';
import { radialAverage, scatteredAt, structureFactor, turbidity } from '@/lib/thermo/criticality';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { power } from '../Boltzmann/shared';
import { UNITS, plusMinus, temperatureMark } from '../Ising/shared';
import { PixelTile, decades, drawPower, word } from './shared';
import { ModelRun, useModelRuns } from './runs';

/** Light through a lattice gas: milky near the critical point. */

const L = 128;
const BINS = L / 2 + 1;
const SCAN = [1.7, 1.9, 2.05, 2.15, 2.22, 2.25, ISING_TC, 2.285, 2.3, 2.32, 2.36, 2.42, 2.5, 2.65, 2.9, 3.3, 3.8];
const T_LO = 1.7;
const T_HI = 3.8;
const TARGET = 600;
const MARGIN = { left: 50, right: 12, top: 14, bottom: 38 };
/** The turbidity that is drawn as fully milky. */
const MILK = 60;

interface Snapshot {
  s: Int8Array;
}

function gas(T: number, seed: number, snapshot?: Snapshot): ModelRun {
  const lat = createLattice(L, seed, T < ISING_TC ? 'up' : 'random');
  return new ModelRun({
    N: L * L,
    step: () => wolffStep(lat, T),
    read: () => {
      if (snapshot) snapshot.s = lat.s;
      return radialAverage(structureFactor(lat.s, L), L);
    },
    width: BINS,
  });
}

const makeScan = (seed: number) => SCAN.map((T, i) => gas(T, seed + 17 * i));

export function MilkyPanel() {
  const [T, setT] = useState(2.3);
  const [wavelength, setWavelength] = useState(32);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const snapshot = useRef<Snapshot>({ s: new Int8Array(L * L) });
  const tile = useRef<PixelTile | null>(null);
  tile.current ??= new PixelTile();
  const here = useModelRuns((seed) => [gas(T, seed, snapshot.current)], String(T), running && visible, TARGET, undefined, 7);
  const scan = useModelRuns(makeScan, 'scan', running && visible && (here.done || here.samples > 60), TARGET / 2, undefined, 5);
  const S = here.results[0]?.map((v) => v.value) ?? null;
  const cloud = S ? turbidity(S, L, wavelength) : NaN;
  const milk = Number.isFinite(cloud) ? clamp(Math.log10(1 + cloud) / Math.log10(1 + MILK), 0, 1) : 0;

  const vialRef = useCanvas(
    (ctx, w, h) => {
      const side = Math.min(h * 0.46, w * 0.42);
      const cx = w * 0.42;
      const cy = h / 2;
      const x0 = cx - side / 2;
      const y0 = cy - side / 2;
      // The beam, and what comes out of it in each direction.
      const through = 1 - 0.85 * milk;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.75)';
      ctx.fillRect(0, cy - 3, x0, 6);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.75 * through})`;
      ctx.fillRect(x0 + side, cy - 3, w - x0 - side, 6);
      if (S) {
        const reach = Math.max(w, h);
        for (let k = 1; k < 48; k++) {
          const angle = (Math.PI * k) / 48;
          const strength = clamp(Math.log10(1 + scatteredAt(S, L, wavelength, angle)) / Math.log10(1 + 2 * MILK), 0, 1);
          ctx.strokeStyle = `rgba(253, 224, 71, ${0.55 * strength * strength})`;
          ctx.lineWidth = 2;
          for (const sign of [1, -1]) {
            ctx.beginPath();
            ctx.moveTo(cx + 0.72 * side * Math.cos(angle), cy + sign * 0.72 * side * Math.sin(angle));
            ctx.lineTo(cx + reach * Math.cos(angle), cy + sign * reach * Math.sin(angle));
            ctx.stroke();
          }
        }
      }
      const { s } = snapshot.current;
      const atom = word(96, 165, 250);
      const gap = word(14, 18, 44);
      tile.current?.draw(ctx, L, L, (i) => (s[i] > 0 ? atom : gap), x0, y0, side, side);
      ctx.fillStyle = `rgba(241, 245, 249, ${0.55 * milk})`;
      ctx.fillRect(x0, y0, side, side);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 - 2, y0 - 2, side + 4, side + 4);
      label(ctx, 'light in', 8, cy - 14, INK.dim, 'left', SMALL);
      label(ctx, 'straight through', w - 8, cy - 14, INK.dim, 'right', SMALL);
      if (!S) label(ctx, 'settling', cx, cy, INK.text, 'center');
    },
    [here.tick, T, wavelength, milk, S !== null],
  );

  const patternRef = useCanvas(
    (ctx, w, h) => {
      const x = (k: number) => Math.log10((2 * Math.PI * k) / L);
      const plot = makePlot(w, h, [x(0.9), x(70)], [-0.8, 3], MARGIN);
      drawAxes(ctx, plot, [0.05, 0.1, 0.5, 1, 3].map(Math.log10), decades(-0.8, 3), { xLabel: 'wave number q, per spacing', yLabel: 'brightness S(q)', fmtX: (v) => sig(10 ** v, 1), fmtY: power });
      // Pinned to the measured point at k = 6.
      if (S) drawPower(ctx, plot, Math.log10(S[6]) + 1.75 * x(6), -1.75, x(0.9), x(70));
      const reach = (4 * Math.PI) / wavelength;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
      const px = clamp(plot.x(Math.log10(reach)), plot.left, plot.left + plot.width);
      ctx.fillRect(plot.left, plot.top, px - plot.left, plot.height);
      label(ctx, 'what this light can see', px - 6, plot.top + plot.height - 10, '#fde047', 'right', SMALL);
      here.results[0]?.forEach((v, k) => {
        if (k === 0 || (k > 12 && k % 4 !== 0) || !(v.value > 0)) return;
        errorDot(ctx, plot, x(k), Math.log10(v.value), v.error > 0 ? Math.min(0.5, v.error / v.value / Math.LN10) : NaN, INK.measured, 3);
      });
    },
    [here.tick, T, wavelength],
  );

  const scanned = scan.results.map((r) => (r ? turbidity(r.map((v) => v.value), L, wavelength) : NaN));
  const best = scanned.some(Number.isFinite) ? SCAN[scanned.reduce((b, v, i) => (v > (scanned[b] || 0) ? i : b), 0)] : NaN;
  const yRange: [number, number] = [-1.6, 2.4];
  const scanRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [T_LO, T_HI], yRange, MARGIN);
      drawAxes(ctx, plot, [2, 2.5, 3, 3.5], decades(...yRange), { xLabel: 'temperature (drag)', yLabel: 'scattered light', fmtX: (v) => fixed(v, 1), fmtY: power });
      temperatureMark(ctx, plot, ISING_TC, 'T_c');
      const pts = SCAN.map((t, i): [number, number] => [t, scanned[i] > 0 ? Math.log10(scanned[i]) : NaN]);
      drawCurve(ctx, plot, pts, 'rgba(253, 224, 71, 0.6)', 1.5);
      pts.forEach(([t, y]) => errorDot(ctx, plot, t, y, NaN, '#fde047', 3));
      line(ctx, plot.x(T), plot.top, plot.x(T), plot.top + plot.height, INK.accent, 2);
    },
    [scan.tick, T, wavelength],
  );
  const drag = useDrag((px) => {
    const el = scanRef.current;
    if (el) setT(clamp(Number(makePlot(el.clientWidth, el.clientHeight, [T_LO, T_HI], yRange, MARGIN).xInv(px).toFixed(2)), T_LO, T_HI));
  });

  const total = here.results[0];
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[4fr_3fr_3fr]" style={{ background: INK.background }}>
        <canvas ref={vialRef} className="h-[300px] w-full" role="img" aria-label="A beam of light entering a flask of lattice gas, and the light scattered from it." />
        <canvas ref={patternRef} className="h-[280px] w-full md:h-[300px]" role="img" aria-label="Brightness of the scattered light against wave number." />
        <canvas ref={scanRef} className="h-[260px] w-full cursor-ew-resize touch-pan-y md:h-[300px]" role="img" aria-label="Total scattered light against temperature. Drag to set the temperature." {...drag} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setT(1.9)} primary={T === 1.9}>
            Cold (1.90)
          </ActionButton>
          <ActionButton onClick={() => setT(ISING_TC)} primary={T === ISING_TC}>
            Critical
          </ActionButton>
          <ActionButton onClick={() => setT(3.2)} primary={T === 3.2}>
            Hot (3.20)
          </ActionButton>
          <ActionButton onClick={() => setRunning((v) => !v)}>{running ? 'Pause' : 'Go on measuring'}</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature, J/k (critical: 2.269)" value={T} displayValue={fixed(T, 3)} min={T_LO} max={T_HI} step={0.01} onValueChange={setT} tone="rose" />
          <LabeledSlider label="Wavelength of the light, in lattice spacings" value={wavelength} displayValue={`${wavelength}`} min={8} max={64} step={1} onValueChange={setWavelength} tone="amber" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(cloud) ? sig(cloud, 3) : '—'} label="scattered light, averaged over all directions (1 is what independent atoms would give)" tone="amber" />
          <DemoStat value={Number.isFinite(best) ? fixed(best, 2) : '—'} label="temperature of those scanned that scatters most" />
          <DemoStat
            value={total && total[12].error > 0 ? plusMinus(Math.log(total[12].value / total[4].value) / Math.log(3), Math.hypot(total[12].error / total[12].value, total[4].error / total[4].value) / Math.log(3)) : '—'}
            label="slope of S(q) over a factor of three (wave numbers 4 to 12 of the box)"
          />
          <DemoStat value="−7/4" label="exact slope at T_c for small q" tone="teal" />
        </div>
        <DemoCallout>
          {Math.abs(T - ISING_TC) < 0.06
            ? 'Patches of every size, so some match the wavelength whatever it is, and the flask turns white. In a real fluid the patches reach thousands of molecules, the size of a wave of light, and it happens to the eye: critical opalescence.'
            : T < ISING_TC
              ? 'One phase fills the flask, with a few small bubbles of the other. They are smaller than the wave, which hardly notices them. Below the critical temperature a clear liquid.'
              : 'Plenty of variation, but all of it on a scale much finer than the wave, which sees only the average. Above the critical temperature a clear gas.'}
        </DemoCallout>
        <Legend>
          <Key colour="#60a5fa">an atom</Key>
          <Key colour="#fde047">light, and how much of it is scattered</Key>
          <Key colour={INK.measured}>S(q), measured</Key>
          <Key colour={INK.exact} dashed>
            slope −7/4, drawn through the sixth point
          </Key>
        </Legend>
        <DemoNote>
          {UNITS} Spin up is an atom and spin down a gap: the lattice gas of the next demo, at the filling that passes through its critical point. S(q) is the size of the wave with wave number q in the pattern of atoms, squared and averaged over
          directions and {here.samples.toLocaleString('en-US')} samples of {L} × {L} sites; light of wavelength λ turned through an angle θ sees q = (4π/λ) sin(θ/2). Light scattered twice is ignored. In a box this small with waves this short the scattering peaks a little above
          T<sub>c</sub>; lengthen the wave and it moves towards it. The box’s few longest waves fall short of the line.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
