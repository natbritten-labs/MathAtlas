'use client';

import { useMemo, useRef, useState } from 'react';
import { ballProfile } from '@/lib/pdes/separate';
import { colourAt, SWING } from '../shared/colours';
import { Surface3D, type Model } from '../shared/Surface3D';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, fmt, INK, LabeledSlider, Panel, PlayButtons, Row, Stage, useRunning, useSimLoop } from '../shared/kit';

const [LAT, LON] = [110, 180];
const STEPS = 180;
type V = [number, number, number];
const unit = ([x, y, z]: V): V => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const PLACES: [string, V][] = [['Top', [0, 0, 1]], ['Front', unit([0.5, -0.8, 0.2])], ['Below', [0, 0, -1]]];
const END = 4 * Math.PI;
/** A ball struck at a point: waves run round it, meet on the far side and come back. */
export function RingABallDemo() {
  const profile = useMemo(() => ballProfile(STEPS), []);
  const [hits, setHits] = useState<V[]>([unit([-0.3, -0.5, 0.8])]);
  const [time, setTime] = useState(0.7);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setTime((t) => (t + 0.45 * dt) % END), running, box);
  const model = useMemo<Model>(() => {
    const points = new Float32Array(3 * (LAT + 1) * LON);
    const triangles: number[] = [];
    for (let i = 0; i <= LAT; i++)
      for (let j = 0; j < LON; j++) {
        const [a, b] = [(Math.PI * i) / LAT, (2 * Math.PI * j) / LON];
        points.set([Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)], 3 * (i * LON + j));
        const r = (j + 1) % LON;
        if (i < LAT) triangles.push(i * LON + j, (i + 1) * LON + j, i * LON + r, i * LON + r, (i + 1) * LON + j, (i + 1) * LON + r);
      }
    return { points, triangles };
  }, []);
  const wave = useMemo(() => profile(time), [profile, time]);
  const strike = (p: V) => {
    setHits([p]);
    setTime(0);
    setRunning(true);
  };
  const latest = useRef({ wave, hits });
  latest.current = { wave, hits };
  const at = (cos: number, w: Float64Array) => {
    const q = (Math.acos(clamp(cos, -1, 1)) / Math.PI) * STEPS;
    const i = Math.min(STEPS - 1, Math.floor(q));
    return w[i] + (q - i) * (w[i + 1] - w[i]);
  };
  const turns = time / Math.PI;
  return (
    <DemoFrame>
      <div ref={box}>
        <Surface3D
          label="A ringing ball"
          model={model}
          move={(points, colours) => {
            const { wave: w, hits: all } = latest.current;
            for (let k = 0; k < points.length; k += 3) {
              const [x, y, z] = [model.points[k], model.points[k + 1], model.points[k + 2]];
              let v = 0;
              for (const h of all) v += at(x * h[0] + y * h[1] + z * h[2], w);
              const r = 1.18 * (1 + 0.55 * clamp(v, -0.35, 0.6));
              points[k] = r * x;
              points[k + 1] = r * y;
              points[k + 2] = r * z;
              const [a, b, c] = colourAt(SWING, 0.5 + clamp(3.2 * v, -0.45, 0.45));
              colours[k] = (0.12 + a / 255) ** 2;
              colours[k + 1] = (0.12 + b / 255) ** 2;
              colours[k + 2] = (0.14 + c / 255) ** 2;
            }
          }}
          onTouch={(p, phase) => phase === 'start' && strike(unit([p.x, p.y, p.z]))}
          height={400}
          distance={5}
          view={[-0.9, 0.35]}
        />
        <Panel title="Height of the surface, from the place of the blow to the far side">
          <Stage label="Height against the angle from the blow" height={() => 170} draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, 180], y: [-0.2, 0.35], xTicks: [0, 45, 90, 135, 180], yTicks: [0], xText: (v) => `${v}°`, bottom: 26, top: 10, left: 16 });
            c.curve(Array.from(wave, (v, i) => [(i / STEPS) * 180, clamp(v, -1, 1)] as const), INK.now, 2.6);
          }} />
        </Panel>
      </div>
      <DemoControls>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setTime(0)} resetLabel="Strike again" />
          {PLACES.map(([name, p]) => (
            <ActionButton key={name} onClick={() => strike(p)}>{name}</ActionButton>
          ))}
          <ActionButton onClick={() => { setHits([[1, 0, 0], unit([-0.5, 0.87, 0]), unit([-0.5, -0.87, 0])]); setTime(0); setRunning(true); }}>Three at once</ActionButton>
        </Row>
        <LabeledSlider label="Time, in trips from pole to pole" value={time} min={0} max={END} step={0.02} displayValue={fmt(turns, 2)} onValueChange={(v) => { setRunning(false); setTime(v); }} />
        <Callout>
          {Math.abs(turns - 1) < 0.07
            ? 'On the far side the ring has closed to a point and stands up in a sharp peak. After a great earthquake the ground opposite can shake more than places halfway round, for the same reason.'
            : Math.abs(turns - 2) < 0.1
              ? 'It has come home, but not quite in its old shape. The frequencies √(l(l + 1)) of a ball are not whole multiples of one number, so the parts never fall back into step exactly.'
              : 'Tap the ball where you like. A ring runs outwards, grows until the equator, and shrinks again on the other half.'}
        </Callout>
        <DemoNote>The wave equation on the surface alone, not through the inside, as a sum of 70 kinds of vibration. The blow is a small round push. Heights are enlarged.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
