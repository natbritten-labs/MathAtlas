'use client';

import { useMemo, useState } from 'react';
import { bisect } from '@/lib/diff-equations/solve';
import { loadFor, strip } from '@/lib/diff-equations/target';
import { arrow, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Panel, polyline, Stage, Stats } from '../shared/kit';

const EULER = Math.PI ** 2;
/** Bending stiffness of a steel ruler 25 mm wide and 0.5 mm thick: E w d³/12 with E = 200 GPa, in N·m². */
const STIFF = (200e9 * 0.025 * 0.0005 ** 3) / 12;
const TINT = [INK.path, INK.other, INK.start];
/** How far the middle of an arch, or its largest bow, stands out from the line. */
const bow = (pts: readonly (readonly [number, number])[]) => Math.max(...pts.map((p) => Math.abs(p[1])));
/** A ruler pressed at both ends: at certain loads new shapes appear out of nothing. */
export function RulerDemo() {
  const [load, setLoad] = useState(1.12);
  const [length, setLength] = useState(30);
  const [shape, setShape] = useState<'0' | '1' | '2' | '3'>('1');
  const newton = (STIFF * EULER) / (length / 100) ** 2;
  const shapes = useMemo(() => [1, 2, 3].filter((n) => load > n * n + 1e-6).map((n) => {
    const alpha = bisect((a) => loadFor(a, n) - load * EULER, 1e-6, 3.13);
    return { n, alpha, pts: strip(alpha, n, 200) };
  }), [load]);
  const branches = useMemo(() => [1, 2, 3].map((n) => Array.from({ length: 70 }, (_, i) => {
    // Closer together where the load climbs steeply.
    const a = 0.001 + 3.12 * (1 - (1 - i / 69) ** 2);
    return [loadFor(a, n) / EULER, bow(strip(a, n, 100))] as const;
  })), []);
  const mine = shapes.find((s) => String(s.n) === shape);
  const near = Math.abs(load - 1) < 0.03;
  return (
    <DemoFrame>
      <Stage
        label="A ruler pressed at its ends"
        height={(w) => clamp(w * 0.42, 240, 330)}
        draw={(ctx, w, h) => {
          const u = Math.min(w * 0.72, (h - 40) * 1.9);
          const mid = h / 2 + 8;
          const end = mine ? mine.pts.at(-1)![0] : 1;
          const show = (pts: readonly (readonly [number, number])[], colour: string, width: number) => {
            const e = pts.at(-1)![0];
            for (const s of [1, -1]) polyline(ctx, pts.map(([x, y]) => [w / 2 + (x - e / 2) * u, mid - s * y * u] as [number, number]), s > 0 ? colour : 'rgba(148, 163, 184, 0.28)', s > 0 ? width : 1.4, s > 0 ? [] : [4, 4]);
          };
          if (mine) show(mine.pts, TINT[mine.n - 1], 6);
          else polyline(ctx, [[w / 2 - u / 2, mid], [w / 2 + u / 2, mid]], load > 1 ? INK.warn : INK.good, 6);
          const press = clamp(16 + 9 * load, 16, 80);
          for (const s of [-1, 1]) {
            const x = w / 2 + (s * end * u) / 2;
            const out = end < 0 ? -s : s;
            arrow(ctx, clamp(x + out * (press + 10), 4, w - 4), mid, x + out * 10, mid, INK.exact, 3, 10);
            disc(ctx, x, mid, 6, INK.exact);
          }
        }}
      />
      <Panel title="All shapes of rest, for every load">
        <Stage
          label="Size of the bow against the load, with one branch for each family of shapes"
          height={(w) => clamp(w * 0.36, 230, 290)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, 10], y: [0, 0.45], xTicks: [0, 1, 2, 4, 6, 8, 9, 10], yTicks: [0, 0.2, 0.4], xName: 'load, in units of Euler’s load', yName: 'bow, as a share of the length', left: 34, bottom: 36 });
            c.curve([[0, 0], [1, 0]], INK.good, 3.5);
            c.curve([[1, 0], [10, 0]], INK.warn, 2.2, [6, 5]);
            branches.forEach((b, i) => c.curve(b, TINT[i], 2.4, i ? [6, 5] : []));
            c.upright(load, INK.exact);
            c.dot(load, mine ? bow(mine.pts) : 0, mine ? TINT[mine.n - 1] : load > 1 ? INK.warn : INK.good, 6);
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>one arch, holds</Key>
          <Key colour={INK.other} dashed>two arches, gives way</Key>
          <Key colour={INK.start} dashed>three arches, gives way</Key>
          <Key colour={INK.good}>straight and safe</Key>
          <Key colour={INK.warn} dashed>straight but ready to jump</Key>
        </Legend>
        <LabeledSlider label={`Load, now ${fmt(load, 2)} times Euler’s`} value={load} min={0} max={10} step={0.01} displayValue={`${fmt(load * newton, 1)} N`} onValueChange={setLoad} />
        <OptionGroup aria-label="Shape shown" options={[{ value: '0', label: 'Straight' }, { value: '1', label: 'One arch' }, { value: '2', label: 'Two arches' }, { value: '3', label: 'Three arches' }]} value={shape} onValueChange={setShape} />
        <LabeledSlider label="Length of the ruler" value={length} min={10} max={100} step={1} displayValue={`${length} cm`} onValueChange={setLength} />
        <Stats>
          <DemoStat value={`${fmt(newton, newton < 10 ? 1 : 0)} N`} label="Euler’s load for this steel ruler" />
          <DemoStat value={String(1 + 2 * shapes.length)} label="shapes of rest at this load, both sides counted" />
          <DemoStat value={mine ? `${fmt(length * mine.pts.at(-1)![0], 1)} cm` : `${length} cm`} label="between the two ends" />
        </Stats>
        <Callout>
          {load <= 1 + 1e-6
            ? `Below Euler’s load the straight ruler is the only shape of rest. Push it aside and it springs back. ${near ? 'You are just about to pass the point.' : 'Press harder.'}`
            : shape === '0'
              ? 'The straight ruler is still at rest at this load, but like a pencil on its tip. The least disturbance sends it into an arch.'
              : !mine
                ? `This shape does not exist yet. It appears at ${Number(shape) ** 2} times Euler’s load.`
                : mine.n === 1
                  ? `At this load the ruler rests in an arch, to one side or the other. The law and the two ends allow ${1 + 2 * shapes.length} shapes in all. Only the single arch holds by itself.`
                  : `A shape with ${mine.n === 2 ? 'two' : 'three'} arches obeys the same law and the same conditions at the ends. A free ruler would snap out of it into a single arch, unless you hold it at its crossings.`}
        </Callout>
        <DemoNote>θ″ + P sin θ = 0 along the ruler, with no bending at the hinged ends, solved for large bends as well. A ruler of steel, 25 mm × 0.5 mm. Double the length and it carries a quarter of the load. At high loads the arch bends round until its ends meet and pass each other, which a real ruler can do only sideways.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
