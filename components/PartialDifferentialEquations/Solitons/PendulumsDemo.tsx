'use client';

import { useMemo, useRef, useState } from 'react';
import { chainEnergy, kink, newChain, PAIRS, stepChain, type Chain } from '@/lib/pdes/kdv';
import { colourAt, NERVE } from '../shared/colours';
import { Surface3D, type Model } from '../shared/Surface3D';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, LabeledSlider, Panel, PlayButtons, Row, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const N = 121;
const H = 0.25;
const DT = 0.05;
const TURN = 2 * Math.PI;
const STARTS: { name: string; start: (x: number, t: number) => number; text: string }[] = [
  { name: 'One twist', start: (x, t) => kink(x + 9 - 0.6 * t, 0.6), text: 'One full turn of the band runs along the row. Away from it every pendulum hangs straight down. You cannot smooth this twist away: it can only leave at an end, or meet a twist the other way round.' },
  { name: 'Twist meets twist', start: (x, t) => PAIRS.bounce(x, t + 8), text: 'Two twists in the same sense come together, repel each other and part again. In between are always two whole turns.' },
  { name: 'Twist meets untwist', start: (x, t) => PAIRS.cross(x, t + 8), text: 'A twist and an opposite twist pass through each other. For a moment the whole band lies nearly flat, and all their energy is in the swing.' },
  { name: 'A breather', start: (x, t) => PAIRS.breathe(x, t), text: 'A twist and its opposite, bound to each other. They never part and never quite meet, and nothing leaks away from them.' },
];
/** A row of pendulums on a rubber band: the sine-Gordon equation, whose solitons are twists. */
export function PendulumsDemo() {
  const [kind, setKind] = useState(0);
  const [drag, setDrag] = useState(0);
  const [hand, setHand] = useState<number | null>(null);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const chain = useRef<Chain | null>(null);
  chain.current ??= newChain(N, H, STARTS[0].start, DT);
  const held = useRef(0);
  const c0 = chain.current;
  const box = useRef<HTMLDivElement>(null);
  const owed = useRef(0);
  useSimLoop((dt) => {
    owed.current = Math.min(0.3, owed.current + 3 * dt);
    for (; owed.current > DT; owed.current -= DT) {
      // The hand turns at a bounded speed, however fast the slider moves.
      if (hand !== null) held.current += clamp(hand - held.current, -4 * DT, 4 * DT);
      stepChain(chain.current!, DT, drag, hand === null ? undefined : held.current);
    }
    tick((n) => n + 1);
  }, running, box);
  const begin = (k: number) => {
    setKind(k);
    setHand(null);
    chain.current = newChain(N, H, STARTS[k].start, DT);
    setRunning(true);
  };
  // Each pendulum is a flat rod of four points and a bob of six.
  const model = useMemo<Model>(() => {
    const triangles: number[] = [];
    for (let i = 0; i < N; i++) {
      const o = 10 * i;
      triangles.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      const [a, b, u, d, f, k] = [4, 5, 6, 7, 8, 9].map((q) => o + q);
      for (const [p, q, r] of [[a, u, f], [u, b, f], [b, d, f], [d, a, f], [u, a, k], [b, u, k], [d, b, k], [a, d, k]]) triangles.push(p, q, r);
    }
    return { points: new Float32Array(30 * N), triangles };
  }, []);
  const L = 0.85;
  const place = (i: number) => ((i / (N - 1)) * 2 - 1) * 2.7;
  const move = (points: Float32Array, colours: Float32Array) => {
    const u = chain.current!.now;
    for (let i = 0; i < N; i++) {
      const [s, c] = [Math.sin(u[i]), Math.cos(u[i])];
      const x = place(i);
      const r = 0.07;
      const put = (k: number, a: number, along: number, across: number) => {
        const o = 3 * (10 * i + k);
        points[o] = x + a;
        points[o + 1] = along * s + across * c;
        points[o + 2] = -along * c + across * s;
      };
      put(0, -0.012, 0, 0);
      put(1, 0.012, 0, 0);
      put(2, -0.012, L, 0);
      put(3, 0.012, L, 0);
      put(4, -0.024, L, 0);
      put(5, 0.024, L, 0);
      put(6, 0, L - r, 0);
      put(7, 0, L + r, 0);
      put(8, 0, L, r);
      put(9, 0, L, -r);
      const [p, g, b] = colourAt(NERVE, 0.56 + 0.21 * (1 - c));
      for (let k = 0; k < 10; k++) colours.set([(p / 255) ** 1.6, (g / 255) ** 1.6, (b / 255) ** 1.6], 3 * (10 * i + k));
    }
  };
  const threads = () => {
    const u = chain.current!.now;
    const tips: number[] = [];
    for (let i = 0; i < N; i++) tips.push(place(i), L * Math.sin(u[i]), -L * Math.cos(u[i]));
    return [{ points: [-2.8, 0, 0, 2.8, 0, 0], colour: INK.wall }, { points: tips, colour: INK.now }];
  };
  const turns = Array.from(c0.now, (v) => v / TURN);
  const [lo, hi] = [Math.min(-0.2, ...turns), Math.max(1.2, ...turns)];
  const whole = Math.round(turns[N - 1]) - Math.round(turns[0]);
  const energy = chainEnergy(c0, DT) / 8;
  return (
    <DemoFrame>
      <div ref={box}>
        <Surface3D label="A row of pendulums on a rubber band" model={model} move={move} threads={threads} height={360} distance={4.7} wide={1.9} view={[-1.28, 0.26]} />
        <Panel title="How far each pendulum has turned, along the row">
          <Stage label="Angle along the row, in whole turns" height={() => 160} draw={(ctx, w, h) => {
            const ticks = Array.from({ length: Math.floor(hi) - Math.ceil(lo) + 1 }, (_, i) => Math.ceil(lo) + i).filter((_, i, a) => i % Math.ceil(a.length / 6) === 0);
            const c = chart(ctx, w, h, { x: [0, N - 1], y: [lo, hi], yTicks: ticks, bottom: 12, top: 24, left: 30, yName: 'turns' });
            c.curve(turns.map((v, i) => [i, v] as const), INK.now, 2.6);
          }} />
        </Panel>
      </div>
      <DemoControls>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => begin(kind)} resetLabel="Start again" />
          {STARTS.map((s, k) => (
            <ActionButton key={s.name} onClick={() => begin(k)}>{s.name}</ActionButton>
          ))}
        </Row>
        <LabeledSlider
          label="Turn the first pendulum by hand"
          value={hand === null ? 0 : hand / TURN}
          min={-4}
          max={4}
          step={0.05}
          displayValue={hand === null ? 'let go' : `${fmt(hand / TURN, 2)} turns`}
          onValueChange={(v) => {
            if (hand === null) {
              held.current = 0;
              chain.current = newChain(N, H, () => 0, DT);
              setRunning(true);
            }
            setHand(v * TURN);
          }}
        />
        <LabeledSlider label="Friction" value={drag} min={0} max={0.4} step={0.01} displayValue={drag ? fmt(drag, 2) : 'none'} onValueChange={setDrag} />
        <Stats>
          <DemoStat value={String(whole).replace('-', '−')} label="whole twists in the band" />
          <DemoStat value={`${fmt(energy, 2)}`} label="energy, in units of one twist at rest" />
        </Stats>
        <Callout>{hand === null ? STARTS[kind].text : 'You hold the first pendulum. Swing it a little and only ripples run along. Take it once right round, and you send off a twist that nobody further down can undo.'}</Callout>
        <DemoNote>φ<sub>tt</sub> = φ<sub>xx</sub> − sin φ, with free ends and {N} pendulums. The first four starts follow exact formulas until they reach an end.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
