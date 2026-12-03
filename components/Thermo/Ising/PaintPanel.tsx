'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { type Lattice, ISING_TC, createLattice, energy, magnetisation, onsagerEnergy, staggeredMagnetisation, sweep, uniform, yangMagnetisation } from '@/lib/thermo/ising';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { DOWN, UNITS, UP, markTc, squareIn, useTile } from './shared';

/** A large lattice to heat, cool and paint, beside its magnetisation and energy. */

const SIZES = [
  { value: 32, label: '32 × 32' },
  { value: 256, label: '256 × 256' },
  { value: 400, label: '400 × 400' },
];
const SPEEDS = [
  { value: 1, label: '1 sweep a frame' },
  { value: 4, label: '4' },
  { value: 10, label: '10' },
];
const PRESETS = ['hot random', 'all up', 'half and half', 'a droplet', 'stripes'] as const;
type Preset = (typeof PRESETS)[number];
const T_MAX = 5;
const MARGIN = { left: 42, right: 12, top: 12, bottom: 38 };

interface Sample {
  t: number;
  m: number;
  e: number;
  T: number;
}

/** Set the spins as they are to look; on an antiferromagnet that is with every other site turned over. */
function arrange(lat: Lattice, preset: Preset, turned: boolean): void {
  const { L, N, s } = lat;
  const r = 0.3 * L;
  for (let i = 0; i < N; i++) {
    const x = i % L;
    const y = Math.floor(i / L);
    const up =
      preset === 'hot random'
        ? uniform(lat) < 0.5
        : preset === 'all up'
          ? true
          : preset === 'half and half'
            ? x < L / 2
            : preset === 'a droplet'
              ? Math.hypot(x + 0.5 - L / 2, y + 0.5 - L / 2) > r
              : Math.floor((8 * x) / L) % 2 === 0;
    s[i] = up !== (turned && ((x + y) & 1) === 1) ? 1 : -1;
  }
}

function make(L: number, preset: Preset, turned: boolean, seed: number) {
  const lat = createLattice(L, seed);
  arrange(lat, preset, turned);
  return { lat, seed, t: 0, trace: [] as Sample[], preset: preset as Preset | null };
}

