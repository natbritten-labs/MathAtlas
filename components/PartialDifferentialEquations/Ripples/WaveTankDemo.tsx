'use client';

import { useRef, useState } from 'react';
import { WAVE, type Dab, type Field } from '@/lib/pdes/field';
import { EMBER, WATER } from '../shared/colours';
import { FieldView, newHandle, type FieldHandle } from '../shared/FieldView';
import type { Look } from '../shared/fieldEngine';
import { ActionButton, Callout, DemoControls, DemoFrame, DemoNote, INK, Key, LabeledSlider, Legend, OptionGroup, PlayButtons, Row, Scale, Sliders, useRunning } from '../shared/kit';

const [NX, NY] = [264, 165];
const GLASS = 0.42;
const tints: Look['tints'] = [
  { channel: 0, from: 0, to: 0.0005, colour: [120, 132, 150], alpha: 1 },
  { channel: 0, from: 0.3, to: 0.6, colour: [255, 255, 255], alpha: 0.13 },
  { channel: 2, from: 0.5, to: 1.5, colour: [251, 191, 36], alpha: 0.9 },
];
const HEIGHT: Look = { value: (s, at) => 0.5 + 0.42 * s[at], glsl: 'return 0.5 + 0.42 * s.x;', colours: WATER, relief: 9, tints };
const BRIGHT: Look = { value: (s, at) => 1 - Math.exp(-9 * s[at + 2]), glsl: 'return 1.0 - exp(-9.0 * s.z);', colours: EMBER, tints };
type Tool = 'drop' | 'wall' | 'glass' | 'source' | 'water';
const TOOLS: { value: Tool; label: string }[] = [
  { value: 'drop', label: 'Drop' },
  { value: 'wall', label: 'Wall' },
  { value: 'glass', label: 'Shallows' },
  { value: 'source', label: 'Bobbing float' },
  { value: 'water', label: 'Clear away' },
];
/** Square of the speed by place (0 is a wall), and where floats bob. */
type Scene = (x: number, y: number) => { c?: number; bob?: boolean };
const line = (x: number, y: number) => ({ bob: Math.abs(x - 14) < 1 && y > 12 && y < NY - 13 });
const SCENES: Record<string, { name: string; at: Scene }> = {
  lens: { name: 'A lens', at: (x, y) => ({ ...line(x, y), c: Math.hypot(x - 116, y - 82.5) < 62 && Math.hypot(x - 32, y - 82.5) < 62 ? GLASS : 1 }) },
  slits: { name: 'Two gaps', at: (x, y) => ({ ...line(x, y), c: Math.abs(x - 80) < 3 && ![60, 105].some((q) => Math.abs(y - q) < 6) ? 0 : 1 }) },
  dish: { name: 'A dish', at: (x, y) => ({ bob: Math.hypot(x - 90, y - 82.5) < 2.2, c: (x < 42 + (y - 82.5) ** 2 / 192 && x > 36 + (y - 82.5) ** 2 / 192 && Math.abs(y - 82.5) < 62) ? 0 : 1 }) },
  harbour: { name: 'A harbour', at: (x, y) => ({ ...line(x, y), c: (Math.abs(x - 130) < 4 && Math.abs(y - 60) > 9) || (Math.abs(x - 205) < 3 && y < 95) ? 0 : 1 }) },
  open: { name: 'Open water', at: () => ({}) },
};
const make = (at: Scene) => (f: Field) => {
  for (let y = 0; y < f.ny; y++)
    for (let x = 0; x < f.nx; x++) {
      const { c = 1, bob = false } = at(x, y);
      const near = Math.min(x, y, f.nx - 1 - x, f.ny - 1 - y);
      f.material.set([c, near < 14 ? 0.16 * ((14 - near) / 14) ** 2 : 0, bob ? 1 : 0, 0], 4 * (y * f.nx + x));
    }
};
/** Courant's number squared. */
const PACE = 0.42;
/** A tank in which the reader builds walls, gaps, shallows and floats while waves run through it. */
export function WaveTankDemo() {
  const handle = useRef<FieldHandle>(newHandle());
  const [scene, setScene] = useState('lens');
  const [tool, setTool] = useState<Tool>('drop');
  const [view, setView] = useState<'height' | 'bright'>('height');
  const [size, setSize] = useState(4);
  const [wave, setWave] = useState(14);
  const [running, setRunning] = useRunning();
  // The turn for each step that gives waves of this length on this grid.
  const turn = 2 * Math.asin(Math.min(1, Math.sqrt(PACE) * Math.sin(Math.PI / wave)));
  const phase = useRef(0);
  const brush = (from: [number, number], to: [number, number], first: boolean): Dab | null => {
    const water = { from, to, radius: size };
    switch (tool) {
      case 'drop': return first || Math.hypot(to[0] - from[0], to[1] - from[1]) > 1 ? { from, to, radius: 6, state: [0.9, 0.9, 0, 0], stateWeight: [1, 1, 0, 0], add: true } : null;
      case 'wall': return { ...water, stateWeight: [1, 1, 0, 0], materialWeight: [1, 0, 1, 0] };
      case 'glass': return { ...water, material: [GLASS, 0, 0, 0], materialWeight: [1, 0, 1, 0] };
      case 'source': return { ...water, radius: 1.6, material: [1, 0, 1, 0], materialWeight: [1, 0, 1, 0] };
      default: return { ...water, material: [1, 0, 0, 0], materialWeight: [1, 0, 1, 0] };
    }
  };
  return (
    <DemoFrame>
      <FieldView
        handle={handle}
        rule={WAVE}
        look={view === 'height' ? HEIGHT : BRIGHT}
        nx={NX}
        ny={NY}
        setup={(f) => {
          phase.current = 0;
          make(SCENES[scene].at)(f);
        }}
        resetKey={scene}
        params={() => {
          phase.current += turn;
          return [PACE, 0.75 * Math.sin(phase.current) * Math.min(1, phase.current / 6)];
        }}
        running={running}
        speed={260}
        most={8}
        still={700}
        label="A tank of water seen from above"
        brush={brush}
      />
      <DemoControls>
        <Legend>
          {view === 'height' ? <Scale colours={WATER} from="trough" to="crest" /> : <Scale colours={EMBER} from="calm" to="strong waves" />}
          <Key colour="#78849a" dot>wall</Key>
          <Key colour="rgba(255,255,255,.55)" dot>shallows: waves run at {Math.round(100 * Math.sqrt(GLASS))}% of the speed</Key>
          <Key colour={INK.start} dot>float</Key>
        </Legend>
        <OptionGroup aria-label="Paint with" options={TOOLS} value={tool} onValueChange={setTool} />
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => handle.current.reset()} resetLabel="Start again" />
          <OptionGroup aria-label="Colours show" options={[{ value: 'height', label: 'The water' }, { value: 'bright', label: 'How strong the waves are' }]} value={view} onValueChange={setView} />
          <ActionButton onClick={() => handle.current.engine?.dab({ from: [NX / 2, NY / 2], to: [NX / 2, NY / 2], radius: 7, state: [1.4, 1.4, 0, 0], stateWeight: [1, 1, 0, 0], add: true })}>Drop in the middle</ActionButton>
        </Row>
        <OptionGroup aria-label="Scene" options={Object.entries(SCENES).map(([value, s]) => ({ value, label: s.name }))} value={scene} onValueChange={setScene} />
        <Sliders>
          <LabeledSlider label="Length of the waves from the floats" value={wave} min={8} max={40} step={1} displayValue={`${wave} cells`} onValueChange={setWave} />
          <LabeledSlider label="Size of the brush" value={size} min={2} max={16} step={1} onValueChange={setSize} />
        </Sliders>
        <Callout>
          {{
            lens: 'Waves slow down over the shallows, and the thick middle holds them back longest. The straight crests come out bent and run together behind it. Nobody told the water about lenses: each cell only looks at its neighbours.',
            slits: 'Behind the wall the two gaps act as two new floats. Where their waves arrive in step the water swings, and in the directions between it stays calm.',
            dish: 'The float sits at the focus of the dish. Half of its rings strike the curved wall and leave as straight crests, all facing the same way.',
            harbour: 'Long waves turn the corner into the harbour more easily than short ones. Try both, then add a wall of your own to keep the boats safe.',
            open: 'Drop something in, or paint walls and floats to build your own tank.',
          }[scene]}
        </Callout>
        <DemoNote>A grid of {NX} × {NY} cells obeys u<sub>tt</sub> = ∇·(c<sup>2</sup>∇u). Waves shorter than about ten cells run a little too slowly on it. The rim of the tank swallows waves, and walls throw them back.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
