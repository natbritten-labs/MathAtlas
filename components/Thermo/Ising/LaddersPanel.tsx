'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { ISING_TC, correlationLength, wallTension } from '@/lib/thermo/ising';
import { StripMemory, createStripSampler, rowSum, stripSpectrum } from '@/lib/thermo/ising-counting';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { power } from '../Boltzmann/shared';
import { DOWN, UNITS, UP, markTc, plusMinus, useTile } from './shared';

/** Strips of growing width: how far each remembers, exactly and in a strip drawn row by row. */

const W_MAX = 8;
const WIDTHS = Array.from({ length: W_MAX }, (_, i) => i + 1);
const T_LO = 1.2;
const T_HI = 4;
const TS = Array.from({ length: 57 }, (_, i) => T_LO + ((T_HI - T_LO) * i) / 56);
const COLUMNS = 240;
const MARGIN = { left: 50, right: 12, top: 26, bottom: 38 };
/** Beyond this a correlation length cannot be measured while one watches. */
const MEASURABLE = 4000;
const colourOf = (W: number) => SERIES[W - 1] ?? INK.measured;

export function LaddersPanel() {
  const [W, setW] = useState(4);
  const [T, setT] = useState(1.8);
  const [ring, setRing] = useState(0);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tile = useTile();
  // All the curves at once take about ten milliseconds.
  const curves = useMemo(() => WIDTHS.map((w) => TS.map((t): [number, number] => [t, Math.log10(stripSpectrum(w, t, ring === 1).xi)])), [ring]);
  const here = useMemo(() => WIDTHS.map((w) => stripSpectrum(w, T, ring === 1).xi), [T, ring]);
  const xi = here[W - 1];
  const seed = useRef(3);
  const run = useRef<{ key: string; sampler: ReturnType<typeof createStripSampler>; memory: StripMemory; film: Int8Array; rows: number } | null>(null);
  const key = `${W} ${T} ${ring}`;
  if (run.current?.key !== key) {
    const sampler = createStripSampler(W, T, ring === 1, seed.current);
    const film = new Int8Array(COLUMNS * W);
    for (let x = 0; x < COLUMNS; x++) {
      const row = sampler.next();
      for (let k = 0; k < W; k++) film[k * COLUMNS + x] = (row >> k) & 1 ? 1 : -1;
    }
    run.current = { key, sampler, memory: new StripMemory(Math.min(xi, MEASURABLE)), film, rows: 0 };
  }
  const s = run.current;
  const measurable = xi <= MEASURABLE;

  const advance = (rows: number) => {
    const deadline = performance.now() + 8;
    for (let k = 0; k < rows && performance.now() < deadline; k++) {
      const row = s.sampler.next();
      s.memory.add(rowSum(row, W));
      s.rows++;
      if (k < 2) {
        s.film.copyWithin(0, 1);
        for (let y = 0; y < W; y++) s.film[y * COLUMNS + COLUMNS - 1] = (row >> y) & 1 ? 1 : -1;
      }
    }
    redraw();
  };
  useAnimationLoop(() => advance(measurable ? 3000 : 2), running && visible);

  const changeT = (next: number) => setT(clamp(Number(next.toFixed(2)), T_LO, T_HI));
  const stripRef = useCanvas(
    (ctx, w, h) => {
      const p = Math.min(w / COLUMNS, (h - 12) / W);
      const shown = Math.max(p, Math.min(16, (h - 12) / W));
      tile.current.draw(ctx, s.film, COLUMNS, W, 0, (h - shown * W) / 2, w, shown * W);
    },
    [tick, key],
  );
  const curveRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [T_LO, T_HI], [-0.4, 6], MARGIN);
      drawAxes(ctx, plot, [1.5, 2, 2.5, 3, 3.5, 4], [0, 1, 2, 3, 4, 5, 6], { xLabel: 'temperature (drag)', yLabel: 'correlation length, spins', fmtX: (v) => fixed(v, 1), fmtY: power });
      markTc(ctx, plot);
      curves.forEach((c, i) => drawCurve(ctx, plot, c, colourOf(i + 1), i + 1 === W ? 3 : 1.25));
      drawCurve(ctx, plot, Array.from({ length: 200 }, (_, i): [number, number] => {
        const t = ISING_TC + 0.002 + ((T_HI - ISING_TC) * i) / 199;
        return [t, Math.log10(correlationLength(t))];
      }), INK.exact, 2, [6, 4]);
      line(ctx, plot.x(T), plot.top, plot.x(T), plot.top + plot.height, INK.accentSoft, 2);
      disc(ctx, plot.x(T), plot.y(clamp(Math.log10(xi), -0.4, 6)), 5, INK.accent);
      const m = s.memory.length;
      if (measurable && m.value > 0) disc(ctx, plot.x(T), plot.y(clamp(Math.log10(m.value), -0.4, 6)), 3, INK.measured);
      label(ctx, 'width 1 (lowest) to 8; dashed: endless plane', plot.left + plot.width - 4, 13, INK.dim, 'right', SMALL);
    },
    [tick, curves, T, W, xi],
  );
  const dragT = useDrag((px) => {
    const el = curveRef.current;
    if (el) changeT(makePlot(el.clientWidth, el.clientHeight, [T_LO, T_HI], [0, 1], MARGIN).xInv(px));
  });
  const widthRef = useCanvas(
    (ctx, w, h) => {
      const top = Math.max(1, Math.ceil(Math.log10(Math.max(...here)) + 0.2));
      const plot = makePlot(w, h, [0.5, W_MAX + 0.5], [-0.4, top], MARGIN);
      drawAxes(ctx, plot, WIDTHS, Array.from({ length: top + 1 }, (_, i) => i), { xLabel: 'width of the strip (tap)', yLabel: 'correlation length, spins', fmtY: power });
      const plane = correlationLength(T);
      if (Number.isFinite(plane)) drawCurve(ctx, plot, [[0.5, Math.log10(plane)], [W_MAX + 0.5, Math.log10(plane)]], INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, here.map((v, i): [number, number] => [i + 1, Math.log10(v)]), INK.muted, 1.25);
      here.forEach((v, i) => disc(ctx, plot.x(i + 1), plot.y(Math.log10(v)), i + 1 === W ? 6 : 4, i + 1 === W ? INK.accent : colourOf(i + 1)));
      label(ctx, `at T = ${fixed(T, 2)}`, plot.left + 4, 13, INK.dim, 'left', SMALL);
    },
    [here, T, W],
  );
  const pickW = useDrag((px) => {
    const el = widthRef.current;
    if (el) setW(clamp(Math.round(makePlot(el.clientWidth, el.clientHeight, [0.5, W_MAX + 0.5], [0, 1], MARGIN).xInv(px)), 1, W_MAX));
  });

  const m = s.memory.length;
  const step = W > 1 ? here[W - 1] / here[W - 2] : NaN;
  const cold = T < ISING_TC;
  const near = Math.abs(T - ISING_TC) < 0.06;
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={stripRef} className="h-[150px] w-full" role="img" aria-label={`A strip ${W} spins wide, passing by.`} />
        <div className="grid sm:grid-cols-2">
          <canvas ref={curveRef} className="h-[270px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Correlation length along the strip against temperature, for widths one to eight. Drag to set the temperature." {...dragT} />
          <canvas ref={widthRef} className="h-[270px] w-full cursor-pointer touch-pan-y" role="img" aria-label="Correlation length against width at this temperature. Tap to choose a width." {...pickW} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => advance(2)}
            onReset={() => {
              seed.current++;
              run.current = null;
              redraw();
            }}
            resetLabel="Another strip"
          />
          <OptionGroup
            options={[
              { value: 0, label: 'Open edges' },
              { value: 1, label: 'Edges joined' },
            ]}
            value={ring}
            onValueChange={setRing}
            aria-label="Edges of the strip"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature, J/k (critical for the plane: 2.269)" value={T} displayValue={fixed(T, 2)} min={T_LO} max={T_HI} step={0.01} onValueChange={changeT} tone="rose" />
          <LabeledSlider label="Width of the strip, spins" value={W} displayValue={String(W)} min={1} max={W_MAX} onValueChange={setW} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(xi, 4)} label="correlation length along the strip, exact, in spins" tone="teal" />
          <DemoStat value={!measurable ? 'too long to measure' : m.value > 0 ? plusMinus(m.value, m.error) : '—'} label={measurable ? `the same, measured on ${s.rows.toLocaleString('en-US')} rows` : `beyond ${MEASURABLE.toLocaleString('en-US')} it would take too many rows`} />
          <DemoStat value={Number.isFinite(step) ? `× ${sig(step, 4)}` : '—'} label="gained by the last row added to the width" />
          <DemoStat value={cold ? `× ${sig(Math.exp(wallTension(T) / T), 4)}` : `ξ = ${sig(correlationLength(T), 4)}`} label={cold ? 'e^{wall tension/kT}, the factor to expect for each row of a wide strip' : 'in the endless plane'} tone="teal" />
        </div>
        <DemoCallout>
          {near
            ? 'At the critical temperature each row of width adds about the same amount: the memory is as long as the strip is wide, give or take a constant. The plane has no length of its own.'
            : cold
              ? 'To change direction the strip must be cut by a wall across its whole width, and a wider strip needs a longer wall. So each row multiplies the memory, and widths in a row make a straight line on this logarithmic chart. Every strip still forgets in the end; only the endless plane never does.'
              : 'Above the critical temperature width stops mattering. Once the strip is wider than the plane’s own correlation length, it has nothing more to gain.'}
        </DemoCallout>
        <Legend>
          <Key colour={UP}>up</Key>
          <Key colour={DOWN}>down</Key>
          <Key colour={INK.accent}>exact, at your temperature and width</Key>
          <Key colour={INK.measured}>measured</Key>
          <Key colour={INK.exact} dashed>
            exact, endless plane
          </Key>
        </Legend>
        <DemoNote>
          {UNITS} The lengths come from the two largest eigenvalues of the transfer matrix, at most 256 × 256. The strip above is endless: each row is drawn from its exact chances given the last (only two in a frame are shown). Width 1 is the chain.
          {ring === 1 && ' With the edges joined, a strip of width 2 has two bonds across.'}
        </DemoNote>
      </DemoControls>
    </div>
  );
}