export function PaintPanel() {
  const [L, setL] = useState(256);
  const [T, setT] = useState(1.6);
  const [J, setJ] = useState(1);
  const [h, setH] = useState(0);
  const [speed, setSpeed] = useState(4);
  const [brush, setBrush] = useState(-1);
  const [turned, setTurned] = useState(true);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tile = useTile();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(L, 'hot random', false, 3);
  const s = sim.current;
  const turnOdd = J < 0 && turned;

  const sample = () => {
    const m = J < 0 ? staggeredMagnetisation(s.lat) : magnetisation(s.lat);
    s.trace.push({ t: s.t, m, e: energy(s.lat, J, h), T });
    if (s.trace.length > 1200) s.trace = s.trace.filter((_, i) => i % 2 === 0 || i > s.trace.length - 80);
  };
  const advance = (sweeps: number) => {
    const deadline = performance.now() + 10;
    for (let k = 0; k < sweeps && performance.now() < deadline; k++) {
      sweep(s.lat, { T, J, h });
      s.t++;
    }
    sample();
    redraw();
  };
  useAnimationLoop(() => advance(speed), running && visible);

  const restart = (preset: Preset, size = L, sign = J) => {
    sim.current = make(size, preset, sign < 0, s.seed + 1);
    setRunning(true);
    redraw();
  };
  const changed = () => {
    s.preset = null;
  };

  const latticeRef = useCanvas(
    (ctx, w, hh) => {
      const f = squareIn(w, hh, 6);
      tile.current.draw(ctx, s.lat.s, L, L, f.x, f.y, f.side, f.side, turnOdd);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(f.x, f.y, f.side, f.side);
    },
    [tick, L, turnOdd],
  );
  const last = useRef<[number, number]>([0, 0]);
  const paint = useDrag(
    (px, py) => {
      const el = latticeRef.current;
      if (!el) return;
      const f = squareIn(el.clientWidth, el.clientHeight, 6);
      const at: [number, number] = [((px - f.x) / f.side) * L, ((py - f.y) / f.side) * L];
      const radius = Math.max(0.9, 0.035 * L);
      const gap = Math.hypot(at[0] - last.current[0], at[1] - last.current[1]);
      const pieces = Math.max(1, Math.ceil(gap / radius));
      for (let k = 1; k <= pieces; k++) {
        const cx = last.current[0] + ((at[0] - last.current[0]) * k) / pieces;
        const cy = last.current[1] + ((at[1] - last.current[1]) * k) / pieces;
        for (let y = Math.max(0, Math.floor(cy - radius)); y <= Math.min(L - 1, cy + radius); y++) {
          for (let x = Math.max(0, Math.floor(cx - radius)); x <= Math.min(L - 1, cx + radius); x++) {
            if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > radius) continue;
            const value = brush === 0 ? (uniform(s.lat) < 0.5 ? 1 : -1) : brush;
            s.lat.s[x + L * y] = turnOdd && ((x + y) & 1) === 1 ? -value : value;
          }
        }
      }
      last.current = at;
      redraw();
    },
    (px, py) => {
      const el = latticeRef.current;
      if (!el) return;
      const f = squareIn(el.clientWidth, el.clientHeight, 6);
      last.current = [((px - f.x) / f.side) * L, ((py - f.y) / f.side) * L];
      changed();
    },
  );

  const now = s.trace.length ? s.trace[s.trace.length - 1] : null;
  const chartRef = useCanvas(
    (ctx, w, hh) => {
      const plot = makePlot(w, hh, [0, T_MAX], [-1.08, 1.08], MARGIN);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5], [-1, 0, 1], { xLabel: 'temperature (drag)', yLabel: J < 0 ? 'm, every other turned' : 'm', fmtY: (v) => fixed(v, 0) });
      markTc(ctx, plot);
      const yang = Array.from({ length: 401 }, (_, i): [number, number] => [(ISING_TC * i) / 400, yangMagnetisation((ISING_TC * i) / 400)]);
      for (const sign of [1, -1]) drawCurve(ctx, plot, yang.map(([a, b]): [number, number] => [a, sign * b]), INK.exact, 2, [6, 4]);
      const trail = s.trace.slice(-80);
      drawCurve(ctx, plot, trail.map((p): [number, number] => [p.T, p.m]), INK.muted, 1.5);
      if (now) disc(ctx, plot.x(T), plot.y(now.m), 6, INK.accent);
    },
    [tick, T, J],
  );
  const dragT = useDrag((px) => {
    const el = chartRef.current;
    if (!el) return;
    setT(clamp(Number(makePlot(el.clientWidth, el.clientHeight, [0, T_MAX], [-1, 1], MARGIN).xInv(px).toFixed(2)), 0, T_MAX));
  });

  const traceRef = useCanvas(
    (ctx, w, hh) => {
      const t1 = Math.max(60, s.t);
      const es = s.trace.map((p) => p.e);
      const lo = Math.min(-2.1, ...es) - 0.1;
      const hi = Math.max(1.1, ...es) + 0.1;
      const plot = makePlot(w, hh, [0, t1], [lo, hi], MARGIN);
      drawAxes(ctx, plot, niceTicks(0, t1, w < 420 ? 3 : 5), [-2, -1, 0, 1].filter((v) => v > lo && v < hi), { xLabel: 'sweeps', yLabel: 'per spin', fmtX: (v) => v.toLocaleString('en-US'), fmtY: (v) => fixed(v, 0) });
      if (h === 0) drawCurve(ctx, plot, [[0, onsagerEnergy(T)], [t1, onsagerEnergy(T)]], INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, s.trace.map((p): [number, number] => [p.t, p.e]), INK.energy, 2);
      drawCurve(ctx, plot, s.trace.map((p): [number, number] => [p.t, p.m]), INK.measured, 2);
      label(ctx, 'magnetisation', plot.left + plot.width - 6, plot.top + 10, INK.measured, 'right', SMALL);
      label(ctx, 'energy', plot.left + plot.width - 6, plot.top + plot.height - 10, INK.energy, 'right', SMALL);
    },
    [tick, T, h],
  );

  const exactM = h === 0 ? yangMagnetisation(T) : NaN;
  const near = Math.abs(T / ISING_TC - 1) < 0.03;
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={latticeRef} className="h-[350px] w-full cursor-crosshair touch-none sm:h-[480px]" role="img" aria-label={`A lattice of ${L} by ${L} spins at temperature ${fixed(T, 2)}. Drag to paint.`} {...paint} />
        <div className="grid sm:grid-cols-2 md:grid-cols-1">
          <canvas ref={chartRef} className="h-[235px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Magnetisation against temperature, with Yang’s exact curve. Drag to set the temperature." {...dragT} />
          <canvas ref={traceRef} className="h-[235px] w-full" role="img" aria-label="Magnetisation and energy per spin against time." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p} onClick={() => restart(p)}>
              {p[0].toUpperCase() + p.slice(1)}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1)} onReset={() => restart('hot random')} resetLabel="Start again" />
          <OptionGroup
            options={[
              { value: 1, label: 'Paint up' },
              { value: -1, label: 'Paint down' },
              { value: 0, label: 'Paint at random' },
            ]}
            value={brush}
            onValueChange={setBrush}
            aria-label="What the finger paints"
          />
          <OptionGroup
            options={[
              { value: 1, label: 'Like to agree' },
              { value: -1, label: 'Like to differ' },
            ]}
            value={J}
            onValueChange={(v) => {
              setJ(v);
              restart('hot random', L, v);
            }}
            aria-label="Sign of the coupling"
          />
          {J < 0 && (
            <ToggleButton pressed={turned} onPressedChange={setTurned}>
              Show every other spin turned over
            </ToggleButton>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={SIZES}
            value={L}
            onValueChange={(v) => {
              setL(v);
              restart(s.preset ?? 'hot random', v);
            }}
            aria-label="Size of the lattice"
          />
          <OptionGroup options={SPEEDS} value={speed} onValueChange={setSpeed} aria-label="Speed" />
          <ActionButton onClick={() => setT(ISING_TC)}>Set T to the critical temperature</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature, J/k (critical: 2.269)" value={T} displayValue={fixed(T, 2)} min={0} max={T_MAX} step={0.01} onValueChange={setT} tone="rose" />
          <LabeledSlider
            label="Field h, pushing every spin up (+) or down (−)"
            value={h}
            displayValue={`${h > 0 ? '+' : ''}${fixed(h, 2)} J`}
            min={-1}
            max={1}
            step={0.02}
            onValueChange={(v) => {
              setH(v);
              changed();
            }}
            tone="fuchsia"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={now ? fixed(now.m, 3) : '—'} label={J < 0 ? 'mean spin, every other one turned over, now' : 'magnetisation m: mean spin, now'} />
          <DemoStat value={Number.isFinite(exactM) ? (exactM > 0 ? `±${fixed(exactM, 3)}` : '0') : '—'} label={h === 0 ? 'exact, at rest, for an endless lattice (Yang)' : 'no exact formula is known in a field'} tone="teal" />
          <DemoStat value={now ? `${fixed(now.e, 3)} J` : '—'} label="energy per spin now" tone="orange" />
          <DemoStat value={h === 0 ? `${fixed(onsagerEnergy(T), 3)} J` : '—'} label={h === 0 ? 'exact, at rest (Onsager)' : 'no exact formula is known in a field'} tone="teal" />
        </div>
        <DemoCallout>
          {J < 0
            ? h === 0
              ? 'Now each spin would rather differ from its neighbours, and the cold lattice is a chessboard. Turn over the spins on the black squares and the model is the same one: same energy, same critical temperature. The big patches are chessboards in and out of step.'
              : 'A field pulls both halves of the chessboard the same way. A weak one hardly shows; only beyond 4 J, when it outweighs four neighbours, would every spin follow it.'
            : h !== 0
              ? 'The field makes up every mind at once. Painting a patch against it only delays things: no patch smaller than a certain size survives, though at low temperature a lattice held in the wrong direction can wait a long time for a big enough one to appear.'
              : s.preset === 'a droplet' && T < ISING_TC && !near
                ? 'Each bond across the droplet’s edge costs 2 J, so the edge shortens. The faster a piece of it curves, the faster it moves, and the area falls at a steady rate: the magnetisation climbs along a straight line.'
                : near
                  ? 'At the critical temperature there are patches of every size, patches inside patches, and nothing ever settles. Everything takes a long time here.'
                  : T < ISING_TC
                    ? 'Below 2.269 the lattice makes up its mind. Like patches merge and grow, their boundaries straighten, and in the end one direction has nearly everything, unless two straight walls happen to span the whole picture and get stuck.'
                    : 'Above 2.269 the shaking wins. Neighbours still agree more often than not, so there are patches, but none lasts and the two directions share the lattice equally. Anything you paint dissolves.'}
        </DemoCallout>
        <Legend>
          <Key colour={UP}>spin up</Key>
          <Key colour={DOWN}>spin down</Key>
          <Key colour={INK.exact} dashed>
            exact, for an endless lattice with no field, at rest
          </Key>
        </Legend>
        <DemoNote>
          {UNITS} A sweep is one try per spin, at sites chosen at random, by Metropolis’s rule (next tab). Opposite edges are joined. The rule gives the right balance at rest; the film on the way there is this rule’s own, not that of
          any particular magnet.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
