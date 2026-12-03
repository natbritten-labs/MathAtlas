'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { sig } from '@/components/QFT/Vacuum/plot';
import { ATOMS, boseG, releasedWidth, thermalColumn, trapFraction, trapFugacity, trapTc } from '@/lib/thermo/quantum-gases';
import { INK, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { kelvin, metric } from './shared';

/** The trap is switched off and the cloud flies apart: a broad warm hill, and a narrow peak that grows out of it. */

const ROWS = 34;
const COLUMNS = 90;
/** Along the axis the trap is √8 times as stiff as across it; this keeps the geometric mean. */
const AXIAL = 8 ** (1 / 3);
const RADIAL = 8 ** (-1 / 6);
const SETTLE = 6;
const LOG_LO = 0;
const LOG_HI = 3.5;

export function FlightPanel() {
  const [logT, setLogT] = useState(Math.log10(120));
  const [logN, setLogN] = useState(Math.log10(2e4));
  const [hertz, setHertz] = useState(140);
  const [flight, setFlight] = useState(50);
  const [cooling, setCooling] = useState(false);
  const [, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const spin = useRef(0);

  /** Temperature, nK. */
  const T = 10 ** logT;
  const setT = (nK: number) => setLogT(clamp(Math.log10(nK), LOG_LO, LOG_HI));
  const N = 10 ** logN;
  const omega = 2 * Math.PI * hertz;
  const Tc = trapTc(N, omega);
  const t = (T * 1e-9) / Tc;
  const share = trapFraction(t);
  const z = useMemo(() => trapFugacity(t), [t]);
  const time = flight * 1e-3;
  const width = (cond: boolean, across: boolean) => releasedWidth(ATOMS.rubidium, omega * (across ? RADIAL : AXIAL), T * 1e-9, time, cond);
  const [thermalX, thermalY, coreX, coreY] = [width(false, true), width(false, false), width(true, true), width(true, false)];
  // The frame follows the flight, not the temperature, so that cooling is seen as shrinking.
  const view = 2.6 * releasedWidth(ATOMS.rubidium, omega, Math.max(Tc, 60e-9), time, false);

  const profile = useMemo(() => {
    // The thermal bell, tabulated: the same function at every point of the picture.
    const table = Array.from({ length: 121 }, (_, i) => thermalColumn(z, (i / 120) * 18));
    return (s: number) => {
      const u = (s / 18) * 120;
      const i = Math.floor(u);
      return i >= 120 ? 0 : table[i] + (table[i + 1] - table[i]) * (u - i);
    };
  }, [z]);
  // Peak column densities, atoms per m².
  const thermalPeak = (N * (1 - share) * (boseG(2, z) / boseG(3, z))) / (2 * Math.PI * thermalX * thermalY);
  const corePeak = (N * share) / (2 * Math.PI * coreX * coreY);

  useAnimationLoop((dt) => {
    spin.current += dt;
    if (cooling) {
      const next = T - dt * 0.2 * Tc * 1e9;
      if (next <= Math.max(1, 0.15 * Tc * 1e9)) setCooling(false);
      setT(Math.max(1, next));
    } else redraw();
  }, cooling && visible);

  const hillRef = useCanvas(
    (ctx, w, h) => {
      // Ridge lines, back to front, of column density seen from the side of the cloud.
      const top = 24;
      const floor = h - 26;
      const deep = (floor - top) * 0.5;
      const tall = (floor - top) * 0.82;
      const most = Math.max(thermalPeak + corePeak, 1);
      for (let r = 0; r < ROWS; r++) {
        const v = r / (ROWS - 1);
        const y = (v - 0.5) * 2 * view;
        const base = floor - deep * (1 - v);
        const reach = (0.36 + 0.1 * v) * w;
        ctx.beginPath();
        ctx.moveTo(w / 2 - reach, base);
        let high = 0;
        for (let c = 0; c <= COLUMNS; c++) {
          const x = ((c / COLUMNS) * 2 - 1) * view;
          const thermal = thermalPeak * profile((x / thermalX) ** 2 + (y / thermalY) ** 2);
          const core = corePeak * Math.exp(-0.5 * ((x / coreX) ** 2 + (y / coreY) ** 2));
          const n = (thermal + core) / most;
          high = Math.max(high, n);
          ctx.lineTo(w / 2 + (x / view) * reach, base - n * tall * (0.75 + 0.25 * v));
        }
        ctx.lineTo(w / 2 + reach, base);
        ctx.fillStyle = '#0a0a1a';
        ctx.fill();
        const g = ctx.createLinearGradient(0, base - tall, 0, base);
        g.addColorStop(0, '#f8fafc');
        g.addColorStop(0.35, '#fb7185');
        g.addColorStop(0.7, '#fbbf24');
        g.addColorStop(0.93, '#22d3ee');
        g.addColorStop(1, 'rgba(56, 100, 220, 0.5)');
        ctx.strokeStyle = g;
        ctx.lineWidth = high > 0.05 ? 1.6 : 1;
        ctx.stroke();
      }
      label(ctx, 'computed, not a photograph', w / 2, 12, INK.dim, 'center', SMALL);
      label(ctx, `${metric(2 * view, 'm', 2)} across`, w / 2, h - 9, INK.dim, 'center', SMALL);
    },
    [T, logN, hertz, flight],
  );

  const cutRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-view, view], [0, 1.1], { left: 14, right: 14, top: 22, bottom: 10 });
      const most = thermalPeak + corePeak;
      const curve = (f: (x: number) => number, colour: string, fill: boolean) => {
        ctx.beginPath();
        for (let i = 0; i <= 240; i++) {
          const x = -view + (2 * view * i) / 240;
          const y = plot.y(f(x) / most);
          if (i === 0) ctx.moveTo(plot.x(x), y);
          else ctx.lineTo(plot.x(x), y);
        }
        if (fill) {
          ctx.lineTo(plot.x(view), plot.y(0));
          ctx.lineTo(plot.x(-view), plot.y(0));
          ctx.globalAlpha = 0.3;
          ctx.fillStyle = colour;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.stroke();
      };
      curve((x) => thermalPeak * profile((x / thermalX) ** 2) + corePeak * Math.exp(-0.5 * (x / coreX) ** 2), INK.accent, true);
      curve((x) => thermalPeak * profile((x / thermalX) ** 2), INK.cold, true);
      label(ctx, 'a cut through the middle', w / 2, 10, INK.dim, 'center', SMALL);
    },
    [T, logN, hertz, flight],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={hillRef} className="h-[320px] w-full" role="img" aria-label={`Density of the released cloud at ${T.toFixed(0)} nanokelvin: ${share > 0 ? 'a narrow peak on a broad hill' : 'a broad hill only'}.`} />
        <canvas ref={cutRef} className="h-[110px] w-full" role="img" aria-label="A cut through the cloud, with the thermal part shown separately." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary={!cooling}
            onClick={() => {
              if (!cooling && t < 1.1) setT(1.4 * Tc * 1e9);
              setCooling(!cooling);
            }}
          >
            {cooling ? 'Stop' : 'Cool through it'}
          </ActionButton>
          <ActionButton onClick={() => setT(1.3 * Tc * 1e9)}>Just above</ActionButton>
          <ActionButton onClick={() => setT(0.8 * Tc * 1e9)}>Just below</ActionButton>
          <ActionButton onClick={() => setT(0.35 * Tc * 1e9)}>Nearly all of it</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature" value={logT} displayValue={`${sig(T, 3)} nK, ${sig(t, 2)} T_c`} min={LOG_LO} max={LOG_HI} step={0.005} onValueChange={setLogT} tone="rose" />
          <LabeledSlider label="Time since the trap was switched off" value={flight} displayValue={`${flight} ms`} min={0} max={100} onValueChange={setFlight} />
          <LabeledSlider label="Atoms" value={logN} displayValue={sig(N, 2)} min={3} max={6} step={0.05} onValueChange={setLogN} />
          <LabeledSlider label="Stiffness of the trap (mean frequency)" value={hertz} displayValue={`${hertz} Hz`} min={20} max={400} step={5} onValueChange={setHertz} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={kelvin(Tc)} label="T_c for an ideal gas in this trap" tone="teal" />
          <DemoStat value={`${sig(100 * share, 3)}%`} label="of the atoms in the lowest state" tone="rose" />
          <DemoStat value={`${metric(thermalX, 'm', 2)} × ${metric(thermalY, 'm', 2)}`} label="half-widths of the thermal hill: round once it has flown" tone="cyan" />
          <DemoStat value={`${metric(coreX, 'm', 2)} × ${metric(coreY, 'm', 2)}`} label="half-widths of the peak, if there were one: lopsided" tone="rose" />
        </div>
        <DemoCallout>
          {share === 0
            ? 'Above the critical temperature the released cloud is a smooth, round hill: thermal motion flies equally fast every way, whatever the shape of the trap. Where an atom lands tells how fast it was going.'
            : flight < SETTLE
              ? 'At the moment of release the picture shows places, not yet speeds. Give it time to fly.'
              : 'A narrow peak stands on the hill: atoms with hardly any speed at all, only what it costs to be confined. That cost is greater along the stiff direction of the trap, so the peak flies out further that way (along the line of sight here), while the thermal hill is round. This lopsidedness was one of the signs reported in 1995.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.accent}>all the atoms</Key>
          <Key colour={INK.cold}>thermal part only</Key>
        </Legend>
        <DemoNote>
          Rubidium-87 in SI units, computed for an ideal gas in a harmonic trap, with the endless-atoms law for the share and the Bose shape for the thermal hill; the height of the drawing is rescaled to its highest point. The starting numbers are like those of the first condensate,
          which appeared at 170 nK with 2 × 10⁴ atoms; the mean frequency of 140 Hz is the one that makes the ideal formula give that. Real condensates fly out faster, because their atoms push one another.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
