'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { R_GAS, ZERO_C } from '@/lib/thermo/constants';
import { type Account, MELTING_HEAT, claimedEngine, conduction, earth, engine, expansion, fallingWeight, finalTemperature, freezing, melting, uphill } from '@/lib/thermo/entropy';
import { INK, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { drawBlocks, drawEarth, drawEngine, drawExpansion, drawFreezer, drawIce, drawUphill, drawWeight } from './ledgerPictures';
import { SMALL, signedSig, useRedraw } from './shared';

/** Choose a process and watch the entropy of each body taking part, and the total. */

type Settings = Record<string, number>;

interface Control {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  show: (v: number) => string;
  tone?: AccentColor;
}

interface Stat {
  value: string;
  label: string;
  tone?: AccentColor;
}

interface Process {
  id: string;
  label: string;
  settings: Settings;
  controls: Control[];
  run: (s: Settings, p: number) => Account;
  stats: (s: Settings, p: number) => Stat[];
  say: (s: Settings) => string;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, s: Settings, p: number, phase: number) => void;
}

const kelvin = (v: number) => `${v} K`;
const celsius = (v: number) => `${fixed(v, 0)} °C`;
const joules = (v: number) => (v >= 1e6 ? `${sig(v / 1e6, 3)} MJ` : v >= 1e3 ? `${sig(v / 1e3, 3)} kJ` : `${sig(v, 3)} J`);
const blocksOf = (s: Settings) => ({ cA: s.cA, tA: s.tA, cB: s.cB, tB: s.tB });
const iceOf = (s: Settings) => ({ mass: s.mass, room: s.room });
const gasOf = (s: Settings) => ({ moles: 1, ratio: s.ratio, share: s.share, T: 300 });
const weightOf = (s: Settings) => ({ mass: s.mass, height: s.height, lake: s.lake });
const freezerOf = (s: Settings) => ({ mass: s.mass, cabinet: s.cabinet, room: s.room, quality: s.quality });
const engineOf = (s: Settings) => ({ hot: s.hot, cold: s.cold, heat: 1000, fraction: s.fraction });
const claimOf = (s: Settings) => ({ hot: s.hot, cold: s.cold, heat: 1000, efficiency: s.efficiency });
const pumpOf = (s: Settings) => ({ hot: s.hot, cold: s.cold, heat: 1000, work: s.work });
const earthOf = (s: Settings) => ({ sun: s.sun, albedo: s.albedo });

const capacity = (key: string, text: string): Control => ({ key, label: text, min: 100, max: 5000, step: 100, show: (v) => `${v} J/K` });
const HOT: Control = { key: 'hot', label: 'Hot', min: 310, max: 1500, step: 10, show: kelvin, tone: 'rose' };
const COLD: Control = { key: 'cold', label: 'Cold', min: 200, max: 300, step: 5, show: kelvin, tone: 'blue' };
const MASS: Control = { key: 'mass', label: 'Mass', min: 0.1, max: 5, step: 0.1, show: (v) => `${fixed(v, 1)} kg` };

