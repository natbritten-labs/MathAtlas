'use client';

import { useRef, useState } from 'react';
import { FIRE, type Dab, type Field } from '@/lib/pdes/field';
import { FOREST } from '../shared/colours';
import { FieldView, newHandle, type FieldHandle } from '../shared/FieldView';
import type { Look } from '../shared/fieldEngine';
import { arrow, Callout, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, PlayButtons, Row, Scale, Sliders, Stats, useRunning } from '../shared/kit';

const [NX, NY] = [260, 160];
const LOOK: Look = {
  value: (s, at) => s[at],
  glsl: 'return s.x;',
  colours: FOREST,
  relief: 1.5,
  tints: [
    { channel: 0, from: 0, to: 0.0005, colour: [116, 130, 148], alpha: 0.9 },
    { channel: 0, from: 0.3, to: 0.7, colour: [40, 90, 160], alpha: 0.45 },
  ],
};
const DAMP = 0.5;
type Tool = 'light' | 'bare' | 'damp' | 'dry';
const SCENES: Record<string, { name: string; ground: (x: number, y: number) => number }> = {
  even: { name: 'Even forest', ground: () => 1 },
  river: { name: 'A river with a bridge', ground: (x, y) => (Math.abs(x - 150 - 16 * Math.sin(y / 24)) < 6 && Math.abs(y - 48) > 7 ? 0 : 1) },
  valley: { name: 'A damp valley', ground: (x, y) => (Math.abs(y - 80 - 20 * Math.sin(x / 40)) < 26 ? DAMP : 1) },
};
/** A front that eats its way forward: Fisher's equation, with a speed that can be known in advance. */
export function LightFireDemo() {
  const handle = useRef<FieldHandle>(newHandle());
  const [tool, setTool] = useState<Tool>('light');
  const [scene, setScene] = useState('river');
  const [grow, setGrow] = useState(0.12);
  const [spread, setSpread] = useState(1);
  const [wind, setWind] = useState(0);
  const [running, setRunning] = useRunning();
  const [seen, setSeen] = useState({ speed: 0, along: 0, share: 0 });
  const dt = 0.16;
  const best = 2 * Math.sqrt(grow * spread);
  const since = useRef(0);
  const fresh = useRef(0);
  // A spark lit later would mix two histories, and so would a change of the rule: only new ground counts.
  const measure = (h: FieldHandle, frame: number) => {
    since.current += frame;
    if (since.current < 0.5 || !h.engine) return;
    since.current = 0;
    const now = h.steps * dt;
    const { state, material } = h.engine.read();
    let [sum, count, burnt, ground, leeward] = [0, 0, 0, 0, 0];
    const T = (x: number, y: number) => state[4 * (y * NX + x) + 1];
    for (let y = 4; y < NY - 4; y++)
      for (let x = 4; x < NX - 4; x++) {
        const at = 4 * (y * NX + x);
        if (material[at] <= 0) continue;
        ground++;
        if (state[at] > 0.5) burnt++;
        const t = T(x, y);
        if (t <= Math.max(fresh.current, now - 14) || material[at] < 1) continue;
        const [e, w, n, s] = [T(x + 3, y), T(x - 3, y), T(x, y - 3), T(x, y + 3)];
        if (!e || !w || !n || !s) continue;
        const g = Math.hypot(e - w, s - n) / 6;
        if (!(g > 0.05)) continue;
        sum += 1 / g;
        count++;
        if (Math.abs(s - n) < 0.25 * Math.abs(e - w) && e > w) leeward = Math.max(leeward, 1 / g);
      }
    setSeen((old) => ({ speed: count > 12 ? sum / count : old.speed, along: wind && leeward ? leeward : 0, share: ground ? burnt / ground : 0 }));
  };
  const setup = (f: Field) => {
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) f.material[4 * (y * NX + x)] = SCENES[scene].ground(x, y);
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (Math.hypot(x - 46, y - 82) < 4) f.state[4 * (y * NX + x)] = 1;
    fresh.current = 0;
  };
  const brush = (from: [number, number], to: [number, number], first: boolean): Dab | null => {
    const land = { from, to, radius: 5 };
    if (tool === 'light') return first ? { ...land, radius: 3.5, state: [1, 0, 0, 0], stateWeight: [1, 0, 0, 0] } : null;
    if (tool === 'bare') return { ...land, stateWeight: [1, 1, 0, 0], materialWeight: [1, 0, 0, 0] };
    return { ...land, radius: 9, stateWeight: [1, 1, 0, 0], material: [tool === 'damp' ? DAMP : 1, 0, 0, 0], materialWeight: [1, 0, 0, 0] };
  };
  const change = (f: () => void) => {
    f();
    fresh.current = handle.current.steps * dt;
  };
  const done = seen.share > 0.97;
  return (
    <DemoFrame>
      <FieldView
        handle={handle}
        rule={FIRE}
        look={LOOK}
        nx={NX}
        ny={NY}
        setup={setup}
        resetKey={scene}
        params={(step) => [dt * spread, dt * grow, dt * wind, 0, (step + 1) * dt, 1e-9]}
        running={running && !done}
        speed={170}
        most={8}
        still={450}
        label="A forest seen from above"
        brush={brush}
        onFrame={measure}
        overlay={(ctx, w) => {
          if (wind) arrow(ctx, w - 70, 22, w - 70 + 90 * Math.min(0.6, wind), 22, INK.exact, 3);
        }}
      />
      <DemoControls>
        <Legend>
          <Scale colours={FOREST} from="green" to="burnt out" />
          <Key colour="#7482a0" dot>bare ground or water</Key>
          <Key colour="#2f5a7a" dot>damp: half as quick</Key>
        </Legend>
        <Row>
          <OptionGroup aria-label="Brush" options={[{ value: 'light', label: 'Light a fire' }, { value: 'bare', label: 'Clear the ground' }, { value: 'damp', label: 'Damp wood' }, { value: 'dry', label: 'Plant trees' }]} value={tool} onValueChange={setTool} />
          <PlayButtons running={running && !done} onToggle={() => (done ? handle.current.reset() : setRunning(!running))} onReset={() => { setSeen({ speed: 0, along: 0, share: 0 }); handle.current.reset(); setRunning(true); }} resetLabel="New forest" />
          <OptionGroup aria-label="Forest" options={Object.entries(SCENES).map(([value, s]) => ({ value, label: s.name }))} value={scene} onValueChange={(v) => { setSeen({ speed: 0, along: 0, share: 0 }); setScene(v); }} />
        </Row>
        <Sliders>
          <LabeledSlider label="How fast it grows, r" value={grow} min={0.05} max={0.25} step={0.01} displayValue={fmt(grow, 2)} onValueChange={(v) => change(() => setGrow(v))} />
          <LabeledSlider label="How fast it spreads, D" value={spread} min={0.4} max={1.4} step={0.05} displayValue={fmt(spread, 2)} onValueChange={(v) => change(() => setSpread(v))} />
          <LabeledSlider label="Wind" value={wind} min={0} max={0.6} step={0.05} displayValue={wind ? fmt(wind, 2) : 'calm'} onValueChange={(v) => change(() => setWind(v))} />
        </Sliders>
        <Stats>
          <DemoStat value={fmt(best, 2)} label="speed foretold, 2√(rD), in cells for each unit of time" />
          <DemoStat value={seen.speed ? fmt(seen.speed, 2) : '…'} label="speed measured on dry ground, averaged round the front" />
          {wind > 0 && <DemoStat value={seen.along ? fmt(seen.along, 2) : '…'} label={`with the wind; foretold ${fmt(best + wind, 2)}`} />}
          <DemoStat value={`${fmt(100 * seen.share, 0)}%`} label="burnt" />
        </Stats>
        <Callout>
          {done
            ? 'All burnt. Plant some trees, or take a new forest.'
            : wind
              ? 'The wind adds its own speed on one side and takes it away on the other. If it blows faster than the fire can run, the fire makes no way against it.'
              : 'The front takes on one speed and one shape, whatever you lit it with. A round front starts out slower than the forecast and comes up to it as the ring grows.'}
        </Callout>
        <DemoNote>u<sub>t</sub> = DΔu + ru(1 − u) − wind, on {NX} × {NY} cells. Real fires are far more complicated: this is the law of anything that multiplies and wanders, such as an animal in new country. The speed is held down by cells and by ignoring less than a thousand-millionth, by a few per cent.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
