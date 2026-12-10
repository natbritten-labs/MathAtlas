'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import type { Diagram } from '@/lib/knots/diagram';
import { scramble } from '@/lib/knots/examples';
import { drawDiagram, pathData } from '@/lib/knots/layout';
import { seifert, seifertPicture, type Vec2 } from '@/lib/knots/seifert';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { KnotPicker } from '../shared/KnotPicker';
import { Knot } from '../shared/Knot';
import { COLOURS, INK } from '../shared/palette';

/**
 * Seifert's algorithm one step at a time on any diagram: orient it, smooth every crossing into
 * Seifert circles, fill each circle with a disc, and join the discs with a twisted band at each
 * crossing. The genus of the surface is read off from the counts, and compared with KnotInfo.
 */

type Step = 'orient' | 'smooth' | 'discs' | 'bands';
const STEPS: { value: Step; label: string }[] = [
  { value: 'orient', label: '1 Orient' },
  { value: 'smooth', label: '2 Smooth' },
  { value: 'discs', label: '3 Discs' },
  { value: 'bands', label: '4 Bands' },
];

const EXTRA = [
  { id: 'tangled-3_1', label: 'Tangled trefoil' },
  { id: 'tangled-4_1', label: 'Tangled figure-eight' },
];

function diagramFor(id: string): Diagram {
  if (id.startsWith('tangled-')) return scramble(diagramOf(findKnot(id.slice(8))!), 2, 3);
  return diagramOf(findKnot(id)!);
}

