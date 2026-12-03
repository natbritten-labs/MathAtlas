'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { R_GAS } from '@/lib/thermo/constants';
import { REAL_GASES } from '@/lib/thermo/first-law';
import { makeRng } from '@/lib/mechanics/numerics';
import { DIATOMICS, type NuclearSpins, diatomicCapacity, rotorShares } from '@/lib/thermo/partition';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { power } from './shared';

/** The heat capacity of two-atom molecules, level by level: 3/2, 5/2, 7/2. */

const OPTIONS = DIATOMICS.map((d) => ({ value: d.id, label: d.name }));
const SPINS: { value: NuclearSpins; label: string }[] = [
  { value: 'normal', label: 'Normal, 3 ortho : 1 para' },
  { value: 'equilibrium', label: 'Nuclei free to turn over' },
  { value: 'para', label: 'All para' },
  { value: 'blind', label: 'Ignore the nuclei' },
];
const LO = 1;
const HI = Math.log10(3000);
const SHOWN = 24;
const BARS = 9;
const MARGIN = { left: 46, right: 14, top: 16, bottom: 38 };
const GRID = Array.from({ length: 201 }, (_, i) => LO + ((HI - LO) * i) / 200);
/** The order of the gases among the tabulated ones; chlorine is not there. */
const TABULATED: { [id: string]: string } = { h2: 'H₂', n2: 'N₂' };
const FLIGHT = INK.cold;
const TUMBLE = INK.work;
const FLEX = INK.pressure;

interface Molecule {
  angle: number;
  J: number;
  v: number;
  phase: number;
  /** When its levels are next drawn afresh. */
  due: number;
}

