'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { bell, formatBig } from '@/lib/set-theory/counting';
import { allPartitions, blocksOf, reflexive, relationFromPartition, symmetric, transitive } from '@/lib/set-theory/relations';
import { closureStages, labelsOfRelation, moveToBlock, normaliseLabels } from '@/lib/set-theory/quotients';
import { ArrowDiagram } from '../shared/ArrowDiagram';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { BlockBins } from './BlockBins';
import { classColour, ELEMENT_NAMES } from './classColour';
import { RelationGrid, pairCount, type GridMark } from './RelationGrid';

/**
 * Demo 1, "Partitions are equivalence relations": the same thing seen twice. The bins show a
 * partition of a small set; the grid shows the relation "is in the same block as". Moving an element
 * between bins redraws the grid; toggling grid cells changes the relation, and while it is still an
 * equivalence relation the bins follow. When a toggle breaks reflexivity, symmetry or transitivity,
 * the failed property and its witness are ringed, and the closure button adds what is missing in three
 * visible stages (loops, mirror pairs, pairs transitivity forces), merging blocks. "Next partition"
 * walks through all Bell(n) partitions in restricted-growth order.
 */

const START = [0, 0, 1, 0, 2, 1];
const STAGE_SECONDS = 0.8;
const STAGE_NAMES = ['', 'add the loops (reflexive)', 'add the mirror pairs (symmetric)', 'add the pairs transitivity forces'];

type Grid = boolean[][];

const fromLabels = (labels: readonly number[]): Grid => relationFromPartition(labels.length, blocksOf(labels));
const name = (i: number) => ELEMENT_NAMES[i];

