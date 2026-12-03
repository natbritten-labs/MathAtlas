'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { RunningMean } from '@/lib/thermo/kinetic';
import {
  type Hoppers,
  type Levels,
  boxLevels,
  createHoppers,
  crossingTemperature,
  hopLevels,
  measuredThermal,
  occupation,
  oscillatorLevels,
  rotorLevels,
  thermal,
} from '@/lib/thermo/partition';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { clipped, grip, power, withError } from './shared';

/** Build a set of levels, let a crowd hop among them, and read energy, entropy, heat capacity and free energy off one sum. */

type Preset = 'two' | 'spin1' | 'many' | 'built' | 'oscillator' | 'rotor' | 'box';
type Ladder = 'oscillator' | 'rotor' | 'box';
const PRESETS: { value: Preset; label: string }[] = [
  { value: 'two', label: 'Two levels' },
  { value: 'spin1', label: 'Spin 1' },
  { value: 'many', label: 'One low, many high' },
  { value: 'built', label: 'Uneven' },
  { value: 'oscillator', label: 'Oscillator' },
  { value: 'rotor', label: 'Rotor' },
  { value: 'box', label: 'Particle in a box' },
];
const BUILT: Record<Exclude<Preset, Ladder>, Levels> = {
  two: { e: [0, 1], g: [1, 1] },
  spin1: { e: [0, 1, 2], g: [1, 1, 1] },
  many: { e: [0, 2], g: [1, 1000] },
  built: { e: [0, 0.4, 1.1, 1.5, 3], g: [1, 2, 1, 4, 8] },
};
/** Size of the ladder's unit, its smallest and its largest. */
const UNIT: Record<Ladder, { start: number; lo: number; hi: number; second: number }> = {
  oscillator: { start: 1, lo: 0.2, hi: 2, second: 1 },
  rotor: { start: 0.3, lo: 0.1, hi: 1, second: 2 },
  box: { start: 0.2, lo: 0.05, hi: 1, second: 3 },
};
const isLadder = (p: Preset): p is Ladder => p === 'oscillator' || p === 'rotor' || p === 'box';

const T_LO = -1.3;
const T_HI = 1;
const E_TOP = 4;
const COPIES = 200;
const DEGENERACIES = [1, 2, 3, 4, 5, 6, 8, 10, 20, 50, 100, 200, 500, 1000, 10_000, 100_000];
const MOST = 8;
/** The smallest gap kept between two levels. */
const GAP = 0.05;
const PAD = { left: 44, right: 14, top: 24, bottom: 18 };
const CHART = { left: 50, right: 12, top: 22, bottom: 36 };
const GRID = Array.from({ length: 121 }, (_, i) => T_LO + ((T_HI - T_LO) * i) / 120);

interface Run {
  hoppers: Hoppers;
  T: number;
  counts: Float64Array;
  U: RunningMean;
  C: RunningMean;
  /** Frames to skip while the crowd settles. */
  settle: number;
}

function fresh(levels: Levels, T: number, seed: number, at?: Int32Array): Run {
  const hoppers = createHoppers(levels, COPIES, seed);
  // Copies keep their places, as far as those still exist.
  if (at) for (let i = 0; i < COPIES; i++) hoppers.at[i] = Math.min(at[i], levels.e.length - 1);
  return { hoppers, T, counts: new Float64Array(levels.e.length), U: new RunningMean(), C: new RunningMean(), settle: 40 };
}

