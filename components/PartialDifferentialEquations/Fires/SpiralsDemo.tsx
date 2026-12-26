'use client';

import { useRef, useState } from 'react';
import { EXCITABLE, type Dab, type Field } from '@/lib/pdes/field';
import { NERVE } from '../shared/colours';
import { FieldView, newHandle, type FieldHandle } from '../shared/FieldView';
import type { Look } from '../shared/fieldEngine';
import { ActionButton, Callout, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Key, LabeledSlider, Legend, OptionGroup, Panel, PlayButtons, Row, Scale, Stage, Stats, chart, INK, useRunning } from '../shared/kit';

const [NX, NY] = [240, 150];
const [H, DT] = [0.5, 0.01];
const LOOK: Look = {
  value: (s, at) => 0.12 + 0.85 * s[at] - 0.22 * s[at + 1],
  glsl: 'return 0.12 + 0.85 * s.x - 0.22 * s.y;',
  colours: NERVE,
  relief: 1.6,
  tints: [{ channel: 0, from: 0, to: 0.0005, colour: [100, 116, 139], alpha: 0.95 }],
};
const SCENES: Record<string, { name: string; at: (x: number, y: number) => [number, number, number?]; text: string }> = {
  broken: { name: 'A broken wave', at: (x, y) => [x > 70 && x < 78 && y > 72 ? 1 : 0, x <= 70 && y > 72 ? 0.45 : 0], text: 'The wave had a loose end, and the end curled in. Now it turns for ever, though nobody feeds it. One wave after another leaves it for the whole sheet.' },
  whole: { name: 'A whole wave', at: (x) => [x > 20 && x < 28 ? 1 : 0, x <= 20 ? 0.45 : 0], text: 'An unbroken wave crosses once and is gone. Before it has left, wipe out a piece of it with the brush: that gives it two loose ends.' },
  scar: { name: 'A scar', at: (x, y) => [x > 20 && x < 28 && y < 75 ? 1 : 0, x <= 20 || (x < 28 && y >= 75) ? 0.45 : 0, Math.hypot(x - 95, y - 75) < 16 ? 0 : 1], text: 'Dead tissue in the middle can hold a turning wave, as a pole holds a dancer. Try to stop it.' },
  rest: { name: 'All at rest', at: () => [0, 0], text: 'Nothing stirs by itself. Touch the sheet: a small spark dies, a larger one sends out a ring.' },
};
/** An excitable sheet: heart muscle in its simplest form. Waves cannot cross ground that has just been excited. */
export function SpiralsDemo() {
  const handle = useRef<FieldHandle>(newHandle());
  const [scene, setScene] = useState('broken');
  const [tool, setTool] = useState<'spark' | 'calm' | 'dead'>('spark');
  const [size, setSize] = useState(5);
  const [ease, setEase] = useState(0.02);
  const [running, setRunning] = useRunning();
  const [beat, setBeat] = useState<{ trace: number[]; period: number; active: number }>({ trace: [], period: 0, active: -1 });
  const probe = useRef<{ trace: number[]; last: number; period: number; up: boolean; since: number }>({ trace: [], last: 0, period: 0, up: false, since: 0 });
  const setup = (f: Field) => {
    for (let y = 0; y < NY; y++)
      for (let x = 0; x < NX; x++) {
        const [u, v, k = 1] = SCENES[scene].at(x, y);
        f.state.set([u, v, 0, 0], 4 * (y * NX + x));
        f.material[4 * (y * NX + x)] = k;
      }
    probe.current = { trace: [], last: 0, period: 0, up: false, since: 0 };
  };
  const listen = (h: FieldHandle, frame: number) => {
    const p = probe.current;
    p.since += frame;
    if (p.since < 0.05 || !h.engine) return;
    p.since = 0;
    const { state } = h.engine.read();
    const now = h.steps * DT;
    const u = state[4 * (30 * NX + 200)];
    if (u > 0.5 && !p.up) {
      if (p.last) p.period = now - p.last;
      p.last = now;
    }
    p.up = u > 0.5;
    p.trace.push(u);
    if (p.trace.length > 240) p.trace.shift();
    let active = 0;
    for (let i = 0; i < state.length; i += 4) if (state[i] > 0.5) active++;
    setBeat({ trace: [...p.trace], period: now - p.last > 3 * (p.period || 1e9) ? 0 : p.period, active: active / (NX * NY) });
  };
  const brush = (from: [number, number], to: [number, number]): Dab => {
    if (tool === 'spark') return { from, to, radius: size, state: [1, 0, 0, 0], stateWeight: [1, 0, 0, 0] };
    if (tool === 'calm') return { from, to, radius: size + 3, state: [0, 0, 0, 0], stateWeight: [1, 0, 0, 0], material: [1, 0, 0, 0], materialWeight: [1, 0, 0, 0] };
    return { from, to, radius: size, materialWeight: [1, 0, 0, 0] };
  };
  const quiet = beat.active >= 0 && beat.active < 0.0005;
  return (
    <DemoFrame>
      <FieldView
        handle={handle}
        rule={EXCITABLE}
        look={LOOK}
        nx={NX}
        ny={NY}
        setup={setup}
        resetKey={scene}
        params={[DT / (H * H), DT, 0.75, ease, 0.02]}
        running={running}
        speed={700}
        most={24}
        still={2600}
        label="A sheet of excitable tissue"
        brush={brush}
        onFrame={listen}
        overlay={(ctx, w, h) => {
          ctx.strokeStyle = INK.start;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc((200.5 / NX) * w, (30.5 / NY) * h, 6, 0, 2 * Math.PI);
          ctx.stroke();
        }}
      />
      <Panel title="What the amber ring feels, over the last moments">
        <Stage label="Excitement at one place over time" height={() => 100} draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, 240], y: [-0.1, 1.1], left: 0, right: 0, top: 8, bottom: 8, yTicks: [0] });
          c.curve(beat.trace.map((v, i) => [240 - beat.trace.length + i, v] as const), INK.start, 2.4);
        }} />
      </Panel>
      <DemoControls>
        <Legend>
          <Scale colours={NERVE} from="tired or at rest" to="excited" />
          <Key colour="#64748b" dot>dead tissue</Key>
        </Legend>
        <Row>
          <OptionGroup aria-label="Brush" options={[{ value: 'spark', label: 'Spark' }, { value: 'calm', label: 'Wipe calm' }, { value: 'dead', label: 'Dead tissue' }]} value={tool} onValueChange={setTool} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => handle.current.reset()} resetLabel="Start again" />
          <ActionButton onClick={() => { handle.current.engine?.dab({ from: [NX / 2, NY / 2], to: [NX / 2, NY / 2], radius: 400, state: [1, 0, 0, 0], stateWeight: [1, 0, 0, 0] }); setRunning(true); }}>Shock the whole sheet</ActionButton>
        </Row>
        <OptionGroup aria-label="Start" options={Object.entries(SCENES).map(([value, s]) => ({ value, label: s.name }))} value={scene} onValueChange={setScene} />
        <LabeledSlider label="Size of the brush" value={size} min={1} max={16} step={1} onValueChange={setSize} />
        <LabeledSlider label="How hard it is to excite" value={ease} min={0.005} max={0.08} step={0.005} displayValue={fmt(ease, 3)} onValueChange={setEase} />
        <Stats>
          <DemoStat value={beat.period ? fmt(beat.period, 1) : 'none'} label="time from beat to beat at the ring" />
          <DemoStat value={beat.active < 0 ? '…' : `${fmt(100 * beat.active, 0)}%`} label="of the sheet is excited" />
        </Stats>
        <Callout>
          {quiet && scene !== 'rest'
            ? 'All is quiet. Excited tissue must rest before it can answer again, so if everything fires at once, nothing is left for a wave to run into.'
            : SCENES[scene].text}
        </Callout>
        <DemoNote>Barkley’s model (1991): u<sub>t</sub> = Δu + u(1 − u)(u − (v + b)/a)/ε and v<sub>t</sub> = u − v, on {NX} × {NY} cells. Spirals turn in a heart during some dangerous rhythms, and a shock from a defibrillator aims to end them. A real heart is thick, uneven and far less tidy.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
