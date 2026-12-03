'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ActionButton } from '@/components/shared/DemoControls';
import { extremes } from '@/lib/set-theory/relations';
import { antichainPoset, chainPoset, dilworth, divisibilityPoset, hasseLayout, longestChain, makePoset } from '@/lib/set-theory/posets';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { LETTER_NAMES, PairEditor, keepPairs, type Pair } from './PairEditor';
import { PosetPicture, hassePoints, pictureHeight, type EdgeLook, type NodeLook } from './PosetPicture';

/**
 * Demo 2, "Maximal is not greatest". One poset, three readings of it:
 *  - extremes: minimal elements filled sky, maximal amber (both: half and half), least and greatest
 *    ringed green; tap an element for the reason it is or is not maximal and greatest, with the
 *    witness arrow drawn dashed in rose;
 *  - chains: a longest chain in violet and a largest antichain in blue;
 *  - Dilworth: the poset covered by as many chains (SERIES colours) as the largest antichain has
 *    elements, from the bipartite-matching proof in lib/set-theory/posets.ts.
 */

interface Reason {
  text: string;
  witness: [number, number] | null;
  incomparable?: number;
}

type Kind = 'numbers' | 'chain' | 'antichain' | 'custom';
type View = 'extremes' | 'chains' | 'dilworth';

const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const NUMBER_PRESETS: { label: string; values: number[] }[] = [
  { label: 'Divisors of 12', values: [1, 2, 3, 4, 6, 12] },
  { label: '2 to 12', values: range(2, 12) },
  { label: '1 to 20', values: range(1, 20) },
];
const MIN_FILL = 'rgba(56, 189, 248, 0.5)';
const MAX_FILL = 'rgba(251, 191, 36, 0.5)';
const START_PAIRS: Pair[] = [
  [0, 1],
  [0, 2],
  [3, 2],
  [3, 4],
];

const sameSet = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x) => b.includes(x));

function soft(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}