export function LevelsPanel() {
  const [preset, setPreset] = useState<Preset>('built');
  const [built, setBuilt] = useState<Levels>(BUILT.built);
  const [unit, setUnit] = useState(1);
  const [logT, setLogT] = useState(-0.1);
  const [chosen, setChosen] = useState(1);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(5);

  const T = 10 ** logT;
  const ladder = isLadder(preset);
  const levels = useMemo<Levels>(() => {
    const top = 10 ** T_HI;
    if (preset === 'oscillator') return oscillatorLevels(unit, top);
    if (preset === 'rotor') return rotorLevels(unit, top);
    if (preset === 'box') return boxLevels(unit, top);
    return built;
  }, [preset, unit, built]);
  const t = useMemo(() => thermal(levels, T), [levels, T]);
  const curves = useMemo(() => GRID.map((x) => thermal(levels, 10 ** x)), [levels]);

  const ref = useRef<Run | null>(null);
  if (!ref.current || ref.current.hoppers.levels !== levels || ref.current.T !== T) {
    seed.current++;
    ref.current = fresh(levels, T, seed.current, ref.current?.hoppers.at);
  }
  const s = ref.current;

  const step = (sweeps: number) => {
    hopLevels(s.hoppers, T, sweeps * COPIES);
    if (s.settle > 0) {
      s.settle--;
    } else {
      const o = occupation(s.hoppers);
      for (let i = 0; i < o.length; i++) s.counts[i] += o[i];
      const m = measuredThermal(levels, o);
      s.U.add(m.U);
      s.C.add((m.variance * COPIES) / (COPIES - 1) / (T * T));
    }
    redraw();
  };
  useAnimationLoop(() => step(ladder ? 10 : 3), running && visible);

  const pick = (p: Preset) => {
    setPreset(p);
    if (isLadder(p)) setUnit(UNIT[p].start);
    else {
      setBuilt(BUILT[p]);
      setChosen(Math.min(1, BUILT[p].e.length - 1));
    }
  };

  const yOf = (h: number, e: number) => h - PAD.bottom - (e / E_TOP) * (h - PAD.top - PAD.bottom);
  const now = occupation(s.hoppers);
  const picture = useCanvas(
    (ctx, w, h) => {
      const x0 = PAD.left;
      const width = w - PAD.left - PAD.right - (ladder ? 0 : 26);
      const pitch = 4.2;
      const columns = Math.max(10, Math.floor(width / pitch));
      // All the copies on one level would fill four rows.
      const rows = Math.max(1, Math.ceil((COPIES * 1.02) / columns));
      let above = 0;
      const kT = yOf(h, levels.e[0] + T);
      if (kT > PAD.top) {
        ctx.fillStyle = INK.hotSoft;
        ctx.fillRect(4, kT, 8, yOf(h, levels.e[0]) - kT);
        label(ctx, 'kT', 6, kT - 8, INK.hot, 'left', SMALL);
      }
      levels.e.forEach((e, i) => {
        if (e > E_TOP) {
          above += now[i];
          return;
        }
        const y = yOf(h, e);
        const colour = SERIES[i % SERIES.length];
        ctx.strokeStyle = i === chosen && !ladder ? INK.text : colour;
        ctx.lineWidth = i === chosen && !ladder ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x0 + width, y);
        ctx.stroke();
        for (let k = 0; k < now[i]; k++) disc(ctx, x0 + (Math.floor(k / rows) + 0.5) * pitch, y - 3.5 - (k % rows) * pitch, 1.7, colour);
        const end = x0 + ((COPIES * t.p[i]) / rows) * pitch;
        line(ctx, end, y + 3, end, y - rows * pitch - 3, INK.exact, 2, [4, 2]);
        if (levels.g[i] > 1) label(ctx, `×${levels.g[i]}`, x0 - 4, y, INK.entropy, 'right', SMALL);
        if (!ladder || i === 1) grip(ctx, ladder ? w - PAD.right - 10 : x0 + width + 14, y, colour, i === chosen);
      });
      label(ctx, 'energy', 6, 10, INK.dim, 'left', SMALL);
      if (ladder) label(ctx, above > 0 ? `${above} of ${COPIES} are on levels above the picture` : `${COPIES} copies`, w - 8, 10, INK.dim, 'right', SMALL);
      else label(ctx, `${COPIES} copies; drag the round grips`, w - 8, 10, INK.dim, 'right', SMALL);
    },
    [levels, T, tick, chosen, ladder, t],
  );

  const held = useRef(1);
  const drag = useDrag(
    (_x, y) => {
      const el = picture.current;
      if (!el) return;
      const e = clamp(((el.clientHeight - PAD.bottom - y) / (el.clientHeight - PAD.top - PAD.bottom)) * E_TOP, 0, E_TOP);
      if (isLadder(preset)) {
        const u = UNIT[preset];
        setUnit(clamp(Math.round((e / u.second) * 100) / 100, u.lo, u.hi));
        return;
      }
      const i = held.current;
      const lo = i > 0 ? built.e[i - 1] + GAP : 0;
      const hi = i + 1 < built.e.length ? built.e[i + 1] - GAP : E_TOP;
      const next = clamp(Math.round(e * 50) / 50, lo, Math.max(lo, hi));
      if (next !== built.e[i]) setBuilt({ ...built, e: built.e.map((x, k) => (k === i ? next : x)) });
    },
    (_x, y) => {
      const el = picture.current;
      if (!el || ladder) return;
      let nearest = 0;
      built.e.forEach((e, i) => {
        if (Math.abs(yOf(el.clientHeight, e) - y) < Math.abs(yOf(el.clientHeight, built.e[nearest]) - y)) nearest = i;
      });
      held.current = nearest;
      setChosen(nearest);
    },
  );

  const add = () => {
    // Into the widest space, the top of the picture included.
    const e = [...built.e];
    let at = e.length;
    let wide = E_TOP - e[e.length - 1];
    let where = e[e.length - 1] + wide / 2;
    for (let i = 1; i < e.length; i++) {
      if (e[i] - e[i - 1] > wide) {
        wide = e[i] - e[i - 1];
        at = i;
        where = e[i - 1] + wide / 2;
      }
    }
    setBuilt({ e: [...e.slice(0, at), where, ...e.slice(at)], g: [...built.g.slice(0, at), 1, ...built.g.slice(at)] });
    setChosen(at);
  };
  const remove = () => {
    setBuilt({ e: built.e.filter((_, i) => i !== chosen), g: built.g.filter((_, i) => i !== chosen) });
    setChosen(Math.max(0, chosen - 1));
  };
  const setG = (g: number) => setBuilt({ ...built, g: built.g.map((x, i) => (i === chosen ? g : x)) });

  const total = measuredThermal(levels, s.counts);
  const quantities = [
    { name: 'energy U', colour: INK.energy, of: (x: typeof t) => x.U, measured: s.U.mean, error: s.U.error },
    { name: 'heat capacity C, k', colour: INK.other, of: (x: typeof t) => x.C, measured: s.C.mean, error: s.C.error },
    { name: 'entropy S, k', colour: INK.entropy, of: (x: typeof t) => x.S, measured: total.S, error: NaN },
    { name: 'free energy F = U − TS', colour: INK.free, of: (x: typeof t) => x.F, measured: total.U - T * total.S, error: NaN },
  ];
  const drawQuantity = (which: number) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const quantity = quantities[which];
    const values = curves.map(quantity.of);
    const hi = Math.max(...values, which === 1 ? 0.1 : 0);
    const lo = Math.min(...values);
    // Free energy dives without end when hot: show the part where the levels compete.
    const span = Math.min(E_TOP, levels.e[levels.e.length - 1] - levels.e[0]);
    const floor = which === 3 ? Math.max(lo, levels.e[0] - 1.6 * Math.max(1, span)) : lo;
    const pad = 0.12 * (hi - floor || 1);
    const range: [number, number] = [which === 3 ? floor - pad : 0, hi + pad];
    const plot = makePlot(w, h, [T_LO, T_HI], range, CHART);
    drawAxes(ctx, plot, [-1, 0, 1], niceTicks(range[0], range[1], 4), { xLabel: 'temperature, kT', fmtX: (v) => (v < 0 ? '0.1' : power(v)), fmtY: (v) => sig(v, 3) });
    label(ctx, which === 3 ? `${quantity.name}, now ${fixed(t.F, 2)}` : quantity.name, plot.left + 4, 11, quantity.colour, 'left', SMALL);
    if (which === 3 && levels.e.length <= MOST) {
      levels.e.forEach((e, i) => {
        drawCurve(ctx, plot, GRID.map((x): [number, number] => [x, e - 10 ** x * Math.log(levels.g[i])]), SERIES[i % SERIES.length], 1, [2, 3]);
      });
    }
    line(ctx, plot.x(logT), plot.top, plot.x(logT), plot.top + plot.height, INK.accentSoft, 2);
    drawCurve(ctx, plot, GRID.map((x, i): [number, number] => [x, values[i]]), INK.exact, 2, [6, 4]);
    clipped(ctx, plot, () => errorDot(ctx, plot, logT, quantity.measured, quantity.error, quantity.colour, 4.5));
  };
  const deps = [levels, T, tick];
  const uRef = useCanvas(drawQuantity(0), deps);
  const cRef = useCanvas(drawQuantity(1), deps);
  const sRef = useCanvas(drawQuantity(2), deps);
  const fRef = useCanvas(drawQuantity(3), deps);
  const refs = [uRef, cRef, sRef, fRef];
  const sweepT = useDrag((x) => {
    const el = uRef.current;
    if (el) setLogT(clamp(Math.round(makePlot(el.clientWidth, el.clientHeight, [T_LO, T_HI], [0, 1], CHART).xInv(x) * 50) / 50, T_LO, T_HI));
  });

  const many = !ladder && built.g.length === 2 && built.g[1] >= 50;
  const tCross = many ? crossingTemperature(built.e[1] - built.e[0], built.g[1] / built.g[0]) : Infinity;
  const states = levels.g.reduce((a, b) => a + b, 0);
  const f3 = (v: number) => fixed(v, 3);
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={picture}
          className="h-[300px] w-full cursor-ns-resize touch-none"
          role="img"
          aria-label={`Energy levels with ${COPIES} copies of the system spread over them at kT = ${sig(T, 3)}. Drag a level to move it.`}
          {...drag}
        />
        <div className="grid sm:grid-cols-2">
          {quantities.map((x, i) => (
            <canvas key={x.name} ref={refs[i]} className="h-[190px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={`${x.name} against temperature, with the measured value at kT = ${sig(T, 3)}`} {...sweepT} />
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup options={PRESETS} value={preset} onValueChange={pick} aria-label="Which set of levels" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature, kT (or drag across a chart)" value={logT} displayValue={sig(T, 3)} min={T_LO} max={T_HI} step={0.02} onValueChange={setLogT} tone="rose" />
          {ladder ? (
            <LabeledSlider label="Spacing of the levels" value={unit} displayValue={fixed(unit, 2)} min={UNIT[preset].lo} max={UNIT[preset].hi} step={0.01} onValueChange={setUnit} />
          ) : (
            <LabeledSlider
              label={`States sharing the chosen level (number ${chosen + 1} from the bottom)`}
              value={Math.max(0, DEGENERACIES.indexOf(built.g[chosen]))}
              displayValue={String(built.g[chosen])}
              min={0}
              max={DEGENERACIES.length - 1}
              onValueChange={(i) => setG(DEGENERACIES[i])}
              tone="violet"
            />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => step(1)} onReset={() => { ref.current = null; redraw(); }} resetLabel="Average afresh" />
          {!ladder && (
            <>
              <ActionButton onClick={add} disabled={built.e.length >= MOST}>
                Add a level
              </ActionButton>
              <ActionButton onClick={remove} disabled={built.e.length <= 2}>
                Remove the chosen one
              </ActionButton>
            </>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(t.Z, 4)} label={`Z, the number of states within reach${ladder ? ' (there is no end of them)' : ` (of ${states})`}`} tone="teal" />
          <DemoStat value={f3(t.U)} label={`U from Z; measured ${withError(s.U.mean, s.U.error, f3)}`} tone="orange" />
          <DemoStat value={`${f3(t.C)} k`} label={`C from Z; from the scatter of the copies’ energies, Var(E)/kT²: ${withError(s.C.mean, s.C.error, f3)}`} tone="emerald" />
          <DemoStat value={`${f3(t.S)} k`} label={`S from Z; from the measured shares ${Number.isFinite(total.S) ? f3(total.S) : '—'}`} tone="violet" />
        </div>
        <DemoCallout>
          {many ? (
            <>
              One low state against {built.g[1]} high ones. Cold, the low one wins because it is low. Hot, the many win because they are many, though any one of them is still less likely
              than the low one. The two dotted lines in the last chart, E − kT ln g, cross at kT = {sig(tCross, 3)}, and around there the crowd goes over, with a sharp hump in the heat capacity. That is
              melting in miniature.
            </>
          ) : t.p[0] > 0.985 ? (
            'Nothing but the lowest level is within reach. Z is the number of states it has, and energy, entropy and heat capacity have all gone flat.'
          ) : (preset === 'oscillator' || preset === 'rotor') && t.C > 0.97 && t.Z > 4 ? (
            'kT covers many rungs, and the gaps no longer matter: the heat capacity is k, the classical share.'
          ) : ladder ? (
            'These rungs never end, so Z and the energy keep climbing with temperature. Z counts roughly how many lie within kT of the bottom.'
          ) : t.Z > 0.8 * states ? (
            'Every level is within reach, so Z has nearly counted them all and each state is about equally likely. There is no more energy to take in, and the heat capacity falls away again.'
          ) : (
            'Each dashed mark is where Boltzmann’s factor says a row should end. Heat the crowd and rows fill from the bottom up; drag a level away and it empties. The heat capacity has a hump wherever a level comes within reach.'
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            from Z: expected number on each level, and the curves
          </Key>
          <Key colour={INK.energy}>U</Key>
          <Key colour={INK.other}>C</Key>
          <Key colour={INK.entropy}>S, and states per level (×)</Key>
          <Key colour={INK.free}>F</Key>
        </Legend>
        <DemoNote>
          k = 1, energies in arbitrary units. Each of the {COPIES} copies tries a random level and takes the move with the ratio of the two Boltzmann factors (Metropolis), so that at balance as
          many go up any gap as down it; the dots are in random order along a row. Z is reckoned from the lowest level, so it starts at the number of states there; U and F use the energies as
          drawn. Copies have forgotten the last setting after a few dozen frames, and averaging starts then. Bars and ± are one standard error.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
