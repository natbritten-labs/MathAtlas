'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { carry } from '@/lib/algebraic-topology/turning';
import { add, scale, unit } from '@/lib/polytopes/vec';
import { arrow, Callout, disc, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, polyline, Scene3, Stage, useRunning, useSimLoop, type Shape3 } from '../shared/kit';
import { arrow3, tube, type Face3 } from '../shared/draw';

const BUNDLES = [
  { id: 'arrows', name: 'Arrows lying on the ball', turns: 2, said: 'Two whole turns. If the ball could be combed, the comb would show how to undo them, so it cannot.' },
  { id: 'hopf', name: 'Circles of the Hopf map', turns: 1, said: 'One whole turn, the generator. The circles of the Hopf map are tied together as simply as circles over a ball can be without falling apart.' },
  { id: 'flat', name: 'Circles side by side', turns: 0, said: 'No turn at all. This is the plain product of ball and circle.' },
];
const BASE = [0, 1, 0];
/** The circle that touches the base point and has radius πs, seen from the middle of the ball. */
const loopAt = (s: number, n = 72): number[][] => {
  const a = Math.PI * s;
  const middle = [Math.sin(a), Math.cos(a), 0];
  const e = [Math.cos(a), -Math.sin(a), 0];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    // Begins at the base point, which lies in the direction −e from the middle.
    return unit(add(scale(middle, Math.cos(a)), scale(add(scale(e, -Math.cos(t)), [0, 0, Math.sin(t)]), Math.sin(a))));
  });
};
const BALL = ((): Face3[] => {
  const [m, n] = [20, 40];
  const p = (i: number, j: number) => { const [a, b] = [(Math.PI * i) / m, (2 * Math.PI * j) / n]; return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; };
  return Array.from({ length: m * n }, (_, k) => {
    const [i, j] = [Math.floor(k / n), k % n];
    const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)];
    const loop = i === 0 ? [q[2], q[3], q[0]] : i === m - 1 ? [q[0], q[1], q[2]] : q;
    return { loop: loop.map((v) => v.map((x) => 0.99 * x)), normals: loop, colour: INK.space, alpha: 0.5 };
  });
})();
/** Loops sweep once over a ball. The turn they give to a circle over the base point is a loop of turns, and it has a number. */
export function SweepSphereDemo() {
  const [s, setS] = useState(0.36);
  const [id, setId] = useState('arrows');
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setS((v) => (v + 0.07 * dt) % 1), running, box);
  const bundle = BUNDLES.find((b) => b.id === id)!;
  const area = 2 * Math.PI * (1 - Math.cos(Math.PI * s));
  const angle = (bundle.turns / 2) * area;
  const shape = useMemo((): Shape3 => {
    const path = loopAt(s);
    let v: number[] = [0, 0, 1];
    const arrows = path.map((p, i) => { if (i) v = carry(path[i - 1], p, v); return { p, v }; });
    const show = id === 'arrows' ? arrows.filter((_, i) => i % 6 === 0) : [];
    return {
      faces: BALL,
      rods: [...tube(path, INK.loop, 0.018), ...show.flatMap(({ p, v: d }, i) => arrow3(p, add(p, scale(d, 0.32)), i === 0 ? INK.law : i === show.length - 1 ? INK.wrong : INK.fill, i === 0 || i === show.length - 1 ? 0.017 : 0.01))],
      balls: [{ at: BASE, colour: INK.law, r: 0.05 }],
    };
  }, [s, id]);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The loop, sweeping over the ball">
            <Scene3 shape={shape} reach={1.3} label="A loop through the top of a ball" height={(w) => Math.min(400, Math.max(280, w * 0.92))} />
          </Panel>
          <Panel title="Turn of the circle over the base point, in whole turns">
            <Stage
              label={`After ${Math.round(100 * s)} percent of the sweep the turn is ${(angle / (2 * Math.PI)).toFixed(2)}`}
              height={(w) => Math.min(400, Math.max(280, w * 0.92))}
              draw={(ctx, w, h) => {
                const [x0, x1, y0, y1] = [34, w - 18, h - 34, 118];
                const X = (v: number) => x0 + v * (x1 - x0);
                const Y = (v: number) => y0 - (v / 2) * (y0 - y1);
                for (const t of [0, 1, 2]) {
                  line(ctx, x0, Y(t), x1, Y(t), t === bundle.turns ? 'rgba(248, 250, 252, 0.5)' : INK.grid, 1, t === bundle.turns ? [5, 4] : []);
                  label(ctx, String(t), x0 - 14, Y(t), INK.dim, 'center');
                }
                label(ctx, 'part of the ball swept over', (x0 + x1) / 2, h - 12, INK.dim, 'center');
                const at = (v: number): [number, number] => [X(v), Y((bundle.turns / 2) * (1 - Math.cos(Math.PI * v)))];
                polyline(ctx, Array.from({ length: 81 }, (_, i) => at(i / 80)), 'rgba(251, 146, 60, 0.35)', 3);
                polyline(ctx, Array.from({ length: 81 }, (_, i) => at((s * i) / 80)), INK.wrong, 4);
                disc(ctx, ...at(s), 7, INK.wrong);
                const [cx, cy, r] = [w / 2, 58, 40];
                ctx.strokeStyle = INK.mute;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, 2 * Math.PI);
                ctx.stroke();
                arrow(ctx, cx, cy, cx, cy - r + 3, INK.law, 2, 9);
                arrow(ctx, cx, cy, cx + (r - 3) * Math.sin(angle), cy - (r - 3) * Math.cos(angle), INK.wrong, 3, 11);
                label(ctx, 'before', cx - r - 34, cy, INK.law, 'center');
                label(ctx, 'after', cx + r + 30, cy, INK.wrong, 'center');
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <OptionGroup aria-label="What sits over each point" value={id} onValueChange={setId} options={BUNDLES.map((b) => ({ value: b.id, label: b.name }))} />
        <LabeledSlider label="Part of the sweep" value={s} min={0} max={1} step={0.005} onValueChange={(v) => { setRunning(false); setS(v); }} displayValue={`${Math.round(100 * s)}%`} />
        <ActionButton primary onClick={() => setRunning(!running)}>{running ? 'Hold it' : 'Let it sweep'}</ActionButton>
        <Legend><Key colour={INK.law} dot>base point and starting direction</Key><Key colour={INK.loop}>the loop</Key><Key colour={INK.wrong}>direction after going round</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${(area / Math.PI).toFixed(2)} π`} label="area swept over so far, out of 4π" tone="amber" />
          <DemoStat value={bundle.turns} label="whole turns made by the end of the sweep" />
        </div>
        <Callout>{bundle.said} The sweep begins and ends with the loop that stands still, so the turns begin and end at “no turn” and make up a loop in the circle of turns.</Callout>
        <DemoNote>One dimension of the ball is given up and one turn of the circle appears: this is the boundary map π₂(S²) → π₁(S¹) in the long exact sequence of a bundle, and it multiplies by the number shown, up to a choice of sign. Carried without spinning, an arrow comes back turned by exactly the area inside its loop.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
