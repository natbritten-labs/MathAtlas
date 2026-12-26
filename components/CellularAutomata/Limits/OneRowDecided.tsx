'use client';

import React, { useMemo, useState } from 'react';
import { answer, parentsOf, reversibility } from '@/lib/cellular-automata/elementary';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, GROUND, INK, LabeledSlider, OptionGroup, Stats, count, rgb, several } from '../shared/Kit';

const COLOURS = [GROUND, rgb(INK.live)];
const OLD = [GROUND, rgb(INK.other)];
const N = 12;
const PICKS = [110, 90, 30, 170, 15, 184];

export function OneRowDecided() {
  const [rule, setRule] = useState(110);
  const [row, setRow] = useState<readonly number[]>([0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0]);
  const [which, setWhich] = useState(0);
  const facts = useMemo(() => reversibility(rule), [rule]);
  const tally = useMemo(() => {
    let [all, back] = [0, 0];
    for (let r = 0; r < 256; r++) {
      const f = reversibility(r);
      if (f.everyRowHasParent) all++;
      if (f.reversible) back++;
    }
    return { all, back };
  }, []);
  const parents = useMemo(() => parentsOf(rule, row), [rule, row]);
  const parent = parents[which % Math.max(1, parents.length)];
  const orphanAt = facts.orphan ? row.join('').indexOf(facts.orphan) : -1;
  return (
    <DemoFrame>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">{parents.length ? `A row that turns into yours: number ${count((which % parents.length) + 1)} of ${count(parents.length)}` : 'No row turns into yours'}</p>
          {parent ? (
            <CellBoard width={N + 2} height={1} read={() => parent} colours={OLD} redraw={parent} label="A parent of your row" />
          ) : (
            <div className="rounded border border-dashed border-rose-400/70 p-2 text-center text-sm text-rose-300">all {count(2 ** (N + 2))} rows ruled out</div>
          )}
        </div>
        <div style={{ paddingInline: `${100 / (N + 2)}%` }}>
          <CellBoard width={N} height={1} read={() => row} colours={COLOURS} redraw={[row, rule].join()} label="Your row of twelve cells" onPaint={(x, _, start) => { if (start) { setRow(row.map((v, i) => (i === x ? 1 - v : v))); setWhich(0); } }} overlay={(ctx, cell) => {
            if (orphanAt < 0 || !facts.orphan) return;
            ctx.strokeStyle = INK.warn;
            ctx.lineWidth = 3;
            ctx.strokeRect(orphanAt * cell + 1.5, 1.5, facts.orphan.length * cell - 3, cell - 3);
          }} />
          <p className="mt-1 text-xs text-muted-foreground">Your row. Tap to change it.</p>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Rule" min={0} max={255} value={rule} onValueChange={(v) => { setRule(v); setWhich(0); }} />
        <OptionGroup aria-label="Rules worth a look" value={rule} onValueChange={(v) => { setRule(v); setWhich(0); }} options={PICKS.map((v) => ({ value: v, label: `Rule ${v}` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setWhich(which + 1)} disabled={parents.length < 2}>Another parent</ActionButton>
          <ActionButton onClick={() => {
            // Put the shortest impossible row in the middle, or run the rule on the present row.
            if (facts.orphan && facts.orphan.length <= N) {
              const from = Math.floor((N - facts.orphan.length) / 2);
              setRow(row.map((v, i) => (i >= from && i < from + facts.orphan!.length ? Number(facts.orphan![i - from]) : v)));
            } else setRow(row.map((_, i) => answer(rule, row[(i + N - 1) % N], row[i], row[(i + 1) % N])));
            setWhich(0);
          }}>{facts.orphan && facts.orphan.length <= N ? 'Write in an impossible piece' : 'Run the rule on your row'}</ActionButton>
        </div>
        <Stats>
          <DemoStat value={facts.everyRowHasParent ? 'yes' : 'no'} label="every row has a parent" />
          <DemoStat value={facts.reversible ? 'yes' : 'no'} label="can be run backwards" />
          <DemoStat value={count(tally.all)} label="of the 256 rules give every row a parent" />
          <DemoStat value={count(tally.back)} label="of the 256 can be run backwards" />
        </Stats>
        <DemoCallout>
          {facts.reversible
            ? `Rule ${rule} never loses anything, so it can be run backwards. The rules of this kind here only shift the row, exchange the colours, or do both.`
            : facts.everyRowHasParent
              ? `Every row has a parent under rule ${rule}, but not just one, so the past cannot be told from the present.`
              : `Under rule ${rule} the row ${facts.orphan} has no parent. No longer row that contains it can ever appear. The ${facts.orphan!.length <= N ? 'computer finished its search and found it' : `piece has ${several(facts.orphan!.length, 'cell')}, too long for this board`}.`}
        </DemoCallout>
        <DemoNote>For every rule on a single row, with any reach and any number of colours, this test finishes with a yes or a no. Serafino Amoroso and Yale Patt described such a method in 1972. The parent has one more cell at each end.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
