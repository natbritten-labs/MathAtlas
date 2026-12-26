'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import type { Measure } from '@/lib/functional-analysis/curves';
import { distances, SEQUENCES, STAGES, type SequenceId } from '@/lib/functional-analysis/spaces';
import { Callout, cellText, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, SMALL, Stage, trace } from '../shared/kit';

const IDS = Object.keys(SEQUENCES) as SequenceId[];
/** Where each sequence is heading, and whether that is a continuous function. */
const STORY: Record<SequenceId, Record<'sup' | 'two', { closes: boolean; text: string }>> = {
  ramps: {
    sup: { closes: false, text: 'By the largest gap these ramps never settle: a ramp eight times as steep is always nearly 1 away somewhere near the middle.' },
    two: { closes: true, text: 'By the typical gap the ramps close in on each other. But what they close in on is a jump, and no continuous function is there. Among continuous functions this is a hole.' },
  },
  corners: {
    sup: { closes: true, text: 'By the largest gap they close in, and on a continuous function with one corner. Its slope is missing at the corner, so among functions that have a slope everywhere this is a hole, and among continuous ones it is not.' },
    two: { closes: true, text: 'They close in by this measure too, on the same function with a corner.' },
  },
  spikes: {
    sup: { closes: false, text: 'The spikes grow taller and taller, so by the largest gap they run away from one another.' },
    two: { closes: true, text: 'The spikes grow taller but thinner, and by the typical gap they close in on the function that is 0 everywhere. That one is continuous: no hole here.' },
  },
  ripples: {
    sup: { closes: false, text: 'Somewhere one ripple is up while another is down, so they stay well over 1½ apart. They close in on nothing.' },
    two: { closes: false, text: 'Any two ripples stay exactly 1 apart by this measure, since they stand at right angles. They close in on nothing.' },
  },
};
export function CauchyDemo() {
  const [id, setId] = useState<SequenceId>('ramps');
  const [how, setHow] = useState<'sup' | 'two'>('two');
  const [last, setLast] = useState(4);
  const table = useMemo(() => distances(id, how as Measure), [id, how]);
  const top = Math.max(...table.flat());
  const tail = table[STAGES.length - 2][STAGES.length - 1];
  const s = STORY[id][how];
  const y = id === 'spikes' ? 3.6 : 1.3;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`${SEQUENCES[id].name}: the first ${last + 1}`} tone={INK.one}>
          <Stage
            label={`The first ${last + 1} functions of the sequence`}
            height={(w) => Math.min(w * 0.85, 320)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 1], y: id === 'spikes' ? [-0.3, y] : [-y, y], xTicks: [0, 0.5, 1], yTicks: id === 'spikes' ? [0, 1, 2, 3] : [-1, 0, 1], left: 34, bottom: 30 });
              for (let k = 0; k <= last; k++) {
                ctx.globalAlpha = k === last ? 1 : 0.2 + (0.5 * k) / Math.max(1, last);
                c.curve(trace((x) => SEQUENCES[id].at(STAGES[k], x), 0, 1, id === 'ripples' ? 1600 : 640), INK.one, k === last ? 2.6 : 1.5);
                ctx.globalAlpha = 1;
              }
            }}
          />
        </Panel>
        <Panel title="Distance between every two of them" tone={INK.gap}>
          <Stage<number>
            label="A table of distances"
            height={(w) => Math.min(w * 0.85, 320)}
            pointer={{ start: (px, _y, w, h) => { const side = Math.min(w - 50, h - 50); setLast(clamp(Math.floor(((px - 38) / side) * 8), 0, 7)); return 0; }, move: () => {} }}
            draw={(ctx, w, h) => {
              const side = Math.min(w - 50, h - 50);
              const cell = side / 8;
              table.forEach((row, i) => row.forEach((d, j) => {
                const [x, yy] = [38 + j * cell, 26 + i * cell];
                ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
                ctx.fillRect(x, yy, cell - 1.5, cell - 1.5);
                ctx.globalAlpha = top > 0 ? 0.92 * Math.sqrt(d / top) : 0;
                ctx.fillStyle = INK.gap;
                ctx.fillRect(x, yy, cell - 1.5, cell - 1.5);
                ctx.globalAlpha = 1;
                if (cell > 29) cellText(ctx, fmt(d, 2), x + cell / 2, yy + cell / 2, top > 0 && d / top > 0.3 ? INK.background : INK.exact, '10px ui-sans-serif, system-ui, sans-serif');
              }));
              STAGES.forEach((n, i) => {
                label(ctx, String(n), 38 + (i + 0.5) * cell, 15, i === last ? INK.one : INK.dim, 'center', SMALL);
                label(ctx, String(n), 30, 26 + (i + 0.5) * cell, i === last ? INK.one : INK.dim, 'right', SMALL);
              });
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>functions of the sequence</Key>
          <Key colour={INK.gap}>far apart: bright; near: dark</Key>
        </Legend>
        <OptionGroup aria-label="Sequence" value={id} onValueChange={setId} options={IDS.map((k) => ({ value: k, label: SEQUENCES[k].name }))} />
        <OptionGroup aria-label="Distance" value={how} onValueChange={setHow} options={[{ value: 'two', label: 'Typical gap' }, { value: 'sup', label: 'Largest gap' }]} />
        <LabeledSlider label="Go on to number" value={last} min={0} max={7} onValueChange={setLast} displayValue={STAGES[last]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(tail, 3)} label="distance between numbers 64 and 128" />
          <DemoStat value={s.closes ? 'yes' : 'no'} label="do they close in on each other?" alarming={!s.closes} />
        </div>
        <Callout tone={s.closes ? 'teal' : 'orange'}>{s.text}</Callout>
        <DemoNote>A sequence whose members get and stay as near to one another as you like is called a Cauchy sequence. The table looks at eight members; that the pattern goes on is a short calculation in each case, not something the table can show. Distances use 2,048 samples.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