const PROCESSES: Process[] = [
  {
    id: 'blocks',
    label: 'Hot block, cold block',
    settings: { cA: 1000, tA: 600, cB: 2000, tB: 300 },
    controls: [
      { key: 'tA', label: 'Temperature of A', min: 200, max: 700, step: 10, show: kelvin, tone: 'rose' },
      { key: 'tB', label: 'Temperature of B', min: 200, max: 700, step: 10, show: kelvin, tone: 'blue' },
      capacity('cA', 'Heat capacity of A'),
      capacity('cB', 'Heat capacity of B'),
    ],
    run: (s, p) => conduction(blocksOf(s), p),
    stats: (s, p) => {
      const r = conduction(blocksOf(s), p);
      return [
        { value: `${fixed(r.a, 1)} K`, label: 'block A now' },
        { value: `${fixed(r.b, 1)} K`, label: 'block B now' },
        { value: `${fixed(finalTemperature(s.cA, s.tA, s.cB, s.tB), 1)} K`, label: 'where both end', tone: 'teal' },
        { value: joules(Math.abs(r.heat)), label: `heat that has crossed, from ${r.heat >= 0 ? 'A to B' : 'B to A'}`, tone: 'rose' },
      ];
    },
    say: (s) =>
      s.tA === s.tB
        ? 'Equal temperatures: no heat crosses, and nothing is gained or lost.'
        : 'The same heat leaves one block and enters the other, but a joule is worth 1/T of entropy, so it counts for more where it is cold. The gain always outweighs the loss. Each bar is C ln(T now ÷ T at the start).',
    draw: (ctx, w, h, s, p, phase) => {
      const r = conduction(blocksOf(s), p);
      drawBlocks(ctx, w, h, s.cA, r.a, s.cB, r.b, p >= 1, phase);
    },
  },
  {
    id: 'ice',
    label: 'Ice in a warm room',
    settings: { mass: 1, room: 20 },
    controls: [MASS, { key: 'room', label: 'The room', min: 0, max: 40, step: 1, show: celsius, tone: 'rose' }],
    run: (s, p) => melting(iceOf(s), p),
    stats: (s, p) => {
      const r = melting(iceOf(s), p);
      return [
        { value: joules(r.heat), label: 'heat taken from the room', tone: 'rose' },
        { value: `${fixed(100 * r.melted, 0)}%`, label: 'melted' },
        { value: celsius(r.water - ZERO_C), label: 'the ice, then the water' },
        { value: `${sig(MELTING_HEAT / ZERO_C, 4)} J/K`, label: 'gained by each kilogram in melting: 334 kJ ÷ 273.15 K', tone: 'teal' },
      ];
    },
    say: (s) =>
      s.room === 0
        ? 'In a room at exactly 0 °C the ice gains just what the room loses. The total stays at zero: the melting is reversible, and it would take for ever.'
        : 'The same joules leave the room and enter the ice. The room gives them up at a higher temperature than the ice receives them, so it loses less entropy than the ice gains.',
    draw: (ctx, w, h, s, p, phase) => {
      const r = melting(iceOf(s), p);
      drawIce(ctx, w, h, r.melted, r.water, s.room + ZERO_C, p >= 1, phase);
    },
  },
  {
    id: 'gas',
    label: 'A gas expands',
    settings: { ratio: 2, share: 0 },
    controls: [
      { key: 'share', label: 'Work done, out of the most possible', min: 0, max: 1, step: 0.05, show: (v) => `${fixed(100 * v, 0)}%`, tone: 'amber' },
      { key: 'ratio', label: 'Times its first volume', min: 1.1, max: 10, step: 0.1, show: (v) => `× ${fixed(v, 1)}` },
    ],
    run: (s, p) => expansion(gasOf(s), p),
    stats: (s, p) => {
      const r = expansion(gasOf(s), p);
      return [
        { value: `× ${fixed(r.volume, 2)}`, label: 'volume, for one mole of ideal gas at 300 K' },
        { value: joules(r.work), label: 'work done by the gas, all of it drawn as heat from outside', tone: 'amber' },
        { value: `${sig(R_GAS * Math.log(s.ratio), 4)} J/K`, label: 'R ln(volume ratio): the gas’s gain, however it expands', tone: 'teal' },
      ];
    },
    say: (s) =>
      s.share === 0
        ? 'Into a vacuum: no work, no heat, and the surroundings never notice. The gas gains all the same, since every molecule has more room. The total is the full R ln(ratio): as irreversible as can be.'
        : s.share === 1
          ? 'Infinitely slowly against a piston: the gas gains as before, and the surroundings lose exactly as much as heat. The total is zero, so the film can be run backwards.'
          : 'The gas’s gain depends only on where it started and ended. Doing some work brings in some heat, so the surroundings lose a little, but less than the gas gains.',
    draw: (ctx, w, h, s, p, phase) => drawExpansion(ctx, w, h, expansion(gasOf(s), p).volume, s.ratio, s.share, p >= 1, phase),
  },
  {
    id: 'weight',
    label: 'A falling weight',
    settings: { mass: 100, height: 20, lake: 10 },
    controls: [
      { key: 'mass', label: 'Mass', min: 1, max: 1000, step: 1, show: (v) => `${v} kg` },
      { key: 'height', label: 'Height', min: 1, max: 100, step: 1, show: (v) => `${v} m` },
      { key: 'lake', label: 'The lake', min: 0, max: 30, step: 1, show: celsius, tone: 'blue' },
    ],
    run: (s, p) => fallingWeight(weightOf(s), p),
    stats: (s, p) => [{ value: joules(fallingWeight(weightOf(s), p).heat), label: 'energy turned to heat in the lake', tone: 'rose' }],
    say: () =>
      'A weight that has merely been lowered has no more arrangements than before: its entropy has not changed. All its energy ends up shared among the molecules of the lake. Nothing forbids the lake from cooling and throwing the weight back, except that the total would fall.',
    draw: (ctx, w, h, s, p) => drawWeight(ctx, w, h, p, s.height, s.lake),
  },
  {
    id: 'freezer',
    label: 'Water in a freezer',
    settings: { mass: 1, cabinet: -18, room: 20, quality: 0.4 },
    controls: [
      MASS,
      { key: 'cabinet', label: 'Inside the freezer', min: -30, max: 0, step: 1, show: celsius, tone: 'blue' },
      { key: 'room', label: 'The room', min: 5, max: 35, step: 1, show: celsius, tone: 'rose' },
      { key: 'quality', label: 'The machine, against Carnot’s', min: 0.1, max: 1, step: 0.05, show: (v) => `${fixed(100 * v, 0)}%` },
    ],
    run: (s, p) => freezing(freezerOf(s), p),
    stats: (s, p) => {
      const r = freezing(freezerOf(s), p);
      return [
        { value: joules(r.heat), label: 'heat taken from the water', tone: 'blue' },
        { value: joules(r.work), label: 'electrical work used', tone: 'amber' },
        { value: joules(r.heat + r.work), label: 'heat given to the room', tone: 'rose' },
      ];
    },
    say: (s) =>
      s.cabinet === 0 && s.quality === 1
        ? 'A perfect machine, and no gap between the water and the cabinet: the room gains exactly what the water loses.'
        : 'There are far fewer ways to be ice than to be water, so the water’s entropy falls, and nothing is broken. The machine passes on more than that to the room, because it had to do work to lift the heat.',
    draw: (ctx, w, h, s, p, phase) => {
      const r = freezing(freezerOf(s), 1);
      drawFreezer(ctx, w, h, p, s.cabinet, s.room, r.work, r.heat, p >= 1, phase);
    },
  },
  {
    id: 'engine',
    label: 'An engine',
    settings: { hot: 800, cold: 300, fraction: 0.6 },
    controls: [HOT, COLD, { key: 'fraction', label: 'Work done, out of Carnot’s limit', min: 0, max: 1, step: 0.05, show: (v) => `${fixed(100 * v, 0)}%`, tone: 'amber' }],
    run: (s, p) => engine(engineOf(s), p),
    stats: (s, p) => {
      const r = engine(engineOf(s), p);
      return [
        { value: joules(r.taken), label: 'heat taken in (1000 J in all)', tone: 'rose' },
        { value: joules(r.work), label: 'work done', tone: 'amber' },
        { value: `${fixed(100 * (1 - s.cold / s.hot), 1)}%`, label: 'Carnot’s limit, 1 − T_c/T_h', tone: 'teal' },
      ];
    },
    say: (s) =>
      s.fraction === 1
        ? 'Carnot’s engine: the cold side gains exactly what the hot side loses. Any more work and the total would turn negative. This is where the limit comes from.'
        : s.fraction === 0
          ? 'No work at all: the heat has simply run downhill, and the total is as large as it can be.'
          : 'The engine itself goes round a cycle, so its own entropy does not change. It has to deliver at least as much to the cold side as was lost by the hot side; a real one delivers more.',
    draw: (ctx, w, h, s, p, phase) => drawEngine(ctx, w, h, s.hot, s.cold, s.fraction * (1 - s.cold / s.hot), true, p >= 1, phase),
  },
  {
    id: 'earth',
    label: 'Life on Earth',
    settings: { sun: 5800, albedo: 0.3 },
    controls: [
      { key: 'sun', label: 'Temperature of the sunlight (same energy)', min: 3000, max: 10000, step: 100, show: kelvin, tone: 'amber' },
      { key: 'albedo', label: 'Sunlight reflected straight back', min: 0, max: 0.8, step: 0.05, show: (v) => `${fixed(100 * v, 0)}%` },
    ],
    run: (s, p) => earth(earthOf(s), p),
    stats: (s) => {
      const r = earth(earthOf(s), 1);
      return [
        { value: `${sig(r.flux, 3)} W/m²`, label: 'sunlight absorbed, averaged over the globe and the day', tone: 'amber' },
        { value: `${fixed(r.glow, 0)} K`, label: 'temperature that sends the same energy out', tone: 'rose' },
        { value: `${fixed(r.photons, 1)} for 1`, label: 'infrared photons sent out for each photon of sunlight', tone: 'teal' },
      ];
    },
    say: (s) => {
      const r = earth(earthOf(s), 1);
      return `The Earth keeps none of the energy: what comes in goes out again, as ${fixed(r.photons, 0)} times as many photons. That enormous export pays for every leaf and every cell. Plants store something like 100 TW of sunlight; making that much order could cost at most about ${sig((100e12 / 5.1e14 / 288) * 86400, 2)} J/K a day for this square metre, against ${sig(r.total, 3)} J/K exported.`;
    },
    draw: (ctx, w, h, s, p, phase) => {
      const r = earth(earthOf(s), 1);
      drawEarth(ctx, w, h, s.sun, r.glow, r.photons, phase);
    },
  },
  {
    id: 'uphill',
    label: 'Try: heat uphill',
    settings: { hot: 320, cold: 270, work: 0 },
    controls: [HOT, COLD, { key: 'work', label: 'Work you put in', min: 0, max: 1500, step: 10, show: (v) => `${v} J`, tone: 'amber' }],
    run: (s, p) => uphill(pumpOf(s), p),
    stats: (s) => [
      { value: '1000 J', label: 'heat moved from the cold body', tone: 'rose' },
      { value: `${fixed(uphill(pumpOf(s), 1).needed, 0)} J`, label: 'least work that brings the total back to zero', tone: 'teal' },
    ],
    say: (s) =>
      uphill(pumpOf(s), 1).total < -1e-9
        ? 'No energy is missing. Yet the total is negative: there would be fewer arrangements afterwards than before. With this many molecules that is not forbidden by any force; it simply does not happen.'
        : 'Enough work, and heat does go uphill: this is a refrigerator, and the hot body gets the work as well. Nothing has been violated.',
    draw: (ctx, w, h, s, p, phase) => drawUphill(ctx, w, h, s.hot, s.cold, s.work, 1000, uphill(pumpOf(s), 1).total >= -1e-9, p >= 1, phase),
  },
  {
    id: 'claim',
    label: 'Try: a better engine',
    settings: { hot: 600, cold: 300, efficiency: 0.75 },
    controls: [HOT, COLD, { key: 'efficiency', label: 'Efficiency you claim', min: 0, max: 1, step: 0.01, show: (v) => `${fixed(100 * v, 0)}%`, tone: 'amber' }],
    run: (s, p) => claimedEngine(claimOf(s), p),
    stats: (s) => [
      { value: joules(1000 * s.efficiency), label: 'work from 1000 J of heat', tone: 'amber' },
      { value: `${fixed(100 * (1 - s.cold / s.hot), 1)}%`, label: 'where the total is zero: Carnot’s limit', tone: 'teal' },
    ],
    say: (s) =>
      claimedEngine(claimOf(s), 1).total < -1e-9
        ? 'The hot side loses entropy with the heat it gives up, and too little heat reaches the cold side to make up for it. At 100% nothing reaches it at all: Kelvin’s impossible engine. Lower the claim until the total is no longer red.'
        : 'This one is allowed. The cold side takes at least as much entropy as the hot side gave up.',
    draw: (ctx, w, h, s, p, phase) => drawEngine(ctx, w, h, s.hot, s.cold, s.efficiency, claimedEngine(claimOf(s), 1).total >= -1e-9, p >= 1, phase),
  },
];

