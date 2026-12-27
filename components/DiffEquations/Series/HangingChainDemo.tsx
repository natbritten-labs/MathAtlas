'use client';

import { useRef, useState } from 'react';
import { bessel0, BESSEL_ZEROS, chainFrequency, moveChain, newChain, type Chain } from '@/lib/diff-equations/series';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, ground, INK, Key, LabeledSlider, Legend, OptionGroup, Pair, Panel, PlayButtons, polyline, Row, Stage, Stats, trace, useRunning, useSimLoop } from '../shared/kit';

const [CELLS, LOSS, SWAY] = [80, 0.35, 0.02];
interface State {
  chain: Chain;
  t: number;
  phase: number;
  hand: number;
  want: number;
  most: Float64Array;
}
const fresh = (L: number): State => ({ chain: newChain(CELLS, L), t: 0, phase: 0, hand: 0, want: 0, most: new Float64Array(CELLS) });
const run = (s: State, dt: number, hertz: number, own: boolean) => {
  if (!(dt > 0)) return;
  if (own) {
    const from = s.hand;
    s.hand += (s.want - s.hand) * Math.min(1, dt * 14);
    const to = s.hand;
    moveChain(s.chain, (t) => from + ((to - from) * t) / dt, 0, dt, LOSS);
  } else {
    const [p, w] = [s.phase, 2 * Math.PI * hertz];
    moveChain(s.chain, (t) => SWAY * Math.sin(p + w * t), 0, dt, LOSS);
    s.phase = (p + w * dt) % (2 * Math.PI);
    s.hand = SWAY * Math.sin(s.phase);
  }
  s.t += dt;
  const fade = Math.exp(-dt / 1.2);
  for (let i = 0; i < CELLS; i++) s.most[i] = Math.max(s.most[i] * fade, Math.abs(s.chain.y[i]));
};
/** A chain shaken from its top end: its swings are Bessel functions. */
export function HangingChainDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [L, setL] = useState(2);
  const [hertz, setHertz] = useState(() => chainFrequency(1, 2) / (2 * Math.PI));
  const [mode, setMode] = useState<'shake' | 'own'>('shake');
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const state = useRef<State | null>(null);
  if (!state.current) {
    state.current = fresh(2);
    for (let i = 0; i < 700; i++) run(state.current, 1 / 60, chainFrequency(1, 2) / (2 * Math.PI), false);
  }
  const s = state.current;
  useSimLoop((dt) => {
    run(s, Math.min(dt, 0.04), hertz, mode === 'own');
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const own = [0, 1, 2, 3].map((k) => chainFrequency(k, L) / (2 * Math.PI));
  const near = own.map((f, k) => ({ k, off: Math.abs(hertz / f - 1) })).sort((a, b) => a.off - b.off)[0];
  const hit = near.off < 0.035;
  const change = (v: number) => {
    setL(v);
    state.current = fresh(v);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={mode === 'own' ? 'Drag to move the hand' : 'The chain, with its sideways swing enlarged'}>
            <Stage
              label="A chain hanging from a moving hand"
              height={() => 400}
              onKeyDown={mode === 'own' ? (e) => {
                const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
                if (!d) return;
                e.preventDefault();
                s.want = clamp(s.want + d * 0.05, -0.2, 0.2);
              } : undefined}
              pointer={mode === 'own' ? { start: (x, _y, w) => { s.want = clamp((x - w / 2) / (w * 1.6), -0.2, 0.2); return {}; }, move: (x, _y, _s, w) => { s.want = clamp((x - w / 2) / (w * 1.6), -0.2, 0.2); } } : undefined}
              draw={(ctx, w, h) => {
                // One metre across is 1.6 widths of the picture; the chain is as long as the picture is high.
                const X = (y: number) => clamp(w / 2 + y * w * 1.6, -50, w + 50);
                const Y = (i: number) => 26 + (h - 52) * (1 - i / CELLS);
                ground(ctx, w / 2 - 60, w / 2 + 60, 18, true);
                const at = (q: Float64Array, sign: number) => [[X(sign * Math.abs(s.hand)), Y(CELLS)] as [number, number], ...Array.from({ length: CELLS }, (_, k) => [X(sign * q[CELLS - 1 - k]), Y(CELLS - 1 - k + 0.5)] as [number, number])];
                polyline(ctx, at(s.most, 1).slice(1), 'rgba(192, 132, 252, 0.55)', 1.3, [4, 4]);
                polyline(ctx, at(s.most, -1).slice(1), 'rgba(192, 132, 252, 0.55)', 1.3, [4, 4]);
                const pts = [[X(s.hand), Y(CELLS)] as [number, number], ...Array.from({ length: CELLS }, (_, k) => [X(s.chain.y[CELLS - 1 - k]), Y(CELLS - 1 - k + 0.5)] as [number, number])];
                polyline(ctx, pts, INK.path, 2.4);
                pts.forEach(([x, y], i) => i % 2 === 0 && disc(ctx, x, y, 2.6, INK.path));
                disc(ctx, pts[0][0], pts[0][1], 7, INK.start);
              }}
            />
          </Panel>
          <Panel title="Bessel’s function, whose zeros set the swings">
            <Stage
              label="The Bessel function J zero with the part used by this swing"
              height={() => 400}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 15], y: [-0.6, 1.1], xTicks: [0, 5, 10, 15], yTicks: [-0.5, 0, 0.5, 1], xName: 'z = 2ω√(x/g), with x the height above the free end', yName: 'height', left: 34, bottom: 36 });
                c.level(0, INK.axis, []);
                c.curve(trace(bessel0, 0, 15, 400), INK.wall, 1.6);
                const reach = 4 * Math.PI * hertz * Math.sqrt(L / 9.81);
                if (mode === 'shake') {
                  c.curve(trace(bessel0, 0, Math.min(15, reach), 300), INK.other, 3.4);
                  c.upright(reach, INK.start, [4, 4]);
                }
                for (const z of BESSEL_ZEROS) c.dot(z, 0, INK.exact, 4);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>chain</Key>
          <Key colour={INK.start} dot>{mode === 'shake' ? 'hand, and where the top end lies on the graph' : 'hand'}</Key>
          <Key colour={INK.other} dashed>how far it swings</Key>
          <Key colour={INK.exact} dot>zeros of J<sub>0</sub></Key>
        </Legend>
        <OptionGroup aria-label="Who moves the hand" options={[{ value: 'shake', label: 'Shake steadily' }, { value: 'own', label: 'Move the hand yourself' }]} value={mode} onValueChange={(v) => { s.want = 0; setMode(v); }} />
        {mode === 'shake' && (
          <>
            <LabeledSlider label="Shakes per second" value={hertz} min={0.1} max={3} step={0.005} displayValue={fmt(hertz, 2)} onValueChange={setHertz} />
            <Row>{own.map((f, k) => <ActionButton key={k} onClick={() => setHertz(f)} disabled={f > 3}>{['First', 'Second', 'Third', 'Fourth'][k]} swing</ActionButton>)}</Row>
          </>
        )}
        <LabeledSlider label="Length of the chain" value={L} min={0.5} max={6} step={0.1} displayValue={`${fmt(L, 1)} m`} onValueChange={change} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { state.current = fresh(L); tick((v) => v + 1); }} resetLabel="Let it hang" />
        <Stats>
          {own.slice(0, 3).map((f, k) => <DemoStat key={k} value={`${fmt(f, 2)} Hz`} label={`${['first', 'second', 'third'][k]} swing, by formula`} />)}
          <DemoStat value={fmt(own[1] / own[0], 3)} label="second over first. For a guitar string: 2" />
        </Stats>
        <Callout>
          {mode === 'own'
            ? 'Give the top a quick jerk. The bump runs down slower and slower, because the chain is slack near its free end, and the tip cracks like a whip.'
            : hit
              ? `You are shaking at the ${['first', 'second', 'third', 'fourth'][near.k]} of the chain’s own swings. The hand hardly moves, and the free end swings wide. ${near.k ? `The chain crosses the middle line at ${near.k === 1 ? 'one place that hardly moves' : `${near.k} places that hardly move`} at all.` : 'The whole chain moves as one.'}`
              : 'Between two of its own rhythms the chain follows the hand and does not build up much. Look at the graph: the amber line must stand on a white dot, a zero of Bessel’s function.'}
        </Callout>
        <DemoNote>Small swings, solved from the law of the chain step by step on {CELLS} links with a little friction. The hand moves 2 cm. The swings themselves are J<sub>0</sub>(2ω√(x/g)), and at the top this must be zero.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
