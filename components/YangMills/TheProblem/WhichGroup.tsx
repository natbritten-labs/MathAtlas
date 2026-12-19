'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { coxeterProjection, groupFacts, RANKS, type Family } from '@/lib/yang-mills/groups';
import { Stage } from '../shared/Chart';
import { C } from '../shared/palette';

type Choice = 'A' | 'B' | 'C' | 'D' | 'X' | 'U';

const CHOICES: { value: Choice; label: string }[] = [
  { value: 'A', label: 'SU(N)' },
  { value: 'B', label: 'Spin(odd)' },
  { value: 'C', label: 'Sp(N)' },
  { value: 'D', label: 'Spin(even)' },
  { value: 'X', label: 'Exceptional' },
  { value: 'U', label: 'U(1)' },
];

const EXCEPTIONAL: [Family, number][] = [['G', 2], ['F', 4], ['E', 6], ['E', 7], ['E', 8]];

const REMARK: Record<string, string> = {
  'SU(2)': 'This is the group Yang and Mills used, and the one simulated in this module.',
  'SU(3)': 'This is the group of the strong force, whose eight gluons hold quarks together.',
  'E₈': 'The largest exceptional group qualifies too. The problem asks for one theorem covering it and SU(2) alike.',
};

/** Pick a gauge group and read off what its theory would contain. */
export function WhichGroup() {
  const [choice, setChoice] = useState<Choice>('A');
  const [k, setK] = useState(1);
  const ranks: [Family, number][] = choice === 'X' ? EXCEPTIONAL : choice === 'U' ? [] : RANKS[choice].map((r) => [choice, r]);
  const index = Math.min(k, Math.max(0, ranks.length - 1));
  const pick = ranks[index];
  const facts = pick ? groupFacts(...pick) : null;
  const roots = pick ? coxeterProjection(...pick) : [];
  const reach = Math.max(1e-9, ...roots.map((r) => Math.hypot(r.x, r.y)));

  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(340, w * 0.8)} label={facts ? `Root system of ${facts.name}, projected to a plane` : 'U(1) has no roots'}>
        {(w, h) => {
          const s = (Math.min(w, h) / 2 - 24) / reach;
          const place = (r: { x: number; y: number }) => [w / 2 + s * r.x, h / 2 - s * r.y] as const;
          return (
            <>
              {roots.map((r, i) => {
                const [px, py] = place(r);
                return <line key={`l${i}`} x1={w / 2} y1={h / 2} x2={px} y2={py} stroke={C.gauge} strokeOpacity={roots.length > 60 ? 0.12 : 0.4} />;
              })}
              {roots.map((r, i) => {
                const [px, py] = place(r);
                return <circle key={i} cx={px} cy={py} r={roots.length > 100 ? 2.6 : 5} fill={r.long ? C.gauge : C.matter} />;
              })}
              <circle cx={w / 2} cy={h / 2} r={4} fill={C.text} />
              <text x={12} y={22} fontSize={13} fill={C.text}>
                {facts ? facts.name : 'U(1)'}
              </text>
              {!facts && (
                <text x={w / 2} y={h / 2 + 28} fontSize={12} fill={C.dim} textAnchor="middle">
                  one photon, no roots
                </text>
              )}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="Family of groups" options={CHOICES} value={choice} onValueChange={(c) => { setChoice(c); setK(0); }} />
        {ranks.length > 1 && (
          <LabeledSlider label="Size of the group" value={index} displayValue={facts?.name} min={0} max={ranks.length - 1} onValueChange={setK} />
        )}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <DemoStat value={facts ? facts.dimension : 1} label="kinds of gauge particle (the dimension)" />
          <DemoStat value={facts ? facts.rank : 1} label="that commute with each other (the rank)" />
          <DemoStat value={facts ? facts.centre : '∞'} label="elements commuting with everything" />
          <DemoStat value={facts ? facts.b0.toFixed(1) : 0} label="strength of antiscreening, 11h/3" tone="emerald" />
        </div>
        <DemoCallout tone={facts ? undefined : 'rose'}>
          {facts ? (
            <>
              <strong>{facts.name} is on the list.</strong> Its theory has {facts.dimension} kinds of gluon: {facts.rank} that carry no charge of their own, at the centre of the
              picture, and {2 * facts.positive} charged ones, drawn as dots.{facts.positive !== 0 && roots.some((r) => !r.long) ? ' Blue dots are the shorter roots.' : ''}{' '}
              {REMARK[facts.name] ?? 'The antiscreening number is positive, as it is for every group on the list, so the force weakens at short distances.'}
            </>
          ) : (
            <>
              <strong>U(1) is not on the list.</strong> It is the group of electromagnetism. It commutes with itself, so its photon carries no charge, its antiscreening is zero,
              and free light has no mass gap. The official statement says “compact simple gauge group” to leave it out.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
