'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { braidClosure } from '@/lib/knots/braids';
import { type Diagram, componentCount, linkingNumber, mirror, writhe } from '@/lib/knots/diagram';
import { drawDiagram, normalise } from '@/lib/knots/layout';
import { signLabels } from './signLabels';
import { crossingDirections, mirrorDrawing, reverseComponent, reverseDrawnStrand, signCounts } from '@/lib/knots/orientation';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';
import { INK, STRAND } from '../shared/palette';
import { signed } from '../shared/format';

/**
 * Every crossing of an oriented diagram is right-handed (+1) or left-handed (−1). Reverse the knot and
 * nothing changes; mirror it and every sign flips; reverse one component of a link and only the
 * crossings between the components flip. Click a crossing for a close-up of the rule.
 */

const CHOICES = [
  { value: '3_1', label: <Knot name="3_1" />, make: () => diagramOf(findKnot('3_1')!) },
  { value: '4_1', label: <Knot name="4_1" />, make: () => diagramOf(findKnot('4_1')!) },
  { value: '5_2', label: <Knot name="5_2" />, make: () => diagramOf(findKnot('5_2')!) },
  { value: '8_17', label: <Knot name="8_17" />, make: () => diagramOf(findKnot('8_17')!) },
  { value: 'hopf', label: 'Hopf link', make: () => braidClosure([1, 1]) },
  { value: 'whitehead', label: 'Whitehead link', make: () => braidClosure([1, 1, -2, 1, -2]) },
] as const;
type Choice = (typeof CHOICES)[number]['value'];

function CloseUp({ over, under, sign }: { over: [number, number]; under: [number, number]; sign: 1 | -1 }) {
  const colour = sign === 1 ? INK.positive : INK.negative;
  const S = 120, c = S / 2, L = 44;
  // Screen coordinates: y down.
  const end = (v: [number, number], k: number): [number, number] => [c + k * L * v[0], c - k * L * v[1]];
  const [o0, o1] = [end(over, -1), end(over, 1)];
  const [u0, u1] = [end(under, -1), end(under, 1)];
  const gapA = end(under, -0.28), gapB = end(under, 0.28);
  const head = (from: [number, number], to: [number, number]) => {
    const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
    return `M ${to[0] - 10 * Math.cos(a - 0.45)} ${to[1] - 10 * Math.sin(a - 0.45)} L ${to[0]} ${to[1]} L ${to[0] - 10 * Math.cos(a + 0.45)} ${to[1] - 10 * Math.sin(a + 0.45)}`;
  };
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="h-32 w-32 shrink-0 rounded-lg" style={{ background: INK.background }} role="img" aria-label={`Close-up of a ${sign === 1 ? 'right' : 'left'}-handed crossing`}>
      <path d={`M ${u0[0]} ${u0[1]} L ${gapA[0]} ${gapA[1]} M ${gapB[0]} ${gapB[1]} L ${u1[0]} ${u1[1]}`} stroke={colour} strokeWidth={5} strokeLinecap="round" opacity={0.75} />
      <path d={head(u0, u1)} stroke={colour} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.75} />
      <path d={`M ${o0[0]} ${o0[1]} L ${o1[0]} ${o1[1]}`} stroke={colour} strokeWidth={5} strokeLinecap="round" />
      <path d={head(o0, o1)} stroke={colour} strokeWidth={4} fill="none" strokeLinecap="round" />
      <text x={c} y={S - 6} textAnchor="middle" fontSize={14} fontWeight={700} fill={colour}>
        {sign === 1 ? '+1' : '−1'}
      </text>
    </svg>
  );
}

