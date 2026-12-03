'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { formatBig } from '@/lib/set-theory/counting';
import { emptyRelation } from '@/lib/set-theory/relations';
import {
  converse,
  elementNames,
  formatRoster,
  pairCount,
  PRODUCT_PRESETS,
  productPreset,
  productsEqual,
  relationCount,
  type NameStyle,
  type ProductPresetId,
} from '@/lib/set-theory/products';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { RelationGrid } from './RelationGrid';

/**
 * Demo 1, "A × B": the Cartesian product as a grid of ordered pairs, rows from A (sky) and columns
 * from B (amber), with |A × B| = |A|·|B| beside it. Tapping cells picks out a relation, a subset of
 * the product, written as a roster of pairs underneath; presets give familiar relations between
 * numbers. "Show B × A" draws the other product transposed beside it, with the pair under the
 * pointer and its reverse outlined in both, and the chosen pairs reversed (the converse relation).
 */

const PRESET_ORDER: ProductPresetId[] = ['less', 'divides', 'parity', 'square'];

/** First paint: A = {a, b, c}, B = {1, 2, 3, 4} and a small relation. */
const START = (() => {
  const r = emptyRelation(3, 4);
  r[0][0] = true;
  r[1][2] = true;
  r[2][1] = true;
  r[2][3] = true;
  return r;
})();

