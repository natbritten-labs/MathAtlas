'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { type ComputedKeys, computeKeysOf, partition, separatedPairs, tableKeys } from '@/lib/knots/separation';
import { type KnotRecord, diagramOf, knotsTo10, knotsTo12, prettyName } from '@/lib/knots/table';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { INK } from '../shared/palette';
import { Knot } from '../shared/Knot';

/**
 * Which invariants separate which knots. Five invariants are computed here from each knot's diagram
 * (determinant, signature, Alexander, Jones, HOMFLY-PT); four are read from KnotInfo (genus, τ, s,
 * volume). Choose any combination: the panel partitions the whole table by it and lists the groups
 * of knots that the combination still cannot tell apart. Every key is up to mirror image.
 */

type Inv = keyof ComputedKeys | 'genus' | 'tau' | 'rasmussen' | 'volume';
const INVS: { id: Inv; label: string; computed: boolean }[] = [
  { id: 'determinant', label: 'Determinant', computed: true },
  { id: 'signature', label: 'Signature', computed: true },
  { id: 'alexander', label: 'Alexander', computed: true },
  { id: 'jones', label: 'Jones', computed: true },
  { id: 'homfly', label: 'HOMFLY-PT', computed: true },
  { id: 'genus', label: 'Genus', computed: false },
  { id: 'tau', label: 'τ', computed: false },
  { id: 'rasmussen', label: 's', computed: false },
  { id: 'volume', label: 'Volume', computed: false },
];
const NAME = Object.fromEntries(INVS.map((i) => [i.id, i.label])) as Record<Inv, string>;
const POLY = new Set<Inv>(['alexander', 'jones', 'homfly']);
/** Milliseconds of computing per tick, so the page stays responsive on a phone. */
const TICK_MS = 25;

type Keys = ComputedKeys & ReturnType<typeof tableKeys>;

