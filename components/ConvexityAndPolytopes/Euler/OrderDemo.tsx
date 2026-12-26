'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { recipe, toOrder } from '@/lib/polytopes/puzzles';
import { edgesOf } from '@/lib/polytopes/solids';
import { norm } from '@/lib/polytopes/vec';
import { Callout, chart, clamp, INK, Key, LabeledSlider, Legend, Pair, Panel, plural, Stage } from '../shared/kit';
import { Scene3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

const TOP = 14;
const KNOWN: Record<string, string> = { '4,4': 'the tetrahedron', '8,6': 'the cube', '6,8': 'the octahedron', '12,14': 'the cuboctahedron', '14,12': 'the rhombic dodecahedron', '5,5': 'the pyramid on a square', '6,5': 'the prism on a triangle' };
/** Say how many corners and faces you want, and get the solid, or the reason why there is none. */
export function OrderDemo() {
  const [V, setV] = useState(9);
  const [F, setF] = useState(8);
  const mesh = useMemo(() => toOrder(V, F), [V, F]);
  const shape = useMemo(() => (mesh ? solid(mesh, { corners: INK.law, ball: 0.035 }) : {}), [mesh]);
  const E = V + F - 2;
  const plan = recipe(V, F);
  const set = (v: number, f: number) => {
    setV(clamp(Math.round(v), 4, TOP));
    setF(clamp(Math.round(f), 4, TOP));
  };
  const axes = (w: number) => ({ x: [3.2, TOP + 0.6] as const, y: [3.2, TOP + 0.6] as const, xTicks: [4, 6, 8, 10, 12, 14], yTicks: [4, 6, 8, 10, 12, 14], yName: 'faces, F', xName: 'corners, V', left: w < 380 ? 30 : 40 });
  const chain = mesh && plan ? `Start with a pyramid on ${plan.base} sides${plan.cuts ? ` and cut ${plural(plan.cuts, 'corner')} where three faces meet` : ''}${plan.raises ? ` and raise a low pyramid on ${plural(plan.raises, 'triangle')}` : ''}.` : '';
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Tap an order: corners across, faces up" tone={INK.cut}>
          <Stage<true>
            label="A map of all pairs of corners and faces, with the possible ones filled in"
            height={(w) => Math.min(410, Math.max(300, w * 0.92))}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, axes(w));
              c.curve([[3, 2], [TOP + 1, 2 * (TOP + 1) - 4]], INK.law, 1.6, [6, 5]);
              c.curve([[2, 3], [2 * (TOP + 1) - 4, TOP + 1]], INK.law, 1.6, [6, 5]);
              for (let v = 4; v <= TOP; v++) for (let f = 4; f <= TOP; f++) c.dot(v, f, recipe(v, f) ? INK.cut : 'rgba(251, 146, 60, 0.45)', recipe(v, f) ? 6 : 2.6);
              ctx.strokeStyle = INK.answer;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(c.X(V), c.Y(F), 11, 0, 2 * Math.PI);
              ctx.stroke();
            }}
            pointer={{
              start: (x, y, w, h) => {
                go(x, y, w, h);
                return true;
              },
              move: (x, y, _s, w, h) => go(x, y, w, h),
            }}
          />
        </Panel>
        <Panel title={mesh ? `A solid with ${V} corners and ${F} faces` : 'No such solid'} tone={mesh ? INK.shape : INK.wrong}>
          <Scene3 label={mesh ? `A solid with ${V} corners and ${F} faces` : 'Nothing: there is no such solid'} height={(w) => Math.min(410, Math.max(280, w * 0.92))} reach={mesh ? 1.08 * Math.max(...mesh.points.map(norm)) : 1.5} shape={shape} spin />
        </Panel>
      </Pair>
      <DemoControls>
        <LabeledSlider label="Corners, V" value={V} min={4} max={TOP} onValueChange={(v) => set(v, F)} />
        <LabeledSlider label="Faces, F" value={F} min={4} max={TOP} onValueChange={(f) => set(V, f)} />
        <Legend>
          <Key colour={INK.cut} dot>a solid exists</Key>
          <Key colour={INK.wrong} dot>none exists</Key>
          <Key colour={INK.law} dashed>the two limits</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={mesh ? edgesOf(mesh.faces).length : E} label={mesh ? 'edges' : 'edges it would need'} alarming={!mesh} />
          <DemoStat value={3 * V} label="edge ends its corners need, at least" />
          <DemoStat value={3 * F} label="sides its faces need, at least" />
        </div>
        <Callout>
          {mesh
            ? `${chain} ${KNOWN[`${V},${F}`] ? `The best known solid with these numbers is ${KNOWN[`${V},${F}`]}.` : ''} Whatever solid you find with ${V} corners and ${F} faces, it will have ${E} edges.`
            : `Euler’s formula would give it ${E} edges, and so ${2 * E} edge ends and as many sides. But ${3 * V > 2 * E ? `${V} corners need three ends each, which makes ${3 * V}` : `${F} faces need three sides each, which makes ${3 * F}`}. There are not enough.`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
  function go(x: number, y: number, w: number, h: number) {
    const left = w < 380 ? 30 : 40;
    const [a, b] = [(x - left) / (w - 14 - left), (h - 40 - y) / (h - 68)];
    set(3.2 + a * (TOP - 2.6), 3.2 + b * (TOP - 2.6));
  }
}
