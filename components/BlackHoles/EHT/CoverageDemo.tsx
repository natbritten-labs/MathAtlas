'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { EHT_RINGS } from '@/lib/black-holes/data/eht-rings';
import { M87, MICROARCSEC, SGR_A, STATIONS, WAVELENGTH, uvCoverage } from '@/lib/black-holes/eht';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, fmt, label, line, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * The Event Horizon Telescope's coverage of the (u, v) plane. Each pair of telescopes measures the
 * Fourier component of the sky at its separation as seen from the source, in wavelengths; as the
 * Earth turns those separations sweep out arcs. Play a day and watch the plane fill.
 */

const SOURCES = [
  { value: 'm87', label: 'M87*' },
  { value: 'sgr', label: 'Sgr A*' },
] as const;
const ARRAYS = [
  { value: 2017, label: '2017 array' },
  { value: 2018, label: '+ Greenland, 2018' },
  { value: 2021, label: '+ NOEMA, Kitt Peak, 2021' },
] as const;
const GLAMBDA = 1e9;

export function CoverageDemo() {
  const [src, setSrc] = useState<'m87' | 'sgr'>('m87');
  const [year, setYear] = useState<2017 | 2018 | 2021>(2017);
  const [running, setRunning] = useState(true);
  const hour = useRef(24);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const source = src === 'm87' ? M87 : SGR_A;
  const stations = useMemo(() => STATIONS.filter((s) => s.since <= year), [year]);
  const uv = useMemo(() => uvCoverage(stations, source, { stepMinutes: 6 }), [stations, source]);
  const shown = uv.filter((p) => p.H <= (hour.current / 24) * 2 * Math.PI + 1e-9);
  const longest = shown.reduce((m, p) => Math.max(m, Math.hypot(p.u, p.v)), 0);
  const resolution = longest > 0 ? 1 / longest / MICROARCSEC : Infinity;
  const ring = EHT_RINGS[src === 'm87' ? 0 : 1].diameterMicroarcsec;
  const pairs = new Set(shown.map((p) => `${Math.min(p.a, p.b)}-${Math.max(p.a, p.b)}`)).size;

  useSimLoop(
    (dt) => {
      hour.current = hour.current >= 24 ? 0 : Math.min(24, hour.current + dt * 3);
      if (hour.current >= 24) setRunning(false);
      redraw();
    },
    running,
    box,
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const R = 10.5 * GLAMBDA;
      const s = (Math.min(width, height) / 2 - 16) / R;
      for (const g of [2, 4, 6, 8, 10]) {
        ctx.save();
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.arc(cx, cy, g * GLAMBDA * s, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
        if (g % 4 === 2) label(ctx, `${g}`, cx, cy - g * GLAMBDA * s - 3, INK.dim, 'center');
      }
      line(ctx, cx - R * s, cy, cx + R * s, cy, INK.grid, 1);
      line(ctx, cx, cy - R * s, cx, cy + R * s, INK.grid, 1);
      // The Earth's diameter, the longest any baseline can be.
      const earth = (2 * 6.371e6) / WAVELENGTH;
      ctx.save();
      ctx.strokeStyle = INK.muted;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, earth * s, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      for (const p of shown) disc(ctx, cx - p.u * s, cy - p.v * s, 1.6, INK.gr);
      label(ctx, 'u, v in billions of wavelengths', 8, height - 8, INK.dim);
    },
    [tick, uv],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label={`Coverage of the u v plane for ${source.name} with the ${year} array after ${fmt(hour.current, 1)} hours`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Source" options={SOURCES} value={src} onValueChange={(v) => { setSrc(v); hour.current = 0; setRunning(true); }} />
        <OptionGroup aria-label="Array" options={ARRAYS} value={year} onValueChange={(v) => { setYear(v); hour.current = 0; setRunning(true); }} />
        <PlayButtons
          running={running}
          onToggle={() => setRunning(!running)}
          onReset={() => {
            hour.current = 0;
            redraw();
          }}
          resetLabel="Start the day again"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(hour.current, 1)} h`} label="of the Earth’s turn" />
          <DemoStat value={pairs} label="telescope pairs so far" />
          <DemoStat value={`${fmt((longest * WAVELENGTH) / 1000, 0)} km`} label="longest projected baseline" tone="teal" />
          <DemoStat value={Number.isFinite(resolution) ? `${fmt(resolution, 1)} µas` : '—'} label="finest detail, λ/B" tone="amber" />
        </div>
        <DemoCallout>
          {longest === 0 ? (
            <>No two telescopes see {source.name} at once yet. Keep the Earth turning.</>
          ) : (
            <>
              Each teal point is one measurement: a single Fourier component of the image of {source.name}. The longest baselines, nearly an Earth diameter, resolve details of {fmt(resolution, 0)} µas,
              finer than the {ring} µas ring. But most of the plane is still empty, so the image has to be reconstructed from these {shown.length} samples rather than read off.
              {src === 'm87' && year === 2017 ? ' The South Pole cannot see M87* at all; try Sgr A*.' : ''}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr} dot>
            sampled (u, v), with each point’s mirror image
          </Key>
          <Key colour={INK.muted} dashed>
            the Earth’s diameter
          </Key>
        </Legend>
        <DemoNote>
          Each pair of telescopes that both see the source above 15° elevation contributes a point every 6 minutes, at 230 GHz (λ = 1.3 mm). Site positions are approximate; co-located telescopes, like
          ALMA and APEX, measure only the total flux. A real campaign observes for a few nights and loses time to weather.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
