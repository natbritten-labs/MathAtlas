'use client';

import { useRef, useState } from 'react';
import { makeRng } from '@/lib/mechanics/numerics';
import { GRAY_SCOTT, type Dab, type Field } from '@/lib/pdes/field';
import { REEF } from '../shared/colours';
import { FieldView, newHandle, type FieldHandle } from '../shared/FieldView';
import type { Look } from '../shared/fieldEngine';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, disc, fmt, INK, label, LabeledSlider, Legend, OptionGroup, PlayButtons, Row, Scale, Sliders, useRunning } from '../shared/kit';

const [NX, NY] = [320, 200];
const F: [number, number] = [0.01, 0.08];
const K: [number, number] = [0.044, 0.068];
const LOOK: Look = { value: (s, at) => 2.3 * s[at + 1], glsl: 'return 2.3 * s.y;', colours: REEF, relief: 5 };
const PLACES: { name: string; f: number; k: number }[] = [
  { name: 'Dividing cells', f: 0.0367, k: 0.0649 },
  { name: 'Coral', f: 0.0545, k: 0.062 },
  { name: 'Steady spots', f: 0.03, k: 0.062 },
  { name: 'Long worms', f: 0.078, k: 0.061 },
  { name: 'Unrest', f: 0.022, k: 0.051 },
  { name: 'Holes', f: 0.039, k: 0.058 },
];
/** Every rule of one family at once: each place in the picture obeys its own numbers. */
export function RuleMapDemo() {
  const handle = useRef<FieldHandle>(newHandle());
  const [view, setView] = useState<'map' | 'dish'>('map');
  const [rule, setRule] = useState({ f: PLACES[0].f, k: PLACES[0].k });
  const [running, setRunning] = useRunning();
  const seed = useRef(3);
  const setup = (f: Field) => {
    const r = makeRng(seed.current);
    for (let y = 0; y < NY; y++)
      for (let x = 0; x < NX; x++) {
        const at = 4 * (y * NX + x);
        f.state.set([1, 0, 0, 0], at);
        f.material.set(view === 'map' ? [1 - (y + 0.5) / NY, (x + 0.5) / NX, 0, 0] : [0, 0, 0, 0], at);
      }
    const seeds = view === 'map' ? 420 : 14;
    for (let q = 0; q < seeds; q++) {
      const [cx, cy, size] = [Math.floor(r.uniform() * NX), Math.floor(r.uniform() * NY), 4];
      for (let y = Math.max(0, cy - size); y < Math.min(NY, cy + size); y++)
        for (let x = Math.max(0, cx - size); x < Math.min(NX, cx + size); x++) if (Math.hypot(x - cx, y - cy) < size) f.state.set([0.5, 0.25 + 0.1 * r.uniform(), 0, 0], 4 * (y * NX + x));
    }
  };
  const known = PLACES.find((p) => Math.abs(p.f - rule.f) < 4e-4 && Math.abs(p.k - rule.k) < 2e-4);
  const brush = (from: [number, number], to: [number, number]): Dab | null => {
    if (view === 'dish') return { from, to, radius: 5, state: [0.5, 0.3, 0, 0], stateWeight: [1, 1, 0, 0] };
    setRule({ f: clamp(F[1] - ((to[1] + 0.5) / NY) * (F[1] - F[0]), ...F), k: clamp(K[0] + ((to[0] + 0.5) / NX) * (K[1] - K[0]), ...K) });
    return null;
  };
  const params = view === 'map' ? [0.16, 0.08, F[0], K[0], F[1] - F[0], K[1] - K[0]] : [0.16, 0.08, rule.f, rule.k, 0, 0];
  return (
    <DemoFrame>
      <FieldView
        handle={handle}
        rule={GRAY_SCOTT}
        look={LOOK}
        nx={NX}
        ny={NY}
        setup={setup}
        resetKey={view}
        params={params}
        running={running}
        speed={1900}
        most={32}
        still={9000}
        label={view === 'map' ? 'A map of rules: each place follows its own' : 'A dish in which one rule holds everywhere'}
        brush={brush}
        overlay={(ctx, w, h) => {
          if (view !== 'map') return;
          const [x, y] = [((rule.k - K[0]) / (K[1] - K[0])) * w, ((F[1] - rule.f) / (F[1] - F[0])) * h];
          ctx.strokeStyle = INK.start;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(x, y, 11, 0, 2 * Math.PI);
          ctx.stroke();
          disc(ctx, x, y, 2.5, INK.start);
          label(ctx, 'more food ↑', 8, 14, INK.text);
          label(ctx, 'faster decay →', w - 8, h - 12, INK.text, 'right');
        }}
      />
      <DemoControls>
        <Legend>
          <Scale colours={REEF} from="food only" to="much of the eater" />
        </Legend>
        <Row>
          <OptionGroup aria-label="Show" options={[{ value: 'map', label: 'Map of rules' }, { value: 'dish', label: 'One rule in a whole dish' }]} value={view} onValueChange={setView} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { seed.current++; handle.current.reset(); }} resetLabel="Sprinkle anew" />
          <ActionButton onClick={() => handle.current.advance(3000)}>Skip ahead</ActionButton>
        </Row>
        <Row>
          {PLACES.map((p) => (
            <ActionButton key={p.name} onClick={() => { setRule({ f: p.f, k: p.k }); setRunning(true); if (view === 'dish') handle.current.reset(); else setView('dish'); }}>{p.name}</ActionButton>
          ))}
        </Row>
        <Sliders>
          <LabeledSlider label="Food, F" value={rule.f} min={F[0]} max={F[1]} step={0.0001} displayValue={fmt(rule.f, 4)} onValueChange={(f) => setRule({ ...rule, f })} />
          <LabeledSlider label="Decay, k" value={rule.k} min={K[0]} max={K[1]} step={0.0001} displayValue={fmt(rule.k, 4)} onValueChange={(k) => setRule({ ...rule, k })} />
        </Sliders>
        <Callout>
          {view === 'map'
            ? 'Every point of this picture runs its own rule. Most of the map is dead, or evenly full. Life of any interest keeps to a narrow band between. Tap a spot you like, then give it a whole dish.'
            : known?.name === 'Dividing cells'
              ? 'One spot grows, pinches in the middle and becomes two. Nothing tells it to divide. Once the dish is full, each has just the room it needs.'
              : 'Paint in the dish to feed it more of the eater, and move a slider a hair to see how close another kind of life is.'}
        </Callout>
        <DemoNote>u<sub>t</sub> = D<sub>u</sub>Δu − uv<sup>2</sup> + F(1 − u) and v<sub>t</sub> = D<sub>v</sub>Δv + uv<sup>2</sup> − (F + k)v, on {NX} × {NY} cells with D<sub>u</sub> = 0.16 and D<sub>v</sub> = 0.08. In the map, neighbours with slightly different rules mix a little.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
