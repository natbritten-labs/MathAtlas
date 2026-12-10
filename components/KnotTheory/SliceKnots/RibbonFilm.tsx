'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { type Diagram, componentCount, connectedSum, mirror } from '@/lib/knots/diagram';
import { drawDiagram, normalise, pathData } from '@/lib/knots/layout';
import { type Frame, searchRibbonMovie } from '@/lib/knots/ribbon';
import { signature } from '@/lib/knots/signature';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { STRAND } from '../shared/palette';
import { Knot } from '../shared/Knot';
import { minus } from '../shared/format';

/**
 * A ribbon disc as a film. Each frame is a slice of four-dimensional space at one time: a link in
 * ordinary space. Reading from the knot inwards, one saddle splits it into two loops, Reidemeister
 * moves show they are unlinked circles, and each circle is capped off by a disc. The film is found
 * live by searching for the band.
 */

type Choice = 'square' | '6_1' | '8_20' | '9_46' | 'granny';

const trefoil = () => diagramOf(findKnot('3_1')!);
const DIAGRAMS: Record<Choice, () => Diagram> = {
  square: () => connectedSum(trefoil(), mirror(trefoil())),
  '6_1': () => diagramOf(findKnot('6_1')!),
  '8_20': () => diagramOf(findKnot('8_20')!),
  '9_46': () => diagramOf(findKnot('9_46')!),
  granny: () => connectedSum(trefoil(), trefoil()),
};

const LABELS: { value: Choice; label: React.ReactNode }[] = [
  { value: 'square', label: 'Square knot' },
  { value: '6_1', label: <Knot name="6_1" /> },
  { value: '8_20', label: <Knot name="8_20" /> },
  { value: '9_46', label: <Knot name="9_46" /> },
  { value: 'granny', label: 'Granny knot' },
];

const EVENT_TEXT: Record<Frame['event'], string> = {
  start: 'The knot itself, on the boundary of the four-ball.',
  saddle: 'A saddle: a band joins two strands across one region, and the knot splits into two loops.',
  R1: 'A kink untwists (Reidemeister I): the loops just move in their slice.',
  R2: 'Two crossings slide apart (Reidemeister II): the loops just move in their slice.',
  R3: 'A strand slides past a crossing (Reidemeister III): the loops just move in their slice.',
};

export function RibbonFilm() {
  const [choice, setChoice] = useState<Choice>('square');
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const base = useMemo(() => DIAGRAMS[choice](), [choice]);
  const sigma = useMemo(() => signature(base), [base]);
  const search = useMemo(() => (sigma === 0 ? searchRibbonMovie(base) : null), [base, sigma]);
  const frames = search?.movie?.frames ?? [{ diagram: base, event: 'start' as const }];
  const total = frames.length + (search?.movie ? 1 : 0); // the last frame caps the circles
  const capped = search?.movie !== null && search?.movie !== undefined && k === total - 1;
  const frame = frames[Math.min(k, frames.length - 1)];
  const drawing = useMemo(() => normalise(drawDiagram(frame.diagram)), [frame]);
  const curves = useMemo(() => diagramCurves(frame.diagram), [frame]);
  const comps = componentCount(frame.diagram);

  useEffect(() => {
    if (!playing) return;
    if (k >= total - 1) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setK((v) => v + 1), 1400);
    return () => window.clearTimeout(t);
  }, [playing, k, total]);

  const choose = (c: Choice) => {
    setChoice(c);
    setK(0);
    setPlaying(false);
  };

  const name = choice === 'square' ? 'the square knot' : choice === 'granny' ? 'the granny knot' : null;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            raw
            height={300}
            pieceColour={(p) => STRAND[p.comp % STRAND.length]}
            overlay={
              capped
                ? (toScreen) =>
                    drawing.strands.map((s, i) => <path key={i} d={pathData(s.map(toScreen)) + 'Z'} fill={STRAND[i % STRAND.length]} fillOpacity={0.28} stroke="none" />)
                : undefined
            }
            ariaLabel={`Frame ${k + 1} of ${total} of the film: ${capped ? 'two circles capped by discs' : EVENT_TEXT[frame.event]}`}
          />
        </div>
        <KnotViewer3D curves={curves} relax draggable height={300} ariaLabel="The current frame as tubes in 3D" />
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <DemoStat value={`${k + 1} / ${total}`} label="Frame (deeper into 4D →)" />
        <DemoStat value={capped ? '0' : frame.diagram.x.length} label="Crossings in this slice" />
        <DemoStat value={capped ? 'discs' : comps === 1 ? 'knot' : `${comps} loops`} label="This slice" tone="cyan" />
        <DemoStat value={minus(sigma)} label="Signature" tone={sigma === 0 ? 'emerald' : 'rose'} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Knot</span>
          <OptionGroup aria-label="Knot" options={LABELS} value={choice} onValueChange={choose} />
        </div>
        {search?.movie && (
          <>
            <LabeledSlider label="Time (into the fourth dimension)" value={k} min={0} max={total - 1} onValueChange={(v) => setK(v)} displayValue={`${k + 1}`} />
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => (k >= total - 1 ? (setK(0), setPlaying(true)) : setPlaying((p) => !p))}>
                {playing ? 'Pause' : k >= total - 1 ? 'Play again' : 'Play the film'}
              </ActionButton>
            </div>
          </>
        )}
        <DemoCallout>
          {sigma !== 0 ? (
            <>
              The granny knot is two trefoils of the same hand, and its signature is {minus(sigma)}. A slice knot must have signature 0, so no disc in four
              dimensions can end on this knot, however it is drawn: there is no film to show. Its mirror-handed twin, the square knot, has signature 0 and does
              have one.
            </>
          ) : !search?.movie ? (
            <>No single band was found on these diagrams; that does not show the knot is not ribbon.</>
          ) : capped ? (
            <>
              The two circles are capped off by two discs, shaded. Read back to the start: two discs are born, a saddle joins them with a band, and the result is{' '}
              {name ?? <Knot name={choice} />}. Two discs joined by one band make a single disc, so {name ?? <Knot name={choice} />} bounds a disc in four
              dimensions: it is slice, and since the disc has no maxima, ribbon.
            </>
          ) : k === 0 ? (
            <>
              {search.moves > 0 ? (
                <>
                  To make room for the band, the diagram was first redrawn with {search.moves === 1 ? 'one Reidemeister II move' : `${search.moves} Reidemeister II moves`}{' '}
                  (the search tried {search.tried} diagrams).{' '}
                </>
              ) : (
                <>A band was found on the table’s own diagram. </>
              )}
              Step through the film: each frame is the slice of four-dimensional space at a later time, and each slice is a link in ordinary space.
            </>
          ) : (
            <>
              {EVENT_TEXT[frame.event]} {frame.event === 'saddle' ? 'This is the only frame where the surface changes shape: one saddle.' : null}
              {k === frames.length - 1 ? ' No crossings are left: two separate circles.' : null}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The band is found by trying every untwisted band across a region of the diagram, first on the table’s diagram and then on diagrams redrawn by one or two
          Reidemeister II moves, and keeping one that leaves two loops which Reidemeister moves reduce to plain circles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
