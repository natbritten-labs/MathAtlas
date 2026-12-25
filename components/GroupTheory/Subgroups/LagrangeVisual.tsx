'use client';

import React, { useMemo, useState } from 'react';
import { group } from '@/lib/group-theory/catalogue';
import { generate, isSubgroup, times } from '@/lib/group-theory/finite';
import { huntBySize } from '@/lib/group-theory/lattice';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, INK, OptionGroup, alpha, count, label, shade, several } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';
import { Space } from '../shared/Space';

const GROUPS = ['Z_12', 'D_6', 'A_4', 'D_4', 'Q_8', 'Z_2 × Z_2 × Z_2'];

/** The shifted copies gS of a set S, each once, those that share elements next to each other. */
export function copiesOf(n: number, mul: ArrayLike<number>, S: readonly number[]): number[][] {
  const seen = new Set<string>();
  const out: number[][] = [];
  for (let g = 0; g < n; g++) {
    const c = S.map((s) => mul[g * n + s]).sort((a, b) => a - b);
    if (seen.has(c.join())) continue;
    seen.add(c.join());
    out.push(c);
  }
  return out;
}

/** Shift a set of elements about. The copies of a subgroup tile the group, and the copies of other sets collide. */
export function LagrangeVisual() {
  const [name, setName] = useState('A_4');
  const G = group(name);
  const [S, setS] = useState<readonly number[]>(() => generate(group('A_4'), [group('A_4').gens[0]]));
  const [shift, setShift] = useState(0);
  const copies = useMemo(() => copiesOf(G.n, G.mul, S), [G, S]);
  const sub = isSubgroup(G, S);
  const hunt = useMemo(() => huntBySize(G), [G]);
  const links = useMemo(() => arrowsOf(G, G.gens), [G]);
  const now = copies[Math.min(shift, copies.length - 1)] ?? [];
  // Columns in an order that keeps the first copies together.
  const columns = useMemo(() => {
    const out: number[] = [];
    copies.forEach((c) => c.forEach((x) => !out.includes(x) && out.push(x)));
    return out;
  }, [copies]);
  const cover = (S.length * copies.length) / G.n;
  const k = S.length;
  const line = hunt[k - 1];
  const change = (next: readonly number[]) => {
    setS(next);
    setShift(0);
  };

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        <GraphView
          id={name}
          n={G.n}
          links={links}
          twoWay={G.gens.map((s) => times(G, s, s) === 0)}
          height={360}
          label={`A Cayley diagram with a set of ${k} elements ringed. Tap dots to change the set.`}
          colour={(i) => (now.includes(i) ? shade(Math.min(shift, copies.length - 1), Math.max(copies.length, 2)) : '#475569')}
          size={(i) => (now.includes(i) ? 1.2 : 0.85)}
          chosen={(i) => (S.includes(i) ? INK.home : null)}
          text={(i) => G.names[i]}
          look={() => ({ opacity: 0.3 })}
          onTap={(i) => i !== 0 && change(S.includes(i) ? S.filter((x) => x !== i) : [...S, i].sort((a, b) => a - b))}
        />
        <Space
          still
          height={360}
          label={`${copies.length} different shifted copies of the set, one to a row. ${sub ? 'They fit side by side with no overlap.' : 'They overlap.'}`}
          onKey={(key) => {
            if (key !== 'ArrowDown' && key !== 'ArrowUp') return false;
            setShift((s) => Math.max(0, Math.min(copies.length - 1, s + (key === 'ArrowDown' ? 1 : -1))));
            return true;
          }}
          draw={(ctx, { width: w, height: h }) => {
            const [x0, y0] = [12, 40];
            const u = Math.min((w - 24) / G.n, (h - y0 - 34) / Math.max(copies.length, 4), 34);
            const left = x0 + (w - 24 - u * G.n) / 2;
            label(ctx, 'one row for each shifted copy', 12, 16, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif');
            copies.forEach((c, r) => {
              const y = y0 + r * u;
              if (r === shift) {
                ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
                ctx.fillRect(left - 5, y, u * G.n + 10, u);
              }
              columns.forEach((x, i) => {
                ctx.fillStyle = c.includes(x) ? shade(r, Math.max(copies.length, 2)) : 'rgba(148, 163, 184, 0.1)';
                ctx.fillRect(left + i * u + 1, y + 1, u - 2, u - 2);
              });
            });
            // How many copies each element is in.
            const y = y0 + copies.length * u + 14;
            columns.forEach((x, i) => {
              const times = copies.filter((c) => c.includes(x)).length;
              label(ctx, String(times), left + (i + 0.5) * u, y, times === 1 ? INK.chosen : INK.bad, 'center', `600 ${Math.max(10, Math.min(13, u * 0.6)).toFixed(0)}px ui-sans-serif, system-ui, sans-serif`);
            });
          }}
          onTap={(_, y, { width: w, height: h }) => {
            const u = Math.min((w - 24) / G.n, (h - 74) / Math.max(copies.length, 4), 34);
            const r = Math.floor((y - 40) / u);
            if (r >= 0 && r < copies.length) setShift(r);
          }}
        />
      </div>
      <Space
        still
        height={150}
        label={`Subsets of each size that contain e, and how many are subgroups: ${hunt.map((x) => `size ${x.size}, ${x.found} of ${x.tried}`).join('; ')}.`}
        draw={(ctx, { width: w }) => {
          label(ctx, 'subgroups of each size, with the number of sets tested', 12, 16, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif');
          const u = (w - 24) / G.n;
          hunt.forEach((x, i) => {
            const c = 12 + (i + 0.5) * u;
            const divides = G.n % x.size === 0;
            ctx.fillStyle = x.size === k ? 'rgba(248, 250, 252, 0.12)' : alpha(divides ? INK.chosen : INK.idle, divides ? 0.14 : 0.06);
            ctx.fillRect(c - u / 2 + 1.5, 32, u - 3, 110);
            label(ctx, String(x.size), c, 48, divides ? INK.chosen : INK.dim, 'center', '12px ui-sans-serif, system-ui, sans-serif');
            label(ctx, String(x.found), c, 84, x.found ? INK.home : divides ? INK.bad : INK.idle, 'center', `700 ${Math.min(26, u * 0.8).toFixed(0)}px ui-sans-serif, system-ui, sans-serif`);
            label(ctx, `/${x.tried}`, c, 122, INK.dim, 'center', `${Math.max(10, Math.min(12, u * 0.36)).toFixed(0)}px ui-sans-serif, system-ui, sans-serif`);
          });
        }}
        className="border-t border-white/10"
      />
      <DemoControls>
        <OptionGroup aria-label="Group" options={GROUPS.map((x) => ({ value: x, label: <MathText>{x}</MathText> }))} value={name} onValueChange={(v) => {
          setName(v);
          change(generate(group(v), [group(v).gens[0]]));
        }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setShift((shift + 1) % copies.length)} disabled={copies.length < 2}>Next copy</ActionButton>
          <ActionButton onClick={() => change(generate(G, S))} disabled={sub}>Make it a subgroup</ActionButton>
          <ActionButton onClick={() => change([0])} disabled={k === 1}>Only e</ActionButton>
        </div>
        <DemoCallout>
          {sub ? (
            <>
              This set of {k} is a subgroup. Its {several(copies.length, 'copy', 'copies')} {copies.length === 1 ? 'covers' : 'cover'} every element exactly once, so {G.n} = {copies.length} × {k}.
            </>
          ) : (
            <>This set of {k} is not a subgroup. It has {several(copies.length, 'copy', 'copies')}, and each element is in {cover} of them.</>
          )}
          <span className="mt-1 block">
            There {line.tried === 1 ? 'is 1 set' : <>are {count(line.tried)} sets</>} of {k} containing <em>e</em>, and {line.found} of them {line.found === 1 ? 'is a subgroup' : 'are subgroups'}.
            {line.found === 0 && name === 'A_4' && k === 6 && <> Six divides twelve, yet A<sub>4</sub> has no subgroup of that size.</>}
          </span>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