export function DetectionStrength() {
  const [table, setTable] = useState<KnotRecord[]>(() => knotsTo10().filter((k) => k.crossings > 0));
  const [keys, setKeys] = useState<Map<string, Keys>>(() => new Map());
  const [chosen, setChosen] = useState<Inv[]>(['jones']);
  const [group, setGroup] = useState(0);
  const [focus, setFocus] = useState(0);

  useEffect(() => {
    let live = true;
    knotsTo12().then((t) => live && setTable(t.filter((k) => k.crossings > 0)));
    return () => {
      live = false;
    };
  }, []);

  // Compute the diagram invariants in chunks so the page stays responsive.
  useEffect(() => {
    let live = true;
    const todo = table.filter((k) => !keys.has(k.name));
    if (!todo.length) return;
    const id = setTimeout(() => {
      if (!live) return;
      const next = new Map(keys);
      const t0 = performance.now();
      for (const k of todo) {
        next.set(k.name, { ...computeKeysOf(k), ...tableKeys(k) });
        if (performance.now() - t0 > TICK_MS) break;
      }
      setKeys(next);
    }, 0);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [table, keys]);

  const ready = useMemo(() => table.filter((k) => keys.has(k.name)), [table, keys]);
  const done = ready.length === table.length && table.length > 250;
  const key = (inv: Inv) => (k: KnotRecord) => keys.get(k.name)![inv];

  const singles = useMemo(() => INVS.map((i) => ({ ...i, pinned: partition(ready, [key(i.id)]).pinned })), [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const part = useMemo(() => partition(ready, chosen.map(key)), [ready, chosen]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = part.classes.filter((g) => g.length > 1);
  const pairs = (ready.length * (ready.length - 1)) / 2;
  const sep = separatedPairs(part);
  const g = left[Math.min(group, left.length - 1)] ?? [];
  const focusKnot = g[Math.min(focus, g.length - 1)];
  const curves = useMemo(() => (focusKnot ? diagramCurves(diagramOf(focusKnot)) : null), [focusKnot]);

  const toggle = (inv: Inv) => {
    setChosen((c) => (c.includes(inv) ? c.filter((i) => i !== inv) : [...c, inv]));
    setGroup(0);
    setFocus(0);
  };

  // Within the chosen group, label each distinct value of each invariant A, B, C… so a row shows at
  // a glance which invariants would split the group.
  const cell = (inv: Inv, k: KnotRecord) => {
    const v = keys.get(k.name)![inv];
    if (!POLY.has(inv)) return inv === 'volume' ? Number(v).toFixed(4) : v;
    const distinct = [...new Set(g.map((m) => keys.get(m.name)![inv]))];
    return String.fromCharCode(65 + distinct.indexOf(v));
  };
  const splits = (inv: Inv) => new Set(g.map((m) => keys.get(m.name)![inv])).size > 1;

  const conway = left.some((c) => c.some((k) => k.name === '11n_34'));

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[3fr_2fr]">
        <div className="space-y-1.5 p-3">
          <div className="text-[11px] text-muted-foreground">Knots pinned down by each invariant alone (click to add or remove):</div>
          {singles.map((s) => {
            const on = chosen.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => toggle(s.id)}
                aria-pressed={on}
                className={`flex w-full items-center gap-2 rounded px-1 py-0.5 text-left text-xs ${on ? 'bg-muted/60' : 'hover:bg-muted/30'}`}
              >
                <span className="w-20 shrink-0" style={{ color: s.computed ? INK.knot : INK.data }}>
                  {on ? '✓ ' : ''}
                  {s.label}
                </span>
                <span className="relative h-3 flex-1 rounded bg-muted/30">
                  <span
                    className="absolute inset-y-0 left-0 rounded"
                    style={{ width: `${(100 * s.pinned) / Math.max(ready.length, 1)}%`, background: s.computed ? INK.knot : INK.data, opacity: on ? 1 : 0.55 }}
                  />
                </span>
                <span className="w-10 shrink-0 text-right tabular-nums text-muted-foreground">{s.pinned}</span>
              </button>
            );
          })}
          <div className="text-[10px] text-muted-foreground">
            <span style={{ color: INK.knot }}>Cyan</span>: computed on this page. <span style={{ color: INK.data }}>Orange</span>: from KnotInfo. Each bar is out of
            the {ready.length} knots computed.
          </div>
        </div>
        <div>
          {curves && focusKnot ? (
            <KnotViewer3D curves={curves} relax draggable height={220} ariaLabel={`The knot ${prettyName(focusKnot.name)}`} />
          ) : (
            <div className="flex h-[220px] items-center justify-center p-4 text-center text-xs text-muted-foreground">
              Every knot is pinned down: no group is left to show.
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 p-3">
            <DemoStat value={`${part.pinned} / ${ready.length}`} label="Knots pinned down by the combination" tone="emerald" />
            <DemoStat value={left.length} label="Groups it cannot split" tone={left.length ? 'violet' : 'emerald'} />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pb-3">
        <DemoStat value={`${((100 * sep) / Math.max(pairs, 1)).toFixed(4)}%`} label="Pairs of knots told apart" />
        <DemoStat value={done ? 'all 12-crossing knots' : `${ready.length} of ${table.length}…`} label="Computed so far" tone="cyan" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Combination</span>
          {INVS.map((i) => (
            <ToggleButton key={i.id} size="sm" pressed={chosen.includes(i.id)} onPressedChange={() => toggle(i.id)} tone={i.computed ? 'cyan' : 'orange'}>
              {i.label}
            </ToggleButton>
          ))}
        </div>
        {left.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1">
              {left.slice(0, 24).map((c, i) => (
                <button
                  key={c.map((k) => k.name).join()}
                  type="button"
                  onClick={() => {
                    setGroup(i);
                    setFocus(0);
                  }}
                  className={`rounded border px-1.5 py-0.5 text-[11px] ${i === group ? 'border-violet-400 text-foreground' : 'border-border/60 text-muted-foreground'}`}
                >
                  {c.slice(0, 3).map((k, j) => (
                    <React.Fragment key={k.name}>
                      {j ? ' · ' : ''}
                      <Knot name={k.name} />
                    </React.Fragment>
                  ))}
                  {c.length > 3 ? ` +${c.length - 3}` : ''}
                </button>
              ))}
              {left.length > 24 && <span className="self-center text-[11px] text-muted-foreground">and {left.length - 24} more groups</span>}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-[11px]">
                <thead>
                  <tr>
                    <th className="p-1 text-left font-normal text-muted-foreground">Invariant</th>
                    {g.map((k, j) => (
                      <th key={k.name} className="p-1 text-left font-normal">
                        <button type="button" onClick={() => setFocus(j)} className={j === focus ? 'text-foreground underline' : 'text-muted-foreground hover:underline'}>
                          <Knot name={k.name} />
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {INVS.map((i) => (
                    <tr key={i.id} className="border-t border-border/40">
                      <td className="p-1" style={{ color: i.computed ? INK.knot : INK.data }}>
                        {i.label}
                      </td>
                      {g.map((k) => (
                        <td key={k.name} className="p-1 font-mono" style={{ color: splits(i.id) ? INK.positive : INK.dim }}>
                          {cell(i.id, k)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <DemoCallout>
          {chosen.length === 0 ? (
            <>With no invariant chosen, every knot looks the same. Click a bar to add an invariant.</>
          ) : left.length === 0 ? (
            <>
              {chosen.map((i) => NAME[i]).join(' + ')} pins down every one of the {ready.length} knots{done ? '' : ' computed so far'}.
            </>
          ) : (
            <>
              {chosen.map((i) => NAME[i]).join(' + ')} leaves {left.length} group{left.length === 1 ? '' : 's'} of knots it cannot tell apart; in the group shown,{' '}
              {INVS.filter((i) => !chosen.includes(i.id) && splits(i.id)).length
                ? `${INVS.filter((i) => !chosen.includes(i.id) && splits(i.id))
                    .map((i) => NAME[i.id])
                    .join(', ')} would split it (green rows).`
                : 'none of the nine invariants splits it. Groups like this are typically mutants: mutation never changes the Alexander, Jones or HOMFLY-PT polynomial or the volume.'}{' '}
              {conway && chosen.includes('volume') && chosen.includes('homfly')
                ? 'The Conway and Kinoshita–Terasaka knots are still together: only the genus, through knot Floer homology, separates them here.'
                : chosen.length >= 6
                  ? 'Bar-Natan and van der Veen report that their invariant Θ, computable in polynomial time, separates more knots up to 15 crossings than volume, HOMFLY-PT and Khovanov homology together.'
                  : ''}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The determinant, signature and three polynomials are computed from each knot’s diagram as the page loads (HOMFLY-PT by the skein relation, a few
          milliseconds a knot); genus, τ, s and volume are from KnotInfo (Livingston and Moore). Every invariant is compared up to mirror image: signatures, τ and s by
          absolute value. Letters in the table mark equal or different polynomials within the group shown. Khovanov homology and Θ are not computed here.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
