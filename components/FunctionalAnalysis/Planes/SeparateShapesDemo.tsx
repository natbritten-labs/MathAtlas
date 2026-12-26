'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { between, dot2, hull, plus, type Vec } from '@/lib/functional-analysis/planes';
import { Callout, clamp, disc, fmt, Grip, INK, Key, LabeledSlider, Legend, line, mapped, planeAxes, planeOf, polyline, region, Stage } from '../shared/kit';

const BLUE: Vec[] = [[-3.1, -0.7], [-1.9, -1.5], [-0.8, -0.4], [-1.3, 1.2], [-2.8, 1]];
const GOLD: Vec[] = [[0.7, -0.6], [2.4, -1.5], [3.1, 0.2], [1.9, 1.5], [0.9, 0.9]];
/** The whole of both shapes fits, on a phone too. */
const view = (w: number, h: number) => planeOf(w, h, Math.min(w, h) / 2 / Math.min(h / 4, w / 7));
/** Where a line n·x = c leaves a big box. */
const across = (n: Vec, c: number): [Vec, Vec] => {
  const l = Math.hypot(...n);
  const foot: Vec = [(n[0] * c) / (l * l), (n[1] * c) / (l * l)];
  return [plus(foot, [-n[1] / l, n[0] / l], 12), plus(foot, [n[1] / l, -n[0] / l], 12)];
};
export function SeparateShapesDemo() {
  const [p, setP] = useState(BLUE);
  const [q, setQ] = useState(GOLD);
  const [dent, setDent] = useState(false);
  const [turn, setTurn] = useState(0);
  const [P, Q] = useMemo(() => [hull(p), hull(q)], [p, q]);
  const gap = useMemo(() => between(P, Q), [P, Q]);
  // The best cut is square to the shortest link between the shapes; the reader may tilt and slide it.
  const cut = useMemo(() => {
    const base = gap && gap.distance > 1e-6 ? plus(gap.b, gap.a, -1) : ([1, 0] as Vec);
    const t = Math.atan2(base[1], base[0]) + (turn * Math.PI) / 180;
    const n: Vec = [Math.cos(t), Math.sin(t)];
    const top = Math.max(...P.map((v) => dot2(n, v)));
    const low = Math.min(...Q.map((v) => dot2(n, v)));
    return { n, top, low, c: (top + low) / 2, works: top < low - 1e-9 };
  }, [P, Q, gap, turn]);
  // A dent makes the blue shape hollow, and lets the gold one reach inside without touching.
  const hollow = useMemo(() => {
    if (!dent || P.length < 3) return null;
    const mid: Vec = [P.reduce((s, v) => s + v[0], 0) / P.length, P.reduce((s, v) => s + v[1], 0) / P.length];
    const i = P.reduce((b, v, k) => (v[0] + P[(k + 1) % P.length][0] > P[b][0] + P[(b + 1) % P.length][0] ? k : b), 0);
    return [...P.slice(0, i + 1), mid, ...P.slice(i + 1)];
  }, [dent, P]);
  const corner = (list: Vec[], set: (v: Vec[]) => void, colour: string, name: string, w: number, h: number) => {
    const v = view(w, h);
    return list.map(([x, y], i) => {
      const move = (a: number, b: number) => set(list.map((r, k) => (k === i ? v.keep(a, b) : r)));
      return <Grip key={`${name}${i}`} x={v.X(x)} y={v.Y(y)} size={12} colour={colour} name={`Corner ${i + 1} of the ${name} shape`} value={`${fmt(x, 1)}, ${fmt(y, 1)}`} onMove={(px, py) => move(...v.at(px, py))} onNudge={(dx, dy) => move(x + 0.05 * dx, y + 0.05 * dy)} />;
    });
  };
  const shift = (by: number) => setQ((s) => s.map((v) => [v[0] + by, v[1]]));
  return (
    <DemoFrame>
      <Stage
        label="Two convex shapes and a line between them. Drag any corner."
        height={(w) => clamp(w * 0.56, 230, 400)}
        draw={(ctx, w, h) => {
          const v = view(w, h);
          planeAxes(ctx, w, h, v);
          const [s, t] = across(cut.n, cut.c);
          if (cut.works) {
            const far = 12;
            region(ctx, mapped(v, [s, t, plus(t, cut.n, -far), plus(s, cut.n, -far)]), 'rgba(56, 189, 248, 0.05)');
            region(ctx, mapped(v, [s, t, plus(t, cut.n, far), plus(s, cut.n, far)]), 'rgba(253, 224, 71, 0.05)');
          }
          region(ctx, mapped(v, P), hollow ? null : INK.crowdSoft, INK.crowd, hollow ? 1.2 : 2.2, hollow ? [4, 4] : []);
          if (hollow) region(ctx, mapped(v, hollow), INK.crowdSoft, INK.crowd, 2.2);
          region(ctx, mapped(v, Q), INK.twoSoft, INK.two, 2.2);
          polyline(ctx, mapped(v, [s, t]), cut.works ? INK.out : INK.gap, 2.6, cut.works ? [] : [7, 6]);
          if (gap && !turn) {
            const [a, b] = mapped(v, [gap.a, gap.b]);
            line(ctx, ...a, ...b, INK.exact, 1.5, [4, 3]);
            disc(ctx, ...a, 4, INK.exact);
            disc(ctx, ...b, 4, INK.exact);
          }
        }}
        overlay={(w, h) => [...corner(p, setP, INK.crowd, 'blue', w, h), ...corner(q, setQ, INK.two, 'gold', w, h)]}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.out}>a line with one shape on each side</Key>
          <Key colour={INK.exact} dashed>the shortest link</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => shift(-0.25)}>Bring them together</ActionButton>
          <ActionButton onClick={() => shift(0.25)}>Draw them apart</ActionButton>
          <ToggleButton pressed={dent} onPressedChange={setDent} aria-label="Put a dent in the blue shape">Put a dent in the blue one</ToggleButton>
          <ActionButton onClick={() => { setP(BLUE); setQ(GOLD); setTurn(0); setDent(false); }}>Reset</ActionButton>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-48 flex-1" label="Tilt the line" value={turn} min={-90} max={90} onValueChange={setTurn} displayValue={`${turn}°`} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(cut.top, 2)} label="largest value of the functional on the blue shape" />
          <DemoStat value={fmt(cut.low, 2)} label="its smallest value on the gold shape" />
          <DemoStat value={gap ? fmt(gap.distance, 2) : 'none'} label="gap between the shapes" alarming={!gap} />
        </div>
        <Callout tone={cut.works ? 'teal' : 'orange'}>
          {!gap
            ? <>{hollow ? 'The gold shape now reaches into the space that the blue one, filled out, would take up.' : 'The shapes touch or overlap.'} No line can part them, however it is tilted.</>
            : cut.works
              ? <>The functional {fmt(cut.n[0], 2)}<em>x</em> {cut.n[1] < 0 ? '−' : '+'} {fmt(Math.abs(cut.n[1]), 2)}<em>y</em> stays below {fmt(cut.c, 2)} on blue and above it on gold. {turn ? 'Several tilts work while there is a gap to spare.' : 'The line stands square across the middle of the shortest link, which always works.'}</>
              : <>This tilt cuts into a shape. The gap of {fmt(gap.distance, 2)} is real, so some line gets through: set the tilt back to 0.</>}
        </Callout>
        <DemoNote>Each shape is the smallest convex one around its five corners. {hollow ? 'With the dent, the dashed outline is the filled-out shape, and only that one matters for a straight cut: a line has all of the dented shape on one side exactly when it has the filled-out one there.' : 'Try the dent, which makes the blue shape hollow.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