export function CrossingSigns() {
  const [choice, setChoice] = useState<Choice>('3_1');
  const [reversed, setReversed] = useState(false);
  const [mirrored, setMirrored] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const base = useMemo(() => CHOICES.find((c) => c.value === choice)!.make(), [choice]);
  const baseDrawing = useMemo(() => drawDiagram(base), [base]);
  const isLink = componentCount(base) > 1;
  // The second component of a link is the one reversed, so the cyan strand keeps its direction.
  const flipComp = isLink ? 1 : 0;
  const d: Diagram = useMemo(() => {
    let cur = base;
    if (reversed) cur = reverseComponent(cur, flipComp);
    if (mirrored) cur = mirror(cur);
    return cur;
  }, [base, reversed, mirrored, flipComp]);
  const drawing = useMemo(() => {
    let dr = baseDrawing;
    if (reversed) dr = reverseDrawnStrand(dr, flipComp);
    if (mirrored) dr = mirrorDrawing(dr);
    return dr;
  }, [baseDrawing, reversed, mirrored, flipComp]);
  const counts = signCounts(d);
  const w = writhe(d);
  const lk = isLink ? linkingNumber(d, 0, 1) : null;
  const baseW = writhe(base);
  const pick = picked !== null && picked < d.x.length ? picked : null;
  const dirs = pick !== null ? crossingDirections(drawing, pick) : null;
  const shown = useMemo(() => normalise(drawing), [drawing]);

  const choose = (c: Choice) => {
    setChoice(c);
    setReversed(false);
    setMirrored(false);
    setPicked(null);
  };

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_17rem]">
        <div className="p-2">
          <DiagramView
            drawing={shown}
            raw
            height={340}
            arrows
            overlay={signLabels(shown, d.sign, pick)}
            onCrossingClick={setPicked}
            pieceColour={(p) => STRAND[p.comp % STRAND.length]}
            ariaLabel={`An oriented diagram with ${counts.positive} right-handed and ${counts.negative} left-handed crossings. Click a crossing for a close-up.`}
          />
        </div>
        <div className="space-y-3 p-4">
          {dirs && pick !== null ? (
            <div className="flex items-start gap-3">
              <CloseUp over={dirs.over} under={dirs.under} sign={d.sign[pick]} />
              <p className="text-xs text-muted-foreground">
                The unbroken arrow is the strand on top. Turn it a quarter-turn anticlockwise:{' '}
                {d.sign[pick] === 1 ? 'it now points roughly along the strand underneath, so the crossing is right-handed, +1.' : 'it now points roughly against the strand underneath, so the crossing is left-handed, −1.'}
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Click a crossing in the diagram for a close-up of its two strands and the rule that gives its sign.</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={counts.positive} label="Right-handed (+1)" tone="emerald" />
            <DemoStat value={counts.negative} label="Left-handed (−1)" tone="rose" />
            <DemoStat value={signed(w)} label="Writhe" />
            {lk !== null && <DemoStat value={signed(lk)} label="Linking number" tone="amber" />}
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Diagram" options={CHOICES.map((c) => ({ value: c.value, label: c.label }))} value={choice} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={reversed} onPressedChange={setReversed}>
            {isLink ? 'Reverse the amber loop' : 'Reverse the direction'}
          </ToggleButton>
          <ToggleButton pressed={mirrored} onPressedChange={setMirrored}>
            Mirror image
          </ToggleButton>
        </div>
        <DemoCallout>
          {!reversed && !mirrored ? (
            <>
              Each crossing gets a sign from the directions of its two strands: emerald plus for right-handed, rose minus for left-handed. Adding them gives
              the writhe, {signed(w)} here. Try reversing the direction, or taking the mirror image.
            </>
          ) : reversed && !mirrored && !isLink ? (
            <>
              Every arrow turned round, and not one sign changed: at each crossing both strands reversed, which turns the picture of the crossing through a
              half-turn. So the writhe of a knot diagram does not depend on the direction you choose.
            </>
          ) : reversed && !mirrored && isLink ? (
            <>
              Only the crossings where the cyan and amber loops meet changed sign. Crossings of a loop with itself have both strands reversed and keep their sign.
              The linking number, half the signed count of cyan–amber crossings, is now {signed(lk!)}
              {lk === 0 ? ', and stays 0 however the loops are oriented.' : '.'}
            </>
          ) : mirrored && !reversed ? (
            <>
              The mirror image swaps over and under at every crossing, so every sign flips and the writhe goes from {signed(baseW)} to {signed(w)}.{' '}
              {choice === '4_1' || choice === '8_17'
                ? 'This knot happens to be the same as its mirror image (it is amphicheiral), though getting from one to the other takes a deformation, not this flip.'
                : 'Whether a knot can be deformed into its mirror image is a real question, answered in The Knot Table.'}
            </>
          ) : (
            <>
              Mirrored and reversed: the signs are those of the mirror image{isLink ? ', with the cyan–amber crossings flipped back again' : ''}. Writhe{' '}
              {signed(w)}
              {lk !== null ? `, linking number ${signed(lk)}` : ''}.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
