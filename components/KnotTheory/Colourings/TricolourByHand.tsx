'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { arcsOf } from '@/lib/knots/arcs';
import { badCrossings, countColourings, listColourings } from '@/lib/knots/colourings';
import { type Diagram } from '@/lib/knots/diagram';
import { scramble } from '@/lib/knots/examples';
import { type Vec2, drawDiagram, normalise, pathData, strandPieces } from '@/lib/knots/layout';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';
import { INK, foxColour } from '../shared/palette';

/**
 * Tricolouring by hand. Click an arc to give it the next colour. At every crossing the three arcs
 * must be all the same colour or all different; crossings that break the rule are ringed in rose
 * as soon as their three arcs are coloured.
 */

const CHOICES = [
  { value: '3_1', label: <Knot name="3_1" />, make: () => diagramOf(findKnot('3_1')!) },
  { value: '4_1', label: <Knot name="4_1" />, make: () => diagramOf(findKnot('4_1')!) },
  { value: '6_1', label: <Knot name="6_1" />, make: () => diagramOf(findKnot('6_1')!) },
  { value: '7_4', label: <Knot name="7_4" />, make: () => diagramOf(findKnot('7_4')!) },
  { value: 'unknot', label: 'Tangled unknot', make: () => scramble({ x: [], sign: [], loops: 1 }, 3, 5) },
  { value: 'trefoil-tangled', label: 'Tangled trefoil', make: () => scramble(diagramOf(findKnot('3_1')!), 2, 8) },
] as const;
type Choice = (typeof CHOICES)[number]['value'];

const NAMES = ['red', 'blue', 'yellow'];

export function TricolourByHand() {
  const [choice, setChoice] = useState<Choice>('3_1');
  const d: Diagram = useMemo(() => CHOICES.find((c) => c.value === choice)!.make(), [choice]);
  const arcs = useMemo(() => arcsOf(d), [d]);
  const [colours, setColours] = useState<(number | null)[]>(() => new Array(arcs.count).fill(null));
  const col = colours.length === arcs.count ? colours : new Array<number | null>(arcs.count).fill(null);
  const drawing = useMemo(() => normalise(drawDiagram(d)), [d]);
  const pieces = useMemo(() => strandPieces(drawing, 0.075), [drawing]);
  const pieceArc = (after: number) => (after >= 0 && d.x[after] ? arcs.arcOf.get(d.x[after][2])! : 0);
  const bad = badCrossings(d, col, 3);
  const done = col.every((c) => c !== null);
  const used = new Set(col.filter((c): c is number => c !== null));
  const total = useMemo(() => countColourings(d, 3), [d]);
  const tricolourable = total > 3;
  const success = done && bad.length === 0 && used.size > 1;

  const choose = (c: Choice) => {
    setChoice(c);
    setColours([]);
  };
  const click = (arc: number) =>
    setColours(() => {
      const next = col.slice();
      next[arc] = next[arc] === null ? 0 : next[arc] === 2 ? null : (next[arc] as number) + 1;
      return next;
    });
  const showOne = () => {
    const all = listColourings(d, 3, 64).filter((c) => new Set(c).size > 1);
    if (all.length) setColours(all[Math.floor(Math.random() * all.length)]);
  };

  const okCrossings = done ? d.x.map((_, i) => i).filter((i) => !bad.includes(i)) : [];
  const marks = [
    ...bad.map((i) => ({ index: i, colour: INK.negative })),
    ...(success ? okCrossings.map((i) => ({ index: i, colour: INK.positive })) : []),
  ];

  const overlay = (toScreen: (p: Vec2) => Vec2) => (
    <g>
      {pieces.map((p, k) => (
        <path
          key={k}
          d={pathData(p.points.map(toScreen))}
          fill="none"
          stroke="transparent"
          strokeWidth={16}
          strokeLinecap="round"
          className="cursor-pointer"
          role="button"
          aria-label={`Arc ${pieceArc(p.after) + 1}`}
          onClick={() => click(pieceArc(p.after))}
        />
      ))}
    </g>
  );

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_15rem]">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            raw
            height={360}
            strokeWidth={5}
            pieceColour={(p) => {
              const c = col[pieceArc(p.after)];
              return c === null || c === undefined ? 'rgba(148, 163, 184, 0.6)' : foxColour(c);
            }}
            marks={marks}
            overlay={overlay}
            ariaLabel={`A diagram with ${arcs.count} arcs to colour. Click an arc to change its colour.`}
          />
        </div>
        <div className="grid grid-cols-2 content-start gap-3 p-4 md:grid-cols-1">
          <DemoStat value={`${col.filter((c) => c !== null).length} / ${arcs.count}`} label="Arcs coloured" />
          <DemoStat value={bad.length} label="Crossings breaking the rule" alarming={bad.length > 0} />
          <DemoStat value={used.size} label="Colours used" tone={used.size > 1 ? 'emerald' : undefined} />
          <DemoStat value={total} label="Valid 3-colourings in all (3 are one colour)" tone="cyan" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Diagram" options={CHOICES.map((c) => ({ value: c.value, label: c.label }))} value={choice} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setColours([])}>Clear</ActionButton>
          <ActionButton onClick={showOne} disabled={!tricolourable}>
            Show me one
          </ActionButton>
        </div>
        <DemoCallout>
          {success ? (
            <>
              A tricolouring: every crossing has its three arcs all one colour or all different, and {used.size === 3 ? 'all three' : 'more than one'} colours appear.
              Since no Reidemeister move can destroy a tricolouring, any diagram of this knot has one, and the unknot, which only has one-colour versions, is a
              different knot.
            </>
          ) : bad.length > 0 ? (
            <>
              {bad.length === 1 ? 'One crossing breaks' : `${bad.length} crossings break`} the rule (ringed in rose): two arcs share a colour and the third differs.
              Click an arc to change its colour.
            </>
          ) : done && used.size === 1 ? (
            <>
              Every arc is {NAMES[[...used][0]]}. That always works, for any diagram, so it says nothing. The test is whether at least two colours can be used.
              {tricolourable ? ' This one can be done; try again.' : ' Here it cannot: the count on the right says the only valid colourings are the three one-colour ones.'}
            </>
          ) : (
            <>
              Click an arc to colour it red, click again for blue, then yellow, then blank. At each crossing the over-arc and the two under-arcs must be all the
              same or all different. See whether more than one colour fits.{' '}
              {choice === '4_1' || choice === 'unknot' ? 'On this diagram it never does, however long you try.' : ''}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