export function HydrogenPanel() {
  const [id, setId] = useState('h2');
  const [spins, setSpins] = useState<NuclearSpins>('normal');
  const [logT, setLogT] = useState(2);
  const [warming, setWarming] = useState(false);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const gas = DIATOMICS.find((d) => d.id === id) ?? DIATOMICS[0];
  const mode: NuclearSpins = id === 'h2' ? spins : 'blind';
  const T = 10 ** logT;
  const c = diatomicCapacity(gas, T, mode);
  const bars = rotorShares(gas.rotation, T, mode, BARS);
  const flexing = Math.exp(-gas.vibration / T);
  const table = REAL_GASES.find((g) => g.formula === TABULATED[id]);

  const rng = useRef(makeRng(41));
  const molecules = useRef<Molecule[] | null>(null);
  molecules.current ??= Array.from({ length: SHOWN }, (_, i) => ({ angle: (i * 2.4) % 6.28, J: 0, v: 0, phase: 0, due: i / SHOWN }));
  const clock = useRef(0);
  useAnimationLoop((dt) => {
    clock.current += dt;
    const shares = rotorShares(gas.rotation, T, mode, 200);
    for (const m of molecules.current ?? []) {
      if (clock.current > m.due) {
        m.due = clock.current + 0.6 + rng.current.uniform();
        let r = rng.current.uniform();
        m.J = 0;
        while (m.J < shares.length - 1 && r > shares[m.J]) {
          r -= shares[m.J];
          m.J++;
        }
        m.v = flexing > 0 ? Math.floor(Math.log(1 - rng.current.uniform()) / Math.log(flexing)) : 0;
      }
      // Turning rate goes as √(J(J + 1)), slowed for the heavy molecules, which reach large J.
      m.angle += dt * 2.2 * Math.sqrt(m.J * (m.J + 1)) * Math.sqrt(gas.rotation / 85.3);
      m.phase += dt * 22;
    }
    if (warming) setLogT((x) => (x >= HI ? LO : Math.min(HI, x + dt * 0.25)));
    redraw();
  }, visible);

  const plotFor = (w: number, h: number) => makePlot(w, h, [LO, HI], [0, 4], MARGIN);
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      const parts = GRID.map((x) => diatomicCapacity(gas, 10 ** x, mode));
      const band = (lower: (p: (typeof parts)[0]) => number, upper: (p: (typeof parts)[0]) => number, colour: string) => {
        ctx.fillStyle = colour;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        GRID.forEach((x, i) => (i ? ctx.lineTo(plot.x(x), plot.y(upper(parts[i]))) : ctx.moveTo(plot.x(x), plot.y(upper(parts[i])))));
        for (let i = GRID.length - 1; i >= 0; i--) ctx.lineTo(plot.x(GRID[i]), plot.y(lower(parts[i])));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      band(() => 0, (p) => p.flight, FLIGHT);
      band((p) => p.flight, (p) => p.flight + p.rotation, TUMBLE);
      band((p) => p.flight + p.rotation, (p) => p.total, FLEX);
      drawAxes(ctx, plot, [1, 2, 3], [0, 1.5, 2.5, 3.5], { xLabel: 'temperature, K', yLabel: 'heat capacity, R per mole', fmtX: power, fmtY: (v) => fixed(v, 1) });
      line(ctx, plot.left, plot.y(3.5), plot.left + plot.width, plot.y(3.5), INK.other, 2, [8, 5]);
      label(ctx, 'equal shares, 7/2', plot.left + 8, plot.y(3.5) - 9, INK.other, 'left', SMALL);
      drawCurve(ctx, plot, GRID.map((x, i): [number, number] => [x, parts[i].total]), INK.exact, 2.5);
      if (table) {
        disc(ctx, plot.x(Math.log10(298.15)), plot.y(table.cv / R_GAS), 5, INK.measured);
        label(ctx, 'measured', plot.x(Math.log10(298.15)) + 8, plot.y(table.cv / R_GAS) + 14, INK.measured, 'left', SMALL);
      }
      line(ctx, plot.x(logT), plot.top, plot.x(logT), plot.top + plot.height, INK.accent, 2);
      disc(ctx, plot.x(logT), plot.y(c.total), 6, INK.accent);
      const word = (text: string, y: number, colour: string) => label(ctx, text, plot.left + 8, plot.y(y), colour, 'left', SMALL);
      word('flight', 0.75, FLIGHT);
      if (id === 'h2') label(ctx, 'tumbling', plot.x(2.75), plot.y(2), TUMBLE, 'center', SMALL);
      else word('tumbling', 2, TUMBLE);
    },
    [id, mode, logT],
  );
  const drag = useDrag((x) => {
    const el = chartRef.current;
    if (!el) return;
    setWarming(false);
    setLogT(clamp(plotFor(el.clientWidth, el.clientHeight).xInv(x), LO, HI));
  });

  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const columns = w > 520 ? 12 : 6;
      const rows = SHOWN / columns;
      const pitch = Math.min(w / columns, (h - 20) / rows);
      const x0 = (w - pitch * columns) / 2;
      (molecules.current ?? []).forEach((m, i) => {
        const x = x0 + ((i % columns) + 0.5) * pitch;
        const y = 18 + (Math.floor(i / columns) + 0.5) * pitch;
        const reach = pitch * 0.2 * (1 + (m.v > 0 ? Math.min(0.5, 0.2 + 0.1 * m.v) * Math.sin(m.phase) : 0));
        const colour = m.v > 0 ? FLEX : m.J > 0 ? TUMBLE : INK.muted;
        const dx = reach * Math.cos(m.angle);
        const dy = reach * Math.sin(m.angle);
        line(ctx, x - dx, y - dy, x + dx, y + dy, colour, 3);
        disc(ctx, x - dx, y - dy, pitch * 0.12, colour);
        disc(ctx, x + dx, y + dy, pitch * 0.12, colour);
        if (pitch > 40) label(ctx, `J = ${m.J}`, x, y + pitch * 0.42, INK.dim, 'center', SMALL);
      });
      label(ctx, `${SHOWN} molecules at ${sig(T, 3)} K`, w / 2, 11, INK.text, 'center', SMALL);
    },
    [tick, T],
  );

  const barRef = useCanvas(
    (ctx, w, h) => {
      const peak = Math.max(...bars, 0.02);
      const plot = makePlot(w, h, [-0.6, BARS - 0.4], [0, peak * 1.2], { left: 46, right: 12, top: 16, bottom: 38 });
      drawAxes(ctx, plot, bars.map((_, i) => i), [0, peak], { xLabel: 'rotational level J', yLabel: 'share', fmtY: (v) => sig(v, 2) });
      bars.forEach((p, j) => {
        const y = plot.y(p);
        ctx.fillStyle = id === 'h2' && mode !== 'blind' && j % 2 ? INK.hot : INK.free;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(plot.x(j) - plot.width / 26, y, plot.width / 13, plot.top + plot.height - y);
        ctx.globalAlpha = 1;
      });
      if (id !== 'h2') label(ctx, 'and many more above', plot.left + plot.width - 6, plot.top + 12, INK.dim, 'right', SMALL);
    },
    [id, mode, logT],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[150px] w-full" role="img" aria-label={`${SHOWN} molecules tumbling and flexing at ${sig(T, 3)} kelvin.`} />
        <div className="grid md:grid-cols-[2fr_1fr]">
          <canvas
            ref={chartRef}
            className="h-[300px] w-full cursor-ew-resize touch-pan-y"
            role="img"
            aria-label={`Heat capacity of ${gas.name} against temperature from 10 to 3000 kelvin. Now ${fixed(c.total, 2)} R.`}
            {...drag}
          />
          <canvas ref={barRef} className="h-[240px] w-full md:h-[300px]" role="img" aria-label="Share of molecules on each rotational level." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={OPTIONS} value={id} onValueChange={setId} aria-label="Which gas" />
          <ToggleButton pressed={warming} onPressedChange={setWarming} tone="rose">
            Warm it up
          </ToggleButton>
        </div>
        {id === 'h2' && <OptionGroup options={SPINS} value={spins} onValueChange={setSpins} aria-label="What the nuclear spins do" />}
        <LabeledSlider
          label="Temperature (or drag across the chart)"
          value={logT}
          displayValue={`${sig(T, 3)} K`}
          min={LO}
          max={HI}
          step={0.01}
          onValueChange={(v) => {
            setWarming(false);
            setLogT(v);
          }}
          tone="rose"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(c.total, 3)} R`} label={`heat capacity = ${fixed(R_GAS * c.total, 2)} J/(mol K), from the levels`} tone="teal" />
          <DemoStat value={`${fixed(c.rotation, 3)} R`} label="of it from tumbling (equal shares: 1)" tone="amber" />
          <DemoStat value={`${fixed(c.vibration, 3)} R`} label="from flexing (equal shares: 1)" tone="fuchsia" />
          <DemoStat value={table ? `${fixed(table.cv, 2)} J/(mol K)` : '3.5 R'} label={table ? 'measured at 25 °C' : 'equal shares for everything'} />
        </div>
        <DemoCallout>
          {c.rotation < 0.15
            ? 'kT is far below the first step of rotation. The molecules fly about and bounce, but the gentlest tumble costs more than almost any collision can pay, so tumbling holds no heat at all: to a thermometer this is a gas of single atoms.'
            : c.vibration > 0.15
              ? 'Now some collisions can pay for a quantum of flexing, and the capacity climbs towards 7/2, where equal shares said it was all along.'
              : mode === 'equilibrium' && c.rotation > 1.15
                ? 'If the nuclei could turn over freely, hydrogen would soak up extra heat here in going from para to ortho. Real hydrogen changes over so slowly, unless a catalyst helps, that tanks of liquid hydrogen warm themselves as it happens.'
                : c.rotation < 0.85
                  ? 'Tumbling is thawing. The first steps can be paid for by the luckier collisions, so it holds some heat, but not yet its equal share. Classical physics has no way to switch a motion half on.'
                  : 'Tumbling has joined in and flexing has not: near 5/2 R. Nothing is switched on or off by hand. Each motion has its own ladder, and counts only when kT reaches its first rung.'}
        </DemoCallout>
        <Legend>
          <Key colour={FLIGHT}>flight</Key>
          <Key colour={TUMBLE}>tumbling</Key>
          <Key colour={FLEX}>flexing</Key>
          <Key colour={INK.exact}>sum over levels</Key>
          <Key colour={INK.other} dashed>
            classical equal shares
          </Key>
          {id === 'h2' && mode !== 'blind' && (
            <>
              <Key colour={INK.free}>para, even J</Key>
              <Key colour={INK.hot}>ortho, odd J</Key>
            </>
          )}
        </Legend>
        <DemoNote>
          SI units; the molecules are three-dimensional ones. Levels of a stiff rotor and a harmonic spring: rotation k × {gas.rotation} K × J(J + 1), shared by 2J + 1 states, and flexing in quanta of
          k × {gas.vibration} K. Real bonds stretch as they spin and are not quite springs, so the curve is a few per cent out at the hot end. The gas is taken as dilute, though below its boiling point it
          would condense at ordinary pressures. The pictured molecules draw their levels from the shares; their turning and flexing are slowed for the eye{id === 'h2' ? '' : ', and their nuclei are ignored'}.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
