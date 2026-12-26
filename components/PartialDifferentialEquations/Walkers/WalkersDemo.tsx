'use client';

import { useMemo, useRef, useState } from 'react';
import { makeRng } from '@/lib/mechanics/numerics';
import { SHAPES } from '@/lib/pdes/drums';
import { leaps } from '@/lib/pdes/laplace';
import { harmonicSolver, inside, meshOf, toEdge, valueAt, type P2 } from '@/lib/pdes/mesh';
import { cssAt, SWING } from '../shared/colours';
import { CurvePad, sample } from '../shared/CurvePad';
import { paintMesh, ShapePad } from '../shared/ShapePad';
import { Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, Grip, INK, Keep, Key, Legend, OptionGroup, Pair, Panel, PlayButtons, polyline, Row, Scale, Stage, Stats, ToggleButton, useRunning, useSimLoop } from '../shared/kit';

const SPACING = 0.09;
const EDGE = 161;
const hot = (a: number) => 0.85 * Math.sin(2 * Math.PI * a + 0.6) + 0.35 * Math.sin(6 * Math.PI * a);
interface Tally {
  count: number;
  sum: number;
  squares: number;
  /** The last path, and where the latest walkers arrived. */
  path: [number, number, number][];
  ends: number[];
  history: [number, number][];
}
const none = (): Tally => ({ count: 0, sum: 0, squares: 0, path: [], ends: [], history: [] });
/** Laplace's equation solved twice: once by triangles, and once by wanderers who only report the temperature where they hit the wall. */
export function WalkersDemo() {
  const [shape, setShape] = useState<P2[]>(() => SHAPES.find((s) => s.id === 'fish')!.shape(SPACING));
  const [name, setName] = useState('fish');
  const [tool, setTool] = useState<'point' | 'draw'>('point');
  const [edge, setEdge] = useState(() => sample((a) => hot(a), EDGE));
  const [[x, y], setPoint] = useState<[number, number]>([0.35, 0.1]);
  const [running, setRunning] = useRunning();
  const [slow, setSlow] = useState(true);
  const warmth = (a: number) => {
    const q = clamp(a, 0, 1) * (EDGE - 1);
    const i = Math.min(EDGE - 2, Math.floor(q));
    return edge[i] + (q - i) * (edge[i + 1] - edge[i]);
  };
  const warm = useRef(warmth);
  warm.current = warmth;
  const kit = useMemo(() => {
    const mesh = meshOf(shape, SPACING);
    return { mesh, along: Float64Array.from({ length: mesh.x.length }, (_, i) => (mesh.edge[i] ? toEdge(shape, mesh.x[i], mesh.y[i]).along : 0)), solve: harmonicSolver(mesh) };
  }, [shape]);
  const u = useMemo(() => kit.solve(Float64Array.from(kit.along, (a, i) => (kit.mesh.edge[i] ? warm.current(a) : 0))), [kit, edge]); // eslint-disable-line react-hooks/exhaustive-deps
  const truth = valueAt(kit.mesh, u, x, y) ?? 0;
  const rng = useRef(makeRng(11));
  const tally = useRef(none());
  const key = `${x}|${y}`;
  const [, redraw] = useState(0);
  const asked = useRef<unknown[]>([]);
  if (asked.current[0] !== key || asked.current[1] !== shape || asked.current[2] !== edge) {
    asked.current = [key, shape, edge];
    tally.current = none();
  }
  const box = useRef<HTMLDivElement>(null);
  const wait = useRef(0);
  const send = (n: number) => {
    const s = tally.current;
    for (let k = 0; k < n; k++) {
      const path = leaps((a, b) => (inside(shape, a, b) ? toEdge(shape, a, b).distance : 0), x, y, rng.current.uniform, 0.004, 200);
      const [a, b] = path[path.length - 1];
      const at = toEdge(shape, a, b).along;
      const v = warm.current(at);
      s.count++;
      s.sum += v;
      s.squares += v * v;
      s.path = path;
      s.ends.push(at);
      if (s.ends.length > 260) s.ends.shift();
      if (s.count < 40 || s.count % Math.ceil(s.count / 60) === 0) s.history.push([s.count, s.sum / s.count]);
    }
  };
  useSimLoop((dt) => {
    if (tally.current.count >= 20000) return;
    wait.current += dt;
    if (slow && tally.current.count < 400) {
      if (wait.current < 0.28) return;
      wait.current = 0;
      send(1);
    } else send(12);
    redraw((k) => k + 1);
  }, running, box);
  const s = tally.current;
  const mean = s.count ? s.sum / s.count : 0;
  const doubt = s.count > 1 ? Math.sqrt(Math.max(0, s.squares / s.count - mean * mean) / s.count) : 0;
  const on = (a: number): P2 => {
    const q = a * shape.length;
    const [p, r] = [shape[Math.floor(q) % shape.length], shape[(Math.floor(q) + 1) % shape.length]];
    return [p[0] + (q % 1) * (r[0] - p[0]), p[1] + (q % 1) * (r[1] - p[1])];
  };
  const go = (a: number, b: number) => inside(shape, a, b) && toEdge(shape, a, b).distance > 0.02 && setPoint([a, b]);
  return (
    <DemoFrame>
      <div ref={box}>
        <CurvePad label="Temperature along the wall" values={edge} onChange={setEdge} axes={{ x: [0, 1], y: [-1.3, 1.3], left: 14, right: 14, bottom: 16, yTicks: [0], yName: 'the wall unrolled: draw its temperature' }} height={(w) => clamp(w * 0.2, 120, 160)} extra={(c) => s.ends.forEach((a) => c.dot(a, warmth(a), INK.otherSoft, 4))} />
        <Pair>
          <Panel title={tool === 'draw' ? 'Draw a new room with one stroke' : 'The room: drag the white point'}>
            <ShapePad
              name="A room with a painted wall"
              shape={shape}
              onShape={(p) => {
                setShape(p);
                setName('');
                setTool('point');
                const m = meshOf(p, SPACING);
                // The point farthest from the wall.
                let [best, far] = [0, 0];
                m.x.forEach((v, i) => { const d = m.edge[i] ? 0 : toEdge(p, v, m.y[i]).distance; if (d > far) [best, far] = [i, d]; });
                setPoint([m.x[best], m.y[best]]);
              }}
              spacing={SPACING}
              reach={1.55}
              drawing={tool === 'draw'}
              onTap={go}
              draw={(ctx, p) => {
                paintMesh(ctx, p, kit.mesh, (i) => clamp(u[i], -1.2, 1.2) * 0.8, SWING);
                if (s.path.length > 1) {
                  for (const [a, b, r] of slow ? s.path : []) {
                    ctx.strokeStyle = 'rgba(248, 250, 252, 0.3)';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.arc(p.px(a), p.py(b), r * p.unit, 0, 2 * Math.PI);
                    ctx.stroke();
                  }
                  polyline(ctx, s.path.map(([a, b]) => [p.px(a), p.py(b)] as [number, number]), INK.exact, 1.8);
                }
                for (const a of s.ends) {
                  const [q, r] = on(a);
                  disc(ctx, p.px(q), p.py(r), 4, cssAt(SWING, 0.5 + 0.4 * warmth(a)));
                }
              }}
              overlay={(p) => tool === 'point' && <Grip x={p.px(x)} y={p.py(y)} colour={INK.exact} name="Where the walkers start" value={`${fmt(x, 2)}, ${fmt(y, 2)}`} onMove={(a, b) => go(...p.at(a, b))} onNudge={(a, b) => go(x + 0.04 * a, y + 0.04 * b)} />}
            />
          </Panel>
          <Panel title="The average report of all walkers so far">
            <Stage
              label={`After ${s.count} walkers the average is ${fmt(mean, 3)}`}
              height={(w) => Math.min(w, 380)}
              draw={(ctx, w, h) => {
                const top = 10 ** Math.max(2, Math.ceil(Math.log10(Math.max(1, s.count))));
                const c = chart(ctx, w, h, { x: [1, top], y: [-1.3, 1.3], logX: true, xTicks: [1, 10, 100, 1000, 10000].filter((v) => v <= top), yTicks: [-1, 0, 1], xName: 'walkers', yName: 'average temperature reported' });
                c.level(truth, INK.exact, [6, 5], 1.6);
                c.curve([...s.history, [Math.max(1, s.count), mean]], INK.other, 2.4);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Scale colours={SWING} from="cold" to="hot" />
          <Key colour={INK.exact}>the last walk, in leaps</Key>
          <Key colour={INK.other}>average of the walkers</Key>
          <Key colour={INK.exact} dashed>answer of the solver</Key>
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { tally.current = none(); redraw((k) => k + 1); }} resetLabel="Forget all walkers" />
          <ToggleButton aria-label="One walker at a time" pressed={slow} onPressedChange={setSlow}>One at a time</ToggleButton>
          <OptionGroup aria-label="Pointer" options={[{ value: 'point', label: 'Move the point' }, { value: 'draw', label: 'Draw a room' }]} value={tool} onValueChange={setTool} />
        </Row>
        <OptionGroup aria-label="Room" options={SHAPES.map((q) => ({ value: q.id, label: q.name }))} value={name} onValueChange={(id) => { setName(id); setShape(SHAPES.find((q) => q.id === id)!.shape(SPACING)); setPoint([0.2, 0.1]); }} />
        <Keep name="start across" value={x} min={-1.6} max={1.6} onRestore={(v) => setPoint([v, y])} />
        <Keep name="start up" value={y} min={-1.6} max={1.6} onRestore={(v) => setPoint([x, v])} />
        <Stats>
          <DemoStat value={String(s.count)} label="walkers sent" />
          <DemoStat value={s.count > 1 ? `${fmt(mean, 3)} ± ${fmt(doubt, 3)}` : '…'} label="their average report" />
          <DemoStat value={fmt(truth, 3)} label="temperature from the triangles" />
        </Stats>
        <Callout>
          {s.count < 30
            ? 'Each walker strolls about at random and calls out the temperature of the wall where it first arrives. One report says nothing. Wait for the average.'
            : Math.abs(mean - truth) < Math.max(0.015, 2.5 * doubt)
              ? 'The average of the reports agrees with the solver, within the doubt that chance leaves. The walkers have solved the equation at this one point and know nothing of the rest of the room.'
              : 'The average is still wandering. Four times as many walkers halve the doubt.'}
        </Callout>
        <DemoNote>A walker in the middle of a circle is equally likely to leave it anywhere, so instead of a million small steps it takes one leap to the largest circle that fits. It stops within 0.004 of the wall, and the demo stops after 20,000 walkers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