export function MaximalNotGreatest() {
  const [kind, setKind] = useState<Kind>('numbers');
  const [numbers, setNumbers] = useState<number[]>(range(2, 12));
  const [len, setLen] = useState(5);
  const [size, setSize] = useState(5);
  const [pairs, setPairs] = useState<Pair[]>(START_PAIRS);
  const [mode, setMode] = useState<'add' | 'inspect'>('inspect');
  const [pending, setPending] = useState<number | null>(null);
  const [view, setView] = useState<View>('extremes');
  const [picked, setPicked] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const poset = useMemo(() => {
    if (kind === 'numbers') {
      const p = divisibilityPoset(numbers);
      return { names: p.names, leq: p.leq };
    }
    if (kind === 'chain') return { names: range(1, len).map(String), leq: chainPoset(len) };
    if (kind === 'antichain') return { names: LETTER_NAMES.slice(0, len), leq: antichainPoset(len) };
    return { names: LETTER_NAMES.slice(0, size), leq: makePoset(size, pairs).leq ?? antichainPoset(size) };
  }, [kind, numbers, len, size, pairs]);
  const count = poset.names.length;
  const layout = useMemo(() => hasseLayout(poset.leq)!, [poset]);
  const pts = useMemo(() => hassePoints(layout), [layout]);
  const ext = useMemo(() => extremes(poset.leq)!, [poset]);
  const chain = useMemo(() => longestChain(poset.leq), [poset]);
  const dil = useMemo(() => dilworth(poset.leq), [poset]);
  const nm = (i: number) => poset.names[i];
  const pickedValid = picked !== null && picked < count ? picked : null;

  const changed = () => {
    setPicked(null);
    setPending(null);
    setMessage(null);
  };

  // Why the picked element is (not) maximal, greatest, minimal, least; with witnesses to draw.
  const reasons = useMemo((): { top: Reason; bottom: Reason } | null => {
    if (pickedValid === null) return null;
    const x = pickedValid;
    const above = range(0, count - 1).find((y) => y !== x && poset.leq[x][y]);
    const below = range(0, count - 1).find((y) => y !== x && poset.leq[y][x]);
    const notBelowX = range(0, count - 1).find((y) => y !== x && !poset.leq[y][x]);
    const notAboveX = range(0, count - 1).find((y) => y !== x && !poset.leq[x][y]);
    const top =
      above !== undefined
        ? { text: `${nm(x)} is not maximal: ${nm(x)} ≤ ${nm(above)}.`, witness: [x, above] as [number, number] }
        : notBelowX === undefined
          ? { text: `${nm(x)} is maximal and greatest: everything is ≤ ${nm(x)}.`, witness: null }
          : { text: `${nm(x)} is maximal (nothing is above it) but not greatest: ${nm(notBelowX)} is not ≤ ${nm(x)}, the two are incomparable.`, witness: null, incomparable: notBelowX };
    const bottom =
      below !== undefined
        ? { text: `${nm(x)} is not minimal: ${nm(below)} ≤ ${nm(x)}.`, witness: [below, x] as [number, number] }
        : notAboveX === undefined
          ? { text: `${nm(x)} is minimal and least: ${nm(x)} ≤ everything.`, witness: null }
          : { text: `${nm(x)} is minimal (nothing is below it) but not least: ${nm(x)} is not ≤ ${nm(notAboveX)}.`, witness: null, incomparable: notAboveX };
    return { top, bottom };
  }, [pickedValid, count, poset]); // eslint-disable-line react-hooks/exhaustive-deps

  const chainIndex = useMemo(() => {
    const idx = new Array<number>(count).fill(-1);
    dil.chains.forEach((c, k) => c.forEach((x) => (idx[x] = k)));
    return idx;
  }, [dil, count]);

  const look = (i: number): NodeLook => {
    if (pending === i) return { fill: INK.panel, stroke: INK.muted, ring: INK.handle, ringDashed: true };
    if (view === 'extremes') {
      const isMin = ext.minimal.includes(i);
      const isMax = ext.maximal.includes(i);
      const L: NodeLook = { fill: INK.panel, stroke: INK.muted };
      if (isMin && isMax) Object.assign(L, { fill: MIN_FILL, splitFill: MAX_FILL, stroke: INK.text });
      else if (isMin) Object.assign(L, { fill: MIN_FILL, stroke: INK.a });
      else if (isMax) Object.assign(L, { fill: MAX_FILL, stroke: INK.b });
      if (ext.greatest === i) Object.assign(L, { ring: INK.good, badge: count === 1 ? 'least and greatest' : 'greatest', badgeColour: INK.good });
      else if (ext.least === i) Object.assign(L, { ring: INK.good, badge: 'least', badgeColour: INK.good });
      if (pickedValid === i) Object.assign(L, { ring: INK.result, ringDashed: false });
      if (reasons && (reasons.top.incomparable === i || reasons.bottom.incomparable === i)) Object.assign(L, { ring: INK.bad, ringDashed: true, badge: 'incomparable', badgeColour: INK.bad });
      return L;
    }
    if (view === 'chains') {
      const inChain = chain.includes(i);
      const inAnti = dil.antichain.includes(i);
      return {
        fill: inAnti ? INK.resultSoft : INK.panel,
        stroke: inAnti ? INK.result : inChain ? INK.order : INK.muted,
        ring: inChain ? INK.order : undefined,
        opacity: inChain || inAnti ? 1 : 0.6,
      };
    }
    const colour = SERIES[chainIndex[i] % SERIES.length];
    return { fill: soft(colour, 0.35), stroke: colour, ring: dil.antichain.includes(i) ? INK.result : undefined };
  };

  let edges: EdgeLook[];
  if (view === 'extremes') {
    edges = layout.edges.map(([a, b]) => ({ a, b, colour: INK.order, width: 2, opacity: 0.8 }));
    for (const w of [reasons?.top.witness, reasons?.bottom.witness]) if (w) edges.push({ a: w[0], b: w[1], colour: INK.bad, width: 2.4, dashed: true, head: true, bow: 14 });
  } else if (view === 'chains') {
    const chainEdge = new Set(chain.slice(1).map((b, j) => `${chain[j]}-${b}`));
    edges = layout.edges.map(([a, b]) => (chainEdge.has(`${a}-${b}`) ? { a, b, colour: INK.order, width: 4.5 } : { a, b, colour: INK.muted, width: 1.5, opacity: 0.45 }));
  } else {
    edges = layout.edges.map(([a, b]) => ({ a, b, colour: INK.muted, width: 1.2, opacity: 0.35 }));
    dil.chains.forEach((c, k) => c.slice(1).forEach((b, j) => edges.push({ a: c[j], b, colour: SERIES[k % SERIES.length], width: 5, opacity: 0.85 })));
  }

  const tap = (i: number) => {
    setMessage(null);
    if (kind === 'custom' && mode === 'add') {
      if (pending === null) return setPending(i);
      if (pending === i) return setPending(null);
      const [a, b] = [pending, i];
      setPending(null);
      if (poset.leq[b][a]) return setMessage(`${nm(b)} is already below ${nm(a)}, so “${nm(a)} before ${nm(b)}” would make a cycle.`);
      if (poset.leq[a][b]) return setMessage(`${nm(a)} ≤ ${nm(b)} is already there.`);
      setPairs((ps) => [...ps, [a, b]]);
      return;
    }
    setPicked((p) => (p === i ? null : i));
  };

  const fmtSet = (xs: readonly number[]) => `{${xs.map(nm).join(', ')}}`;
  const tops = ext.maximal;
  const missed = tops.length >= 2 ? { m: tops[0], z: tops[1] } : null;

  const kindOptions = [
    { value: 'numbers' as const, label: 'Numbers, by “divides”' },
    { value: 'chain' as const, label: 'A chain' },
    { value: 'antichain' as const, label: 'An antichain' },
    { value: 'custom' as const, label: 'Your own' },
  ];

  return (
    <DemoFrame>
      <div className="p-3 md:p-4">
        <PosetPicture
          names={poset.names}
          x={pts.x}
          y={pts.y}
          edges={edges}
          look={look}
          onTap={tap}
          nodeLabel={(i) => (kind === 'custom' && mode === 'add' ? (pending === null ? `${nm(i)}: pick as the element that comes first` : `${nm(i)}: add ${nm(pending)} before ${nm(i)}`) : `${nm(i)}: explain`)}
          ariaLabel="Hasse diagram of the partial order"
          height={pictureHeight(layout.rows.length)}
          description={`Minimal: ${fmtSet(ext.minimal)}. Maximal: ${fmtSet(ext.maximal)}.`}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="What to show"
          options={[
            { value: 'extremes' as const, label: 'Minimal and maximal' },
            { value: 'chains' as const, label: 'Chains and antichains' },
            { value: 'dilworth' as const, label: 'Dilworth’s cover' },
          ]}
          value={view}
          onValueChange={(v) => {
            setView(v);
            setPicked(null);
          }}
        />
        {view === 'extremes' && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={String(ext.minimal.length)} label="minimal elements" tone="cyan" />
              <DemoStat value={String(ext.maximal.length)} label="maximal elements" tone="amber" />
              <DemoStat value={ext.least === null ? 'none' : nm(ext.least)} label="least element" tone="emerald" />
              <DemoStat value={ext.greatest === null ? 'none' : nm(ext.greatest)} label="greatest element" tone="emerald" />
            </div>
            <DemoCallout tone={ext.greatest === null ? 'rose' : 'emerald'}>
              <span style={{ color: INK.a }}>Minimal: {fmtSet(ext.minimal)}.</span> <span style={{ color: INK.b }}>Maximal: {fmtSet(ext.maximal)}.</span>{' '}
              {ext.greatest !== null
                ? `${nm(ext.greatest)} is the greatest element, so it is the only maximal one.`
                : missed
                  ? `Nothing is above any maximal element, yet none of them is greatest: ${nm(missed.m)} is not above ${nm(missed.z)}, for instance.`
                  : ''}
            </DemoCallout>
            {reasons ? (
              <DemoCallout>
                {reasons.top.text}
                <br />
                {reasons.bottom.text}
              </DemoCallout>
            ) : (
              <p className="text-xs text-muted-foreground">Tap any element to see why it is or is not maximal, greatest, minimal and least.</p>
            )}
          </>
        )}
        {view === 'chains' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={String(chain.length)} label="elements in a longest chain" tone="violet" />
              <DemoStat value={String(dil.antichain.length)} label="elements in a largest antichain" tone="blue" />
            </div>
            <DemoCallout>
              <span style={{ color: INK.order }}>Longest chain: {chain.map(nm).join(' ≤ ')}</span>, every two of them comparable.{' '}
              <span style={{ color: INK.result }}>Largest antichain: {fmtSet(dil.antichain)}</span>, no two of them comparable.
            </DemoCallout>
          </>
        )}
        {view === 'dilworth' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={String(dil.antichain.length)} label="largest antichain" tone="blue" />
              <DemoStat value={String(dil.chains.length)} label="fewest chains that cover everything" />
            </div>
            <DemoCallout>
              A chain can hold at most one element of an antichain, so covering the poset needs at least {dil.antichain.length} chain
              {dil.antichain.length === 1 ? '' : 's'}. Dilworth’s theorem says that many are enough:{' '}
              {dil.chains.map((c, k) => (
                <span key={k}>
                  <span style={{ color: SERIES[k % SERIES.length] }}>{c.map(nm).join(' ≤ ')}</span>
                  {k < dil.chains.length - 1 ? '; ' : '.'}
                </span>
              ))}
            </DemoCallout>
          </>
        )}

        <OptionGroup
          aria-label="Which partial order"
          options={kindOptions}
          value={kind}
          onValueChange={(v) => {
            setKind(v);
            changed();
          }}
        />
        {kind === 'numbers' && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {NUMBER_PRESETS.map((p) => (
                <ActionButton
                  key={p.label}
                  primary={sameSet(p.values, numbers)}
                  onClick={() => {
                    setNumbers(p.values);
                    changed();
                  }}
                >
                  {p.label}
                </ActionButton>
              ))}
            </div>
            <div className="flex flex-wrap gap-1" aria-label="Numbers in the set">
              {range(1, 20).map((v) => {
                const on = numbers.includes(v);
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${v}: ${on ? 'remove from' : 'add to'} the set`}
                    disabled={on && numbers.length === 1}
                    onClick={() => {
                      setNumbers((ns) => (on ? ns.filter((x) => x !== v) : [...ns, v]));
                      changed();
                    }}
                    className="h-8 w-9 rounded-md border font-mono text-sm tabular-nums disabled:opacity-50"
                    style={on ? { background: INK.orderSoft, borderColor: INK.order, color: INK.text } : { color: INK.muted }}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {(kind === 'chain' || kind === 'antichain') && (
          <LabeledSlider
            label={kind === 'chain' ? 'Length of the chain' : 'Size of the antichain'}
            value={len}
            min={1}
            max={8}
            onValueChange={(v) => {
              setLen(v);
              changed();
            }}
          />
        )}
        {kind === 'custom' && (
          <div className="space-y-2">
            <OptionGroup
              aria-label="What tapping does"
              options={[
                { value: 'inspect' as const, label: 'Tap to inspect' },
                { value: 'add' as const, label: 'Tap to add pairs' },
              ]}
              value={mode}
              onValueChange={(v) => {
                setMode(v);
                changed();
              }}
            />
            {mode === 'add' && (
              <PairEditor
                n={size}
                onSize={(m) => {
                  setPending(null);
                  setSize(m);
                  setPairs((ps) => keepPairs(ps, m));
                  changed();
                }}
                pairs={pairs}
                onRemove={(idx) => {
                  setPairs((ps) => ps.filter((_, j) => j !== idx));
                  changed();
                }}
                onClear={() => {
                  setPairs([]);
                  changed();
                }}
                names={poset.names}
                pending={pending}
                minSize={1}
              />
            )}
          </div>
        )}
        {message && <DemoCallout tone="rose">{message}</DemoCallout>}

        <Legend>
          {view === 'extremes' && (
            <>
              <Key colour={INK.a}>minimal</Key>
              <Key colour={INK.b}>maximal</Key>
              <Key colour={INK.good}>least or greatest</Key>
              <Key colour={INK.bad} dashed>
                witness
              </Key>
            </>
          )}
          {view === 'chains' && (
            <>
              <Key colour={INK.order}>longest chain</Key>
              <Key colour={INK.result}>largest antichain</Key>
            </>
          )}
          {view === 'dilworth' && (
            <>
              <Key colour={SERIES[0]}>one colour per chain</Key>
              <Key colour={INK.result}>ringed: the largest antichain</Key>
            </>
          )}
        </Legend>
        <DemoNote>
          {kind === 'numbers' ? 'Here a ≤ b means a divides b, so 3 ≤ 12 but 3 and 4 are incomparable. ' : ''}An element filled half sky and half amber is both minimal
          and maximal: nothing is comparable with it. A largest antichain is one of possibly several of that size.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
