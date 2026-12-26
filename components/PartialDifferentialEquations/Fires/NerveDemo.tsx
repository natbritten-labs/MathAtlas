'use client';

import { useEffect, useRef, useState } from 'react';
import { newNerve, SQUID, stepNerve, type Nerve } from '@/lib/pdes/nerve';
import { colourAt, NERVE } from '../shared/colours';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, holdsStill, INK, Key, label, LabeledSlider, Legend, line, OptionGroup, paintGrid, Panel, PlayButtons, Row, Sliders, Stage, Stats, ToggleButton, useRunning, useSimLoop } from '../shared/kit';

const N = 241;
const LONG = 120;
const DT = 0.01;
/** Cells at each end where speeds are not measured. */
const CLEAR = 36;
const [ROWS, SPAN] = [150, 14];
interface World {
  nerve: Nerve;
  owed: number;
  rows: Float64Array[];
  arrived: Float64Array;
  last: number;
  poke: { at: number; until: number } | null;
}
const fresh = (radius: number, warmth: number): World => ({ nerve: newNerve(N, LONG, radius, warmth), owed: 0, rows: [], arrived: new Float64Array(N).fill(-1), last: -1, poke: { at: 8, until: 0.4 } });
const shade = (v: number) => 0.18 + (v / 110) * 0.8;
/** Hodgkin and Huxley's nerve: a pulse that renews itself as it runs. */
export function NerveDemo() {
  const [radius, setRadius] = useState(SQUID.radius);
  const [warmth, setWarmth] = useState(18.5);
  const [push, setPush] = useState(600);
  const [tool, setTool] = useState<'poke' | 'numb'>('poke');
  const [cable, setCable] = useState(false);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const world = useRef<World | null>(null);
  world.current ??= fresh(SQUID.radius, 18.5);
  const w0 = world.current;
  const box = useRef<HTMLDivElement>(null);
  const goOn = (w: World) => {
    for (; w.owed > DT; w.owed -= DT) {
      const { nerve, poke } = w;
      nerve.radius = radius;
      nerve.warmth = warmth;
      const before = nerve.v;
      stepNerve(nerve, DT, poke && nerve.time < poke.until ? (i) => (Math.abs(i - poke.at) < 4 ? push : 0) : undefined);
      for (let i = 0; i < N; i++) if (nerve.v[i] > 50 && before[i] <= 50) {
        w.arrived[i] = nerve.time;
        // Near its ends the fibre has less to charge, and a pulse there runs faster than elsewhere.
        if (i >= CLEAR && i < N - CLEAR) w.last = i;
      }
      if (Math.floor((nerve.time / SPAN) * ROWS) !== Math.floor(((nerve.time - DT) / SPAN) * ROWS)) {
        w.rows.push(Float64Array.from(nerve.v));
        if (w.rows.length > ROWS) w.rows.shift();
      }
    }
  };
  useSimLoop((dt) => {
    const w = world.current!;
    w.owed = Math.min(w.owed + 1.6 * dt, 0.12);
    goOn(w);
    tick((n) => n + 1);
  }, running, box);
  useEffect(() => {
    if (!holdsStill() || world.current!.nerve.time > 0) return;
    world.current!.owed = 3.6;
    goOn(world.current!);
    tick((n) => n + 1);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { v, time, alive } = w0.nerve;
  const top = Math.max(...v);
  // The speed over the last centimetre before the newest arrival.
  const speed = (() => {
    const i = w0.last;
    if (i < 0) return 0;
    let best = 0;
    for (const j of [i - 20, i + 20]) {
      if (j < 0 || j >= N || w0.arrived[j] < 0) continue;
      const t = w0.arrived[i] - w0.arrived[j];
      if (t > 0.05 && t < 8) best = Math.max(best, (20 * w0.nerve.dx) / t);
    }
    return best;
  })();
  const restart = (numb = false) => {
    world.current = fresh(radius, warmth);
    if (numb) world.current.nerve.alive.fill(0);
    setRunning(true);
    tick((n) => n + 1);
  };
  const touch = (x: number, w: number) => {
    const i = clamp(Math.round((x / w) * (N - 1)), 0, N - 1);
    if (tool === 'poke') world.current!.poke = { at: i, until: world.current!.nerve.time + 0.4 };
    else for (let k = Math.max(0, i - 5); k <= Math.min(N - 1, i + 5); k++) world.current!.nerve.alive[k] = 0;
    tick((n) => n + 1);
  };
  const numb = alive.some((a) => !a);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A nerve fibre. Tap it"
          height={() => 92}
          pointer={{ start: (x, _y, w) => { touch(x, w); return {}; }, move: (x, _y, _s, w) => { if (tool === 'numb') touch(x, w); } }}
          draw={(ctx, w, h) => {
            const thick = 12 + (radius / 500) * 36;
            for (let i = 0; i < N; i++) {
              const [r, g, b] = alive[i] || v[i] > 5 ? colourAt(NERVE, shade(v[i])) : [100, 116, 139];
              ctx.fillStyle = `rgb(${r},${g},${b})`;
              ctx.fillRect((i / N) * w, h / 2 - thick / 2, w / N + 0.7, thick);
              if (!alive[i]) {
                ctx.fillStyle = INK.wall;
                ctx.fillRect((i / N) * w, h / 2 + thick / 2 + 3, w / N + 0.7, 3);
              }
            }
            if (w0.poke && time < w0.poke.until + 0.3) disc(ctx, (w0.poke.at / N) * w, h / 2 - thick / 2 - 8, 5, INK.start);
            label(ctx, tool === 'poke' ? 'tap the fibre to poke it' : 'wipe over the fibre to numb it', 8, 12, INK.dim);
          }}
        />
        <Stage label="Voltage along the fibre" height={(w) => clamp(w * 0.32, 170, 230)} draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, LONG], y: [-25, 120], left: 0, right: 0, bottom: 36, top: 24, xTicks: [0, 30, 60, 90, 120], yTicks: [0, 100], yName: 'voltage above rest, in millivolts (lines at 0 and 100)', xName: 'millimetres along the fibre' });
          c.curve(Array.from(v, (q, i) => [i * w0.nerve.dx, q] as const), INK.now, 2.8);
        }} />
        <Panel title={`The last ${SPAN} thousandths of a second, newest on top`}>
          <Stage label="Voltage at every place over time" height={() => 200} draw={(ctx, w, h) => {
            paintGrid(ctx, N, ROWS, (_i, x, y) => (w0.rows[w0.rows.length - 1 - y] ? shade(w0.rows[w0.rows.length - 1 - y][x]) : null), NERVE, { x: 0, y: 0, w, h });
            line(ctx, 0, 1, w, 1, INK.exact, 1);
          }} />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dot>poke</Key>
          <Key colour={INK.wall}>numb: the gates are shut</Key>
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { setCable(false); restart(); }} resetLabel="New fibre" />
          <OptionGroup aria-label="Finger" options={[{ value: 'poke', label: 'Poke' }, { value: 'numb', label: 'Numb' }]} value={tool} onValueChange={setTool} />
          <ActionButton onClick={() => { setCable(false); restart(); const w = world.current!; const at = N - 9; w.poke = null; const n = w.nerve; for (let i = 0; i < N; i++) if (i < 9 || i > at - 1) n.v[i] = 90; }}>A pulse from each end</ActionButton>
          <ToggleButton aria-label="A plain cable" pressed={cable} onPressedChange={(on) => { setCable(on); restart(on); }}>A plain cable</ToggleButton>
        </Row>
        <Sliders>
          <LabeledSlider label="Strength of the poke" value={push} min={20} max={1200} step={20} displayValue={`${push} µA/cm²`} onValueChange={setPush} />
          <LabeledSlider label="Thickness of the fibre" value={2 * radius} min={60} max={1000} step={4} displayValue={`${fmt((2 * radius) / 1000, 2)} mm`} onValueChange={(d) => setRadius(d / 2)} />
          <LabeledSlider label="Temperature" value={warmth} min={5} max={25} step={0.5} displayValue={`${fmt(warmth, 1)} °C`} onValueChange={setWarmth} />
        </Sliders>
        <Stats>
          <DemoStat value={speed ? `${fmt(speed, 1)} m/s` : '…'} label="speed of the last pulse" />
          <DemoStat value={`${fmt(top, 0)} mV`} label="highest voltage now" />
          <DemoStat value={`${fmt(time, 1)} ms`} label="time" />
        </Stats>
        <Callout>
          {cable
            ? 'Without its gates the fibre is a leaky wire, and its voltage obeys a heat equation. The poke spreads, sinks and is lost within a centimetre or two.'
            : numb
              ? 'A narrow numb stretch can be leapt over, because voltage leaks across it. A wide one stops the pulse. Local anaesthetics work like this: they block the sodium gates.'
              : 'A weak poke dies out. Above a threshold the fibre answers with a pulse of its own, and a stronger poke does not make a larger one. Send a pulse from each end, and both vanish where they meet.'}
        </Callout>
        <DemoNote>Hodgkin and Huxley’s equations for the giant fibre of a squid (1952), {N} points over {LONG} mm, about 600 times slower than life. The fibre they measured was 0.48 mm thick. Most of your own quick nerves are wrapped and carry the pulse in leaps.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
