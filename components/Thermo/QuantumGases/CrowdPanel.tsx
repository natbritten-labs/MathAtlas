'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type Hopping, type Kind, canonical, chemicalPotential, createHopping, occupationAt, stepHopping, tallyHopping } from '@/lib/thermo/quantum-gases';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { clipped } from '../Boltzmann/shared';
import { KINDS, KIND_INK, KIND_NAME, heading } from './shared';

/** A crowd on an evenly spaced ladder, hopping; its average numbers beside the exact count and the open formulas. */

const L = 160;
const LEVELS = Array.from({ length: L }, (_, i) => i);
const MARGIN = { left: 48, right: 14, top: 18, bottom: 38 };
const SHOWN = 40;
type View = 'levels' | 'x';
const VIEWS: { value: View; label: string }[] = [
  { value: 'levels', label: 'Level by level' },
  { value: 'x', label: 'All on one axis' },
];
const FORMULA: Record<Kind, string> = { labelled: 'e^{−x}', bosons: '1/(e^x − 1)', fermions: '1/(e^x + 1)' };

export function CrowdPanel() {
  const [kind, setKind] = useState<Kind>('fermions');
  const [N, setN] = useState(20);
  const [T, setT] = useState(2);
  const [view, setView] = useState<View>('levels');
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();

  const exact = useMemo(() => canonical(kind, LEVELS, N, T), [kind, N, T]);
  const mu = useMemo(() => chemicalPotential(kind, LEVELS, N, T), [kind, N, T]);
  const open = useMemo(() => LEVELS.map((e) => occupationAt(kind, (e - mu) / T)), [kind, mu, T]);
  const others = useMemo(() => KINDS.map((k) => ({ k, occupation: canonical(k, LEVELS, N, T).occupation })), [N, T]);

  const key = `${kind} ${N}`;
  const ref = useRef<{ key: string; T: number; hop: Hopping; wait: number } | null>(null);
  if (!ref.current || ref.current.key !== key) ref.current = { key, T, hop: createHopping(kind, N, L, 3), wait: 40 };
  const s = ref.current;
  if (s.T !== T) {
    s.T = T;
    s.wait = 20;
    s.hop.tally.fill(0);
    s.hop.samples = 0;
  }
  const advance = () => {
    stepHopping(s.hop, T, 6000);
    if (s.wait > 0) s.wait--;
    else tallyHopping(s.hop);
    redraw();
  };
  useAnimationLoop(advance, running && visible);

  const ladderRef = useCanvas(
    (ctx, w, h) => {
      heading(ctx, `${N} ${KIND_NAME[kind].toLowerCase()}`, w / 2, KIND_INK[kind]);
      const bottom = h - 12;
      const pitch = (bottom - 28) / SHOWN;
      const { occupation } = s.hop;
      for (let i = 0; i < SHOWN; i++) {
        const y = bottom - i * pitch;
        line(ctx, 14, y, w - 14, y, occupation[i] > 0 ? INK.axis : INK.grid);
        const room = w - 34;
        const step = Math.min(8, room / Math.max(1, occupation[i]));
        for (let k = 0; k < occupation[i]; k++) disc(ctx, w / 2 + (k - (occupation[i] - 1) / 2) * step, y - 2.5, 2.8, KIND_INK[kind]);
      }
      const above = LEVELS.slice(SHOWN).reduce((sum, i) => sum + occupation[i], 0);
      if (above > 0) label(ctx, `${above} higher up`, w / 2, 24, INK.dim, 'center', SMALL);
    },
    [kind, N, T, tick],
  );

  const top = kind === 'fermions' ? 1.25 : Math.max(1, exact.occupation[0], open[0]) * 1.12;
  const chartRef = useCanvas(
    (ctx, w, h) => {
      if (view === 'x') {
        const plot = makePlot(w, h, [-5, 5], [0, 3], MARGIN);
        drawAxes(ctx, plot, [-4, -2, 0, 2, 4], [0, 1, 2, 3], { xLabel: '(energy − μ)/kT', yLabel: 'average number in a level' });
        KINDS.forEach((k) => {
          const pts = Array.from({ length: 401 }, (_, i): [number, number] => {
            const x = -5 + i / 40;
            const n = occupationAt(k, x);
            return [x, n < 12 ? n : NaN];
          });
          drawCurve(ctx, plot, pts, KIND_INK[k], k === kind ? 3 : 1.5, k === kind ? [] : [5, 4]);
        });
        clipped(ctx, plot, () => LEVELS.forEach((e) => disc(ctx, plot.x((e - mu) / T), plot.y(exact.occupation[e]), 2.5, INK.entropy)));
        return;
      }
      const plot = makePlot(w, h, [-0.7, SHOWN], [0, top], MARGIN);
      drawAxes(ctx, plot, [0, 10, 20, 30, 40], niceTicks(0, top, 4), { xLabel: 'level of the ladder', yLabel: 'average number in it' });
      clipped(ctx, plot, () => {
        const half = Math.max(1, plot.width / SHOWN / 2.6);
        ctx.fillStyle = INK.entropy;
        ctx.globalAlpha = 0.75;
        for (let i = 0; i <= SHOWN; i++) ctx.fillRect(plot.x(i) - half, plot.y(exact.occupation[i]), 2 * half, plot.y(0) - plot.y(exact.occupation[i]));
        ctx.globalAlpha = 1;
      });
      others.forEach(({ k, occupation }) => {
        if (k !== kind) drawCurve(ctx, plot, LEVELS.slice(0, SHOWN + 1).map((i): [number, number] => [i, occupation[i]]), KIND_INK[k], 1.25);
      });
      drawCurve(ctx, plot, LEVELS.slice(0, SHOWN + 1).map((i): [number, number] => [i, open[i]]), INK.exact, 2.5, [6, 4]);
      if (s.hop.samples > 0)
        clipped(ctx, plot, () => {
          for (let i = 0; i <= SHOWN; i++) disc(ctx, plot.x(i), plot.y(s.hop.tally[i] / s.hop.samples), 2.5, INK.measured);
        });
      if (kind !== 'labelled' && mu > 0 && mu < SHOWN) line(ctx, plot.x(mu), plot.top, plot.x(mu), plot.top + plot.height, INK.dim, 1, [3, 4]);
    },
    [kind, N, T, view, tick],
  );

  const bottomMeasured = s.hop.samples > 0 ? s.hop.tally[0] / s.hop.samples : NaN;
  const worst = Math.abs(open[0] - exact.occupation[0]);
  return (
    <div ref={watch}>
      <div className="grid grid-cols-[1fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={ladderRef} className="h-[340px] w-full" role="img" aria-label={`${N} ${KIND_NAME[kind].toLowerCase()} hopping on a ladder of levels.`} />
        <canvas ref={chartRef} className="h-[340px] w-full" role="img" aria-label="Average number in each level: simulated, counted exactly, and by the open formula." />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning(!running)}
          onStep={advance}
          onReset={() => {
            ref.current = null;
            redraw();
          }}
        >
          <OptionGroup
            options={KINDS.map((k) => ({ value: k, label: KIND_NAME[k], tone: k === 'labelled' ? ('emerald' as const) : k === 'bosons' ? ('amber' as const) : ('cyan' as const) }))}
            value={kind}
            onValueChange={setKind}
            aria-label="What is counted as one state"
          />
        </SimButtons>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="What to plot" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Particles" value={N} min={2} max={40} onValueChange={setN} />
          <LabeledSlider label="Temperature, in rungs" value={T} displayValue={fixed(T, 1)} min={0.2} max={15} step={0.1} onValueChange={setT} tone="rose" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(bottomMeasured, 2)} / ${fixed(exact.occupation[0], 2)}`} label="in the lowest level: simulated / counted exactly" tone="purple" />
          <DemoStat value={fixed(open[0], 2)} label={`the same by the open formula, ${FORMULA[kind]}`} tone="teal" />
          <DemoStat value={fixed(mu, 2)} label="chemical potential μ, in rungs" />
          <DemoStat value={sig(exact.energy / N, 3)} label="energy per particle, rungs (exact)" tone="orange" />
        </div>
        <DemoCallout>
          {kind === 'fermions'
            ? T < 0.2 * N
              ? 'The bottom levels are full, so nobody down there has anywhere near to hop to. Only the particles within about kT of the top can move. That full stretch with a soft edge is a Fermi sea.'
              : 'Warm enough, the levels thin out and fermions begin to look like any other gas: the rule matters only when places are scarce.'
            : kind === 'bosons'
              ? T < 0.4 * N
                ? `The bottom level has drawn a crowd. The formula makes its number the best guess from an average; with exactly ${N} particles the count differs a little (by ${fixed(worst, 2)} here), and it is the count that the hopping follows.`
                : 'With plenty of levels to choose from, bosons are nearly Boltzmann’s. Cool them and watch the lowest level.'
              : 'Labelled particles ignore one another, and follow Boltzmann’s factor at every level. For real identical particles this is right only when levels greatly outnumber particles, so that nobody ever wants the same one.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>counted exactly</Key>
          {view === 'levels' && <Key colour={INK.measured}>simulated</Key>}
          {view === 'levels' ? (
            <Key colour={INK.exact} dashed>
              open formula
            </Key>
          ) : null}
          {KINDS.filter((k) => view === 'x' || k !== kind).map((k) => (
            <Key key={k} colour={KIND_INK[k]}>
              {KIND_NAME[k].toLowerCase()}
              {view === 'x' ? ' formula' : ''}
            </Key>
          ))}
        </Legend>
        <DemoNote>
          Levels are evenly spaced, as in a trap in one dimension, with k = 1 and energies in rungs. A hop changes the numbers in two levels, accepted by the Metropolis rule, so each set of
          numbers is one state; with labels a particular particle hops. “Counted exactly” sums over every state of exactly {N} particles. The open formula allows the number to vary about {N}, with μ
          chosen to make {N} the average.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
