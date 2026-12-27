'use client';

import { useMemo, useRef, useState } from 'react';
import { settledLoop, vanDerPol } from '@/lib/diff-equations/flows';
import { step2, type Box } from '@/lib/diff-equations/plane';
import { Flow } from '../shared/flow';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, pieces, PlayButtons, restMark, Stage, Stats, useRunning, useSimLoop, type Axes, type Points } from '../shared/kit';

const H = 0.005;
const SPAN = 40;
interface Pair2 {
  a: [number, number];
  /** The same heart, never kicked. */
  b: [number, number];
  t: number;
  log: [number, number, number][];
  kicked: number;
}
function go(p: Pair2, mu: number) {
  const f = vanDerPol(mu);
  p.a = step2(f, p.a[0], p.a[1], H) as [number, number];
  p.b = step2(f, p.b[0], p.b[1], H) as [number, number];
  p.t += H;
  if (Math.round(p.t / H) % 8 === 0) {
    p.log.push([p.t, p.a[0], p.b[0]]);
    if (p.log.length > SPAN / (8 * H)) p.log.shift();
  }
}
const fresh = (mu: number): Pair2 => {
  const p: Pair2 = { a: [0.05, 0], b: [0.05, 0], t: 0, log: [], kicked: -1 };
  for (let i = 0; i < SPAN / H; i++) go(p, mu);
  return p;
};
/** Van der Pol's oscillator: a beat with a size and a rhythm of its own, which a kick can shift but not destroy. */
export function VanDerPolDemo() {
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const [mu, setMu] = useState(1.5);
  const [kick, setKick] = useState(1.5);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(1100);
  const heart = useRef<Pair2 | null>(null);
  heart.current ??= fresh(1.5);
  const p = heart.current;
  useSimLoop((dt) => {
    pieces(rest, dt * 2.2, H, () => go(p, mu), 60);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const top = Math.max(3.6, 1.9 * mu + 2);
  const VIEW: Box = useMemo(() => ({ x0: -3, x1: 3, y0: -top, y1: top }), [top]);
  const AXES: Axes = { x: [-3, 3], y: [-top, top], xTicks: [-2, 0, 2], yTicks: [-Math.floor(top / 2) * 2, 0, Math.floor(top / 2) * 2], xName: 'x', yName: 'speed of x', left: 30, bottom: 36 };
  const law = useMemo(() => vanDerPol(mu), [mu]);
  const loop = useMemo(() => settledLoop(law, 2, 0, 0.005, 80), [law]);
  const period = loop?.period ?? 2 * Math.PI;
  // How far apart in time the two are: slide one record over the other until they fit.
  const shift = useMemo(() => {
    if (p.kicked < 0 || p.t - p.kicked < 1.5 * period) return null;
    const n = p.log.length;
    const dt = 8 * H;
    const turn = Math.round(period / dt);
    if (n < 2 * turn + 2) return null;
    let [best, at] = [Infinity, 0];
    for (let d = 0; d < turn; d++) {
      let e = 0;
      for (let i = 0; i < turn; i += 3) e += (p.log[n - 1 - i][1] - p.log[n - 1 - i - d][2]) ** 2;
      if (e < best) [best, at] = [e, d];
    }
    return at > turn / 2 ? (turn - at) * dt : -at * dt;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.floor(p.t * 2), p.kicked, period]);
  const hit = () => {
    p.b = [...p.a];
    p.log = p.log.map(([t, a]) => [t, a, a]);
    p.a = [clamp(p.a[0] + kick, -2.95, 2.95), p.a[1]];
    p.kicked = p.t;
    tick((v) => v + 1);
  };
  const change = (m: number) => {
    setMu(m);
    p.kicked = -1;
    p.b = [...p.a];
    p.log = [];
    for (let i = 0; i < SPAN / H; i++) go(p, m);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Every path is drawn to one loop">
            <Stage
              label="Phase plane of van der Pol’s equation with its limit cycle"
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, AXES);
                flow.current!.show(`${mu}|${w}`, law, VIEW);
                flow.current!.draw(ctx, c, law, VIEW, running);
                if (loop) c.curve(loop.loop, INK.good, 2.6);
                c.inside(() => restMark(ctx, c.X(0), c.Y(0), 'spiral source', 5));
                if (p.kicked >= 0) c.dot(p.b[0], p.b[1], INK.other, 5.5);
                c.dot(p.a[0], p.a[1], INK.path, 7);
              }}
            />
          </Panel>
          <Panel title="The beat through time">
            <Stage
              label="x through time for the kicked and the unkicked oscillator"
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-SPAN, 0], y: [-3.2, 3.2], xTicks: [-40, -30, -20, -10, 0], yTicks: [-2, 0, 2], xText: (v) => (v ? String(v) : 'now'), xName: 'time', yName: 'x', left: 26, bottom: 36 });
                if (p.kicked >= p.t - SPAN && p.kicked >= 0) {
                  c.upright(p.kicked - p.t, INK.start, [4, 4], 1.6);
                  c.curve(p.log.map(([t, , b]) => [t - p.t, b]) as Points, INK.other, 1.6, [5, 4]);
                }
                c.curve(p.log.map(([t, a]) => [t - p.t, a]) as Points, INK.path, 2.5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>the beating heart</Key>
          <Key colour={INK.other} dashed>as it would have beaten without the kick</Key>
          <Key colour={INK.good}>the loop</Key>
        </Legend>
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton primary onClick={hit}>Kick it now</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Strength of the kick" value={kick} min={-3} max={3} step={0.1} displayValue={fmt(kick, 1)} onValueChange={setKick} />
        <LabeledSlider label="How strongly it drives itself, μ" value={mu} min={0.1} max={6} step={0.1} displayValue={fmt(mu, 1)} onValueChange={change} />
        <Stats>
          <DemoStat value={fmt(period, 2)} label="time for one round" />
          <DemoStat value={loop ? fmt(Math.max(...loop.loop.map((q) => q[0])), 2) : '—'} label="largest x on the loop" />
          <DemoStat value={shift === null ? '—' : `${fmt(Math.abs(shift), 1)} ${shift > 0 ? 'early' : 'late'}`} label="beats now, against the unkicked one" />
        </Stats>
        <Callout>
          {p.kicked < 0
            ? `Left alone, it beats with a size and a rhythm that do not depend on how it began. ${mu > 3 ? 'With strong drive it creeps and then jumps, creeps and jumps, like a heart or a dripping tap.' : mu < 0.5 ? 'With so little drive the beat is almost a pure sine wave.' : 'Kick it at different moments.'}`
            : shift === null
              ? 'Kicked. It is on its way back to the loop. Compare the two records once it is there.'
              : Math.abs(shift) < 0.06 * period
                ? 'It is back on the loop, and in step with the unkicked one. At that moment of the beat a kick of this strength hardly mattered.'
                : `It is back on the loop: same size, same rhythm. But it now beats ${fmt((100 * Math.abs(shift)) / period, 0)} per cent of a round ${shift > 0 ? 'early' : 'late'}. A kick can change nothing for good except the timing. Jet lag and pacemakers work with this.`}
        </Callout>
        <DemoNote>x″ − μ(1 − x²)x′ + x = 0. Balthasar van der Pol studied it in 1926 for circuits with vacuum tubes, and two years later used such oscillators as a model of the heart.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
