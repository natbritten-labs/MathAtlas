'use client';

import React, { useRef, useState } from 'react';
import { makeRng } from '@/lib/mechanics/numerics';
import { FLAME, QUANTUM, UNMIX, type Dab, type Field, type Rule } from '@/lib/pdes/field';
import { spacing } from '@/lib/pdes/patterns';
import { EMBER, NERVE, REEF } from '../shared/colours';
import { FieldView, newHandle, type FieldHandle } from '../shared/FieldView';
import type { Look } from '../shared/fieldEngine';
import { Callout, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Key, LabeledSlider, Legend, OptionGroup, PlayButtons, Row, Scale, Stats, useRunning } from '../shared/kit';

const [NX, NY] = [256, 128];
/** Column of the wall with two gaps. */
const WALL = 122;
interface Member {
  name: string;
  law: React.ReactNode;
  rule: Rule;
  look: Look;
  params: readonly number[];
  speed: number;
  most: number;
  still: number;
  dt: number;
  scale: [string, string];
  text: string;
  dab: (from: [number, number], to: [number, number]) => Dab;
  setup: (f: Field, seed: number, knob: number) => void;
  knob?: { label: string; min: number; max: number; first: number };
}
const each = (f: Field, g: (x: number, y: number) => [number, number, number]) => {
  for (let y = 0; y < f.ny; y++)
    for (let x = 0; x < f.nx; x++) {
      const [a, b, m] = g(x, y);
      f.state.set([a, b, a * a + b * b, 0], 4 * (y * f.nx + x));
      f.material.set([m, 0, 0, (x % 2) + 2 * (y % 2)], 4 * (y * f.nx + x));
    }
};
const MEMBERS: Record<string, Member> = {
  quantum: {
    name: 'Schrödinger', law: <>i u<sub>t</sub> = −Δu + V u</>, rule: QUANTUM, params: [0.28, 0.28], speed: 240, most: 7, still: 190, dt: 0.28,
    look: { value: (s, at) => 1.05 * Math.sqrt(Math.max(0, s[at + 2])), glsl: 'return 1.05 * sqrt(max(0.0, s.z));', colours: NERVE, tints: [{ channel: 0, from: 0.5, to: 9, colour: [148, 163, 184], alpha: 0.85 }] },
    scale: ['nowhere', 'likely here'],
    text: 'One particle, spread out as a wave, meets a wall with two gaps. Brightness tells how likely it is to be found at each place. The total chance stays 1, however wildly the wave breaks up. Paint walls in its way.',
    dab: (from, to) => ({ from, to, radius: 3, material: [3, 0, 0, 0], materialWeight: [1, 0, 0, 0] }),
    knob: { label: 'Momentum of the particle', min: 0.3, max: 1.1, first: 0.8 },
    setup: (f, _seed, k) => each(f, (x, y) => {
      const size = Math.exp(-((x - 62) ** 2) / 420 - ((y - 63.5) ** 2) / 520);
      const wall = x < 2 || x > NX - 3 || y < 2 || y > NY - 3 || (Math.abs(x - WALL) < 2.5 && ![52, 75].some((q) => Math.abs(y - q) < 5));
      return [size * Math.cos(k * x), size * Math.sin(k * x), wall ? 3 : 0];
    }),
  },
  unmix: {
    name: 'Cahn–Hilliard', law: <>u<sub>t</sub> = Δ(u<sup>3</sup> − u − ½Δu)</>, rule: UNMIX, params: [0.03, 0.5], speed: 3000, most: 56, still: 12000, dt: 0.03,
    look: { value: (s, at) => 0.5 + 0.42 * s[at], glsl: 'return 0.5 + 0.42 * s.x;', colours: REEF, relief: 3 },
    scale: ['one metal', 'the other'],
    text: 'A hot, even mixture of two metals has been cooled. Now each prefers its own kind, and they part. Small drops dissolve and feed the large ones, so the pattern grows coarser for ever, and slower and slower.',
    dab: (from, to) => ({ from, to, radius: 6, state: [1, 0, 0, 0], stateWeight: [1, 0, 0, 0] }),
    knob: { label: 'Balance of the two', min: -0.5, max: 0.5, first: 0 },
    setup: (f, seed, k) => {
      const r = makeRng(seed);
      each(f, () => [k + 0.16 * (r.uniform() - 0.5), 0, 0]);
    },
  },
  // Its average sinks until the slight pull back to 0 holds it, near −135. The start and the colours allow for that.
  flame: {
    name: 'Kuramoto–Sivashinsky', law: <>u<sub>t</sub> = −Δu − Δ<sup>2</sup>u − ½|∇u|<sup>2</sup></>, rule: FLAME, params: [0.02, 0.8, 0.0025, 0.9995], speed: 2600, most: 48, still: 9000, dt: 0.025,
    look: { value: (s, at) => 0.5 + 0.03 * (s[at] + 134), glsl: 'return 0.5 + 0.03 * (s.x + 134.0);', colours: EMBER, relief: 9 },
    scale: ['behind', 'ahead'],
    text: 'A sheet of flame seen from the front. Its cells split, merge and never come to rest. The equation holds nothing random, and still nobody can foretell the picture for long.',
    dab: (from, to) => ({ from, to, radius: 7, state: [1.5, 0, 0, 0], stateWeight: [1, 0, 0, 0], add: true }),
    setup: (f, seed) => {
      const r = makeRng(seed);
      each(f, () => [-150 + 6 * (r.uniform() - 0.5), 0, 0]);
    },
  },
};
/** Three relatives of the heat and wave equations, each alive in its own way. */
export function FamilyAlbumDemo() {
  const handle = useRef<FieldHandle>(newHandle());
  const [who, setWho] = useState('quantum');
  const [knob, setKnob] = useState(0.8);
  const [running, setRunning] = useRunning();
  const [seen, setSeen] = useState({ time: 0, main: 0, first: 0, through: 0 });
  const seed = useRef(7);
  const since = useRef(0);
  const m = MEMBERS[who];
  const measure = (h: FieldHandle, frame: number) => {
    since.current += frame;
    if (since.current < 0.5 || !h.engine) return;
    since.current = 0;
    const { state } = h.engine.read();
    let [main, through] = [0, 0];
    if (who === 'quantum')
      for (let i = 0; i < state.length; i += 4) {
        const chance = state[i] ** 2 + state[i + 1] ** 2;
        main += chance;
        if ((i / 4) % NX > WALL + 2) through += chance;
      }
    else {
      const u = state.filter((_, i) => i % 4 === 0);
      main = who === 'unmix' ? spacing(u, NX, NY).spacing : u.reduce((a, b) => Math.max(a, b), -Infinity) - u.reduce((a, b) => Math.min(a, b), Infinity);
    }
    setSeen((s) => ({ time: h.steps * m.dt, main, first: s.first || main, through }));
  };
  const clear = () => setSeen({ time: 0, main: 0, first: 0, through: 0 });
  return (
    <DemoFrame>
      <FieldView
        key={who}
        handle={handle}
        rule={m.rule}
        look={m.look}
        nx={NX}
        ny={NY}
        setup={(f) => m.setup(f, seed.current, knob)}
        resetKey={`${who} ${knob}`}
        params={m.params}
        running={running}
        speed={m.speed}
        most={m.most}
        still={m.still}
        label={`${m.name}’s equation at work`}
        brush={m.dab}
        onFrame={measure}
      />
      <div className="border-t bg-[#0a0a1a] px-3 py-4 text-center font-serif text-xl text-white">{m.law}</div>
      <DemoControls>
        <Legend>
          <Scale colours={m.look.colours} from={m.scale[0]} to={m.scale[1]} />
          {who === 'quantum' && <Key colour="#94a3b8" dot>wall</Key>}
        </Legend>
        <Row>
          <OptionGroup aria-label="Equation" options={Object.entries(MEMBERS).map(([value, q]) => ({ value, label: q.name }))} value={who} onValueChange={(v) => { setWho(v); setKnob(MEMBERS[v].knob?.first ?? 0); clear(); }} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { seed.current++; clear(); handle.current.reset(); }} resetLabel="Start again" />
        </Row>
        {m.knob && <LabeledSlider label={m.knob.label} value={knob} min={m.knob.min} max={m.knob.max} step={0.05} displayValue={fmt(knob, 2)} onValueChange={(v) => { setKnob(v); clear(); }} />}
        <Stats>
          <DemoStat value={fmt(seen.time, 0)} label="time" />
          <DemoStat value={!seen.main ? '…' : who === 'quantum' ? `${fmt((100 * seen.main) / seen.first, 1)}%` : fmt(seen.main, 1)} label={who === 'quantum' ? 'of the total chance is still there' : who === 'unmix' ? 'commonest spacing, in cells' : 'from the hindmost place to the foremost'} />
          {who === 'quantum' && <DemoStat value={seen.main ? `${fmt((100 * seen.through) / seen.main, 1)}%` : '…'} label="chance of finding it beyond the gaps" />}
        </Stats>
        <Callout>{m.text}</Callout>
        <DemoNote>{NX} × {NY} cells whose opposite edges are joined{who === 'quantum' ? ', with a wall round the rim' : ''}. {who === 'quantum' ? 'The numbers u are complex; short waves run a little too slowly on the grid. Walls have a finite height, so a trace leaks through them. Every step only turns pairs of these numbers against each other, so the total chance changes by nothing but rounding.' : who === 'unmix' ? 'Paint on it to disturb it.' : 'The front also moves as a whole; that motion is held back by a slight pull and not shown. Paint on it to disturb it.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
