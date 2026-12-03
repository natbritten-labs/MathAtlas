'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  MONTH_NAMES,
  MONTH_STARTS,
  YEAR_DAYS,
  dayLengthYear,
  dayToDate,
  evaluateSinusoid,
  fitSinusoid,
  formatHours,
  solarDeclination,
} from '@/lib/geometry/waves';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * Hours of daylight through the year at a chosen latitude, from the simple
 * astronomical model, and the best-fitting sine of period one year beside it.
 */

const PRESETS = [
  { value: 'equator', label: 'Equator', lat: 0 },
  { value: 'cairo', label: 'Cairo 30°N', lat: 30 },
  { value: 'london', label: 'London 51.5°N', lat: 51.5 },
  { value: 'reykjavik', label: 'Reykjavik 64°N', lat: 64 },
  { value: 'sydney', label: 'Sydney 34°S', lat: -34 },
] as const;
type Preset = (typeof PRESETS)[number]['value'] | 'custom';

const DAYS = Array.from({ length: YEAR_DAYS }, (_, d) => d);
const latitudeText = (lat: number) => (lat === 0 ? '0°' : `${fixed(Math.abs(lat), 1)}°${lat > 0 ? 'N' : 'S'}`);

export function DayLengthPanel() {
  const [lat, setLat] = useState(51.5);
  const [day, setDay] = useState(172);
  const [fit, setFit] = useState(false);
  const dragging = useRef(false);

  const hours = useMemo(() => dayLengthYear(lat), [lat]);
  const best = useMemo(() => fitSinusoid(DAYS, hours, YEAR_DAYS), [hours]);
  const longest = Math.max(...hours);
  const shortest = Math.min(...hours);
  const longestDay = hours.indexOf(longest);
  const shortestDay = hours.indexOf(shortest);
  const preset: Preset = PRESETS.find((p) => p.lat === lat)?.value ?? 'custom';
  const showFit = fit && best !== null;
  const flat = best !== null && best.wave.A < 0.01;

  const plotFor = (width: number, height: number) =>
    makePlot(width, height, [0, YEAR_DAYS], [0, 24], { left: 40, right: 14, top: 16, bottom: 30 });

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = plotFor(width, height);
      const months = width < 460 ? [0, 3, 6, 9] : MONTH_STARTS.map((_, i) => i);
      drawAxes(
        ctx,
        plot,
        months.map((i) => MONTH_STARTS[i]),
        [0, 6, 12, 18, 24],
        { fmtX: (v) => MONTH_NAMES[MONTH_STARTS.indexOf(v)] ?? '', fmtY: (v) => `${v} h` },
      );
      drawCurve(ctx, plot, [[0, 12], [YEAR_DAYS, 12]], INK.muted, 1, [3, 4]);
      if (showFit && best) {
        drawCurve(ctx, plot, DAYS.map((d) => [d, evaluateSinusoid(best.wave, d)]), INK.sine, 2.25, [7, 5]);
        // Where the model and the sine differ most.
        const x = plot.x(best.maxErrorAt);
        if (best.maxError * 60 >= 1) {
          ctx.save();
          ctx.strokeStyle = INK.tangent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, plot.y(hours[best.maxErrorAt]));
          ctx.lineTo(x, plot.y(evaluateSinusoid(best.wave, best.maxErrorAt)));
          ctx.stroke();
          ctx.restore();
        }
      }
      drawCurve(ctx, plot, DAYS.map((d) => [d, hours[d]]), INK.measured, 2.5);

      // The chosen day.
      const x = plot.x(day);
      ctx.save();
      ctx.strokeStyle = INK.handle;
      ctx.globalAlpha = 0.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, plot.top);
      ctx.lineTo(x, plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = INK.handle;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, plot.y(hours[day]), 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      const right = day < YEAR_DAYS / 2;
      label(ctx, `${dayToDate(day)}: ${formatHours(hours[day])}`, x + (right ? 10 : -10), plot.top + 10, INK.text, right ? 'left' : 'right');
    },
    [hours, day, showFit, best],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    setDay(clamp(Math.round(plot.xInv(px)), 0, YEAR_DAYS - 1));
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          tabIndex={0}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            pick(e);
          }}
          onPointerMove={(e) => dragging.current && pick(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            setDay((old) => (((old + d * (e.shiftKey ? 10 : 1)) % YEAR_DAYS) + YEAR_DAYS) % YEAR_DAYS);
          }}
          className="h-[300px] w-full touch-none sm:h-[340px]"
          aria-label={`Hours of daylight through the year at latitude ${latitudeText(lat)}: longest ${formatHours(longest)}, shortest ${formatHours(shortest)}. Selected ${dayToDate(day)}, ${formatHours(hours[day])}. Drag along the chart, or focus it and use the left and right arrow keys, to choose a day.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[...PRESETS.map((p) => ({ value: p.value as Preset, label: p.label }))]}
            value={preset}
            onValueChange={(v) => {
              const p = PRESETS.find((q) => q.value === v);
              if (p) setLat(p.lat);
            }}
            aria-label="Place"
          />
          <ToggleButton pressed={fit} onPressedChange={setFit} tone="rose">
            Fit a sine
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Latitude" value={lat} min={-66} max={66} step={0.5} displayValue={latitudeText(lat)} onValueChange={setLat} />
          <LabeledSlider label="Day of the year" value={day} min={0} max={YEAR_DAYS - 1} step={1} displayValue={dayToDate(day)} onValueChange={setDay} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label={`daylight on ${dayToDate(day)}`} value={formatHours(hours[day])} />
          <DemoStat label="Sun’s declination that day" value={`${fixed(solarDeclination(day), 1)}°`} tone="amber" />
          <DemoStat label={`longest day (${dayToDate(longestDay)})`} value={formatHours(longest)} />
          <DemoStat label={`shortest day (${dayToDate(shortestDay)})`} value={formatHours(shortest)} />
        </div>
        {showFit && best && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat label="fitted amplitude A" value={`${fixed(best.wave.A, 2)} h`} tone="rose" />
            <DemoStat label="fitted midline D" value={`${fixed(best.wave.D, 2)} h`} tone="rose" />
            <DemoStat label="fitted C: rises through 12 h" value={flat ? '—' : dayToDate(best.wave.C)} tone="rose" />
            <DemoStat
              label={flat ? 'largest difference' : `largest difference (${dayToDate(best.maxErrorAt)})`}
              value={`${fixed(best.maxError * 60, 1)} min`}
              tone="amber"
            />
          </div>
        )}
        <DemoCallout>
          {showFit && best
            ? flat
              ? 'At the equator every day has 12 hours in this model, so the best “sine” is the flat line y = 12: amplitude zero, and no phase to speak of.'
              : `The best sine with a period of 365 days is y = ${fixed(best.wave.A, 2)} sin(2π(d − ${fixed(best.wave.C, 1)})/365) + ${fixed(best.wave.D, 2)} hours, with d the day of the year from 1 January. It is never more than ${fixed(best.maxError * 60, 1)} minutes from the model${best.maxError * 60 > 20 ? ': near the polar circles the real curve has flatter shoulders and sharper turns than a sine' : ''}.`
            : `At ${latitudeText(lat)} the day swings between ${formatHours(shortest)} and ${formatHours(longest)}, about 12 hours on average, once a year. Press “Fit a sine” to see how close a pure sine comes.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>daylight from the model</Key>
          {showFit && (
            <Key colour={INK.sine} dashed>
              best-fitting sine, period 365 days
            </Key>
          )}
          {showFit && <Key colour={INK.tangent}>largest difference</Key>}
          <Key colour={INK.handle}>chosen day: drag along the chart</Key>
        </Legend>
        <DemoNote>
          A simplified model: the Sun’s declination is taken as δ ≈ −23.44° × cos(360°/365 × (d + 10)), and the day lasts
          24/π × arccos(−tan φ × tan δ) hours from sunrise to sunset of the Sun’s centre at latitude φ. Real days are several
          minutes longer, because the atmosphere bends sunlight over the horizon, and sunrise is counted from the Sun’s top
          edge. The fit finds A, C and D by least squares with the period held at 365 days.
        </DemoNote>
      </DemoControls>
    </>
  );
}
