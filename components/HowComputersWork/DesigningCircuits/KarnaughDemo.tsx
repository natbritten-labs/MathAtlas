'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { canonicalSop, dontCaresOf, literalCount, minimalSop, mintermsOf, primeImplicants, sopCost, sopText, termText, type Cell } from '@/lib/computers/boolean';
import { kmapGroups } from '@/lib/computers/kmap';
import { INK, seriesColour } from '../shared/palette';
import { KMapGrid, nextCell } from './KMapGrid';

/**
 * A Karnaugh map that groups as you edit. Tap cells to cycle 0 → 1 → don't care; the minimal sum
 * of products is recomputed (Quine–McCluskey, exact) and its groups drawn on the map, and the
 * two-level circuits for the canonical and minimal forms are compared by gates and depth.
 */

type N = 2 | 3 | 4;
const NAMES = ['A', 'B', 'C', 'D'];

const fromRows = (n: number, ones: number[], dc: number[] = []): Cell[] => Array.from({ length: 1 << n }, (_, i) => (ones.includes(i) ? 1 : dc.includes(i) ? 'x' : 0));

const PRESETS: Record<string, { n: N; table: Cell[]; label: string }> = {
  corners: { n: 4, table: fromRows(4, [0, 2, 8, 10, 5, 13]), label: 'Corners' },
  dontcare: { n: 4, table: fromRows(4, [1, 3, 5], [7, 9, 11, 13, 15]), label: 'With don’t-cares' },
  majority: { n: 3, table: fromRows(3, [3, 5, 6, 7]), label: 'Majority' },
  xor: { n: 3, table: fromRows(3, [1, 2, 4, 7]), label: 'Three-way XOR' },
};

export function KarnaughDemo() {
  const [n, setN] = useState<N>(4);
  const [table, setTable] = useState<Cell[]>(PRESETS.corners.table);
  const [preset, setPreset] = useState('corners');
  const names = NAMES.slice(0, n);
  const minimal = useMemo(() => minimalSop(table, n), [table, n]);
  const canonical = useMemo(() => canonicalSop(table, n), [table, n]);
  const primes = useMemo(() => primeImplicants(table, n).length, [table, n]);
  const costMin = sopCost(minimal, names);
  const costCan = sopCost(canonical, names);
  const ones = mintermsOf(table).length;
  const dcs = dontCaresOf(table);

  const largest = minimal.reduce<null | (typeof minimal)[number]>((best, t) => (!best || literalCount(t, n) < literalCount(best, n) ? t : best), null);
  const wraps = minimal.find((t) => kmapGroups(t, n).length > 1);
  const usesDc = minimal.find((t) => dcs.some((d) => (d & ~t.mask) === (t.value & ~t.mask)));

  let callout: React.ReactNode;
  if (ones === 0) callout = 'No cell is 1, so Y is always 0: no gates at all. Tap cells to put 1s on the map.';
  else if (minimal.length === 1 && literalCount(minimal[0], n) === 0) callout = 'Every cell is 1 or don’t care, so Y is simply 1: one group covering the whole map.';
  else {
    const size = largest ? 2 ** (n - literalCount(largest, n)) : 0;
    callout = (
      <>
        {minimal.length} group{minimal.length === 1 ? '' : 's'} cover{minimal.length === 1 ? 's' : ''} all {ones} ones. The largest holds {size} cells, so it needs only{' '}
        {largest ? literalCount(largest, n) : 0} of the {n} variables: <strong>{largest ? termText(largest, names) : ''}</strong>.{' '}
        {wraps ? (
          <>
            The group {termText(wraps, names)} wraps round the edge of the map: the left and right columns (and top and bottom rows) are neighbours, because their labels differ
            in one bit.{' '}
          </>
        ) : null}
        {usesDc ? <>Group {termText(usesDc, names)} takes in a don’t-care cell, which lets it grow. </> : null}
        The canonical form needs {costCan.gates} gates; this one needs {costMin.gates}.
      </>
    );
  }

  return (
    <DemoFrame>
      <div className="flex flex-col items-center gap-3 p-3" style={{ background: INK.background }}>
        <KMapGrid
          n={n}
          table={table}
          names={names}
          terms={minimal}
          onCycle={(m) => {
            setTable((t) => t.map((v, i) => (i === m ? nextCell(v) : v)));
            setPreset('');
          }}
          cell={n === 4 ? 52 : 58}
          label={`Karnaugh map of ${n} variables`}
        />
        <p className="max-w-full text-center font-mono text-sm" style={{ color: INK.text }}>
          Y ={' '}
          {minimal.length === 0
            ? '0'
            : minimal.map((t, k) => (
                <React.Fragment key={k}>
                  {k > 0 && ' + '}
                  <span style={{ color: seriesColour(k) }}>{termText(t, names)}</span>
                </React.Fragment>
              ))}
        </p>
      </div>
      <DemoControls>
        <OptionGroup<N>
          aria-label="Number of variables"
          value={n}
          onValueChange={(k) => {
            setN(k);
            setTable(Array(1 << k).fill(0));
            setPreset('');
          }}
          options={[2, 3, 4].map((k) => ({ value: k as N, label: `${k} variables` }))}
        />
        <OptionGroup<string>
          aria-label="Example"
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            setN(PRESETS[p].n);
            setTable(PRESETS[p].table);
          }}
          options={Object.entries(PRESETS).map(([k, v]) => ({ value: k, label: v.label }))}
        />
        <ActionButton
          onClick={() => {
            setTable(Array(1 << n).fill(0));
            setPreset('');
          }}
        >
          Clear
        </ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${costCan.gates} → ${costMin.gates}`} label="gates: canonical → minimal" />
          <DemoStat value={`${costCan.depth} → ${costMin.depth}`} label="depth: canonical → minimal" />
          <DemoStat value={`${costCan.literals} → ${costMin.literals}`} label="literals" />
          <DemoStat value={primes} label="prime implicants found" />
        </div>
        <p className="break-words font-mono text-xs text-muted-foreground">Canonical: Y = {sopText(canonical, names)}</p>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Tap a cell to cycle it through 0, 1 and × (don’t care). The small number in each cell is its truth-table row. Gates count the NOT, AND and OR gates of the two-level
          circuit; depth counts gates on the longest path.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
