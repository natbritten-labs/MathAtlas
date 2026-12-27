'use client';

import { useMemo, useState } from 'react';
import { CurvePad, sample } from '@/components/PartialDifferentialEquations/shared/CurvePad';
import { driven, residues, tapped, type Machine } from '@/lib/diff-equations/kicks';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Pair, Panel, Row, Stage, Stats, ToggleButton, trace, type Points } from '../shared/kit';

const [T, N] = [12, 481];
const DT = T / (N - 1);
type Id = 'swing' | 'tank' | 'bell' | 'sticky';
const MACHINES: Record<Id, { name: string; law: string; m: Machine }> = {
  swing: { name: 'A mass on a spring', law: 'x″ + 0.6x′ + 4.09x = push', m: { poles: [[-0.3, 2]], zeros: [] } },
  tank: { name: 'A leaking tank', law: 'x′ + 0.5x = push', m: { poles: [[-0.5, 0]], zeros: [] } },
  bell: { name: 'Two springs in a row', law: 'two swings at once, of 1.2 and 3.4', m: { poles: [[-0.12, 1.2], [-0.2, 3.4]], zeros: [[-0.3, 2.2]], gain: 2 } },
  sticky: { name: 'A door in oil', law: 'x″ + 2.4x′ + 0.8x = push', m: { poles: [[-0.4, 0], [-2, 0]], zeros: [], gain: 2 } },
};
const PUSHES = [
  { name: 'One tap', f: (t: number) => (t >= 1 && t < 1.15 ? 1 : 0) },
  { name: 'Two taps', f: (t: number) => ((t >= 1 && t < 1.15) || (t >= 2.57 && t < 2.72) ? 1 : 0) },
  { name: 'Press and hold', f: (t: number) => (t >= 1 && t < 6 ? 0.6 : 0) },
  { name: 'A wobble', f: (t: number) => 0.8 * Math.exp(-(((t - 4) / 2) ** 2)) * Math.cos(2 * (t - 4)) },
];
/** The answer to one tap is enough to foretell the answer to any push that you can draw. */
export function TapAndDrawDemo() {
  const [id, setId] = useState<Id>('swing');
  const [push, setPush] = useState(() => sample((x) => PUSHES[3].f(x * T), N));
  const [cuts, setCuts] = useState(16);
  const [echoes, setEchoes] = useState(true);
  const r = useMemo(() => residues(MACHINES[id].m), [id]);
  const exact = useMemo(() => driven(r, push, DT), [r, push]);
  const slices = useMemo(() => Array.from({ length: cuts }, (_, k) => {
    const [a, b] = [(k * (N - 1)) / cuts, ((k + 1) * (N - 1)) / cuts];
    let area = 0;
    for (let i = Math.floor(a); i < b; i++) {
      const [s, e] = [Math.max(a, i), Math.min(b, i + 1)];
      const at = (q: number) => push[i] + (q - i) * ((push[i + 1] ?? push[i]) - push[i]);
      area += ((at(s) + at(e)) / 2) * (e - s) * DT;
    }
    return { t: ((a + b) / 2) * DT, area };
  }), [cuts, push]);
  const parts = useMemo(() => slices.filter((s) => Math.abs(s.area) > 1e-4).map((s) => ({ ...s, path: Array.from({ length: 241 }, (_, i) => [(i * T) / 240, s.area * tapped(r, (i * T) / 240 - s.t)] as const) })), [slices, r]);
  const sum = useMemo((): Points => Array.from({ length: 241 }, (_, i) => [(i * T) / 240, parts.reduce((s, p) => s + p.path[i][1], 0)] as const), [parts]);
  const top = Math.max(0.05, ...Array.from(exact, Math.abs), ...sum.map((p) => Math.abs(p[1])));
  const worst = Math.max(...sum.map(([, v], i) => Math.abs(v - exact[2 * i])));
  const tapTop = Math.max(...trace((t) => Math.abs(tapped(r, t)), 0, T, 200).map((p) => p[1]));
  const quiet = parts.length === 0;
  return (
    <DemoFrame>
      <CurvePad
        label="The push through time. Draw it."
        values={push}
        onChange={setPush}
        axes={{ x: [0, T], y: [-1.1, 1.1], xTicks: [0, 3, 6, 9, 12], yTicks: [-1, 0, 1], yName: 'draw a push', left: 34, bottom: 24 }}
        height={() => 170}
        extra={(c, ctx) => {
          c.level(0, INK.axis, []);
          c.inside(() => slices.forEach((s) => {
            const h = s.area / (T / cuts);
            ctx.fillStyle = INK.startSoft;
            ctx.fillRect(c.X(s.t - T / cuts / 2) + 0.5, Math.min(c.Y(0), c.Y(h)), c.X(T / cuts) - c.X(0) - 1, Math.abs(c.Y(h) - c.Y(0)));
          }));
        }}
      />
      <Pair>
        <Panel title="What one tap of size 1 does">
          <Stage
            label="Answer of the machine to a single tap"
            height={(w) => clamp(w * 0.6, 220, 280)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, T], y: [-tapTop * 1.1, tapTop * 1.1], xTicks: [0, 3, 6, 9, 12], yTicks: [0], xName: 'time since the tap', yName: 'answer', left: 34, bottom: 36 });
              c.level(0, INK.axis, []);
              c.curve(trace((t) => tapped(r, t), 0, T, 400), INK.other, 2.8);
            }}
          />
        </Panel>
        <Panel title="What your push does">
          <Stage
            label="Answer of the machine to the drawn push, with the echoes of its slices"
            height={(w) => clamp(w * 0.6, 220, 280)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, T], y: [-top * 1.15, top * 1.15], xTicks: [0, 3, 6, 9, 12], yTicks: [0], xName: 'time', yName: 'answer', left: 34, bottom: 36 });
              c.level(0, INK.axis, []);
              if (echoes) for (const p of parts) c.curve(p.path.filter(([t]) => t >= p.t), 'rgba(192, 132, 252, 0.5)', 1.1);
              c.curve(sum, INK.path, 3.2);
              c.curve(Array.from(exact, (v, i) => [i * DT, v] as const), INK.exact, 1.7, [6, 5]);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>push, and its slices</Key>
          <Key colour={INK.other}>echo of one tap</Key>
          <Key colour={INK.path}>sum of all echoes</Key>
          <Key colour={INK.exact} dashed>true answer</Key>
        </Legend>
        <OptionGroup aria-label="Machine" options={(Object.keys(MACHINES) as Id[]).map((k) => ({ value: k, label: MACHINES[k].name }))} value={id} onValueChange={setId} />
        <Row>
          {PUSHES.map((p) => <ActionButton key={p.name} onClick={() => setPush(sample((x) => p.f(x * T), N))}>{p.name}</ActionButton>)}
          <ToggleButton pressed={echoes} onPressedChange={setEchoes}>Show each echo</ToggleButton>
        </Row>
        <LabeledSlider label="Slices" value={cuts} min={3} max={120} step={1} onValueChange={setCuts} />
        <Stats>
          <DemoStat value={quiet ? '—' : `${fmt((100 * worst) / Math.max(1e-9, ...Array.from(exact, Math.abs)), 1)}%`} label="largest gap to the true answer, of its height" />
          <DemoStat value={String(parts.length)} label="echoes added up" />
        </Stats>
        <Callout>
          {quiet
            ? 'No push, no answer. The machine starts at rest. Draw something, or give it a tap.'
            : worst > 0.15 * top
              ? 'With such broad slices the taps come too seldom to stand for the push. Use more slices.'
              : `Your push is cut into ${cuts} slices. Each slice is a small tap and leaves its own echo, always of the same shape. Add up the ${parts.length} echoes and you have the answer to the push. So whoever has heard one tap knows this machine completely.`}
        </Callout>
        <DemoNote>{MACHINES[id].law}. The true answer is worked out by formula for a push with straight lines between the drawn points. All this rests on the law being linear and not changing with time.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