export function PartitionsAndRelations() {
  const [r, setR] = useState<Grid>(() => fromLabels(START));
  const [picked, setPicked] = useState<number | null>(null);
  const [sorted, setSorted] = useState(true);
  const [showMap, setShowMap] = useState(false);
  const [anim, setAnim] = useState<{ stages: Grid[]; t: number } | null>(null);
  const [flash, setFlash] = useState(false);
  const n = r.length;
  // Forget a pick made before the set changed size, so it cannot point past the end.
  const [pickKey, setPickKey] = useState(n);
  if (pickKey !== n) {
    setPickKey(n);
    setPicked(null);
  }

  // The relation on screen: the real one, or the current stage of the closure animation.
  const stageIndex = anim ? Math.min(anim.stages.length - 1, 1 + Math.floor(anim.t / STAGE_SECONDS)) : 0;
  const shown = anim ? anim.stages[stageIndex] : r;
  const added = useMemo(() => {
    if (!anim || stageIndex === 0) return null;
    const before = anim.stages[stageIndex - 1];
    return shown.map((row, a) => row.map((x, b) => x && !before[a][b]));
  }, [anim, stageIndex, shown]);

  useAnimationLoop((dt) => {
    if (!anim) return;
    const t = anim.t + dt;
    if (t >= (anim.stages.length - 1) * STAGE_SECONDS) {
      setR(anim.stages[anim.stages.length - 1]);
      setAnim(null);
      setFlash(true);
    } else setAnim({ ...anim, t });
  }, anim !== null);

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(false), 1200);
    return () => window.clearTimeout(id);
  }, [flash]);

  const labels = useMemo(() => labelsOfRelation(shown), [shown]);
  const checks = useMemo(() => ({ refl: reflexive(shown), sym: symmetric(shown), trans: transitive(shown) }), [shown]);
  // Sort rows by the blocks of the smallest equivalence containing the relation, so the order is stable while editing.
  const closureLabels = useMemo(() => labelsOfRelation(closureStages(r).transitive)!, [r]);
  const order = useMemo(() => {
    const idx = Array.from({ length: n }, (_, i) => i);
    return sorted ? idx.sort((a, b) => closureLabels[a] - closureLabels[b] || a - b) : idx;
  }, [n, sorted, closureLabels]);

  const partitions = useMemo(() => allPartitions(n), [n]);
  const bellN = useMemo(() => bell(n), [n]);
  const rank = useMemo(() => {
    if (!labels) return -1;
    const key = labels.join();
    return partitions.findIndex((p) => p.join() === key);
  }, [labels, partitions]);

  const marks: GridMark[] = [];
  if (!anim) {
    if (!checks.refl.holds && checks.refl.witness) {
      const [a] = checks.refl.witness;
      marks.push({ cell: [a, a], kind: 'missing' });
    } else if (!checks.sym.holds && checks.sym.witness) {
      const [a, b] = checks.sym.witness;
      marks.push({ cell: [a, b], kind: 'present' }, { cell: [b, a], kind: 'missing' });
    } else if (!checks.trans.holds && checks.trans.witness) {
      const [a, b, c] = checks.trans.witness;
      marks.push({ cell: [a, b], kind: 'present' }, { cell: [b, c], kind: 'present' }, { cell: [a, c], kind: 'missing' });
    }
  }

  const setLabels = (next: readonly number[]) => {
    setAnim(null);
    setPicked(null);
    setR(fromLabels(normaliseLabels(next)));
  };

  const resize = (m: number) => {
    const base = labels ?? closureLabels;
    const next = Array.from({ length: m }, (_, i) => (i < base.length ? base[i] : 100 + i));
    setLabels(next);
  };

  const toggle = (a: number, b: number) => {
    setPicked(null);
    setR((cur) => cur.map((row, i) => row.map((x, j) => (i === a && j === b ? !x : x))));
  };

  const close = () => {
    const s = closureStages(r);
    setPicked(null);
    setAnim({ stages: [r, s.reflexive, s.symmetric, s.transitive], t: 0 });
  };

  const blockCount = labels ? Math.max(...labels, -1) + 1 : 0;
  const blocks = labels ? blocksOf(labels) : [];
  const isEq = !!labels;

  return (
    <DemoFrame>
      <div className="grid gap-5 p-3 md:grid-cols-2 md:p-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">The partition</div>
          {labels && !anim ? (
            <BlockBins
              labels={labels}
              picked={picked}
              onPick={setPicked}
              onMove={(i, k) => setLabels(moveToBlock(labels, i, k === blockCount ? 1000 : k))}
              flash={flash}
            />
          ) : (
            <div className="flex min-h-[12rem] flex-col justify-center gap-3 rounded-2xl border-2 border-dashed p-4 text-sm" style={{ borderColor: anim ? INK.good : INK.bad }} aria-live="polite">
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: n }, (_, i) => (
                  <span key={i} className="grid h-9 w-9 place-items-center rounded-full font-mono text-sm font-bold text-slate-950" style={{ background: INK.muted }}>
                    {name(i)}
                  </span>
                ))}
              </div>
              {anim ? (
                <p>
                  Closing up, step {stageIndex} of 3: <span style={{ color: INK.good }}>{STAGE_NAMES[stageIndex]}</span>
                  {added && !added.some((row) => row.some(Boolean)) ? ' (nothing new needed)' : ''}.
                </p>
              ) : (
                <p>
                  Not a partition: this relation is not an equivalence relation, so “same block as” cannot describe it. Press{' '}
                  <strong>Smallest equivalence containing this</strong> to add exactly what is missing.
                </p>
              )}
            </div>
          )}
        </div>
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">The relation “in the same block as”</div>
          <RelationGrid r={shown} order={order} labels={labels} blockCount={blockCount} added={added} marks={marks} onToggle={toggle} disabled={!!anim} />
          <div className="grid gap-1.5 text-sm" aria-live="polite">
            <Property name="Reflexive" holds={checks.refl.holds} reason={reflReason(checks.refl.witness)} />
            <Property name="Symmetric" holds={checks.sym.holds} reason={symReason(checks.sym.witness)} />
            <Property name="Transitive" holds={checks.trans.holds} reason={transReason(checks.trans.witness)} />
          </div>
        </div>
      </div>

      <div className="space-y-2 border-t px-3 py-3 md:px-4">
        <div className="font-mono text-sm leading-relaxed">
          {isEq ? (
            <>
              <span className="text-muted-foreground">A/~ = </span>
              {'{'}
              {blocks.map((blk, k) => (
                <React.Fragment key={k}>
                  {k > 0 && ', '}
                  <span style={{ color: classColour(k, blockCount) }}>{`{${blk.map(name).join(', ')}}`}</span>
                </React.Fragment>
              ))}
              {'}'}
            </>
          ) : (
            <span className="text-muted-foreground">A/~ is not defined until the relation is an equivalence relation.</span>
          )}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-2 font-mono text-sm">
          <span className="text-muted-foreground">restricted growth string:</span>
          {isEq ? (
            labels.map((l, i) => (
              <span key={i} style={{ color: classColour(l, blockCount) }} title={`${name(i)} is in block ${l}`}>
                {l}
              </span>
            ))
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
          <span className="text-xs text-muted-foreground">(digit i is the block of the i-th element, blocks numbered as they first appear)</span>
        </div>
      </div>

      {showMap && isEq && (
        <div className="border-t p-3 md:p-4">
          <ArrowDiagram
            n={n}
            m={blockCount}
            value={labels}
            readOnly
            domainLabel="A"
            codomainLabel="A/~"
            functionLabel="q"
            domainNames={ELEMENT_NAMES.slice(0, n)}
            codomainNames={blocks.map((blk) => `[${name(blk[0])}]`)}
            arrowColours={labels.map((l) => classColour(l, blockCount))}
            highlight={{ image: true }}
            ariaLabel="The quotient map q from A onto A/~, sending each element to its class"
          />
          <p className="mt-2 text-center text-xs text-muted-foreground">
            The quotient map q(x) = [x] is onto: every class contains something. Its fibres are exactly the blocks.
          </p>
        </div>
      )}

      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          <DemoStat value={`Bell(${n}) = ${formatBig(bellN)}`} label={`ways to partition ${n} things, the same as the equivalence relations on them`} />
          <DemoStat value={rank >= 0 ? `${formatBig(rank + 1)} of ${formatBig(bellN)}` : '—'} label={rank >= 0 ? 'this partition’s place in restricted-growth order' : 'not a partition, so no place in the list'} />
          <DemoStat value={isEq ? `${blockCount} · ${pairCount(shown)}` : `— · ${pairCount(shown)}`} label="classes · pairs in the relation" />
        </div>
        <LabeledSlider label="Elements in A" value={n} min={4} max={8} onValueChange={resize} disabled={!!anim} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={isEq} disabled={!isEq || !!anim} onClick={() => setLabels(partitions[(rank + 1) % partitions.length])}>
            Next partition
          </ActionButton>
          <ActionButton primary={!isEq} disabled={isEq || !!anim} onClick={close}>
            Smallest equivalence containing this
          </ActionButton>
          <ActionButton disabled={!!anim} onClick={() => setLabels(new Array(n).fill(0))}>
            One block
          </ActionButton>
          <ActionButton disabled={!!anim} onClick={() => setLabels(Array.from({ length: n }, (_, i) => i))}>
            All separate
          </ActionButton>
          <ToggleButton pressed={sorted} onPressedChange={setSorted}>
            Sort the grid by block
          </ToggleButton>
          <ToggleButton pressed={showMap} onPressedChange={setShowMap} disabled={!isEq}>
            Show the quotient map
          </ToggleButton>
        </div>
        <DemoCallout tone={isEq ? undefined : 'rose'}>{explain(isEq, anim !== null, blockCount, n, checks)}</DemoCallout>
        <Legend>
          <Key colour={classColour(0, 3)}>one colour per block</Key>
          <Key colour={INK.bad}>witness of a failed property</Key>
          <Key colour={INK.good}>just added by the closure</Key>
          <Key colour={INK.handle}>picked element</Key>
        </Legend>
        <DemoNote>
          Tap an element, then a bin (or an element in it), to move it; the dashed bin starts a new block. Tapping a grid cell switches that single pair on or off, so
          you can break the relation on purpose. A ringed “?” marks the pair a failed property needs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Property({ name: label, holds, reason }: { name: string; holds: boolean; reason: string }) {
  const colour = holds ? INK.good : INK.bad;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 rounded-md border px-2 py-1" style={{ borderColor: colour, background: `${colour}14` }}>
      <span className="font-semibold">{label}</span>
      <span className="font-mono text-xs font-bold" style={{ color: colour }}>
        {holds ? 'yes' : 'no'}
      </span>
      <span className="text-xs text-muted-foreground">{reason}</span>
    </div>
  );
}

function reflReason(w: number[] | null): string {
  if (!w) return 'every element is related to itself';
  return `${name(w[0])} is not related to itself`;
}

function symReason(w: number[] | null): string {
  if (!w) return 'every pair comes with its mirror image';
  return `${name(w[0])} R ${name(w[1])} but not ${name(w[1])} R ${name(w[0])}`;
}

function transReason(w: number[] | null): string {
  if (!w) return 'two steps can always be made in one';
  return `${name(w[0])} R ${name(w[1])} and ${name(w[1])} R ${name(w[2])}, but not ${name(w[0])} R ${name(w[2])}`;
}

function explain(isEq: boolean, animating: boolean, blocks: number, n: number, checks: { refl: { holds: boolean }; sym: { holds: boolean }; trans: { holds: boolean } }): string {
  if (animating) return 'Each stage adds only pairs that are forced: loops for reflexivity, mirror images for symmetry, then shortcuts for transitivity until nothing new appears.';
  if (isEq) {
    if (blocks === 1) return `One block: everything is related to everything, all ${n * n} cells are filled. This is the coarsest partition, and A/~ has a single element.`;
    if (blocks === n) return `Every element alone: only the ${n} loops on the diagonal are filled, so the relation is equality. This is the finest partition, and A/~ looks just like A.`;
    return `An equivalence relation with ${blocks} classes. Sorted by block, the grid is a row of filled squares down the diagonal, one square per bin: the same information drawn twice.`;
  }
  const failed = [!checks.refl.holds && 'reflexive', !checks.sym.holds && 'symmetric', !checks.trans.holds && 'transitive'].filter(Boolean);
  return `Not an equivalence relation: it fails to be ${failed.join(' and ')}. The ringed cells show why.`;
}
