'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { allTopologies, isConnected, isHausdorff, isT0, setsOf, subsetsBySize, topologyClasses } from '@/lib/topology/finiteSpaces';
import { INK } from '../shared/palette';
import { SubsetChip } from './SubsetChip';
import { SpecialisationDiagram } from './SpecialisationDiagram';

/**
 * Every topology on one to four points, enumerated live by checking all families of subsets
 * against the axioms (2¹⁴ families on four points), then sorted up to relabelling.
 */

type Filter = 'all' | 't0' | 'connected';

export function TopologyBrowser() {
  const [n, setN] = useState(3);
  const [filter, setFilter] = useState<Filter>('all');
  const [index, setIndex] = useState(0);

  const table = useMemo(
    () =>
      [1, 2, 3, 4].map((k) => {
        const all = allTopologies(k);
        return {
          n: k,
          labelled: all.length,
          kinds: topologyClasses(k).length,
          t0: all.filter((f) => isT0(f, k)).length,
          connected: all.filter((f) => isConnected(f, k)).length,
          hausdorff: all.filter((f) => isHausdorff(f, k)).length,
        };
      }),
    [],
  );

  const shown = useMemo(
    () => topologyClasses(n).filter((c) => (filter === 't0' ? isT0(c.representative, n) : filter === 'connected' ? isConnected(c.representative, n) : true)),
    [n, filter],
  );
  const i = Math.min(index, shown.length - 1);
  const current = shown[i];
  const f = current.representative;
  const opens = setsOf(f, n);
  const t0 = isT0(f, n);
  const hausdorff = isHausdorff(f, n);
  const connected = isConnected(f, n);

  return (
    <DemoFrame>
      <div className="overflow-x-auto p-4" style={{ background: INK.background }}>
        <table className="w-full min-w-[28rem] text-right font-mono text-xs [&_td]:px-2 [&_td]:py-0.5 [&_th]:px-2 [&_th]:pb-1 [&_th]:align-bottom" style={{ color: INK.text }}>
          <thead style={{ color: INK.dim }}>
            <tr>
              <th className="text-left font-normal">points</th>
              <th className="font-normal">topologies</th>
              <th className="font-normal">up to relabelling</th>
              <th className="font-normal">T₀</th>
              <th className="font-normal">connected</th>
              <th className="font-normal">Hausdorff</th>
            </tr>
          </thead>
          <tbody>
            {table.map((row) => (
              <tr key={row.n} style={{ color: row.n === n ? INK.highlight : undefined }}>
                <td className="text-left">{row.n}</td>
                <td>{row.labelled}</td>
                <td>{row.kinds}</td>
                <td>{row.t0}</td>
                <td>{row.connected}</td>
                <td>{row.hausdorff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-0 md:grid-cols-[1fr_16rem]">
        <div className="space-y-2 p-4">
          <div className="text-xs text-muted-foreground">
            Kind {i + 1} of {shown.length}
            {filter !== 'all' ? ` (${filter === 't0' ? 'T₀ only' : 'connected only'})` : ''}: its open sets
          </div>
          <div className="flex flex-wrap gap-1.5">
            {subsetsBySize(n)
              .filter((m) => opens.includes(m))
              .map((m) => (
                <SubsetChip key={m} set={m} n={n} on />
              ))}
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
            <DemoStat value={current.labelledCount} label="Labelled copies" />
            <DemoStat value={t0 ? 'yes' : 'no'} label="T₀" tone={t0 ? 'emerald' : undefined} />
            <DemoStat value={connected ? 'yes' : 'no'} label="Connected" />
            <DemoStat value={hausdorff ? 'yes' : 'no'} label="Hausdorff" tone={hausdorff ? 'emerald' : undefined} />
          </div>
        </div>
        <div className="p-2" style={{ background: INK.background }}>
          <SpecialisationDiagram family={f} n={n} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Number of points"
            options={[1, 2, 3, 4].map((k) => ({ value: k, label: `${k} point${k > 1 ? 's' : ''}` }))}
            value={n}
            onValueChange={(k) => {
              setN(k);
              setIndex(0);
            }}
          />
          <OptionGroup
            aria-label="Show"
            options={[
              { value: 'all', label: 'All kinds' },
              { value: 't0', label: 'T₀ only' },
              { value: 'connected', label: 'Connected only' },
            ]}
            value={filter}
            onValueChange={(v) => {
              setFilter(v);
              setIndex(0);
            }}
          />
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <ActionButton onClick={() => setIndex(Math.max(0, i - 1))} disabled={i === 0}>
            Previous
          </ActionButton>
          <ActionButton onClick={() => setIndex(Math.min(shown.length - 1, i + 1))} disabled={i === shown.length - 1}>
            Next
          </ActionButton>
          {shown.length > 1 && (
            <LabeledSlider className="min-w-[10rem] flex-1" label="Kind" value={i + 1} min={1} max={shown.length} onValueChange={(v) => setIndex(v - 1)} />
          )}
        </div>
        <DemoCallout>
          {hausdorff ? (
            <>
              The discrete topology, where every set is open. On a finite set it is the only Hausdorff topology, and the only T₁ one: as soon as two points have disjoint
              neighbourhoods for every pair, each point is open on its own.
            </>
          ) : opens.length === 2 ? (
            <>
              The indiscrete topology: only ∅ and everything. No open set tells any two points apart, so the diagram is a single node, and every sequence converges to
              every point.
            </>
          ) : (
            <>
              {opens.length} open sets, and {current.labelledCount} ways to put this pattern on {n} labelled points.{' '}
              {t0
                ? 'It is T₀, so it is the same thing as a partial order on the points: the diagram, read upwards, shows which points lie in the closure of which.'
                : 'It is not T₀: some points share a node in the diagram because no open set separates them.'}{' '}
              Points ringed in green are open on their own.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The counts are computed on this page by testing every family of subsets that contains ∅ and the whole set against the axioms (16 384 families on four points),
          then merging families that differ by a relabelling of the points. They match OEIS A000798 (1, 4, 29, 355), A001930 (1, 3, 9, 33) and, for T₀, A001035 (1, 3, 19,
          219).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
