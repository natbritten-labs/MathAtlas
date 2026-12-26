'use client';

import { useRef, useState } from 'react';
import { HEAT, type Dab, type Field } from '@/lib/pdes/field';
import { EMBER } from '../shared/colours';
import { FieldView, newHandle, type FieldHandle } from '../shared/FieldView';
import type { Look } from '../shared/fieldEngine';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, label, LabeledSlider, Legend, OptionGroup, PlayButtons, Row, Scale, Stats, ToggleButton, useRunning } from '../shared/kit';

const [NX, NY] = [240, 150];
const LOOK: Look = {
  value: (s, at) => s[at],
  glsl: 'return s.x;',
  colours: EMBER,
  lines: 10,
  tints: [
    { channel: 0, from: 0, to: 0.0005, colour: [100, 116, 139], alpha: 0.92 },
    { channel: 0, from: 0.02, to: 0.08, colour: [146, 96, 50], alpha: 0.35 },
  ],
};
type Tool = 'hot' | 'cold' | 'holdHot' | 'holdCold' | 'wall' | 'wood' | 'copper';
const TOOLS: { value: Tool; label: string }[] = [
  { value: 'hot', label: 'Hot' },
  { value: 'cold', label: 'Cold' },
  { value: 'holdHot', label: 'Stove (stays hot)' },
  { value: 'holdCold', label: 'Ice (stays cold)' },
  { value: 'wall', label: 'Perfect insulation' },
  { value: 'wood', label: 'Wood' },
  { value: 'copper', label: 'Copper' },
];
const put = (f: Field, x: number, y: number, s: number | null, k: number, held = 0) => {
  const at = 4 * (y * f.nx + x);
  if (s !== null) f.state[at] = s;
  f.material[at] = k;
  f.material[at + 1] = held;
};
const SCENES: Record<string, { name: string; make: (f: Field) => void }> = {
  house: {
    name: 'A house in winter',
    make: (f) => {
      for (let y = 0; y < NY; y++)
        for (let x = 0; x < NX; x++) {
          const [a, b] = [x - NX / 2, y - NY * 0.56];
          const roof = b < 0 && b > -48 + Math.abs(a) * 0.62;
          const box = Math.abs(a) < 62 && b >= 0 && b < 48;
          const deepRoof = b < 2 && b > -41 + Math.abs(a) * 0.62;
          const room = (Math.abs(a) < 56 && b >= 0 && b < 42) || (deepRoof && Math.abs(a) < 64);
          const window = box && Math.abs(a) >= 56 && b > 12 && b < 30;
          const edge = x < 2 || y < 2 || x > NX - 3 || y > NY - 3;
          if (edge) put(f, x, y, 0, 1, 1);
          else if (room) put(f, x, y, 0.35, 1);
          else if (roof || box) put(f, x, y, 0.2, window ? 1 : 0.04);
          else put(f, x, y, 0.05, 1);
          if (room && Math.hypot(a + 24, b - 34) < 6) put(f, x, y, 1, 1, 1);
        }
    },
  },
  maze: {
    name: 'A maze',
    make: (f) => {
      for (let y = 0; y < NY; y++)
        for (let x = 0; x < NX; x++) {
          const k = Math.floor((x - 24) / 32);
          const wall = x > 20 && x < NX - 20 && (x - 24) % 32 < 5 && x >= 24 && (k % 2 ? y > 24 : y < NY - 24);
          put(f, x, y, 0, wall ? 0 : 1);
          if (x < 5) put(f, x, y, 1, 1, 1);
          if (x > NX - 6) put(f, x, y, 0, 1, 1);
        }
    },
  },
  plate: { name: 'An empty plate', make: (f) => { for (let i = 0; i < NX * NY; i++) put(f, i % NX, Math.floor(i / NX), 0.12, 1); } },
};
/** Heat on a plate that the reader paints: temperatures, stoves, ice, walls and materials. */
export function PaintHeatDemo() {
  const handle = useRef<FieldHandle>(newHandle());
  const [tool, setTool] = useState<Tool>('hot');
  const [scene, setScene] = useState('house');
  const [size, setSize] = useState(8);
  const [running, setRunning] = useRunning();
  const [back, setBack] = useState(false);
  const [info, setInfo] = useState({ hot: 1, cold: 0, mean: 0.2, burst: false });
  const since = useRef(0);
  const measure = (h: FieldHandle, dt: number) => {
    since.current += dt;
    if (since.current < (back ? 0.08 : 0.4) || !h.engine) return;
    since.current = 0;
    const { state, material } = h.engine.read();
    let [hot, cold, sum, count] = [-Infinity, Infinity, 0, 0];
    for (let i = 0; i < state.length; i += 4) {
      if (material[i] <= 0) continue;
      const v = Number.isFinite(state[i]) ? clamp(state[i], -1e30, 1e30) : 1e30;
      hot = Math.max(hot, v);
      cold = Math.min(cold, v);
      sum += v;
      count++;
    }
    const burst = hot > 50 || cold < -50;
    setInfo(count ? { hot, cold, mean: sum / count, burst } : { hot: 0, cold: 0, mean: 0, burst: false });
    if (burst) setRunning(false);
  };
  const brush = (from: [number, number], to: [number, number]): Dab => {
    const base = { from, to, radius: size };
    const one = [1, 0, 0, 0] as const;
    const two = [1, 1, 0, 0] as const;
    switch (tool) {
      case 'hot': return { ...base, state: one, stateWeight: one };
      case 'cold': return { ...base, stateWeight: one };
      case 'holdHot': return { ...base, state: one, stateWeight: one, material: two, materialWeight: two };
      case 'holdCold': return { ...base, stateWeight: one, material: two, materialWeight: two };
      case 'wall': return { ...base, materialWeight: two };
      case 'wood': return { ...base, material: [0.04, 0, 0, 0], materialWeight: two };
      default: return { ...base, material: one, materialWeight: two };
    }
  };
  const restart = () => {
    setBack(false);
    setInfo((i) => ({ ...i, burst: false }));
    handle.current.reset();
  };
  const shown = (v: number) => (Math.abs(v) > 50 ? 'off the scale' : `${fmt(100 * v, 0)}°`);
  return (
    <DemoFrame>
      <FieldView
        handle={handle}
        rule={HEAT}
        look={LOOK}
        nx={NX}
        ny={NY}
        setup={SCENES[scene].make}
        resetKey={scene}
        params={[back ? -0.24 : 0.24]}
        running={running}
        speed={back ? 60 : 1800}
        most={back ? 2 : 36}
        still={2500}
        label="A plate seen from above, coloured by temperature"
        brush={brush}
        onFrame={measure}
        overlay={(ctx, w, h) => back && label(ctx, info.burst ? 'Exploded' : 'Time is running backwards', w / 2, h - 18, INK.exact, 'center')}
      />
      <DemoControls>
        <Legend>
          <Scale colours={EMBER} from="0°" to="100°" />
          <Key colour="#64748b" dot>perfect insulation</Key>
          <Key colour="#92603a" dot>wood</Key>
          <Key colour="rgba(255,255,255,.7)">lines of equal temperature</Key>
        </Legend>
        <OptionGroup aria-label="Paint with" options={TOOLS} value={tool} onValueChange={setTool} />
        <LabeledSlider label="Size of the brush" value={size} min={2} max={24} step={1} onValueChange={setSize} />
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={restart} resetLabel="Start again" />
          <ToggleButton aria-label="Run time backwards" pressed={back} onPressedChange={(v) => { setBack(v); if (info.burst) restart(); else setRunning(true); }}>Run time backwards</ToggleButton>
          <OptionGroup aria-label="Scene" options={Object.entries(SCENES).map(([value, s]) => ({ value, label: s.name }))} value={scene} onValueChange={(v) => { setBack(false); setInfo((i) => ({ ...i, burst: false })); setScene(v); }} />
          <ActionButton onClick={() => handle.current.advance(4000)} disabled={back}>Skip ahead</ActionButton>
        </Row>
        <Stats>
          <DemoStat value={shown(info.hot)} label="hottest point" alarming={info.burst} />
          <DemoStat value={shown(info.cold)} label="coldest point" alarming={info.burst} />
          <DemoStat value={shown(info.mean)} label="average" alarming={info.burst} />
        </Stats>
        <Callout tone={info.burst ? 'rose' : undefined}>
          {info.burst
            ? 'Backwards, the law tells every point to move away from its neighbours. The tiniest speck, even a rounding error in the last digit, doubles again and again until nothing else is left. No better computer would help: the fault is in the question.'
            : back
              ? 'Watch the smooth picture break out in specks.'
              : info.hot - info.cold < 0.02
                ? 'Everything has reached one temperature. Nothing in this picture still remembers what you painted.'
                : 'Paint while it runs. Sharp edges soften at once and wide patches take long: twice the width needs four times the time.'}
        </Callout>
        <DemoNote>
          Each frame solves u<sub>t</sub> = ∇·(k∇u) on {NX} × {NY} cells, thirty-odd small steps at a time. Copper conducts 25 times as well as the wood here; real copper would beat wood by more than a thousand. Edges of the plate are insulated unless you paint ice or a stove on them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
