'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { helly } from '@/lib/polytopes/crowds';
import { centroid, common, regular, rotate, shift, type P2 } from '@/lib/polytopes/flat';
import { Callout, clamp, disc, fmt, frame2, Grip, HUES, INK, polygon, Stage, tag } from '../shared/kit';

const FORMS: { shape: P2[]; name: string; colour: string }[] = [
  { shape: regular(36, 0.46), name: 'disc', colour: HUES[0] },
  { shape: [[-0.72, -0.1], [0.72, -0.1], [0.72, 0.1], [-0.72, 0.1]], name: 'plank', colour: HUES[1] },
  { shape: regular(3, 0.62, Math.PI / 2), name: 'triangle', colour: HUES[3] },
  { shape: rotate([[-0.72, -0.1], [0.72, -0.1], [0.72, 0.1], [-0.72, 0.1]], 1.15), name: 'leaning plank', colour: HUES[4] },
  { shape: regular(6, 0.44, 0.2), name: 'hexagon', colour: HUES[6] },
];
const START: P2[] = [[-0.35, 0.12], [0.1, -0.32], [0.3, 0.1], [-0.12, 0.28], [0.42, 0.3]];
const TRIPLE: P2[] = [[-0.95, 0.55], [0, -0.42], [-0.02, 0.06], [0.33, 0.1], [0.98, 0.6]];
/** Helly: if every three of the shapes share a point, then all of them do. */
export function HellyDemo() {
  const [at, setAt] = useState<P2[]>(START);
  const [many, setMany] = useState(5);
  const sets = useMemo(() => FORMS.slice(0, many).map((f, i) => shift(f.shape, at[i])), [at, many]);
  const h3 = useMemo(() => helly(sets), [sets]);
  const pairs = useMemo(() => {
    let [all, meet] = [0, 0];
    for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) {
      all++;
      if (common(sets[i], sets[j]).length) meet++;
    }
    return { all, meet };
  }, [sets]);
  const put = (i: number, p: P2) => setAt(at.map((q, j) => (j === i ? [clamp(p[0], -1.45, 1.45), clamp(p[1], -0.9, 0.9)] : q)));
  const spot = h3.shared.length ? centroid(h3.shared) : null;
  const names = (h3.missing ?? []).map((i) => FORMS[i].name);
  return (
    <DemoFrame>
      <Stage
        label={`${many} shapes, ${spot ? 'with a common part' : 'with no common part'}`}
        height={(w) => Math.min(470, Math.max(310, w * 0.62))}
        draw={(ctx, w, h) => {
          const f = frame2(w, h, 1.08);
          sets.forEach((s, i) => {
            const out = h3.missing && !h3.missing.includes(i);
            polygon(ctx, f, s, out ? 'rgba(148,163,184,0.06)' : `${FORMS[i].colour}2e`, out ? '#64748b' : FORMS[i].colour, out ? 1.4 : 2.4);
          });
          if (spot) {
            polygon(ctx, f, h3.shared, INK.answer, INK.answer, 1.5);
            disc(ctx, f.X(spot[0]), f.Y(spot[1]), 4, INK.background);
            tag(ctx, w, 'in all of them', f.X(spot[0]), f.Y(spot[1]) - 22, INK.answer);
          }
        }}
        overlay={(w, h) => {
          const f = frame2(w, h, 1.08);
          return sets.map((_, i) => <Grip key={FORMS[i].name} x={f.X(at[i][0])} y={f.Y(at[i][1])} colour={FORMS[i].colour} name={`The ${FORMS[i].name}`} value={`${fmt(at[i][0])}, ${fmt(at[i][1])}`} onMove={(x, y) => put(i, f.at(x, y))} onNudge={(dx, dy) => put(i, [at[i][0] + 0.03 * dx, at[i][1] + 0.03 * dy])} />);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Number of shapes" value={many} onValueChange={setMany} options={[3, 4, 5].map((v) => ({ value: v, label: `${v} shapes` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setAt(START)}>All with a common part</ActionButton>
          <ActionButton onClick={() => setAt(TRIPLE)}>Pull some apart</ActionButton>
          <ActionButton onClick={() => setAt(at.map(() => [1.7 * (Math.random() - 0.5), 1.1 * (Math.random() - 0.5)]))}>By chance</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${pairs.meet} of ${pairs.all}`} label="pairs that meet" />
          <DemoStat value={`${h3.meeting} of ${h3.triples}`} label="threes that share a point" />
          <DemoStat value={spot ? 'yes' : 'no'} label="a point in all of them" />
        </div>
        <Callout>
          {spot
            ? `Every three share a point, and so do all ${many}. Try to break only the second: bring every three together, and keep all ${many} apart.`
            : names.length
              ? `No point is in all of them, and here is why: the ${names[0]}, the ${names[1]} and the ${names[2]} already have nothing in common.${pairs.meet === pairs.all ? ' Yet every two of the shapes meet. Pairs prove nothing.' : ''} However you place them, there will always be three to blame.`
              : 'The shapes only touch along an edge here. Move one a little.'}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
