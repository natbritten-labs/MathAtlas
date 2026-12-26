'use client';

import { useMemo, useRef, useState } from 'react';
import { drive, entropyLoss, fan, shockSpeed, signal, staircase } from '@/lib/pdes/traffic';
import { EMBER } from '../shared/colours';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, label, LabeledSlider, Legend, line, OptionGroup, Pair, paintGrid, Panel, PlayButtons, Row, Scale, Sliders, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const [NX, NT] = [220, 110];
const STEPS = [1, 2, 4, 12];
const FRAMES = 120;
type Answer = (x: number, t: number) => number;
/** Cars that drive through a given density, from t = 0 to 1 on −1 ≤ x ≤ 1. */
function drives(u: Answer, l: number, r: number): number[][] {
  const starts: number[] = [];
  for (let x = -0.02; x > -2.1 && l > 0.02; x -= 0.05 / l) starts.push(x);
  for (let x = 0.03; x < 1 && r > 0.02; x += 0.05 / r) starts.push(x);
  return starts.map((x0) => {
    const path = [x0];
    let x = x0;
    for (let k = 1; k <= FRAMES; k++) {
      for (let s = 0; s < 6; s++) x += drive(u(x, (k - 1 + (s + 0.5) / 6) / FRAMES)) / FRAMES / 6;
      path.push(x);
    }
    return path;
  });
}
function Road({ cars, k, name }: { cars: number[][]; k: number; name: string }) {
  return (
    <Stage label={name} height={() => 52} draw={(ctx, w, h) => {
      ctx.fillStyle = '#1b1d30';
      ctx.fillRect(0, 10, w, h - 20);
      for (const c of cars) {
        const x = ((c[k] + 1) / 2) * w;
        if (x < -10 || x > w + 10) continue;
        ctx.fillStyle = INK.now;
        ctx.fillRect(x - 4, h / 2 - 5, Math.min(9, w / 45), 10);
      }
    }} />
  );
}
/** Many answers keep the books of a conservation law. Only one of them is what drivers do. */
export function WhichIsRealDemo() {
  const [l, setL] = useState(1);
  const [r, setR] = useState(0);
  const [steps, setSteps] = useState(1);
  const [time, setTime] = useState(0.45);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setTime((t) => (t + 0.16 * dt) % 1), running, box);
  const jam = l < r;
  const same = Math.abs(l - r) < 0.005;
  // A rise can only move as one jump: cut into steps, the ones behind would overtake those in front.
  const count = jam || same ? 1 : steps;
  const { mine, real } = useMemo(() => {
    const u: Answer = (x, t) => staircase(l, r, count, x, t);
    const v: Answer = l < r ? u : (x, t) => fan(l, r, x, t);
    return { mine: { u, cars: drives(u, l, r) }, real: { u: v, cars: drives(v, l, r) } };
  }, [l, r, count]);
  const k = Math.round(time * FRAMES);
  const loss = Array.from({ length: count }, (_, i) => entropyLoss(l + ((r - l) * i) / count, l + ((r - l) * (i + 1)) / count)).reduce((a, b) => a + b, 0);
  const picture = (u: Answer, lines: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    paintGrid(ctx, NX, NT, (_i, x, y) => 0.04 + 0.9 * u(((x + 0.5) / NX) * 2 - 1, 1 - (y + 0.5) / NT), EMBER, { x: 0, y: 0, w, h }, false);
    if (lines) for (let j = 0; j < 24; j++) {
      // Signals, traced back from the later moment to where they came from.
      const x0 = -1.4 + (2.8 * (j + 0.5)) / 24;
      const speed = signal(x0 < 0 ? l : r);
      const s = shockSpeed(l, r);
      const meets = jam ? (x0 < 0 ? -x0 / Math.max(1e-9, speed - s) : x0 / Math.max(1e-9, s - speed)) : 1;
      const t = clamp(meets, 0, 1);
      line(ctx, ((x0 + 1) / 2) * w, h, ((x0 + speed * t + 1) / 2) * w, h * (1 - t), 'rgba(45, 212, 191, 0.7)', 1.3);
    }
    line(ctx, 0, h * (1 - time), w, h * (1 - time), INK.exact, 1.6);
  };
  const tap = { start: (_x: number, y: number, _w: number, h: number) => { setRunning(false); setTime(clamp(1 - y / h, 0, 1)); return {}; }, move: (_x: number, y: number, _s: object, _w: number, h: number) => setTime(clamp(1 - y / h, 0, 1)) };
  const set = (a: number, b: number) => { setL(a); setR(b); setSteps(1); setTime(0); setRunning(true); };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={jam || same ? 'One sharp edge' : `An answer with ${count} sharp edge${count > 1 ? 's' : ''}`}>
            <Road cars={mine.cars} k={k} name="Cars in the answer with sharp edges" />
            <Stage label="Density, place across and time upwards, in the answer with sharp edges" height={() => 210} pointer={tap} draw={(ctx, w, h) => { picture(mine.u, true)(ctx, w, h); if (!jam && !same) label(ctx, 'no signal ever reaches this region from the start', w / 2, 14, INK.exact, 'center'); }} />
          </Panel>
          <Panel title="What drivers do">
            <Road cars={real.cars} k={k} name="Cars as they really drive" />
            <Stage label="Density, place across and time upwards, as drivers make it" height={() => 210} pointer={tap} draw={picture(real.u, false)} />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Scale colours={EMBER} from="empty" to="standing still" />
          <Key colour={INK.other}>signals from the start</Key>
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setTime(0)} resetLabel="Back to the start" />
          <ActionButton onClick={() => set(1, 0)}>The light turns green</ActionButton>
          <ActionButton onClick={() => set(0.8, 0.2)}>Out of a crowd</ActionButton>
          <ActionButton onClick={() => set(0.2, 0.9)}>Into a jam</ActionButton>
        </Row>
        <Sliders>
          <LabeledSlider label="Density behind" value={l} min={0} max={1} step={0.01} displayValue={fmt(l, 2)} onValueChange={setL} />
          <LabeledSlider label="Density in front" value={r} min={0} max={1} step={0.01} displayValue={fmt(r, 2)} onValueChange={setR} />
        </Sliders>
        {!jam && !same && <OptionGroup aria-label="Sharp edges" options={STEPS.map((s) => ({ value: s, label: s === 1 ? 'One edge' : `${s} edges` }))} value={steps} onValueChange={setSteps} />}
        <Stats>
          <DemoStat value="0" label="cars lost or invented, in both" />
          <DemoStat value={`${fmt(60 * shockSpeed(l, r), 0)} km/h`} label="speed of a single edge between the two" />
          <DemoStat value={Math.abs(loss) < 5e-4 ? '0.000' : fmt(loss, 3)} label="entropy test: may not be negative" alarming={loss < -5e-4} />
        </Stats>
        <Callout tone={loss < -5e-4 ? 'rose' : undefined}>
          {same
            ? 'Both sides are equal, and nothing happens. Pull them apart.'
            : jam
              ? 'Thin traffic runs into thick: signals flow into the edge from both sides and end there. This edge is real, and there is no other answer.'
              : l > 0.97 && r < 0.03 && count === 1
                ? 'The light is green, the road is free, and nobody moves. No car has been lost, so the bookkeeping has nothing against it. The driver in front does.'
                : `The books are balanced, and still this is wrong. Signals come out of the edge${count > 1 ? 's' : ''} instead of going in, carrying news from nowhere. With more and more edges the answer comes closer to the fan.`}
        </Callout>
        <DemoNote>For ρ<sub>t</sub> + (ρ(1 − ρ))<sub>x</sub> = 0 the entropy test compares how the sum of ρ<sup>2</sup> changes with what flows past. An edge may use some of it up and may never create any. For this law that rules out every answer but one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
