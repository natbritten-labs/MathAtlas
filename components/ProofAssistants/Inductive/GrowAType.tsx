'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type Member, type Recipe, counts, makers, members, sourceOf, written } from '@/lib/proof-assistants/grow';
import { Board, Box, Caption, Code, Key, Verdicts } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useCheck } from '../shared/useCheck';

const PRESETS: readonly { id: string; label: string; r: Recipe }[] = [
  { id: 'nat', label: 'Numbers', r: { plain: 1, one: 1, two: 0 } },
  { id: 'bool', label: 'Yes or no', r: { plain: 2, one: 0, two: 0 } },
  { id: 'words', label: 'Words in two letters', r: { plain: 1, one: 2, two: 0 } },
  { id: 'trees', label: 'Branching trees', r: { plain: 1, one: 0, two: 1 } },
  { id: 'empty', label: 'Nothing to start from', r: { plain: 0, one: 1, two: 1 } },
];
const TONES: Record<string, string> = { a: INK.known, b: INK.goal, f: INK.good, g: '#f0abfc', join: INK.type };
const SHOWN = 24;

/** A member drawn as a tree, root at the bottom. */
function Drawing({ m, names }: { m: Member; names: string[] }) {
  const nodes: { x: number; y: number; c: number; up?: [number, number] }[] = [];
  let next = 0;
  const place = (t: Member, depth: number): number => {
    const xs = t.parts.map((p) => place(p, depth + 1));
    const x = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : next++;
    nodes.push({ x, y: depth, c: t.c });
    t.parts.forEach((_, i) => nodes.push({ x: xs[i], y: depth + 1, c: -1, up: [x, depth] }));
    return x;
  };
  place(m, 0);
  const w = Math.max(1, next);
  const [px, py] = [Math.min(13, 60 / w), 13];
  const X = (x: number) => (x + 0.5) * px + 4;
  const Y = (y: number) => m.height * py - y * py - 5;
  return (
    <svg width={w * px + 8} height={m.height * py + 4} role="img" aria-label={written(m, names)}>
      {nodes.filter((n) => n.up).map((n, i) => <line key={i} x1={X(n.x)} y1={Y(n.y)} x2={X(n.up![0])} y2={Y(n.up![1])} stroke={INK.slate} strokeWidth={1.4} />)}
      {nodes.filter((n) => !n.up).map((n, i) => <circle key={i} cx={X(n.x)} cy={Y(n.y)} r={Math.min(4.5, px * 0.42)} fill={TONES[names[n.c]]} />)}
    </svg>
  );
}
function story(r: Recipe): string {
  if (!r.plain) return r.one || r.two ? 'Every constructor needs a member that already exists, and there is none to begin with. The type is empty for ever, and an empty type is a false statement.' : 'No constructors at all. This is how False is defined.';
  if (!r.one && !r.two) return r.plain === 1 ? 'One member, and no way to make another. As a statement, this is True.' : 'Two members and no way to make more: a type for yes and no.';
  if (r.plain === 1 && r.one === 1 && !r.two) return 'One place to start and one way to go on. These are the natural numbers: a is zero, and f is “one more”.';
  if (r.plain === 1 && r.one === 2 && !r.two) return 'One place to start and two ways to go on. Read f and g as letters, and the members are all the words in them.';
  if (r.plain === 1 && !r.one && r.two) return 'Joining two smaller trees makes a larger one. The number of trees roughly squares with every round.';
  return 'A type without a common name, and as good as any other. The kernel accepts the definition and works out its induction rule.';
}

export function GrowAType() {
  const [r, setR] = useState<Recipe>(PRESETS[3].r);
  const [rounds, setRounds] = useState(3);
  const list = useMemo(() => members(r, rounds, SHOWN), [r, rounds]);
  const n = counts(r, rounds);
  const names = makers(r).map((m) => m.name);
  const report = useCheck(sourceOf(r));
  const same = PRESETS.find((p) => p.r.plain === r.plain && p.r.one === r.one && p.r.two === r.two);
  const total = n[rounds];
  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-3 sm:grid-cols-2">
          <Box tone={INK.type} title="The definition"><Code text={sourceOf(r)} /></Box>
          <div className="space-y-2">
            <Verdicts report={report} />
            <Caption>Members after each round: {n.map((v) => v.toLocaleString('en-US')).join(', ')}</Caption>
          </div>
        </div>
        <div className="flex min-h-28 flex-wrap items-end gap-x-4 gap-y-3 rounded-md p-3" style={{ background: INK.panel }}>
          {list.map((m, i) => <Drawing key={i} m={m} names={names} />)}
          {!list.length && <p className="text-sm" style={{ color: INK.dim }}>{rounds ? 'Nothing can be built.' : 'No rounds yet, so nothing has been built.'}</p>}
          {total > list.length && <span className="text-xs" style={{ color: INK.dim }}>and {(total - list.length).toLocaleString('en-US')} more</span>}
        </div>
        <Key items={makers(r).map((m) => [TONES[m.name], `${m.name}${m.needs ? `, on top of ${m.needs === 1 ? 'one' : 'two'}` : ', needs nothing'}`])} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Type" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={same?.id ?? ''} onValueChange={(id) => setR(PRESETS.find((p) => p.id === id)!.r)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Constructors that need nothing" value={r.plain} min={0} max={2} onValueChange={(plain) => setR({ ...r, plain })} />
          <LabeledSlider label="Constructors that need one member" value={r.one} min={0} max={2} onValueChange={(one) => setR({ ...r, one })} />
          <LabeledSlider label="Constructors that need two members" value={r.two} min={0} max={1} onValueChange={(two) => setR({ ...r, two })} />
          <LabeledSlider label="Rounds of building" value={rounds} min={0} max={5} onValueChange={setRounds} />
        </div>
        <DemoCallout tone={r.plain ? undefined : 'rose'}>{story(r)}</DemoCallout>
        <DemoNote>In each round, every constructor is applied to everything built so far. The type has these members and no others. That “no others” is what makes induction work.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
