'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { ATM, ZERO_C } from '@/lib/thermo/constants';
import {
  CARBON_DIOXIDE,
  type PhaseName,
  type Substance,
  type SubstanceId,
  WATER,
  boilingPoint,
  meltingPoint,
  phaseAt,
  standardAir,
  sublimationPoint,
} from '@/lib/thermo/van-der-waals';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { power } from '../Boltzmann/shared';
import { line } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { PHASE, PHASE_SOFT } from './shared';

/** The measured phase diagrams of water and carbon dioxide, with a point to drag about. */

interface View {
  substance: Substance;
  T: [number, number];
  p: [number, number];
  ticks: number[];
  places: { name: string; T: number; p: number }[];
}
const EVEREST = standardAir(8849);
const BOIL_EVEREST = boilingPoint(WATER, EVEREST) ?? 0;
const VIEWS: Record<SubstanceId, View> = {
  water: {
    substance: WATER,
    T: [180, 720],
    p: [1, 8.3],
    ticks: [200, 300, 400, 500, 600, 700],
    places: [
      { name: 'A room', T: ZERO_C + 20, p: ATM },
      { name: 'Kettle at sea level', T: boilingPoint(WATER, ATM) ?? 0, p: ATM },
      { name: 'Kettle on Everest', T: BOIL_EVEREST, p: EVEREST },
      { name: 'Pressure cooker', T: boilingPoint(WATER, 2 * ATM) ?? 0, p: 2 * ATM },
      { name: 'Triple point', T: 273.16, p: 611.657 },
      { name: 'Freeze-drier', T: ZERO_C - 20, p: 50 },
      { name: 'Critical point', T: 647.096, p: 22.064e6 },
    ],
  },
  co2: {
    substance: CARBON_DIOXIDE,
    T: [150, 400],
    p: [3, 8],
    ticks: [150, 200, 250, 300, 350, 400],
    places: [
      { name: 'A room', T: ZERO_C + 20, p: ATM },
      { name: 'Dry ice', T: sublimationPoint(CARBON_DIOXIDE, ATM) ?? 0, p: ATM },
      { name: 'Fire extinguisher', T: ZERO_C + 20, p: CARBON_DIOXIDE.vapour(ZERO_C + 20) },
      { name: 'Triple point', T: 216.592, p: 517_950 },
      { name: 'Decaffeinating coffee', T: 363, p: 2.5e7 },
      { name: 'Critical point', T: 304.1282, p: 7.3773e6 },
    ],
  },
};
const MARGIN = { left: 50, right: 14, top: 16, bottom: 38 };
const FILL: Record<PhaseName, string> = { solid: PHASE_SOFT.solid, liquid: PHASE_SOFT.liquid, gas: PHASE_SOFT.gas, supercritical: 'rgba(148, 163, 184, 0.16)' };
const TONE: Record<PhaseName, string> = { solid: PHASE.solid, liquid: PHASE.liquid, gas: PHASE.gas, supercritical: INK.measured };

function pressureText(pa: number): string {
  if (pa >= 1e6) return `${sig(pa / 1e6, 3)} MPa`;
  if (pa >= 1e3) return `${sig(pa / 1e3, 3)} kPa`;
  return `${sig(pa, 3)} Pa`;
}
const celsius = (T: number) => `${fixed(T - ZERO_C, 1)} °C`;

