'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { AJR_COLONIES, AJR_WORLD } from '@/lib/economic-growth/data/ajr';
import { horseRace, latitudeFit, type RaceVar } from '@/lib/economic-growth/geography';
import { ECON, SMALL_FONT, TINY_FONT, drawScreenText, frame, line, money, num, type Frame } from '../shared/chart';
import { countryName } from './names';

/**
 * Geography against institutions. "World": log income against distance from
 * the equator for every country in the AJR file. "Horse race": the 64 former
 * colonies, with latitude, malaria and institutions entered in any
 * combination, and institutions optionally instrumented by settler mortality.
 * Effects are shown per standard deviation of each variable so they can be
 * compared on one axis.
 */

const HEIGHT = 340;
type Mode = 'world' | 'race';
const VARS: { key: RaceVar; label: string; color: string }[] = [
  { key: 'lat', label: 'Distance from the equator', color: '#38bdf8' },
  { key: 'malaria', label: 'Malaria', color: '#f43f5e' },
  { key: 'risk', label: 'Institutions', color: '#34d399' },
];

function sd(xs: number[]): number {
  const m = xs.reduce((s, v) => s + v, 0) / xs.length;
  return Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / (xs.length - 1));
}

export function HorseRace() {
  const [mode, setMode] = useState<Mode>('world');
  const [vars, setVars] = useState<RaceVar[]>(['lat', 'malaria']);
  const [instrument, setInstrument] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const fr = useRef<Frame | null>(null);
  const world = useMemo(() => latitudeFit(), []);
  const race = useMemo(() => horseRace(vars, instrument), [vars, instrument]);
  const sds = useMemo(
    () => Object.fromEntries(VARS.map((v) => [v.key, sd(AJR_COLONIES.flatMap((c) => (c[v.key] == null ? [] : [c[v.key] as number])))])) as Record<RaceVar, number>,
    []
  );

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      if (mode === 'world') {
        const f = frame(ctx, width, height, {
          xMin: 0, xMax: 70, yMin: 6, yMax: 10.6,
          xLabel: 'latitude of the country, degrees from the equator', yLabel: 'GDP per person, 1995 (log scale)',
          yFormat: (v) => money(Math.exp(v)), xFormat: (v) => `${v}°`, pad: [30, 14, 34, 52],
          yTicks: [500, 1000, 2000, 5000, 10000, 20000].map(Math.log),
        });
        fr.current = f;
        if (world) line(ctx, f, [[0, world.intercept], [70, world.intercept + (world.slope * 70) / 90]], ECON.price, { width: 2 });
        for (const [code, lat, g] of AJR_WORLD) {
          const sel = code === hover;
          ctx.beginPath();
          ctx.arc(f.X(lat * 90), f.Y(g), sel ? 5 : 3, 0, 2 * Math.PI);
          ctx.fillStyle = sel ? ECON.text : 'rgba(56, 189, 248, 0.75)';
          ctx.fill();
          if (sel) drawScreenText(ctx, countryName(code), f.X(lat * 90) + 7, f.Y(g) - 4, { color: ECON.text, baseline: 'bottom', font: TINY_FONT });
        }
        return;
      }
      fr.current = null;
      // effect of one standard deviation, with 95% intervals
      const terms = race?.terms ?? [];
      const lim = Math.max(1.6, ...terms.map((t) => Math.abs(t.coef * sds[t.name]) + 1.96 * t.se * sds[t.name]));
      // on narrow screens the variable names go above their bars, not beside them
      const narrow = width < 520;
      const f = frame(ctx, width, height, {
        xMin: -lim, xMax: lim, yMin: 0, yMax: 3, yTicks: [],
        xLabel: 'change in log income from a one-standard-deviation rise', pad: [24, 18, 34, narrow ? 14 : Math.min(170, width * 0.36)],
        xFormat: (v) => v.toFixed(1),
      });
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
      ctx.beginPath();
      ctx.moveTo(f.X(0), f.top);
      ctx.lineTo(f.X(0), f.bottom);
      ctx.stroke();
      VARS.forEach((v, i) => {
        const y = f.Y(2.5 - i);
        if (narrow) drawScreenText(ctx, v.label, f.left + 4, y - (f.bottom - f.top) / 6 + 2, { color: v.color, font: SMALL_FONT });
        else drawScreenText(ctx, v.label, f.left - 8, y, { color: v.color, align: 'right', baseline: 'middle', font: SMALL_FONT });
        const t = terms.find((x) => x.name === v.key);
        if (!t) {
          drawScreenText(ctx, 'not in the regression', f.X(0) + 6, y, { color: ECON.muted, baseline: 'middle', font: TINY_FONT });
          return;
        }
        const e = t.coef * sds[v.key];
        const half = 1.96 * t.se * sds[v.key];
        ctx.fillStyle = v.color;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(Math.min(f.X(0), f.X(e)), y - 9, Math.abs(f.X(e) - f.X(0)), 18);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = ECON.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(f.X(e - half), y);
        ctx.lineTo(f.X(e + half), y);
        ctx.moveTo(f.X(e - half), y - 5);
        ctx.lineTo(f.X(e - half), y + 5);
        ctx.moveTo(f.X(e + half), y - 5);
        ctx.lineTo(f.X(e + half), y + 5);
        ctx.stroke();
        drawScreenText(ctx, num(e), f.X(e) + (e >= 0 ? 6 : -6), y - 16, { color: ECON.text, align: e >= 0 ? 'left' : 'right', font: TINY_FONT });
      });
    },
    [mode, vars, instrument, hover, race]
  );

  const term = (k: RaceVar) => race?.terms.find((t) => t.name === k);
  const sig = (k: RaceVar) => {
    const t = term(k);
    return t ? Math.abs(t.coef / t.se) > 1.96 : false;
  };

  let message: React.ReactNode;
  if (mode === 'world') {
    message = world && (
      <>
        Across {world.n} countries, every 10 degrees further from the equator goes with about {Math.round((Math.exp((world.slope * 10) / 90) - 1) * 100)}% higher
        income, and latitude alone accounts for {Math.round(world.r2 * 100)}% of the variation. The tropics are poor. The question is why: climate, disease and
        soils, or the institutions that colonisers built there?
      </>
    );
  } else if (!race) {
    message = <>Choose at least one variable to put in the regression.</>;
  } else if (term('risk') && (term('lat') || term('malaria'))) {
    message = (
      <>
        With institutions in the race{instrument ? ' (instrumented by settler mortality)' : ''}, they remain {sig('risk') ? 'clearly significant' : 'not significant'}, while
        {term('lat') ? ` latitude is ${sig('lat') ? 'still significant' : 'no longer significant'}` : ''}
        {term('lat') && term('malaria') ? ' and' : ''}
        {term('malaria') ? ` malaria is ${sig('malaria') ? 'still significant' : 'no longer significant'}` : ''}. This is the pattern behind Rodrik, Subramanian and
        Trebbi’s “Institutions rule” (2004). Sachs replied that malaria, properly instrumented, survives the race too.
      </>
    );
  } else if (term('risk')) {
    message = <>Institutions alone: a one-standard-deviation improvement goes with {num(term('risk')!.coef * sds.risk)} log points more income. Add the geography variables to see whether it survives.</>;
  } else {
    message = (
      <>
        Geography on its own looks powerful: {term('malaria') ? `a standard deviation more malaria goes with ${num(term('malaria')!.coef * sds.malaria)} log points of income` : `latitude matters`}. Now add
        institutions and see how much of that survives.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={mode === 'world' ? 'Scatter of log GDP per person against latitude.' : 'Effects of geography and institutions on income, with 95% intervals.'}
        onPointerMove={(e) => {
          const f = fr.current;
          if (!f) return;
          const [px, py] = pointerPos(e);
          let best: string | null = null;
          let bd = 64;
          for (const [code, lat, g] of AJR_WORLD) {
            const d = (f.X(lat * 90) - px) ** 2 + (f.Y(g) - py) ** 2;
            if (d < bd) {
              bd = d;
              best = code;
            }
          }
          setHover(best);
        }}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={String(mode === 'world' ? world?.n ?? 0 : race?.n ?? 0)} label="countries" />
          <DemoStat
            value={mode === 'world' ? num(world?.r2 ?? 0) : race?.r2 != null ? num(race.r2) : race ? 'IV' : '—'}
            label={mode === 'world' ? 'R² of latitude alone' : 'R² (not reported for IV)'}
          />
          <DemoStat value={mode === 'world' ? 'tropics poorer' : term('risk') ? num(term('risk')!.coef) : '—'} label={mode === 'world' ? 'pattern' : 'coefficient on institutions'} tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Sample"
            options={[
              { value: 'world' as Mode, label: 'All countries: latitude' },
              { value: 'race' as Mode, label: 'Former colonies: horse race' },
            ]}
            value={mode}
            onValueChange={setMode}
          />
        </div>
        {mode === 'race' && (
          <div className="flex flex-wrap gap-2">
            {VARS.map((v) => (
              <ToggleButton key={v.key} pressed={vars.includes(v.key)} onPressedChange={(on) => setVars((s) => (on ? [...s, v.key] : s.filter((x) => x !== v.key)))}>
                <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: v.color }} />
                {v.label}
              </ToggleButton>
            ))}
            <ToggleButton pressed={instrument} disabled={!vars.includes('risk')} onPressedChange={setInstrument}>
              Instrument institutions with settler mortality
            </ToggleButton>
          </div>
        )}
        <DemoNote>
          Acemoglu, Johnson and Robinson (2001) replication data: log GDP per person in 1995 (PPP), absolute latitude, the falciparum malaria index for
          1994 (two colonies lack it and drop out when malaria is included), and average protection against expropriation, 1985–95. Bars are one
          standard deviation times each coefficient; whiskers are 95% intervals.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