export function ProductGrid() {
  const [n, setN] = useState(3);
  const [m, setM] = useState(4);
  const [aStyle, setAStyle] = useState<NameStyle>('letters');
  const [rel, setRel] = useState<boolean[][]>(START);
  const [preset, setPreset] = useState<ProductPresetId | null>(null);
  const [showReverse, setShowReverse] = useState(false);
  const [hover, setHover] = useState<[number, number] | null>(null);

  const aNames = useMemo(() => elementNames(aStyle, n), [aStyle, n]);
  const bNames = useMemo(() => elementNames('numbers', m), [m]);

  const resize = (nn: number, mm: number) => {
    if (preset) setRel(productPreset(preset, nn, mm));
    else setRel((old) => Array.from({ length: nn }, (_, a) => Array.from({ length: mm }, (_, b) => !!old[a]?.[b])));
    setN(nn);
    setM(mm);
    setHover(null);
  };

  const choosePreset = (id: ProductPresetId) => {
    setAStyle('numbers');
    setPreset(id);
    setRel(productPreset(id, n, m));
  };

  const toggle = (a: number, b: number) => {
    setPreset(null);
    setRel((old) => old.map((row, i) => (i === a ? row.map((x, j) => (j === b ? !x : x)) : row)));
  };

  const k = pairCount(rel);
  const total = n * m;
  const roster = formatRoster(rel, aNames, bNames);
  const conv = useMemo(() => converse(rel, m), [rel, m]);
  const same = productsEqual(aNames, bNames);
  const hoverPair = hover && hover[0] < n && hover[1] < m ? hover : null;

  const setText = (names: readonly string[]) => (names.length ? `{${names.join(', ')}}` : '∅');

  return (
    <DemoFrame>
      <div className="grid gap-4 p-3 md:p-4">
        <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-sm">
          <span>
            <span style={{ color: INK.a }}>A</span> = {setText(aNames)}
          </span>
          <span>
            <span style={{ color: INK.b }}>B</span> = {setText(bNames)}
          </span>
        </div>
        <div className={showReverse ? 'grid gap-4 lg:grid-cols-2' : 'grid gap-4'}>
          <div className="min-w-0 space-y-1">
            <div className="text-xs text-muted-foreground">
              <span style={{ color: INK.a }}>A</span> × <span style={{ color: INK.b }}>B</span>: rows from A, columns from B. Tap pairs to put them in a relation R.
            </div>
            {total === 0 ? (
              <EmptyProduct n={n} m={m} first="A" second="B" />
            ) : (
              <RelationGrid
                value={rel}
                rowNames={aNames}
                colNames={bNames}
                rowSet="A"
                colSet="B"
                showPairs
                onToggle={toggle}
                onHover={setHover}
                hovered={hoverPair}
                ariaLabel="The product A × B as a grid of ordered pairs; tap a pair to put it in the relation or take it out"
              />
            )}
          </div>
          {showReverse && (
            <div className="min-w-0 space-y-1">
              <div className="text-xs text-muted-foreground">
                <span style={{ color: INK.b }}>B</span> × <span style={{ color: INK.a }}>A</span>: the same grid turned over. Filled: the reversed pairs, R⁻¹.
              </div>
              {total === 0 ? (
                <EmptyProduct n={m} m={n} first="B" second="A" />
              ) : (
                <RelationGrid
                  value={conv}
                  rowNames={bNames}
                  colNames={aNames}
                  rowSet="B"
                  colSet="A"
                  rowColour={INK.b}
                  colColour={INK.a}
                  showPairs
                  hovered={hoverPair ? [hoverPair[1], hoverPair[0]] : null}
                  ariaLabel="The product B × A, the first grid transposed, with the reversed pairs of R filled"
                />
              )}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${n} · ${m} = ${total}`} label="|A × B| = |A| · |B|" />
          <DemoStat value={`${k} of ${total}`} label="pairs in R" />
          <DemoStat value={formatBig(relationCount(n, m))} label={`relations from A to B: 2^${total}, one for each subset`} />
        </div>
        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
          <div className="mb-1 text-xs text-muted-foreground">
            R as a roster{preset ? ` (preset: ${PRODUCT_PRESETS[preset].rule})` : ''}
          </div>
          <div className="break-words font-mono">
            R = <span style={{ color: INK.result }}>{roster}</span>
          </div>
          {showReverse && (
            <div className="mt-1 break-words font-mono">
              R⁻¹ = <span style={{ color: INK.result }}>{formatRoster(conv, bNames, aNames)}</span>
            </div>
          )}
        </div>
        {showReverse && hoverPair && (
          <DemoCallout>
            {`(${aNames[hoverPair[0]]}, ${bNames[hoverPair[1]]}) is in A × B; its reverse (${bNames[hoverPair[1]]}, ${aNames[hoverPair[0]]}) is in B × A. ${
              aNames[hoverPair[0]] === bNames[hoverPair[1]] ? 'Here both entries are the same, so the pair is its own reverse.' : 'Order matters: they are different pairs.'
            }`}
          </DemoCallout>
        )}
        {showReverse && (
          <DemoCallout tone={same ? 'emerald' : 'amber'}>
            {total === 0
              ? 'Both products are empty, so here A × B = B × A = ∅.'
              : same
                ? 'A = B here, so A × B and B × A are the same set of pairs, even though the reverse of a pair is usually a different pair.'
                : notInReverse(aNames, bNames)}
          </DemoCallout>
        )}
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Size of A" value={n} min={0} max={6} onValueChange={(x) => resize(x, m)} tone="cyan" />
          <LabeledSlider label="Size of B" value={m} min={0} max={6} onValueChange={(x) => resize(n, x)} tone="amber" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Elements of A</div>
            <OptionGroup
              aria-label="Name the elements of A"
              value={aStyle}
              onValueChange={(s) => {
                setAStyle(s);
                if (s === 'letters') setPreset(null);
              }}
              options={[
                { value: 'letters', label: 'a, b, c, …' },
                { value: 'numbers', label: '1, 2, 3, …' },
              ]}
            />
          </div>
          <ToggleButton pressed={showReverse} onPressedChange={setShowReverse}>
            Show B × A
          </ToggleButton>
        </div>
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Relations between numbers (A becomes 1, 2, 3, …)</div>
          <div className="flex flex-wrap gap-2">
            {PRESET_ORDER.map((id) => (
              <ActionButton key={id} primary={preset === id} onClick={() => choosePreset(id)}>
                <MathText>{`${PRODUCT_PRESETS[id].label}: ${PRODUCT_PRESETS[id].rule}`}</MathText>
              </ActionButton>
            ))}
            <ActionButton
              onClick={() => {
                setPreset(null);
                setRel(emptyRelation(n, m));
              }}
              disabled={k === 0}
            >
              Empty relation
            </ActionButton>
            <ActionButton
              onClick={() => {
                setPreset(null);
                setRel(Array.from({ length: n }, () => new Array<boolean>(m).fill(true)));
              }}
              disabled={k === total}
            >
              All of A × B
            </ActionButton>
          </div>
        </div>
        <Legend>
          <Key colour={INK.a}>A (rows)</Key>
          <Key colour={INK.b}>B (columns)</Key>
          <Key colour={INK.result}>pair in R</Key>
        </Legend>
        <DemoNote>
          Each cell is one ordered pair (first entry from A, second from B), so the grid has |A| rows of |B| cells. A relation is any choice of cells, from none
          (the empty relation) to all of them. With Show B × A on, point at or focus a pair to see its reverse outlined in the other grid.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** A pair of A × B that is not in B × A, as a sentence (A ≠ B and neither is empty). */
function notInReverse(aNames: readonly string[], bNames: readonly string[]): string {
  const x = aNames.find((a) => !bNames.includes(a));
  if (x !== undefined) return `A × B ≠ B × A: for example (${x}, ${bNames[0]}) is in A × B but not in B × A, because ${x} ∉ B.`;
  const y = bNames.find((b) => !aNames.includes(b)) ?? bNames[0];
  return `A × B ≠ B × A: for example (${aNames[0]}, ${y}) is in A × B but not in B × A, because ${y} ∉ A.`;
}

/** A product with an empty factor: no rows or no columns, so no pairs at all. */
function EmptyProduct({ n, m, first, second }: { n: number; m: number; first: string; second: string }) {
  const which = n === 0 && m === 0 ? `${first} and ${second} are both empty` : n === 0 ? `${first} is empty, so there are no rows` : `${second} is empty, so there are no columns`;
  return (
    <div className="flex min-h-[7rem] items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
      <span>
        {which}: {first} × {second} = ∅, with 0 pairs. A pair needs one entry from each set, and one of them has nothing to offer. There is still exactly one
        relation, the empty one.
      </span>
    </div>
  );
}
