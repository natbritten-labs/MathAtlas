'use client';

import React, { useMemo, useState } from 'react';
import { describe, group } from '@/lib/group-theory/catalogue';
import { allSubgroups, asGroup, blockOf, conjugates, isNormal, keyOf, leftCosets, times, type FiniteGroup, type Subgroup } from '@/lib/group-theory/finite';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, ToggleButton, shade } from '../shared/kit';
import { TableView } from '../shared/TableView';

const GROUPS = ['Z_12', 'S_3', 'D_4', 'Q_8', 'D_6', 'A_4', 'S_4'];
/** One subgroup from each family of conjugates, leaving out the smallest and the whole group. */
export function subgroupChoices(G: FiniteGroup): { H: Subgroup; name: string; normal: boolean }[] {
  const seen = new Set<string>();
  const out: { H: Subgroup; name: string; normal: boolean }[] = [];
  for (const H of allSubgroups(G)) {
    if (H.length === 1 || H.length === G.n || seen.has(keyOf(H))) continue;
    conjugates(G, H).forEach((K) => seen.add(keyOf(K)));
    out.push({ H, name: describe(asGroup(G, H).group), normal: isNormal(G, H) });
  }
  return out;
}

/** The same table twice over: as it is listed, and with its rows and columns gathered into the cosets of a subgroup. */
export function TableColoring() {
  const [name, setName] = useState('S_4');
  const G = group(name);
  const choices = useMemo(() => subgroupChoices(G), [G]);
  const [k, setK] = useState(() => subgroupChoices(group('S_4')).findIndex((c) => c.normal && c.H.length === 4));
  const [gathered, setGathered] = useState(true);
  const [byCoset, setByCoset] = useState(true);
  const { H, normal } = choices[Math.min(k, choices.length - 1)];
  const cosets = useMemo(() => leftCosets(G, H), [G, H]);
  const block = useMemo(() => blockOf(G.n, cosets), [G, cosets]);
  const order = useMemo(() => (gathered ? cosets.flat() : Array.from({ length: G.n }, (_, i) => i)), [G, gathered, cosets]);
  const m = cosets.length;
  const solid = useMemo(() => {
    let all = 0;
    for (const A of cosets) for (const B of cosets) if (new Set(A.flatMap((a) => B.map((b) => block[times(G, a, b)]))).size === 1) all++;
    return all;
  }, [G, cosets, block]);

  return (
    <DemoFrame>
      <TableView
        n={G.n}
        order={order}
        names={G.names}
        height={460}
        label={`The multiplication table of a group with ${G.n} elements, ${gathered ? `gathered into ${m} cosets of a subgroup of ${H.length}` : 'in its listed order'}. ${solid} of ${m * m} blocks have one colour.`}
        cell={(a, b) => {
          const c = times(G, a, b);
          return { colour: byCoset ? shade(block[c], Math.max(m, 2)) : c === 0 ? INK.home : shade(c, G.n), text: G.n <= 12 ? G.names[c] : undefined };
        }}
        over={(ctx, { x, y, u, side }) => {
          if (!gathered) return;
          ctx.strokeStyle = INK.background;
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let i = 1; i < m; i++) {
            const at = i * H.length * u;
            ctx.moveTo(x + at, y);
            ctx.lineTo(x + at, y + side);
            ctx.moveTo(x, y + at);
            ctx.lineTo(x + side, y + at);
          }
          ctx.stroke();
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Group" options={GROUPS.map((g) => ({ value: g, label: <MathText>{g}</MathText> }))} value={name} onValueChange={(v) => {
          setName(v);
          setK(Math.max(0, subgroupChoices(group(v)).findIndex((c) => c.normal)));
        }} />
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Gather by the cosets of</p>
          <OptionGroup aria-label="Subgroup" options={choices.map((c, i) => ({ value: i, label: <><MathText>{c.name}</MathText>{choices.filter((d) => d.name === c.name).length > 1 && <span className="ml-1 text-xs opacity-80">{c.normal ? 'normal' : 'not normal'}</span>}</> }))} value={Math.min(k, choices.length - 1)} onValueChange={setK} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={gathered} onPressedChange={setGathered}>Gather the rows and columns</ToggleButton>
          <ToggleButton pressed={byCoset} onPressedChange={setByCoset}>Colour by coset</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={m} label="cosets, so colours" />
          <DemoStat value={`${solid} of ${m * m}`} label="blocks of a single colour" alarming={!normal} />
        </div>
        <DemoCallout>
          {normal ? (
            <>{byCoset ? 'Every block has one colour.' : 'Colour by coset, and every block has one colour.'} Step back until each block looks like one square, and what you see is the table of a smaller group with {m} elements. {gathered ? null : 'Gather the rows to see it.'}</>
          ) : (
            <>{byCoset ? 'Some blocks are striped.' : 'Colour by coset, and some blocks are striped.'} The product of two cosets here depends on which members you pick, so the cosets do not make a table of their own. This subgroup is not <strong>normal</strong>.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
