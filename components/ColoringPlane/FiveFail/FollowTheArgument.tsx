'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { Board } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

interface Stage { title: string; says: string; plain: string; kind: string; see: string }
const STAGES: readonly Stage[] = [
  { title: 'Suppose five colors work', says: 'Someone hands you a coloring. Each color may be any set of points at all, with no area and no edges.', plain: 'This is the hard case. A set like that gives you nothing to measure.', kind: 'assumption', see: 'Nothing to draw: such a coloring need not have a picture.' },
  { title: 'Smear it into a tame one', says: 'Move the coloring about in every way that keeps distances, and average the results. Out of the average comes a coloring by measurable sets that still never matches one unit apart, except on a set too small to count.', plain: 'It works for any number of colors. So wild colorings gain nothing over tame ones, as long as the tame ones are forgiven that small set. Other authors have since built on this part.', kind: 'transfer', see: 'Rules of the Game has a circle where wild and tame differ.' },
  { title: 'Look closely at one point', says: 'Zoom in on the circle of radius one around a point. In each direction at most two of the five colors can be seen.', plain: 'If three were visible, the unit circle around the point you see would have only the two other colors, changing at every sixty degrees. That can happen only around scattered points that keep a distance from each other, too few to matter.', kind: 'geometry', see: 'The palettes in the puzzle below are these pairs.' },
  { title: 'Find a ring of borders', says: 'Follow the borders between colors. Somewhere there is a point where borders for a cycle of colors come together: three, four or five colors in a ring.', plain: 'If there were no such point, the colors could be shrunk onto a simple tree, and a theorem of topology says the plane cannot be covered that way.', kind: 'topology', see: 'On a map, such a point is a corner where tiles meet.' },
  { title: 'Rule out each ring', says: 'A ring of five fails by a word puzzle, a ring of four by a parity count, and a ring of three because it would leave room for a whole Moser spindle in only three colors.', plain: 'All three cases end in a contradiction, so the coloring never existed.', kind: 'contradiction', see: 'The two demos below are the rings of five and of three.' },
];

/** The shape of the 2026 argument, one stage at a time. */
export function FollowTheArgument() {
  const [at, setAt] = useState(1);
  const now = STAGES[at];
  return (
    <DemoFrame>
      <Board>
        <ol className="space-y-2">
          {STAGES.map((s, i) => (
            <li key={s.title}>
              <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="flex w-full items-center gap-3 rounded-md p-2.5 text-left focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: i === at ? 'rgba(52,211,153,0.16)' : INK.panel, borderLeft: `4px solid ${i === at ? INK.good : 'transparent'}` }}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold" style={{ background: PAINTS[i], color: INK.background }}>{i + 1}</span>
                <span className="grow font-semibold">{s.title}</span>
                <span className="hidden text-xs sm:block" style={{ color: INK.dim }}>{s.kind}</span>
              </button>
            </li>
          ))}
        </ol>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={at === 0} onClick={() => setAt(at - 1)}>Back</ActionButton>
          <ActionButton primary disabled={at === STAGES.length - 1} onClick={() => setAt(at + 1)}>Next stage</ActionButton>
        </div>
        <DemoCallout><strong>{now.title}.</strong> {now.says}</DemoCallout>
        <p className="text-sm text-muted-foreground">{now.plain} {now.see}</p>
        <DemoNote>Our summary of OpenAI’s manuscript “The Euclidean plane is not five-colorable” (23 September 2026). It leaves out the estimates that make each stage work.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