/** A closed path with arrowheads showing its direction. */
function Arrowed({ pts, colour, toScreen }: { pts: Vec2[]; colour: string; toScreen: (p: Vec2) => Vec2 }) {
  const n = pts.length;
  if (n < 4) return null;
  const marks = [0.15, 0.65].map((f) => {
    const i = Math.floor(f * n);
    const [x, y] = toScreen(pts[i]);
    const [x2, y2] = toScreen(pts[(i + 2) % n]);
    return { x, y, angle: (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI };
  });
  return (
    <g>
      <path d={pathData([...pts, pts[0]].map(toScreen))} fill="none" stroke={colour} strokeWidth={3} strokeLinejoin="round" />
      {marks.map((m, k) => (
        <path key={k} d="M -5 -4 L 3 0 L -5 4" transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${m.angle.toFixed(1)})`} fill="none" stroke={colour} strokeWidth={2} strokeLinecap="round" />
      ))}
    </g>
  );
}

export function SeifertSteps() {
  const [id, setId] = useState('5_2');
  const [step, setStep] = useState<Step>('orient');
  const d = useMemo(() => diagramFor(id), [id]);
  const drawing = useMemo(() => drawDiagram(d), [d]);
  const S = useMemo(() => seifert(d), [d]);
  const pic = useMemo(() => seifertPicture(d, S, drawing), [d, S, drawing]);
  const record = id.startsWith('tangled-') ? findKnot(id.slice(8))! : findKnot(id)!;
  const c = d.x.length;
  const s = S.circles.length;
  const knotNode = id.startsWith('tangled-') ? (
    <>
      <Knot name={id.slice(8)} />, tangled,
    </>
  ) : (
    <Knot name={id} />
  );
  const maxDepth = Math.max(0, ...S.circles.map((ci) => ci.depth));

  const go = setStep;
  const choose = (next: string) => {
    setId(next);
    setStep('orient');
  };

  const ghost = step !== 'orient';
  // Inner discs are drawn after the ones that enclose them.
  const byDepth = S.circles.map((ci, k) => ({ k, depth: ci.depth })).sort((a, b) => a.depth - b.depth);

  const overlay = (toScreen: (p: Vec2) => Vec2) => {
    if (step === 'orient') return null;
    return (
      <g>
        {(step === 'discs' || step === 'bands') &&
          byDepth.map(({ k }) => (
            <path key={`d${k}`} d={pathData(pic.polygons[k].map(toScreen)) + 'Z'} fill={COLOURS[k % COLOURS.length]} fillOpacity={0.2} stroke="none" />
          ))}
        {step === 'bands' &&
          S.bands.map((b) => {
            const E = pic.ends[b.crossing];
            const X = pic.centres[b.crossing];
            const p = b.p;
            const tri = (a: Vec2, bb: Vec2) => pathData([a, bb, X].map(toScreen)) + 'Z';
            const col = b.sign === 1 ? INK.positive : INK.negative;
            return (
              <g key={`b${b.crossing}`}>
                <path d={tri(E[p], E[(p + 1) % 4])} fill={col} fillOpacity={0.55} stroke={col} strokeWidth={1} />
                <path d={tri(E[(p + 2) % 4], E[(p + 3) % 4])} fill={col} fillOpacity={0.55} stroke={col} strokeWidth={1} />
              </g>
            );
          })}
        {S.circles.map((_, k) => (
          <Arrowed key={`c${k}`} pts={step === 'bands' ? pic.polygons[k] : pic.rounded[k]} colour={COLOURS[k % COLOURS.length]} toScreen={toScreen} />
        ))}
      </g>
    );
  };

  const genus = S.genus;
  const tableGenus = record.genus;
  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-[1fr_15rem]">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            height={340}
            arrows={step === 'orient'}
            pieceColour={ghost ? () => 'rgba(148, 163, 184, 0.16)' : undefined}
            marks={step === 'orient' ? d.sign.map((sg, i) => ({ index: i, colour: sg === 1 ? INK.positive : INK.negative })) : undefined}
            overlay={overlay}
            ariaLabel={`Seifert's algorithm on ${prettyName(record.name)}, step: ${step}. ${c} crossings, ${s} Seifert circles.`}
          />
        </div>
        <div className="grid grid-cols-2 content-start gap-3 p-4 lg:grid-cols-1">
          <DemoStat value={c} label="Crossings c" />
          <DemoStat value={step === 'orient' ? '?' : s} label="Seifert circles s" tone="rose" />
          <DemoStat value={step === 'orient' ? '?' : `(${c} − ${s} + 1)/2 = ${genus}`} label="Genus of this surface" tone="cyan" />
          <DemoStat value={tableGenus} label="Genus of the knot (KnotInfo)" tone="orange" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Step</span>
          <OptionGroup aria-label="Step of Seifert's algorithm" options={STEPS} value={step} onValueChange={go} />
        </div>
        <KnotPicker value={id} onChange={choose} max={10} extra={EXTRA} />
        <DemoCallout>
          {step === 'orient' ? (
            <>
              Seifert&rsquo;s algorithm starts by choosing a direction along the knot, shown by the arrows. That makes every crossing right-handed (emerald, +) or
              left-handed (rose, −). This diagram of {knotNode} has {c} crossings. Step through the algorithm with the buttons above.
            </>
          ) : step === 'smooth' ? (
            <>
              At every crossing the two incoming strands now turn into the two outgoing ones without crossing, the only way that respects the arrows. The diagram
              falls apart into {s} disjoint loops, the <strong>Seifert circles</strong>, each with its own colour.
              {maxDepth > 0 ? ' Some circles sit inside others: their discs will be stacked.' : ' None sits inside another, so their discs can lie side by side.'}
            </>
          ) : step === 'discs' ? (
            <>
              Each circle bounds a disc. Where one circle lies inside another, its disc floats a little above the outer one, so no two discs meet
              {maxDepth > 0 ? ` (here the stack is ${maxDepth + 1} deep)` : ''}. So far the surface is {s} separate discs, one for each circle.
            </>
          ) : (
            <>
              At each crossing a band with a half twist joins the two discs that met there: emerald for a right-handed twist, rose for left-handed. Its two edges are the
              two strands of the crossing, so the edge of the whole surface is the knot. Its Euler characteristic is {s} − {c}, so its genus is ({c} − {s} + 1)/2 ={' '}
              {genus}.{' '}
              {genus === tableGenus ? (
                <>That equals the genus of the knot in KnotInfo: for this diagram Seifert&rsquo;s algorithm finds a surface as simple as possible.</>
              ) : (
                <>
                  KnotInfo gives genus {tableGenus}, so this surface has more handles than it needs.{' '}
                  {id.startsWith('tangled-') ? 'Extra crossings in a tangled diagram usually mean extra handles.' : 'Even a minimal diagram can do this when the knot is not alternating.'}
                </>
              )}
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">Circles and genus computed live from this diagram. Knot genus: KnotInfo (Livingston and Moore).</p>
      </DemoControls>
    </DemoFrame>
  );
}
