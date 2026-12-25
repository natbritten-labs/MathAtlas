'use client';

import React, { useMemo, useRef, useState } from 'react';
import { group } from '@/lib/group-theory/catalogue';
import { blockOf, leftCosets, rightCosets, times, type FiniteGroup, type Subgroup } from '@/lib/group-theory/finite';
import type { Mat3 } from '@/lib/group-theory/solids';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, Panels, label, shade } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';
import { TILTED } from '../shared/Space';
import { subgroupChoices } from '../Tables/TableColoring';

const GROUPS = ['S_3', 'D_4', 'D_6', 'A_4', 'S_4', 'A_5'];

/** An element whose two cosets differ, if there is one, and otherwise one outside the subgroup. */
const apart = (G: FiniteGroup, H: Subgroup) => {
  const all = Array.from({ length: G.n }, (_, g) => g);
  return all.find((g) => H.some((h) => !H.some((k) => times(G, k, g) === times(G, g, h)))) ?? all.find((g) => !H.includes(g)) ?? 0;
};

/** The same diagram painted twice, by left cosets and by right cosets of one subgroup. */
export function CosetPainter() {
  const [name, setName] = useState('A_4');
  const G = group(name);
  const choices = useMemo(() => subgroupChoices(G), [G]);
  const [k, setK] = useState(() => subgroupChoices(group('A_4')).findIndex((c) => c.H.length === 3));
  const { H, normal, name: kind } = choices[Math.min(k, choices.length - 1)];
  const [g, setG] = useState(() => apart(group('A_4'), H));
  const left = useMemo(() => leftCosets(G, H), [G, H]);
  const right = useMemo(() => rightCosets(G, H), [G, H]);
  const [lb, rb] = useMemo(() => [blockOf(G.n, left), blockOf(G.n, right)], [G, left, right]);
  const m = left.length;
  const turnRef = useRef<Mat3>(TILTED);
  const links = useMemo(() => arrowsOf(G, G.gens), [G]);
  const twoWay = G.gens.map((s) => times(G, s, s) === 0);
  const at = Math.min(g, G.n - 1);
  const [gH, Hg] = [left[lb[at]], right[rb[at]]];
  const shared = gH.filter((x) => Hg.includes(x)).length;
  // Give a right coset the colour of the left coset that holds its first element, where that is free, so that the pictures agree when they can.
  const recolour = useMemo(() => {
    const used = new Set<number>();
    const out = right.map((c) => {
      const want = c.map((x) => lb[x]).find((b) => !used.has(b));
      if (want !== undefined) used.add(want);
      return want ?? -1;
    });
    const spare = left.map((_, i) => i).filter((i) => !used.has(i));
    return out.map((c) => (c < 0 ? spare.shift()! : c));
  }, [left, right, lb]);
  const names = (xs: readonly number[]) => <MathText>{xs.slice(0, 6).map((x) => G.names[x]).join(', ') + (xs.length > 6 ? ', …' : '')}</MathText>;

  const view = (side: 'left' | 'right') => {
    const block = side === 'left' ? (i: number) => lb[i] : (i: number) => recolour[rb[i]];
    const mine = side === 'left' ? gH : Hg;
    return (
      <GraphView
        id={name}
        n={G.n}
        links={links}
        twoWay={twoWay}
        height={390}
        turnRef={turnRef}
        lively
        spin={side === 'left' ? 0.15 : 0}
        label={`A Cayley diagram painted by the ${m} ${side} cosets of a subgroup of ${H.length} elements.`}
        colour={(i) => shade(block(i), Math.max(m, 2))}
        chosen={(i) => (mine.includes(i) ? (i === at ? INK.home : 'rgba(248, 250, 252, 0.6)') : null)}
        text={(i) => (i === 0 ? 'e' : i === at ? 'g' : null)}
        look={([a, b]) => ({ opacity: block(a) === block(b) ? 0.85 : 0.22 })}
        onTap={setG}
        over={(ctx) => label(ctx, side === 'left' ? 'left cosets gH' : 'right cosets Hg', 12, 16, INK.text, 'left', '600 13px ui-sans-serif, system-ui, sans-serif')}
      />
    );
  };

  return (
    <DemoFrame>
      <Panels>
        {view('left')}
        {view('right')}
      </Panels>
      <DemoControls>
        <OptionGroup aria-label="Group" options={GROUPS.map((x) => ({ value: x, label: <MathText>{x}</MathText> }))} value={name} onValueChange={(v) => {
          setName(v);
          setK(0);
          setG(apart(group(v), subgroupChoices(group(v))[0].H));
        }} />
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Subgroup <em>H</em></p>
          <OptionGroup aria-label="Subgroup" options={choices.map((c, i) => ({ value: i, label: <><MathText>{c.name}</MathText>{choices.filter((d) => d.name === c.name).length > 1 && <span className="ml-1 text-xs opacity-80">{c.normal ? 'normal' : 'not normal'}</span>}</> }))} value={Math.min(k, choices.length - 1)} onValueChange={(v) => {
            setK(v);
            setG(apart(G, choices[v].H));
          }} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={H.length} label="elements in each coset" />
          <DemoStat value={m} label="cosets on each side" />
          <DemoStat value={`${shared} of ${H.length}`} label="shared by gH and Hg" alarming={shared < H.length} />
        </div>
        <DemoCallout>
          <span className="block"><em>gH</em> = {'{'}{names(gH)}{'}'} and <em>Hg</em> = {'{'}{names(Hg)}{'}'}.</span>
          {normal ? (
            <>The two pictures match, for every <em>g</em>. That is what it means for <MathText>{kind}</MathText> to be a normal subgroup here.</>
          ) : shared === H.length ? (
            <>These two agree, but others do not. Tap a dot whose rings differ in the two pictures.</>
          ) : (
            <>Both sides cut the group into {m} equal parts, but not into the same parts. Tap other dots to compare.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
