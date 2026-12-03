'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { RunningMean } from '@/lib/thermo/kinetic';
import { type Spins, createSpins, demagnetised, feltField, flipSpins, magnetisation, spinEntropy, spinRatio } from '@/lib/thermo/partition';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { power, withError } from './shared';

/** Independent spins in a field: tanh, Curie's law, and cooling by taking the field away. */

const SIZES = [
  { value: 16, label: '16 spins' },
  { value: 144, label: '144' },
  { value: 1600, label: '1600' },
];
const B_MAX = 6;
const X_MAX = 3;
/** Coldest bath on offer, as a power of ten of a kelvin. */
const T_COLD = -2;
const LOG_LO = -3;
const LOG_HI = 1;
const MARGIN = { left: 58, right: 12, top: 24, bottom: 38 };
const RESIDUAL = 0.02;
/** Fields whose entropy curves are drawn for comparison, T. */
const FIELDS = [0.1, 1, 5];

export function MagnetPanel() {
  const [n, setN] = useState(144);
  const [B, setB] = useState(1);
  const [T, setT] = useState(1);
  const [insulated, setInsulated] = useState(false);
  const [residualOn, setResidualOn] = useState(true);
  const [running, setRunning] = useState(true);
  const [path, setPath] = useState<[number, number][]>([]);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(29);
  const spins = useRef<Spins | null>(null);
  spins.current ??= createSpins(n, seed.current);
  const found = useRef({ mean: new RunningMean(), settle: 30, at: '', frames: 0, sum: 0 });
  const residual = residualOn ? RESIDUAL : 0;
  const felt = feltField(B, residual);
  const x = spinRatio(felt, T);
  const S = spinEntropy(x);

  // The average starts afresh whenever anything that matters changes.
  const key = `${n} ${x}`;
  if (found.current.at !== key) found.current = { mean: new RunningMean(), settle: 30, at: key, frames: 0, sum: 0 };
  const step = () => {
    if (!spins.current) return;
    const m = flipSpins(spins.current, x, Math.max(2, Math.round(n / 5)));
    if (found.current.settle > 0) found.current.settle--;
    else {
      // Entries far enough apart for most of the spins to have been reset.
      found.current.sum += m;
      if (++found.current.frames >= 10) {
        found.current.mean.add(found.current.sum / found.current.frames);
        found.current.frames = 0;
        found.current.sum = 0;
      }
    }
    redraw();
  };
  useAnimationLoop(step, running && visible);

  const setField = (next: number) => {
    const b = clamp(next, 0, B_MAX);
    if (insulated) {
      const lowest = residual > 0 ? b : Math.max(b, 1e-3);
      const t = demagnetised(T, B, lowest, residual);
      setB(lowest);
      setT(t);
      setPath((old) => [...old.slice(-300), [Math.log10(t), S]]);
    } else {
      setB(b);
    }
  };
  const insulate = (on: boolean) => {
    if (on && felt < 1e-3) setB(1e-3);
    if (!on) setT(clamp(T, 10 ** T_COLD, 10 ** LOG_HI));
    setInsulated(on);
    setPath(on ? [[Math.log10(T), S]] : []);
  };
  const setResidual = (on: boolean) => {
    setResidualOn(on);
    setInsulated(false);
    setPath([]);
  };

  const gridRef = useCanvas(
    (ctx, w, h) => {
      const side = Math.sqrt(n);
      const pitch = Math.min((w - 60) / side, (h - 30) / side);
      const x0 = (w - 40 - pitch * side) / 2;
      const y0 = 22 + (h - 26 - pitch * side) / 2;
      const up = spins.current?.up;
      for (let i = 0; i < n; i++) {
        const cx = x0 + ((i % side) + 0.5) * pitch;
        const cy = y0 + (Math.floor(i / side) + 0.5) * pitch;
        const isUp = up?.[i] === 1;
        if (pitch > 12) arrow(ctx, cx, cy + (isUp ? 1 : -1) * pitch * 0.32, 0, (isUp ? -1 : 1) * pitch * 0.64, isUp ? INK.hot : INK.cold, 1.75);
        else {
          ctx.fillStyle = isUp ? INK.hot : INK.cold;
          ctx.fillRect(cx - pitch * 0.42, cy - pitch * 0.42, pitch * 0.84, pitch * 0.84);
        }
      }
      label(ctx, `field ${sig(B, 3)} T`, w / 2, 11, INK.pressure, 'center', SMALL);
      const length = 12 + (h - 70) * (B / B_MAX);
      arrow(ctx, w - 22, h / 2 + length / 2, 0, -length, INK.pressure, 4);
    },
    [tick, n, B],
  );

  const tanhRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, X_MAX], [0, 1.1], MARGIN);
      drawAxes(ctx, plot, [0, 1, 2, 3], [0, 0.5, 1], { xLabel: 'μB/kT', yLabel: 'magnetisation ÷ most', fmtY: (v) => fixed(v, 1) });
      label(ctx, insulated ? 'insulated: this ratio is stuck' : 'drag to change the field', plot.left + 4, 11, INK.dim, 'left', SMALL);
      const pts = Array.from({ length: 121 }, (_, i): [number, number] => [(X_MAX * i) / 120, magnetisation((X_MAX * i) / 120)]);
      drawCurve(ctx, plot, pts.map(([a]): [number, number] => [a, a]), INK.other, 1.5, [2, 3]);
      drawCurve(ctx, plot, pts, INK.exact, 2.5, [7, 4]);
      const at = Math.min(x, X_MAX);
      line(ctx, plot.x(at), plot.top, plot.x(at), plot.top + plot.height, INK.accentSoft, 2);
      errorDot(ctx, plot, at, found.current.mean.mean, found.current.mean.error, INK.accent, 5);
      disc(ctx, plot.x(at), plot.y(magnetisation(x)), 3, INK.exact);
    },
    [tick, x, insulated],
  );
  const dragTanh = useDrag((px) => {
    const el = tanhRef.current;
    if (!el || insulated) return;
    const want = clamp(makePlot(el.clientWidth, el.clientHeight, [0, X_MAX], [0, 1], MARGIN).xInv(px), 0, X_MAX);
    setField(Math.sqrt(Math.max(0, (want / spinRatio(1, T)) ** 2 - residual ** 2)));
  });

  const entropyRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [LOG_LO, LOG_HI], [0, 0.76], MARGIN);
      drawAxes(ctx, plot, [-3, -2, -1, 0, 1], [0, 0.35, Math.LN2], { xLabel: 'temperature, K', yLabel: 'entropy per spin, k', fmtX: power, fmtY: (v) => (v > 0.6 ? 'ln 2' : fixed(v, 2)) });
      const curve = (b: number, colour: string, width: number, dash: number[]) =>
        drawCurve(
          ctx,
          plot,
          Array.from({ length: 161 }, (_, i): [number, number] => {
            const lt = LOG_LO + ((LOG_HI - LOG_LO) * i) / 160;
            return [lt, spinEntropy(spinRatio(feltField(b, residual), 10 ** lt))];
          }),
          colour,
          width,
          dash,
        );
      FIELDS.forEach((b) => curve(b, 'rgba(148, 163, 184, 0.45)', 1, []));
      FIELDS.forEach((b) => label(ctx, `${b} T`, plot.x(Math.log10(spinRatio(feltField(b, residual), 1) / 1.35)), plot.y(0.2), INK.dim, 'center', SMALL));
      curve(B, INK.entropy, 2.5, []);
      if (path.length > 1) drawCurve(ctx, plot, [...path, [Math.log10(T), S]], INK.accent, 2);
      disc(ctx, plot.x(clamp(Math.log10(T), LOG_LO, LOG_HI)), plot.y(S), 6, INK.accent);
      label(ctx, 'entropy at each field', plot.left + 4, 11, INK.entropy, 'left', SMALL);
    },
    [B, T, residual, path, insulated],
  );

  return (
    <div ref={watch}>
      <div className="grid sm:grid-cols-2 md:grid-cols-3" style={{ background: INK.background }}>
        <canvas ref={gridRef} className="h-[260px] w-full" role="img" aria-label={`${n} spins, up or down, in a field of ${sig(B, 3)} tesla at ${sig(T, 3)} kelvin.`} />
        <canvas ref={tanhRef} className="h-[260px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={`Magnetisation against field over temperature; predicted ${fixed(magnetisation(x), 3)}.`} {...dragTanh} />
        <canvas ref={entropyRef} className="h-[260px] w-full sm:col-span-2 md:col-span-1" role="img" aria-label={`Entropy per spin against temperature; now ${fixed(S, 3)} k.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={SIZES}
            value={n}
            onValueChange={(size) => {
              setN(size);
              seed.current++;
              spins.current = createSpins(size, seed.current);
            }}
            aria-label="How many spins"
          />
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={step}
            onReset={() => {
              setB(1);
              setT(1);
              setInsulated(false);
              setPath([]);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={insulated} onPressedChange={insulate} tone="fuchsia">
            Insulate the spins
          </ToggleButton>
          <ActionButton onClick={() => setField(0.1)} disabled={!insulated || B <= 0.1}>
            Lower the field to 0.1 T
          </ActionButton>
          <ToggleButton pressed={residualOn} onPressedChange={setResidual}>
            Spins feel each other a little
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Applied field" value={B} displayValue={`${sig(B, 3)} T`} min={0} max={B_MAX} step={0.02} onValueChange={setField} tone="fuchsia" />
          <LabeledSlider
            label={insulated ? 'Temperature (insulated: it goes its own way)' : 'Temperature of the bath'}
            value={Math.log10(T)}
            displayValue={T < 0.1 ? `${sig(1000 * T, 3)} mK` : `${sig(T, 3)} K`}
            min={T_COLD}
            max={LOG_HI}
            step={0.01}
            onValueChange={(v) => setT(10 ** v)}
            disabled={insulated}
            tone="rose"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(x, 3)} label="μB/kT, the only thing that matters" tone="teal" />
          <DemoStat value={fixed(magnetisation(x), 3)} label={`magnetisation predicted, tanh(μB/kT). Curie’s straight line says ${x < 1 ? fixed(x, 3) : 'more than 1'}`} tone="teal" />
          <DemoStat value={withError(found.current.mean.mean, found.current.mean.error, (v) => fixed(v, 3))} label={`measured over time, from ${n} spins`} />
          <DemoStat value={`${fixed(S, 3)} k`} label="entropy per spin (at most ln 2 = 0.693)" tone="violet" />
        </div>
        <DemoCallout>
          {insulated
            ? path.length > 1 && T < 0.5
              ? `The spins’ entropy, and so the share pointing each way, has not changed. With a smaller field the same arrangement is what a colder body would have: they are now at ${T < 0.1 ? `${sig(1000 * T, 3)} mK` : `${sig(T, 3)} K`}. Whatever touches them is cooled.`
              : 'No heat can get in or out. Now lower the field slowly, and watch the point slide sideways in the entropy chart: same entropy, other temperature.'
            : x < 0.3
              ? 'kT is far greater than the energy of a spin in the field, so there are nearly as many down as up. The small surplus goes as B/T: Curie’s law, found by Pierre Curie in 1895.'
              : x > 2
                ? 'Nearly every spin has given up its energy to the bath and lies along the field. More field can do no more.'
                : 'Each spin has two states, with the field or against it, and the share against is smaller by e to the minus 2μB/kT. That is all that tanh says.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.hot}>with the field</Key>
          <Key colour={INK.cold}>against it</Key>
          <Key colour={INK.exact} dashed>
            tanh(μB/kT)
          </Key>
          <Key colour={INK.other} dashed>
            Curie’s law, M = μB/kT
          </Key>
          <Key colour={INK.entropy}>entropy at this field</Key>
        </Legend>
        <DemoNote>
          Independent electron spins, μ = one Bohr magneton, in SI units. “Spins feel each other a little” adds a residual field of {RESIDUAL} T at right angles to the applied one, an illustrative
          stand-in for their interactions, which is what stops the cooling from reaching zero; without it T falls in exact proportion to B. At each frame up to a fifth of the spins are reset by a bath at
          the temperature shown; with the spins insulated, the flips stand for their trading energy among themselves. The entropy is the spins’ alone: in a real salt they must also cool the crystal. The magnetisation chart stops at 3.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
