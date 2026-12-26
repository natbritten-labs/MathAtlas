'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { N, sample, shape, size, type Curve } from '@/lib/functional-analysis/curves';
import { MACHINES, mostStretched, run, type MachineId } from '@/lib/functional-analysis/operators';
import { Callout, clamp, fmt, INK, Key, label, Legend, line, Pair, Panel, pointsOf, Shapes, SketchPad, SMALL, Stage, chart } from '../shared/kit';

const IDS = Object.keys(MACHINES) as MachineId[];
const BEST: Record<MachineId, string> = {
  tilt: 'The gain creeps up to 1 as the input crowds towards the far end, where x is nearly 1. No input reaches 1, because that would take a function living at a single point.',
  total: 'The best input is a quarter of a wave, cos(πx⁄2), and it is stretched by 2⁄π = 0.637. This limit is reached.',
  late: 'Moving a function along doesn’t change its length, as long as nothing falls off the end. Keep yours out of the last quarter and the gain is exactly 1.',
  blur: 'A level function passes through unchanged, so the gain can be 1, and averaging never makes it more.',
  slope: 'There is no best input. Faster ripples have steeper slopes for the same length, so the gain goes on climbing for as long as the grid allows. Taking slopes is an unbounded operator.',
};
export function MachineBenchDemo() {
  const [id, setId] = useState<MachineId>('total');
  const [f, setF] = useState<Curve>(() => shape('saw'));
  const [record, setRecord] = useState<Partial<Record<MachineId, number>>>({});
  const m = useMemo(() => MACHINES[id].make(N), [id]);
  const out = useMemo(() => run(m, f), [m, f]);
  const [before, after] = [size(f, 'two'), size(out, 'two')];
  const gain = before > 1e-6 ? after / before : 0;
  const best = Math.max(record[id] ?? 0, gain);
  if (best > (record[id] ?? 0) + 1e-9) setRecord((r) => ({ ...r, [id]: best }));
  const exact = MACHINES[id].exact;
  const roof = Number.isFinite(exact) ? exact * 1.25 : N * 2.1;
  const improve = () => {
    const g = mostStretched(m, f.some((v) => Math.abs(v) > 1e-3) ? f : sample((x) => x), 3).input;
    const k = 0.95 / Math.max(1e-9, size(g, 'sup'));
    setF(g.map((v) => v * k));
  };
  const top = Math.max(1.2, 1.1 * size(out, 'sup'));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="In: draw it" tone={INK.one}>
          <SketchPad f={f} onDraw={setF} name="The input" height={(w) => clamp(w * 0.6, 200, 260)} />
        </Panel>
        <Panel title={`Out: ${MACHINES[id].name.toLowerCase()}`} tone={INK.out}>
          <Stage
            label="The output"
            height={(w) => clamp(w * 0.6, 200, 260)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 1], y: [-top, top], xTicks: [0, 0.5, 1], yTicks: top > 2 ? [-Math.round(top / 1.2), 0, Math.round(top / 1.2)] : [-1, 0, 1], left: 40, bottom: 30, top: 24, right: 12 });
              line(ctx, c.left, c.Y(0), c.right, c.Y(0), INK.axis);
              c.curve(pointsOf(f), INK.oneSoft, 1.4);
              c.curve(pointsOf(out), INK.out, 2.6);
            }}
          />
        </Panel>
      </Pair>
      <Stage
        label={`Gain ${fmt(gain, 3)}`}
        height={() => 74}
        draw={(ctx, w) => {
          const [l, r] = [14, w - 14];
          const X = (v: number) => l + clamp(v / roof, 0, 1) * (r - l);
          ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
          ctx.fillRect(l, 28, r - l, 14);
          ctx.fillStyle = INK.out;
          ctx.fillRect(l, 28, X(gain) - l, 14);
          line(ctx, X(best), 22, X(best), 48, INK.two, 3);
          if (Number.isFinite(exact)) line(ctx, X(exact), 20, X(exact), 50, INK.exact, 2, [4, 3]);
          label(ctx, 'gain: length out ÷ length in', l, 12, INK.dim, 'left', SMALL);
          label(ctx, Number.isFinite(exact) ? `the norm, ${fmt(exact, 3)}` : 'no limit', Number.isFinite(exact) ? X(exact) : r, 61, INK.exact, Number.isFinite(exact) ? 'center' : 'right', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.out}>gain now</Key>
          <Key colour={INK.two}>your record</Key>
          <Key colour={INK.exact} dashed>the operator’s norm</Key>
        </Legend>
        <OptionGroup aria-label="Machine" value={id} onValueChange={setId} options={IDS.map((k) => ({ value: k, label: MACHINES[k].name }))} />
        <Shapes onPick={(g) => setF(g)} only={['hill', 'step', 'wave', 'saw']}>
          <ActionButton primary onClick={improve}>Improve my input</ActionButton>
        </Shapes>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(gain, 3)} label="gain now" />
          <DemoStat value={fmt(best, 3)} label="your record" />
          <DemoStat value={Number.isFinite(exact) ? fmt(exact, 3) : 'none'} label="norm: the least bound on all gains" alarming={!Number.isFinite(exact)} />
        </div>
        <Callout tone={Number.isFinite(exact) ? undefined : 'orange'}>
          {best > 0.985 * exact ? BEST[id] : id === 'slope' ? BEST.slope : <>Every input is stretched by some factor. The largest that can be had is the norm of the operator. Draw inputs to push the yellow record up, or let the machine improve yours a few times.</>}
        </Callout>
        <DemoNote>“Improve my input” sends the function through the machine and back through its adjoint three times, which favours whatever is stretched most. The exact norms belong to functions of a real variable; on 128 samples the numbers differ slightly. Slopes are compared with the neighbouring sample.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
