'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { flow2, norm2by2 } from '@/lib/functional-analysis/matrices';
import { arrow, Callout, chart, disc, fmt, Grip, INK, KeepPoint, Key, label, LabeledSlider, Legend, line, Pair, Panel, planeAxes, planeOf, polyline, SMALL, Stage } from '../shared/kit';

const T = 12;
export function TransientDemo() {
  const [lean, setLean] = useState(80);
  const [slow, setSlow] = useState(0.15);
  const [fast, setFast] = useState(0.5);
  const [start, setStart] = useState<[number, number]>([0, 1]);
  // Eigenvectors: the first axis, and a second one leaning over towards it.
  const t = ((90 - lean) * Math.PI) / 180;
  const A = useMemo(() => {
    const [c, s] = [Math.cos(t), Math.sin(t)];
    // Columns of eigenvectors P = [1, c; 0, s] and eigenvalues −slow, −fast.
    return [-slow, ((slow - fast) * c) / s, 0, -fast] as const;
  }, [t, slow, fast]);
  const times = useMemo(() => Array.from({ length: 241 }, (_, i) => (i * T) / 240), []);
  const most = useMemo(() => times.map((q) => norm2by2(flow2(A, q))), [A, times]);
  const path = useMemo(() => times.map((q): [number, number] => { const [a, b, c, d] = flow2(A, q); return [a * start[0] + b * start[1], c * start[0] + d * start[1]]; }), [A, times, start]);
  const sizes = path.map(([x, y]) => Math.hypot(x, y) / Math.max(1e-9, Math.hypot(...start)));
  const [peak, own] = [Math.max(...most), Math.max(...sizes)];
  const top = Math.max(1.4, peak * 1.12);
  const worst = () => {
    // The start that has grown most at the time of the greatest possible growth.
    const [a, b, c, d] = flow2(A, times[most.indexOf(peak)]);
    const turn = Math.atan2(2 * (a * b + c * d), a * a + c * c - b * b - d * d) / 2;
    setStart([Math.cos(turn), Math.sin(turn)]);
  };
  const half = Math.max(1.35, Math.min(6, peak * 1.1));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The motion. Drag the start round" tone={INK.one}>
          <Stage
            label="The path from the start to rest, with the two eigenvector directions"
            height={(w) => Math.min(w, 340)}
            draw={(ctx, w, h) => {
              const v = planeOf(w, h, half);
              planeAxes(ctx, w, h, v);
              for (const [x, y, c] of [[1, 0, INK.crowd], [Math.cos(t), Math.sin(t), INK.aid]] as const) line(ctx, v.X(-9 * x), v.Y(-9 * y), v.X(9 * x), v.Y(9 * y), c, 2);
              ctx.strokeStyle = INK.dim;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.arc(v.X(0), v.Y(0), v.unit, 0, 7);
              ctx.stroke();
              ctx.setLineDash([]);
              polyline(ctx, path.map(([x, y]) => [v.X(x), v.Y(y)] as [number, number]), INK.one, 2.6);
              arrow(ctx, v.X(path[8][0]), v.Y(path[8][1]), v.X(path[14][0]), v.Y(path[14][1]), INK.one, 2.6, 10);
              disc(ctx, v.X(0), v.Y(0), 4, INK.exact);
            }}
            overlay={(w, h) => {
              const v = planeOf(w, h, half);
              const set = (x: number, y: number) => { const l = Math.hypot(x, y); if (l > 0.05) setStart([x / l, y / l]); };
              return <Grip x={v.X(start[0])} y={v.Y(start[1])} colour={INK.one} name="The start" value={`${fmt(start[0], 2)}, ${fmt(start[1], 2)}`} onMove={(px, py) => set(...v.at(px, py))} onNudge={(dx, dy) => set(start[0] + 0.06 * dx, start[1] + 0.06 * dy)} />;
            }}
          />
        </Panel>
        <Panel title="Distance from rest as time passes" tone={INK.gap}>
          <Stage
            label={`Greatest growth ${fmt(peak, 2)} times`}
            height={(w) => Math.min(w, 340)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, T], y: [0, top], xTicks: [0, 4, 8, 12], yTicks: [0, 1, Math.round(top / 1.12)].filter((v, i, l) => l.indexOf(v) === i), yName: 'size, start = 1', xName: 'time' });
              c.curve(times.map((q): [number, number] => [q, Math.exp(-slow * q)]), INK.old, 1.8, [5, 4]);
              c.curve(times.map((q, i): [number, number] => [q, most[i]]), INK.gap, 2.2);
              c.curve(times.map((q, i): [number, number] => [q, sizes[i]]), INK.one, 2.6);
              label(ctx, 'what the eigenvalues promise', c.right - 4, c.Y(Math.exp(-slow * 9)) - 10, INK.old, 'right', SMALL);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>your start</Key>
          <Key colour={INK.gap}>the most any start can grow</Key>
          <Key colour={INK.crowd}>slow direction</Key>
          <Key colour={INK.aid}>fast direction</Key>
        </Legend>
        <LabeledSlider label="How far the second direction leans towards the first" value={lean} min={0} max={87} onValueChange={setLean} displayValue={`${lean}°, leaving ${90 - lean}° between them`} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Rate of decay along the first" value={slow} min={0.05} max={1} step={0.05} onValueChange={setSlow} displayValue={fmt(slow, 2)} />
          <LabeledSlider label="Rate of decay along the second" value={fast} min={0.05} max={1} step={0.05} onValueChange={setFast} displayValue={fmt(fast, 2)} />
        </div>
        <ActionButton primary onClick={worst}>Find the start that grows most</ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`× ${fmt(own, 2)}`} label="greatest size on the way from your start" />
          <DemoStat value={`× ${fmt(peak, 2)}`} label="greatest size from any start" alarming={peak > 1.001} />
          <DemoStat value={`${fmt(-slow, 2)}, ${fmt(-fast, 2)}`} label="eigenvalues: both negative, always" />
        </div>
        <Callout tone={peak > 1.001 ? 'orange' : 'teal'}>
          {peak > 1.001
            ? <>Both eigenvalues are negative, so in the end everything dies away. First, though, it can grow to {fmt(peak, 2)} times its size. The start is a small difference of two large arrows that nearly cancel; one of them fades faster, and the other is left standing.</>
            : lean === 0
              ? <>The two directions stand at a right angle, and nothing ever grows. For such operators, called normal, the eigenvalues tell the whole story.</>
              : <>With these rates and this angle nothing grows. Lean the directions closer together, or make the two rates more different.</>}
        </Callout>
        <DemoNote>The motion is x′ = Ax with a 2 × 2 matrix, solved exactly. In 1993 Lloyd Trefethen, Anne Trefethen, Satish Reddy and Tobin Driscoll showed that small disturbances in smoothly flowing water can grow by factors of many thousands in this way, although all the eigenvalues say that the flow is stable.</DemoNote>
        <KeepPoint name="Start" x={start[0]} y={start[1]} max={1.01} onRestore={(x, y) => setStart([x, y])} />
      </DemoControls>
    </DemoFrame>
  );
}
