'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { countFaces, cyclic, facesFromH, hFromFaces, leastH, mostH } from '@/lib/polytopes/puzzles';
import { direction, random } from '@/lib/polytopes/vec';
import { Callout, chart, disc, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, SMALL, Stage } from '../shared/kit';

type Kind = 'round' | 'curve' | 'stacked';
const NAMES = ['corners', 'edges', 'triangles', 'tetrahedra', '4-faces', '5-faces'];
const MOST: Record<number, number> = { 3: 20, 4: 16, 5: 14, 6: 12 };
/** How many faces of each kind a polytope with n corners has, between the fewest and the most. */
export function FaceBudgetDemo() {
  const [d, setD] = useState(4);
  const [want, setN] = useState(12);
  const [kind, setKind] = useState<Kind>('round');
  const [seed, setSeed] = useState(1);
  const n = Math.max(d + 1, Math.min(MOST[d], want));
  const faces = useMemo(() => {
    if (kind === 'stacked') return facesFromH(leastH(n, d));
    const rnd = random(seed * 613 + n * 7 + d);
    return countFaces(kind === 'curve' ? cyclic(n, d) : Array.from({ length: n }, () => direction(d, rnd)));
  }, [kind, n, d, seed]);
  const h = hFromFaces(faces);
  const [low, high] = [facesFromH(leastH(n, d)), facesFromH(mostH(n, d))];
  const [hLow, hHigh] = [leastH(n, d), mostH(n, d)];
  const top = Math.log10(Math.max(...high));
  const hTop = Math.max(...hHigh);
  const room = high[d - 1] - low[d - 1];
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Faces of each dimension, between the fewest and the most" tone={INK.shape}>
          <Stage
            label={`Numbers of faces: ${faces.join(', ')}`}
            height={(w) => Math.min(380, Math.max(280, w * 0.8))}
            draw={(ctx, w, hh) => {
              const c = chart(ctx, w, hh, { x: [-0.5, d - 0.5], y: [0, top + 0.25], xTicks: [], yTicks: Array.from({ length: Math.floor(top + 0.25) + 1 }, (_, i) => i), yText: (v) => (10 ** v).toLocaleString('en-US'), yName: 'how many (each line is ten times the last)', xName: 'kind of face' });
              faces.forEach((f, k) => {
                const [x, y0, y1] = [c.X(k), c.Y(Math.log10(low[k])), c.Y(Math.log10(high[k]))];
                line(ctx, x, y0, x, y1, 'rgba(45, 212, 191, 0.35)', 16);
                line(ctx, x - 12, y0, x + 12, y0, INK.cut, 2);
                line(ctx, x - 12, y1, x + 12, y1, INK.cut, 2);
                disc(ctx, x, c.Y(Math.log10(f)), 6, INK.shape);
                label(ctx, f.toLocaleString('en-US'), x + 14, c.Y(Math.log10(f)) - 10, INK.text, 'left', SMALL);
                label(ctx, d > 4 && w < 420 ? NAMES[k].replace('tetrahedra', 'tetra.').replace('triangles', 'tri.') : NAMES[k], x, c.bottom + 12, INK.dim, 'center', SMALL);
              });
            }}
          />
        </Panel>
        <Panel title="The same facts in their hidden form: the h-numbers" tone={INK.answer}>
          <Stage
            label={`h-numbers: ${h.join(', ')}`}
            height={(w) => Math.min(380, Math.max(240, w * 0.68))}
            draw={(ctx, w, hh) => {
              const step = [1, 2, 5, 10, 20, 50, 100].find((s) => hTop / s <= 6)!;
              const c = chart(ctx, w, hh, { x: [-0.6, d + 0.6], y: [0, hTop * 1.18], xTicks: h.map((_, i) => i), yTicks: Array.from({ length: Math.floor((hTop * 1.18) / step) + 1 }, (_, i) => i * step), yName: 'size', xName: 'number in the row' });
              h.forEach((v, k) => {
                c.bar(k - 0.3, k + 0.3, v, 'rgba(253, 224, 71, 0.75)');
                line(ctx, c.X(k - 0.38), c.Y(hHigh[k]), c.X(k + 0.38), c.Y(hHigh[k]), INK.cut, 2);
                line(ctx, c.X(k - 0.38), c.Y(hLow[k]), c.X(k + 0.38), c.Y(hLow[k]), INK.cut, 2);
                label(ctx, String(v), c.X(k), c.Y(v) - 10, INK.text, 'center', SMALL);
              });
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Dimension" value={d} onValueChange={setD} options={[3, 4, 5, 6].map((v) => ({ value: v, label: `${v} dimensions` }))} />
        <LabeledSlider label="Corners" value={n} min={d + 1} max={MOST[d]} onValueChange={setN} />
        <OptionGroup aria-label="Polytope" value={kind} onValueChange={setKind} options={[{ value: 'round', label: 'Random points on a sphere' }, { value: 'curve', label: 'Points on the curve' }, { value: 'stacked', label: 'A simplex with pyramids stacked on' }]} />
        <ActionButton disabled={kind !== 'round'} onClick={() => setSeed((s) => (s % 900) + 1)}>Throw again</ActionButton>
        <Legend>
          <Key colour={INK.shape} dot>this polytope</Key>
          <Key colour={INK.cut}>the fewest and the most, with {n} corners</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={low[d - 1].toLocaleString('en-US')} label="walls, at least" />
          <DemoStat value={faces[d - 1].toLocaleString('en-US')} label="walls it has" />
          <DemoStat value={high[d - 1].toLocaleString('en-US')} label="walls, at most" />
        </div>
        <Callout>
          {room === 0
            ? d === 3 ? 'In space there is no choice: Euler’s formula fixes the edges and faces of a solid made of triangles as soon as the corners are known.' : 'With so few corners there is no choice at all.'
            : kind === 'curve'
              ? 'The points on the curve reach the upper limit in every dimension at once. No polytope with as many corners has more faces of any kind.'
              : kind === 'stacked'
                ? 'Begin with a simplex and put a low pyramid on a wall, again and again. That gives the fewest faces of every kind.'
                : `Random points use ${Math.round((100 * (faces[d - 1] - low[d - 1])) / room)}% of the room for walls. The row of h-numbers reads the same backwards, whatever you throw: ${h.join(', ')}.`}
        </Callout>
        <DemoNote>The faces of the first two kinds of polytope are counted from their hulls. Those of the stacked one come from the formula. All limits are for polytopes whose walls are simplices.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
