'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { rectangleContinent, spreadTimes, timeToCover } from '@/lib/economic-growth/geography';
import { ECON, SMALL_FONT, TINY_FONT, drawScreenText, num } from '../shared/chart';

/**
 * Two continents of the same area: one long from east to west, like
 * Eurasia, and one long from north to south, like the Americas. A crop is
 * domesticated in the middle of each and spreads cell by cell; crossing into
 * a cell at a different latitude takes longer. Press play to watch the fronts.
 */

const HEIGHT = 380;
const W = 40;
const H = 10;

function heat(t: number, max: number): string {
  const u = Math.min(1, t / Math.max(1, max));
  const hue = 150 - 110 * u;
  return `hsl(${hue}, 70%, ${55 - 15 * u}%)`;
}

export function ContinentalAxes() {
  const [sensitivity, setSensitivity] = useState(1);
  const [degrees, setDegrees] = useState(3);
  const [clock, setClock] = useState(Infinity);
  const [playing, setPlaying] = useState(false);

  const ew = useMemo(() => rectangleContinent(W, H, 35, degrees), [degrees]);
  const ns = useMemo(() => rectangleContinent(H, W, 0, degrees), [degrees]);
  const tEW = useMemo(() => spreadTimes(ew, [Math.floor(H / 2), Math.floor(W / 2)], sensitivity), [ew, sensitivity]);
  const tNS = useMemo(() => spreadTimes(ns, [Math.floor(W / 2), Math.floor(H / 2)], sensitivity), [ns, sensitivity]);
  const cEW = timeToCover(tEW, 0.9);
  const cNS = timeToCover(tNS, 0.9);
  const max = Math.max(timeToCover(tEW, 1), timeToCover(tNS, 1));

  useAnimationFrame((dt) => {
    if (clock >= max) {
      setPlaying(false);
      return;
    }
    setClock((c) => Math.min(max, (Number.isFinite(c) ? c : 0) + dt * (max / 6)));
  }, playing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      // leave room on the right for the latitude labels
      const labelW = 32;
      const c = Math.max(2, Math.min((width - 32 - labelW) / (W + H + 4), (height - 50) / W));
      const ox = (width - (W + H + 4) * c - labelW) / 2;
      const oy = 34;
      const draw = (times: number[][], x0: number, y0: number, label: string) => {
        times.forEach((row, r) =>
          row.forEach((t, col) => {
            ctx.fillStyle = t <= clock ? heat(t, max) : '#1e293b';
            ctx.fillRect(x0 + col * c, y0 + r * c, c - 0.6, c - 0.6);
          })
        );
        drawScreenText(ctx, label, x0, y0 - 18, { color: ECON.text, font: SMALL_FONT });
      };
      draw(tEW, ox, oy, 'East–west continent');
      draw(tNS, ox + (W + 4) * c, oy, 'North–south');
      // latitude scale for the tall continent
      for (const r of [0, W / 2, W - 1]) {
        drawScreenText(ctx, `${Math.round(ns.latitude[r])}°`, ox + (W + 4 + H) * c + 3, oy + r * c, { color: ECON.muted, font: TINY_FONT });
      }
      drawScreenText(ctx, `spans ${Math.round(ew.latitude[0] - ew.latitude[H - 1])}° of latitude`, ox, oy + H * c + 6, { color: ECON.muted, font: TINY_FONT });
      drawScreenText(ctx, `t = ${num(Math.min(clock, max), 0)}`, ox, oy + H * c + 24, { color: ECON.price, font: SMALL_FONT });
    },
    [tEW, tNS, clock, max]
  );

  const ratio = cNS / cEW;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Spread of a crop across two continents: 90% coverage takes ${num(cEW, 0)} steps east–west and ${num(cNS, 0)} north–south.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={num(cEW, 0)} label="time to reach 90%, east–west" tone="emerald" />
          <DemoStat value={num(cNS, 0)} label="time to reach 90%, north–south" />
          <DemoStat value={`${num(ratio, 1)}×`} label="slower along the north–south axis" />
        </div>
        <DemoCallout>
          {sensitivity === 0 ? (
            <>With no penalty for changing latitude the two continents fill at the same pace: shape alone does not matter, only the climate gradient does.</>
          ) : ratio > 1.5 ? (
            <>
              Both continents have the same {W * H} cells, but the crop needs {num(ratio, 1)} times as long to cover the north–south one, because every step
              north or south means new day lengths, seasons and diseases. Diamond argued this is why wheat, barley and cattle crossed Eurasia within a
              few thousand years while maize took millennia to move between Mesoamerica and the Andes.
            </>
          ) : (
            <>The north–south continent is slower, but only a little: with a gentle climate gradient, orientation matters less. Raise the sensitivity or the span of latitude.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Penalty for changing latitude" value={sensitivity} min={0} max={3} step={0.1} displayValue={num(sensitivity, 1)} onValueChange={(v) => { setSensitivity(v); setPlaying(false); setClock(Infinity); }} />
          <LabeledSlider label="Degrees of latitude per cell" value={degrees} min={0.5} max={4} step={0.5} displayValue={`${degrees}°`} onValueChange={(v) => { setDegrees(v); setPlaying(false); setClock(Infinity); }} />
        </div>
        <div className="flex gap-2">
          <ActionButton primary onClick={() => { if (clock >= max) setClock(0); setPlaying((p) => !p); }}>{playing ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setClock(Infinity); }}>Show all</ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setClock(0); }}>Reset</ActionButton>
        </div>
        <DemoNote>
          Arrival times are shortest paths: a step between neighbouring cells takes 1 + penalty × (change in latitude in degrees). Colours run from
          green (early) to red (late). A deliberately bare model of Jared Diamond’s argument in Guns, Germs, and Steel (1997).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