export function MapPanel() {
  const [id, setId] = useState<SubstanceId>('water');
  const [T, setT] = useState(BOIL_EVEREST);
  const [logP, setLogP] = useState(Math.log10(EVEREST));
  const view = VIEWS[id];
  const { substance } = view;
  const p = 10 ** logP;
  const phase = phaseAt(substance, T, p);
  const boil = boilingPoint(substance, p);
  const melt = meltingPoint(substance, p);
  const sublime = sublimationPoint(substance, p);

  const near = (at: number | null) => at !== null && Math.abs(at - T) < 0.4;
  const atTriple = Math.abs(T - substance.triple.T) < 0.4 && Math.abs(logP - Math.log10(substance.triple.p)) < 0.02;
  const atCritical = Math.abs(T - substance.critical.T) < 0.4 && Math.abs(logP - Math.log10(substance.critical.p)) < 0.02;
  const state = atTriple ? 'all three at once' : atCritical ? 'critical' : near(boil) ? 'boiling' : near(melt) ? 'melting' : near(sublime) ? 'subliming' : (phase ?? 'off the map');

  // The tinted regions are painted once per substance, on a small hidden canvas.
  const tile = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(0);
  useEffect(() => {
    const wide = 200;
    const tall = 160;
    const canvas = document.createElement('canvas');
    canvas.width = wide;
    canvas.height = tall;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    for (let i = 0; i < wide; i++) {
      for (let j = 0; j < tall; j++) {
        const at = view.T[0] + ((view.T[1] - view.T[0]) * (i + 0.5)) / wide;
        const lp = view.p[0] + ((view.p[1] - view.p[0]) * (j + 0.5)) / tall;
        const name = phaseAt(view.substance, at, 10 ** lp);
        if (!name) continue;
        ctx.fillStyle = FILL[name];
        ctx.fillRect(i, tall - 1 - j, 1, 1);
      }
    }
    tile.current = canvas;
    setReady((n) => n + 1);
  }, [view]);

  const lines = useMemo(() => {
    const run = (a: number, b: number, f: (T: number) => number): [number, number][] =>
      Array.from({ length: 121 }, (_, i): [number, number] => {
        const at = a + ((b - a) * i) / 120;
        return [at, Math.log10(Math.max(1e-6, f(at)))];
      });
    const s = view.substance;
    return {
      boiling: run(s.triple.T, s.critical.T, s.vapour),
      subliming: run(s.coldest, s.triple.T, s.sublimation),
      // Both fits are steep here: closely spaced points near the triple one.
      melting: Array.from({ length: 121 }, (_, i): [number, number] => {
        const u = (i / 120) ** 3;
        const far = s.id === 'water' ? s.meltingRange[0] : s.meltingRange[1];
        const at = s.triple.T + (far - s.triple.T) * u;
        return [at, Math.log10(s.melting(at))];
      }),
    };
  }, [view]);

  const plotFor = (w: number, h: number) => makePlot(w, h, view.T, view.p, MARGIN);
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      if (tile.current) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(tile.current, plot.left, plot.top, plot.width, plot.height);
      }
      const yTicks = [];
      for (let e = Math.ceil(view.p[0]); e <= view.p[1]; e++) yTicks.push(e);
      drawAxes(ctx, plot, view.ticks, yTicks, { xLabel: 'temperature (K)', yLabel: 'pressure (Pa)', fmtY: power });
      drawCurve(ctx, plot, lines.boiling, PHASE.gas, 2.5);
      drawCurve(ctx, plot, lines.subliming, PHASE.solid, 2.5);
      drawCurve(ctx, plot, lines.melting, PHASE.liquid, 2.5);
      const one = Math.log10(ATM);
      line(ctx, plot.left, plot.y(one), plot.left + plot.width, plot.y(one), INK.muted, 1, [3, 4]);
      label(ctx, '1 atmosphere', plot.left + plot.width - 6, plot.y(one) - 9, INK.dim, 'right');
      disc(ctx, plot.x(substance.triple.T), plot.y(Math.log10(substance.triple.p)), 4, INK.text);
      disc(ctx, plot.x(substance.critical.T), plot.y(Math.log10(substance.critical.p)), 4, INK.text);
      const span = view.T[1] - view.T[0];
      label(ctx, 'solid', plot.x(view.T[0] + 0.07 * span), plot.y(view.p[1] - 0.25 * (view.p[1] - view.p[0])), PHASE.solid, 'center');
      label(ctx, 'liquid', plot.x(id === 'water' ? 420 : 262), plot.y(id === 'water' ? 7.2 : 7.3), PHASE.liquid, 'center');
      label(ctx, 'gas', plot.x(view.T[0] + 0.75 * span), plot.y(view.p[0] + 0.25 * (view.p[1] - view.p[0])), PHASE.gas, 'center');
      label(ctx, 'neither', plot.x(view.T[1] - 0.06 * span), plot.y(view.p[1] - 0.06 * (view.p[1] - view.p[0])), INK.measured, 'center');
      // Where this pressure's boundaries are.
      for (const at of [sublime, p > substance.triple.p ? melt : null, boil]) if (at) disc(ctx, plot.x(at), plot.y(logP), 3.5, INK.exact);
      line(ctx, plot.left, plot.y(logP), plot.left + plot.width, plot.y(logP), INK.grid, 1);
      const x = plot.x(T);
      const y = plot.y(logP);
      disc(ctx, x, y, 8, INK.accent);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (phase) label(ctx, state, x, y - 18, state === phase ? TONE[phase] : INK.text, 'center');
    },
    [view, lines, T, logP, phase, state, ready, melt, boil, sublime],
  );
  const drag = useDrag((x, y) => {
    const el = ref.current;
    if (!el) return;
    const plot = plotFor(el.clientWidth, el.clientHeight);
    setT(clamp(plot.xInv(x), view.T[0], view.T[1]));
    setLogP(clamp(view.p[0] + ((plot.top + plot.height - y) / plot.height) * (view.p[1] - view.p[0]), view.p[0], view.p[1]));
  });
  const choose = (next: SubstanceId) => {
    setId(next);
    const place = VIEWS[next].places[0];
    setT(place.T);
    setLogP(Math.log10(place.p));
  };

  const solidGives = melt !== null ? celsius(melt) : sublime !== null ? celsius(sublime) : '—';
  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[360px] w-full cursor-move touch-none sm:h-[420px]" role="img" aria-label={`Phase diagram of ${substance.name.toLowerCase()}. The point is at ${fixed(T, 1)} kelvin and ${pressureText(p)}: ${state}.`} {...drag} />
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'water', label: 'Water' },
            { value: 'co2', label: 'Carbon dioxide' },
          ]}
          value={id}
          onValueChange={(v) => choose(v as SubstanceId)}
          aria-label="Substance"
        />
        <div className="flex flex-wrap gap-2">
          {view.places.map((place) => (
            <ActionButton
              key={place.name}
              onClick={() => {
                setT(place.T);
                setLogP(Math.log10(place.p));
              }}
            >
              {place.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature" value={T} displayValue={`${fixed(T, 1)} K = ${celsius(T)}`} min={view.T[0]} max={view.T[1]} step={0.1} onValueChange={setT} tone="rose" />
          <LabeledSlider label="Pressure (logarithmic)" value={logP} displayValue={pressureText(p)} min={view.p[0]} max={view.p[1]} step={0.01} onValueChange={setLogP} tone="purple" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={state} label="what it is here" tone="rose" />
          <DemoStat value={boil !== null ? celsius(boil) : '—'} label={boil !== null ? 'boils, at this pressure' : p > substance.critical.p ? 'above the critical pressure nothing boils' : 'too thin to be liquid: nothing boils'} tone="amber" />
          <DemoStat value={solidGives} label={melt !== null ? 'solid melts, at this pressure' : 'solid turns straight to gas, at this pressure'} tone="indigo" />
          <DemoStat value={pressureText(p)} label={`pressure, ${sig(p / ATM, 3)} atm`} tone="purple" />
        </div>
        <DemoCallout>
          {phase === 'supercritical'
            ? 'Hotter than the critical temperature and squeezed beyond the critical pressure: as dense as a liquid, or nearly, and it fills its vessel like a gas. There is no boundary between this and either of them.'
            : p < substance.triple.p
              ? `Below the triple pressure, ${pressureText(substance.triple.p)}, there is no liquid at all. The solid goes straight to gas, as ${id === 'water' ? 'frost does on a dry winter day (there the pressure that counts is that of the water vapour alone)' : 'dry ice does on a stage'}.`
              : id === 'water' && p < 0.8 * ATM
                ? 'Thin air makes water boil sooner. Water boiling at seventy degrees is no hotter for boiling harder, so an egg on a high mountain takes a long time.'
                : id === 'water'
                  ? 'The line of melting leans back ever so slightly: squeezing ice melts it, because water takes up less room than ice. Nearly every other substance leans the other way, as carbon dioxide does.'
                  : 'At one atmosphere carbon dioxide is never liquid: its triple point is at 5.1 atmospheres. Under about 57 atmospheres at room temperature, as in a fire extinguisher, it is.'}
        </DemoCallout>
        <Legend>
          <Key colour={PHASE.gas}>liquid and gas in balance: boiling</Key>
          <Key colour={PHASE.liquid}>solid and liquid: melting</Key>
          <Key colour={PHASE.solid}>solid and gas: subliming</Key>
          <Key colour={INK.exact}>the boundaries at this pressure</Key>
        </Legend>
        <DemoNote>
          Published fits to measurements, not simulations: for water the IAPWS equations for the boiling line and for ordinary ice (which end at 209 MPa, where other kinds of ice take over); for carbon
          dioxide those of Span and Wagner (1996). Everest’s {pressureText(EVEREST)} is the standard atmosphere at 8849 m; the mountain’s own air averages a little more. A point within 0.4 K of a line is called “boiling”, “melting” or “subliming”. A kettle on a
          map is a pure substance with no air in it: an open kettle boils when its vapour pressure reaches that of the air.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
