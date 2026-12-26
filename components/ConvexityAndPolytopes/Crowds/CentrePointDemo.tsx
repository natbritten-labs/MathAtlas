'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { caratheodory, centrePoint, depth } from '@/lib/polytopes/crowds';
import { hull2, type P2 } from '@/lib/polytopes/flat';
import { gaussian, random } from '@/lib/polytopes/vec';
import { Callout, clamp, disc, fmt, frame2, Grip, INK, Key, KeepPoint, Legend, line, polygon, Stage } from '../shared/kit';

type Kind = 'three' | 'cloud' | 'far';
const N = 30;
const crowd = (kind: Kind, seed: number): P2[] => {
  const rnd = random(seed);
  const spot = [[-0.8, -0.55], [0.8, -0.5], [0, 0.72]];
  return Array.from({ length: N }, (_, i) => {
    const [x, y] = [gaussian(rnd), gaussian(rnd)];
    if (kind === 'three') return [spot[i % 3][0] + 0.09 * x, spot[i % 3][1] + 0.08 * y];
    if (kind === 'far') return i < 24 ? [-0.6 + 0.16 * x, -0.25 + 0.16 * y] : [1.05 + 0.05 * x, 0.62 + 0.05 * y];
    return [clamp(0.42 * x, -1.3, 1.3), clamp(0.32 * y, -0.95, 0.95)];
  });
};
/** How deep in a crowd a point sits, and three members of the crowd that hold it. */
export function CentrePointDemo() {
  const [kind, setKind] = useState<Kind>('three');
  const [seed, setSeed] = useState(6);
  const [p, setP] = useState<P2>([-0.35, -0.3]);
  const pts = useMemo(() => crowd(kind, seed), [kind, seed]);
  const { depth: d, angle } = useMemo(() => depth(pts, p), [pts, p]);
  const best = useMemo(() => centrePoint(pts), [pts]);
  const hold = useMemo(() => caratheodory(pts, p), [pts, p]);
  const bound = (q: P2): P2 => [clamp(q[0], -1.4, 1.4), clamp(q[1], -0.95, 0.95)];
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const mean: P2 = [pts.reduce((t, q) => t + q[0], 0) / N, pts.reduce((t, q) => t + q[1], 0) / N];
  const isMean = Math.hypot(p[0] - mean[0], p[1] - mean[1]) < 1e-6;
  return (
    <DemoFrame>
      <Stage
        label="A crowd of thirty points and a point in it, with the line that leaves the fewest on one side"
        height={(w) => Math.min(460, Math.max(310, w * 0.62))}
        draw={(ctx, w, h) => {
          const f = frame2(w, h, 1.04);
          polygon(ctx, f, hull2(pts), null, INK.mute, 1.2, [5, 5]);
          if (hold) polygon(ctx, f, hold.corners.map((i) => pts[i]), INK.shapeSoft, INK.shape, 2);
          line(ctx, f.X(p[0] - 4 * c), f.Y(p[1] - 4 * s), f.X(p[0] + 4 * c), f.Y(p[1] + 4 * s), INK.cut, 2.4);
          pts.forEach(([x, y]) => {
            const few = -s * (x - p[0]) + c * (y - p[1]) > 0;
            disc(ctx, f.X(x), f.Y(y), few ? 5.5 : 4, few ? INK.cut : INK.partner);
          });
          disc(ctx, f.X(best.at[0]), f.Y(best.at[1]), 4, INK.law);
        }}
        overlay={(w, h) => {
          const f = frame2(w, h, 1.04);
          return <Grip x={f.X(p[0])} y={f.Y(p[1])} size={20} colour={INK.answer} name="Your point" value={`${fmt(p[0])}, ${fmt(p[1])}`} onMove={(x, y) => setP(bound(f.at(x, y)))} onNudge={(dx, dy) => setP(bound([p[0] + 0.02 * dx, p[1] + 0.02 * dy]))} />;
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Crowd" value={kind} onValueChange={setKind} options={[{ value: 'three', label: 'Three camps' }, { value: 'cloud', label: 'One cloud' }, { value: 'far', label: 'A few far away' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setP(best.at)}>Go to the deepest place</ActionButton>
          <ActionButton onClick={() => setP(mean)}>Go to the average</ActionButton>
          <ActionButton onClick={() => setSeed((v) => (v % 999) + 1)}>New crowd</ActionButton>
        </div>
        <KeepPoint name="point" x={p[0]} y={p[1]} max={1.7} onRestore={(x, y) => setP(bound([x, y]))} />
        <Legend>
          <Key colour={INK.cut}>the worst line, and the few points beyond it</Key>
          <Key colour={INK.shape}>three points that hold yours</Key>
          <Key colour={INK.law} dot>deepest place found</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${d} of ${N}`} label="points beyond the worst line" />
          <DemoStat value={best.depth} label="the most any place gets here" />
          <DemoStat value={hold ? hold.weights.map((v) => Math.round(100 * v)).join(' ') : '—'} label="per cent of each of the three, mixed to give your point" />
        </div>
        <Callout>
          {d === 0
            ? 'Your point is outside the crowd: a line through it has everybody on one side, and no three of the crowd can hold it.'
            : d * 3 >= N
              ? `A centre point. Every line through it leaves at least a third of the crowd, ${N / 3} points or more, on each side.`
              : `Some line through your point leaves only ${d} on one side. There is always a place where no line leaves fewer than ${N / 3}. Look for it.`}
          {isMean && kind === 'far' ? ' This is the average, and six points far away have pulled it out of the crowd. The deepest place does not budge for them.' : ''}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
