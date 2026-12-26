'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { sample, type Curve } from '@/lib/functional-analysis/curves';
import { askDelta, DELTAS, type DeltaId } from '@/lib/functional-analysis/calculus';
import { Callout, chart, clamp, disc, fmt, Grip, INK, Key, LabeledSlider, layout, Legend, line, Shapes, SketchPad, Stage, tens, trace } from '../shared/kit';

const IDS = Object.keys(DELTAS) as DeltaId[];
const PAD = { x: [0, 1] as const, y: [-1.2, 1.2] as const, left: 34, right: 12, top: 24, bottom: 30 };
const WIDTHS = Array.from({ length: 13 }, (_, i) => 0.4 / 2 ** (i / 2));
export function NeedleDemo() {
  const [phi, setPhi] = useState<Curve>(() => sample((x) => 0.75 * Math.sin(5 * x) + 0.15));
  const [id, setId] = useState<DeltaId>('bell');
  const [c, setC] = useState(0.3);
  const [k, setK] = useState(3);
  const w = WIDTHS[k];
  // The limit is read off the drawn curve: its value at c, or minus its slope.
  const near = (x: number) => { const t = clamp(x * phi.length - 0.5, 0, phi.length - 1); const i = Math.min(phi.length - 2, Math.floor(t)); return phi[i] + (phi[i + 1] - phi[i]) * (t - i); };
  const limit = id === 'pair' ? -(near(c + 0.004) - near(c - 0.004)) / 0.008 : near(c);
  const answers = useMemo(() => WIDTHS.map((v) => askDelta(id, c, v, phi)), [id, c, phi]);
  const now = answers[k];
  const top = Math.max(2, 1.15 * Math.max(...trace((x) => Math.abs(DELTAS[id].at(x, w)), -0.5, 0.5, 400).map((p) => p[1])));
  const [lo, hi] = [Math.min(limit, ...answers), Math.max(limit, ...answers)];
  const room = Math.max(0.15, (hi - lo) * 0.2);
  return (
    <DemoFrame>
      <Stage
        label={`A ${DELTAS[id].name.toLowerCase()} of width ${fmt(w, 3)} at ${fmt(c, 2)}`}
        height={(q) => clamp(q * 0.3, 150, 210)}
        draw={(ctx, W, H) => {
          const v = chart(ctx, W, H, { ...PAD, y: [id === 'pair' ? -top : id === 'wiggle' ? -0.3 * top : 0, top], xTicks: [0, 0.5, 1], yTicks: [0, Math.floor(top / 1.15)], yName: 'the needle: the axis stretches to hold it' });
          v.curve(trace((x) => DELTAS[id].at(x - c, w), 0, 1, 1600), INK.aid, 2);
        }}
      />
      <SketchPad
        f={phi}
        onDraw={setPhi}
        name="The function being asked about"
        axes={{ yName: 'φ. Draw it' }}
        height={(q) => clamp(q * 0.38, 190, 260)}
        under={(ctx, v) => { ctx.fillStyle = INK.aidSoft; ctx.fillRect(v.X(clamp(c - w / 2, 0, 1)), v.top, v.X(clamp(c + w / 2, 0, 1)) - v.X(clamp(c - w / 2, 0, 1)), v.bottom - v.top); }}
        over={(ctx, v) => {
          const y = near(c);
          if (id === 'pair') { const m = -limit; line(ctx, v.X(c - 0.13), v.Y(y - 0.13 * m), v.X(c + 0.13), v.Y(y + 0.13 * m), INK.out, 2.4); }
          disc(ctx, v.X(c), v.Y(y), 6, INK.out);
        }}
        overlay={(W, H) => <Grip x={layout(W, H, PAD).X(c)} y={H - 30} colour={INK.aid} name="Where the needle stands" value={fmt(c, 2)} onMove={(x) => setC(clamp(layout(W, H, PAD).atX(x), 0.05, 0.95))} onNudge={(dx) => setC((v) => clamp(v + 0.02 * dx, 0.05, 0.95))} />}
      />
      <Stage
        label={`The number that comes out is ${fmt(now, 3)}, and its limit is ${fmt(limit, 3)}`}
        height={(q) => clamp(q * 0.3, 160, 200)}
        draw={(ctx, W, H) => {
          const v = chart(ctx, W, H, { x: [0.4, 0.4 / 64], logX: true, y: [lo - room, hi + room], xTicks: [0.1, 0.01], xText: tens, yTicks: [Number(limit.toFixed(2))], yName: '∫ needle × φ', xName: 'width of the needle, getting thinner' });
          v.level(limit, INK.exact, [5, 4]);
          v.curve(WIDTHS.map((x, i): [number, number] => [x, answers[i]]), INK.out, 2.4);
          v.dot(w, now, INK.two, 5.5);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.aid}>the needle</Key>
          <Key colour={INK.one}>φ</Key>
          <Key colour={INK.out}>what the needle reports</Key>
          <Key colour={INK.exact} dashed>its limit</Key>
        </Legend>
        <OptionGroup aria-label="Kind of needle" value={id} onValueChange={setId} options={IDS.map((q) => ({ value: q, label: DELTAS[q].name }))} />
        <LabeledSlider label="Thinner" value={k} min={0} max={WIDTHS.length - 1} onValueChange={setK} displayValue={`width ${fmt(w, 3)}`} />
        <Shapes onPick={(g) => setPhi(g)} only={['hill', 'wave', 'tent', 'mixed']} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(now, 3)} label="the needle’s report" />
          <DemoStat value={fmt(limit, 3)} label={id === 'pair' ? 'minus the slope of φ at c' : 'φ(c)'} />
          <DemoStat value={fmt(top / 1.15, 1)} label="height of the needle" />
        </div>
        <Callout>
          {id === 'pair'
            ? <>One spike up, one spike down, both ever higher: the areas cancel, and what is left is minus the slope of φ. This limit is δ′, the slope of Dirac’s delta.</>
            : id === 'wiggle'
              ? <>These needles don’t even die away to the sides. They wiggle faster and faster, and the wiggles cancel. For smooth φ the report still closes in on φ(c), though away from c the needles themselves have no limit.</>
              : <>The needle grows without bound and has no limit as a function. The numbers it reports have a perfectly good one: φ(c). So keep the numbers and forget the needle. Dirac’s delta is the rule φ ↦ φ(c).</>}
        </Callout>
        <DemoNote>φ is joined up by straight lines between {phi.length} samples and taken as 0 outside the picture, so very near the ends, or at a corner or a break, the report may settle on something between two values.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
