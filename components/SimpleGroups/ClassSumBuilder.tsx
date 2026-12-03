'use client';

import React, { useMemo, useState } from 'react';
import { ROTATIONS, ROTATION_CLASSES, analyseUnion } from '@/lib/simple-groups/icosahedral';
import { cycleString } from '@/lib/simple-groups/permutation-groups';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { CLASS_COLORS, RotationGlyph } from './RotationGlyph';

const SHORT: Record<string, string> = {
  identity: 'e',
  edge: 'half-turns',
  vertex: 'thirds',
  face72: 'fifths',
  face144: 'two-fifths',
};

const LABELS = ['1', '2', '3', '4', '5'];

/** Every union of classes that contains e, with its size. */
const ALL_WITH_E = Array.from({ length: 16 }, (_, mask) => {
  const idx = [0, ...[1, 2, 3, 4].filter((i) => mask & (1 << (i - 1)))];
  return { idx, size: idx.reduce((s, i) => s + ROTATION_CLASSES[i].members.length, 0) };
}).sort((a, b) => a.size - b.size || a.idx.length - b.idx.length);

export function ClassSumBuilder() {
  const [on, setOn] = useState<boolean[]>([true, true, false, false, false]);
  const chosen = useMemo(() => on.flatMap((v, i) => (v ? [i] : [])), [on]);
  const u = useMemo(() => analyseUnion(chosen), [chosen]);
  const inSet = useMemo(() => new Set(chosen.flatMap((c) => ROTATION_CLASSES[c].members)), [chosen]);
  const toggle = (i: number) => setOn((o) => o.map((v, k) => (k === i ? !v : v)));

  const sumText = chosen.length ? chosen.map((c) => ROTATION_CLASSES[c].members.length).join(' + ') : '0';
  const isSubgroup = u.closed;
  const kindOf = (g: number) => ROTATIONS[g].kind;

  let verdict: React.ReactNode;
  if (chosen.length === 0) verdict = 'Switch on some classes to build a set.';
  else if (!u.hasIdentity)
    verdict = (
      <>
        No identity, so this cannot be a subgroup{u.dividesOrder ? `, even though ${u.size} divides 60` : ''}. Every subgroup
        contains e.
      </>
    );
  else if (isSubgroup)
    verdict =
      u.size === 1 ? (
        <>Just {'{'}e{'}'}: the trivial normal subgroup, which every group has.</>
      ) : (
        <>All 60: the whole group, which is always normal in itself.</>
      );
  else if (!u.dividesOrder)
    verdict = (
      <>
        {u.size} does not divide 60, so by Lagrange&apos;s theorem no subgroup has this many elements. And indeed it is not
        closed: <Witness w={u.witness!} kindOf={kindOf} />
      </>
    );
  else
    verdict = (
      <>
        {u.size} divides 60, but the set is not closed: <Witness w={u.witness!} kindOf={kindOf} />
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-4 bg-[#0a0a1a] p-4 text-white/85">
        <div className="flex flex-wrap gap-2">
          {ROTATION_CLASSES.map((cls, i) => (
            <button
              key={cls.kind}
              type="button"
              aria-pressed={on[i]}
              onClick={() => toggle(i)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${
                on[i] ? 'bg-white/10' : 'opacity-60 hover:opacity-90'
              }`}
              style={{ borderColor: on[i] ? CLASS_COLORS[cls.kind] : 'rgba(255,255,255,0.15)' }}
            >
              <span className="font-mono text-lg font-bold tabular-nums" style={{ color: CLASS_COLORS[cls.kind] }}>
                {cls.members.length}
              </span>
              <span className="leading-tight">
                {cls.label}
                <span className="block font-mono text-xs text-white/50">{cls.cycleType}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-10 gap-1 sm:grid-cols-[repeat(20,minmax(0,1fr))]" aria-label="The 60 rotations; chosen ones are lit">
          {ROTATIONS.map((r, g) => (
            <div
              key={g}
              title={cycleString(r.cubePerm, LABELS)}
              className="flex aspect-square items-center justify-center rounded-md border transition-opacity"
              style={{
                borderColor: CLASS_COLORS[r.kind],
                opacity: inSet.has(g) ? 1 : 0.18,
                background: inSet.has(g) ? `${CLASS_COLORS[r.kind]}22` : 'transparent',
              }}
            >
              <RotationGlyph perm={r.cubePerm} size={26} />
            </div>
          ))}
        </div>
      </div>

      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={u.size} label={sumText} />
          <DemoStat value={u.hasIdentity ? 'yes' : 'no'} label="contains e" alarming={chosen.length > 0 && !u.hasIdentity} />
          <DemoStat value={u.dividesOrder ? 'yes' : 'no'} label="size divides 60" alarming={chosen.length > 0 && !u.dividesOrder} />
          <DemoStat value={u.closed ? 'yes' : 'no'} label="closed under composing" alarming={chosen.length > 0 && !u.closed} />
        </div>
        <DemoCallout>{verdict}</DemoCallout>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            Every union that contains e. A normal subgroup would have to be one of these, with a size dividing 60:
          </div>
          <div className="flex flex-wrap gap-1">
            {ALL_WITH_E.map(({ idx, size }) => {
              const current = idx.length === chosen.length && idx.every((i) => chosen.includes(i));
              const divides = 60 % size === 0;
              return (
                <button
                  key={idx.join()}
                  type="button"
                  onClick={() => setOn([0, 1, 2, 3, 4].map((i) => idx.includes(i)))}
                  title={idx.map((i) => SHORT[ROTATION_CLASSES[i].kind]).join(' + ')}
                  className={`rounded border px-2 py-0.5 font-mono text-xs tabular-nums ${
                    current ? 'border-primary bg-primary/15 text-foreground' : 'text-muted-foreground'
                  } ${divides ? 'font-bold text-foreground' : 'line-through decoration-muted-foreground/50'}`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
        <DemoNote>
          Sixteen unions contain e, and their sizes are 1, 13, 13, 16, 21, 25, 28, 28, 33, 33, 36, 40, 45, 45, 48 and 60.
          Only 1 and 60 divide 60, so A₅ has no normal subgroups but the two it must have: it is simple.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Witness({ w, kindOf }: { w: [number, number, number]; kindOf: (g: number) => string }) {
  const [a, b, ab] = w;
  const name = (g: number) => (
    <span className="whitespace-nowrap font-mono" style={{ color: CLASS_COLORS[kindOf(g)] }}>
      {cycleString(ROTATIONS[g].cubePerm, LABELS)}
    </span>
  );
  return (
    <>
      doing {name(b)} and then {name(a)} gives {name(ab)}, one of the {SHORT[kindOf(ab)]}, which you left out.
    </>
  );
}