const OPTIONS = PROCESSES.map(({ id, label: text }) => ({ value: id, label: text }));
const SECONDS = 5;

export function LedgerPanel() {
  const [id, setId] = useState(PROCESSES[0].id);
  const [all, setAll] = useState<Record<string, Settings>>(() => Object.fromEntries(PROCESSES.map((p) => [p.id, p.settings])));
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const progress = useRef(0);
  const phase = useRef(0);
  const process = PROCESSES.find((q) => q.id === id) ?? PROCESSES[0];
  const settings = all[process.id];
  const p = progress.current;

  useAnimationLoop((dt) => {
    phase.current = (phase.current + dt) % 1000;
    if (running) {
      progress.current = Math.min(1, progress.current + dt / SECONDS);
      if (progress.current >= 1) setRunning(false);
    }
    redraw();
  }, visible && (running || id === 'earth'));

  const replay = () => {
    progress.current = 0;
    setRunning(true);
  };
  const choose = (next: string) => {
    setId(next);
    replay();
  };
  const change = (key: string, value: number) => {
    setAll((old) => ({ ...old, [process.id]: { ...old[process.id], [key]: value } }));
    if (!running) progress.current = 1;
    redraw();
  };

  const now = process.run(settings, p);
  const end = process.run(settings, 1);
  const scale = Math.max(...end.entries.map((e) => Math.abs(e.gain)), Math.abs(end.total), 1e-12);
  const tiny = 1e-9 * scale;
  const total = Math.abs(now.total) < tiny ? 0 : now.total;
  const broken = end.total < -tiny;
  const perDay = id === 'earth' ? ' per m² per day' : '';

  const pictureRef = useCanvas((ctx, w, h) => process.draw(ctx, w, h, settings, p, phase.current), [tick, id, all]);

  const rows = now.entries.length + 1;
  const barRef = useCanvas(
    (ctx, w, h) => {
      const each = (h - 16) / rows;
      const left = 14;
      const span = w - 28;
      const zero = left + span / 2;
      [...now.entries, { name: 'TOTAL', gain: total }].forEach((e, i) => {
        const isTotal = i === rows - 1;
        const y = 10 + i * each;
        const value = Math.abs(e.gain) < tiny ? 0 : e.gain;
        const colour = isTotal ? (value < 0 ? INK.hot : INK.entropy) : value < 0 ? INK.cold : INK.energy;
        label(ctx, e.name, left, y + 7, isTotal ? colour : INK.text, 'left', isTotal ? undefined : SMALL);
        label(ctx, `${signedSig(value, 4)} J/K`, w - 14, y + 7, colour, 'right');
        const top = y + 18;
        const tall = Math.max(8, Math.min(24, each - 26));
        ctx.fillStyle = INK.grid;
        ctx.fillRect(left, top, span, tall);
        const length = (Math.max(-1, Math.min(1, value / scale)) * span) / 2;
        ctx.fillStyle = colour;
        ctx.fillRect(Math.min(zero, zero + length), top, Math.max(value === 0 ? 0 : 1.5, Math.abs(length)), tall);
        line(ctx, zero, top - 3, zero, top + tall + 3, INK.axis, 1.5);
      });
    },
    [tick, id, all],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[220px] w-full md:h-[260px]" role="img" aria-label={`${process.label}, ${fixed(100 * p, 0)} per cent of the way through`} />
        <canvas
          ref={barRef}
          className="h-[220px] w-full md:h-[260px]"
          role="img"
          aria-label={`Entropy gained so far: ${now.entries.map((e) => `${e.name} ${sig(e.gain, 3)}`).join(', ')}; total ${sig(total, 3)} joules per kelvin`}
        />
      </div>
      <DemoControls>
        <OptionGroup options={OPTIONS} value={id} onValueChange={choose} aria-label="Process" />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!running} onClick={() => (running ? setRunning(false) : p >= 1 ? replay() : setRunning(true))}>
            {running ? 'Pause' : p >= 1 ? 'Run it again' : 'Play'}
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="How far it has gone"
            value={Math.round(100 * p)}
            displayValue={`${fixed(100 * p, 0)}%`}
            min={0}
            max={100}
            onValueChange={(v) => {
              progress.current = v / 100;
              setRunning(false);
              redraw();
            }}
          />
          {process.controls.map((c) => (
            <LabeledSlider key={`${id}-${c.key}`} label={c.label} value={settings[c.key]} displayValue={c.show(settings[c.key])} min={c.min} max={c.max} step={c.step} tone={c.tone} onValueChange={(v) => change(c.key, v)} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${signedSig(total, 4)} J/K`} label={`total entropy gained so far${perDay}`} tone="violet" alarming={broken} />
          {process.stats(settings, p).map((q) => (
            <DemoStat key={q.label} value={q.value} label={q.label} tone={q.tone} />
          ))}
        </div>
        <DemoCallout tone={broken ? 'rose' : undefined}>{process.say(settings)}</DemoCallout>
        <Legend>
          <Key colour={INK.energy}>gains entropy</Key>
          <Key colour={INK.cold}>loses entropy</Key>
          <Key colour={INK.entropy}>total</Key>
          <Key colour={INK.hot}>total below zero: does not happen</Key>
        </Legend>
        <DemoNote>
          Joules per kelvin throughout; divide by k = 1.38 × 10⁻²³ J/K to count in natural logarithms of arrangements. Rooms, lakes and reservoirs are so large that
          their temperatures do not change; heat capacities are taken as constant; the gas is ideal. Thermal light of energy E at temperature T carries an entropy of
          4E/3T; the Earth is treated as a black body at one temperature, and the sunlight as not spread out or scattered on its way.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
