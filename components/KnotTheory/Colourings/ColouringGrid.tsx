'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { colouringClasses, colouringProfile, countFromProfile, essential } from '@/lib/knots/foxgrid';
import { diagramOf, knotsTo10 } from '@/lib/knots/table';
import { cn } from '@/lib/utils';
import { Knot } from '../shared/Knot';

/**
 * Which moduli tell which knots apart. Each row is a knot, each column a modulus n, and each cell
 * the number of n-colourings divided by n (colourings up to adding a constant). Click a column to see
 * how that modulus sorts the knots, or a row to find the knots no modulus can separate from it.
 */

const NS = Array.from({ length: 14 }, (_, k) => k + 2);

export function ColouringGrid() {
  const [upTo, setUpTo] = useState(8);
  const [col, setCol] = useState<number | null>(3);
  const [picked, setRow] = useState<string | null>(null);
  const knots = useMemo(() => knotsTo10().filter((k) => k.crossings > 0 && k.crossings <= upTo), [upTo]);
  const profiles = useMemo(() => new Map(knots.map((k) => [k.name, colouringProfile(diagramOf(k))])), [knots]);
  // A picked knot above a newly lowered crossing limit is no longer in the grid.
  const row = picked !== null && profiles.has(picked) ? picked : null;
  const classes = useMemo(() => colouringClasses(knotsTo10().filter((k) => k.crossings > 0)), []);
  const key = (name: string) => essential(profiles.get(name)!).join(',');
  const twins = row ? knots.filter((k) => k.name !== row && key(k.name) === key(row)) : [];
  const colGroups = useMemo(() => {
    if (col === null) return [];
    const m = new Map<number, string[]>();
    for (const k of knots) {
      const c = countFromProfile(profiles.get(k.name)!, col) / col;
      if (!m.has(c)) m.set(c, []);
      m.get(c)!.push(k.name);
    }
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [col, knots, profiles]);
  const separatedBy = (n: number) => new Set(knots.map((k) => countFromProfile(profiles.get(k.name)!, n))).size;

  return (
    <DemoFrame>
      <div className="max-h-[26rem] overflow-auto p-3">
        <table className="mx-auto border-separate border-spacing-[2px] text-[11px]">
          <thead className="sticky top-0 bg-card">
            <tr>
              <th className="px-1 text-left font-normal text-muted-foreground">n →</th>
              {NS.map((n) => (
                <th key={n} className="p-0">
                  <button
                    type="button"
                    onClick={() => setCol(col === n ? null : n)}
                    aria-pressed={col === n}
                    className={cn('h-6 w-7 rounded font-mono', col === n ? 'bg-primary text-primary-foreground' : 'hover:bg-accent')}
                  >
                    {n}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {knots.map((k) => {
              const p = profiles.get(k.name)!;
              const isTwin = twins.some((t) => t.name === k.name);
              return (
                <tr key={k.name}>
                  <td className="p-0">
                    <button
                      type="button"
                      onClick={() => setRow(row === k.name ? null : k.name)}
                      aria-pressed={row === k.name}
                      className={cn('h-6 w-12 rounded px-1 text-left', row === k.name ? 'bg-primary text-primary-foreground' : isTwin ? 'bg-amber-400/25' : 'hover:bg-accent')}
                    >
                      <Knot name={k.name} />
                    </button>
                  </td>
                  {NS.map((n) => {
                    const c = countFromProfile(p, n) / n;
                    const on = c > 1;
                    return (
                      <td
                        key={n}
                        className={cn('h-6 w-7 rounded text-center font-mono', col === n && 'ring-1 ring-primary')}
                        style={{ background: on ? `rgba(52, 211, 153, ${Math.min(0.85, 0.25 + 0.15 * Math.log2(c))})` : 'rgba(148, 163, 184, 0.08)', color: on ? '#0a0a1a' : 'rgba(148,163,184,0.45)' }}
                        title={`${k.name}: ${c * n} ${n}-colourings`}
                      >
                        {c}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="grid grid-cols-2 gap-3 border-t p-4 sm:grid-cols-4">
        <DemoStat value={knots.length} label="Knots in the grid" />
        <DemoStat value={col ? separatedBy(col) : '–'} label={col ? `Groups told apart mod ${col}` : 'Pick a column'} tone="emerald" />
        <DemoStat value={classes.length} label="Groups for all n, knots to 10 crossings" tone="cyan" />
        <DemoStat value={classes[0]?.length ?? 0} label="Largest group no modulus splits" tone="amber" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Knots up to</span>
          <OptionGroup
            aria-label="Largest crossing number"
            options={[6, 7, 8, 9, 10].map((v) => ({ value: v, label: `${v} crossings` }))}
            value={upTo}
            onValueChange={(v) => (setUpTo(v), setRow(null))}
          />
        </div>
        <DemoCallout>
          {row ? (
            twins.length ? (
              <>
                No modulus separates <Knot name={row} /> from{' '}
                {twins.slice(0, 8).map((t, i) => (
                  <React.Fragment key={t.name}>
                    {i ? ', ' : ''}
                    <Knot name={t.name} />
                  </React.Fragment>
                ))}
                {twins.length > 8 ? ` and ${twins.length - 8} more` : ''} (highlighted in amber): their colouring matrices have the same Smith entries,{' '}
                {essential(profiles.get(row)!).join(', ') || 'none'}, so their rows agree in every column, here and for every n beyond.
              </>
            ) : (
              <>
                <Knot name={row} /> has a row of its own in this grid: Smith entries {essential(profiles.get(row)!).join(', ') || 'none'}. Colourings alone tell it
                apart from every other knot shown.
              </>
            )
          ) : col ? (
            <>
              Mod {col}, the knots fall into {colGroups.length} groups by number of colourings:{' '}
              {colGroups.slice(0, 4).map(([c, names], i) => (
                <React.Fragment key={c}>
                  {i ? '; ' : ''}
                  {c === 1 ? 'only constant colourings' : `${c} up to a constant`} ({names.length})
                </React.Fragment>
              ))}
              {colGroups.length > 4 ? '; …' : ''}. {col === 3 ? 'The green cells are the tricolourable knots, those whose determinant is divisible by 3.' : ''} Click a knot to find the ones
              that no column separates from it.
            </>
          ) : (
            <>Click a column to see how one modulus sorts the knots, or a knot to find its colouring twins.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
