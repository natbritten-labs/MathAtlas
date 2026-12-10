'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Textarea } from '@/components/ui/textarea';
import { diagramFromDTText, dtVisits, edgeLabelPositions, parsePD } from '@/lib/knots/codes';
import { diagramCurves } from '@/lib/knots/curves';
import { type Diagram, componentCount, dtCode } from '@/lib/knots/diagram';
import { type Vec2, drawDiagram, normalise } from '@/lib/knots/layout';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';
import { KnotPicker } from '../shared/KnotPicker';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { nameDiagram } from '../shared/naming';
import { INK } from '../shared/palette';
import { minus } from '../shared/format';
import { cn } from '@/lib/utils';

/**
 * A knot's spelling. The PD code lists each crossing by the four edge labels round it; the DT code
 * lists the order in which a walk meets the crossings. Both are read live off the diagram on screen,
 * with the labels written on the picture, and either can be typed in and drawn.
 */

type Mode = 'pd' | 'dt';

const PRESETS: { label: React.ReactNode; mode: Mode; text: string }[] = [
  { label: 'Trefoil, PD', mode: 'pd', text: 'X[1,5,2,4] X[3,1,4,6] X[5,3,6,2]' },
  { label: 'Figure-eight, DT', mode: 'dt', text: '4 6 8 2' },
  { label: 'Non-alternating, DT', mode: 'dt', text: '4 8 -12 2 -14 -16 -6 -10' },
  { label: 'Hopf link, PD', mode: 'pd', text: 'X[1,3,2,4] X[3,1,4,2]' },
  { label: 'Cannot be drawn, DT', mode: 'dt', text: '4 6 8 10 2' },
];

interface Source {
  d: Diagram;
  /** Table name when picked from the table. */
  picked: string | null;
  typed: Mode | null;
}

export function SpellingAKnot() {
  const [source, setSource] = useState<Source>(() => ({ d: diagramOf(findKnot('4_1')!), picked: '4_1', typed: null }));
  const [labels, setLabels] = useState<Mode>('pd');
  const [focus, setFocus] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>('dt');
  const [text, setText] = useState('4 6 2');
  const [error, setError] = useState<string | null>(null);
  const d = source.d;
  const isKnot = componentCount(d) === 1;
  const drawing = useMemo(() => normalise(drawDiagram(d)), [d]);
  const curves = useMemo(() => diagramCurves(d), [d]);
  const name = useMemo(() => nameDiagram(d), [d]);
  const edgeLabels = useMemo(() => edgeLabelPositions(d, drawing), [d, drawing]);
  const visits = useMemo(() => (isKnot && d.x.length ? dtVisits(d) : null), [d, isKnot]);
  const dt = useMemo(() => (isKnot && d.x.length ? dtCode(d) : null), [d, isKnot]);
  const showLabels = labels === 'dt' && !visits ? 'pd' : labels;

  const pick = (k: string) => {
    setSource({ d: diagramOf(findKnot(k)!), picked: k, typed: null });
    setFocus(null);
    setError(null);
  };
  const draw = (m: Mode = mode, t: string = text) => {
    try {
      const next = m === 'pd' ? parsePD(t) : diagramFromDTText(t);
      // Some codes parse but cannot be laid out (a one-crossing kink, for one): find out here, where
      // the error can be shown, rather than while rendering.
      normalise(drawDiagram(next));
      diagramCurves(next);
      setSource({ d: next, picked: null, typed: m });
      setFocus(null);
      setError(null);
      if (m === 'dt') setLabels('dt');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That code could not be read.');
    }
  };

  const overlay = (toScreen: (p: Vec2) => Vec2) => (
    <g pointerEvents="none">
      {showLabels === 'pd'
        ? edgeLabels.map(({ label, p, ahead }) => {
            // Beside the strand, on the side away from the middle of the picture, so the label never
            // hides part of the strand (a gap there would read as an extra crossing).
            const [px, py] = toScreen(p);
            const [ax, ay] = toScreen(ahead);
            const len = Math.hypot(ax - px, ay - py) || 1;
            let nx = -(ay - py) / len, ny = (ax - px) / len;
            const [cx, cy] = toScreen([0, 0]);
            if (nx * (px - cx) + ny * (py - cy) < 0) [nx, ny] = [-nx, -ny];
            const [x, y] = [px + 11 * nx, py + 11 * ny];
            const hot = focus !== null && d.x[focus]?.includes(label);
            return (
              <g key={`e${label}`}>
                <circle cx={x} cy={y} r={7.5} fill={INK.background} fillOpacity={0.75} stroke={hot ? INK.highlight : 'none'} strokeWidth={1.5} />
                <text x={x} y={y + 3.6} textAnchor="middle" fontSize={label > 9 ? 9 : 10.5} fontWeight={700} fill={hot ? INK.highlight : INK.text}>
                  {label}
                </text>
              </g>
            );
          })
        : visits?.map((v, i) => {
            const c = drawing.crossings[i];
            if (!c) return null;
            const [x, y] = toScreen(c.p);
            const hot = focus === i;
            return (
              <g key={`v${i}`}>
                <rect x={x - 15} y={y - 21} width={30} height={13} rx={3} fill={INK.background} stroke={hot ? INK.highlight : INK.grid} />
                <text x={x} y={y - 11.5} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={hot ? INK.highlight : INK.text}>
                  {v.odd},{minus(v.even)}
                </text>
              </g>
            );
          })}
    </g>
  );

  const marks = focus !== null ? [{ index: focus, colour: INK.highlight }] : [];
  const sourceName = source.picked ? <Knot name={source.picked} /> : source.typed === 'dt' ? 'the knot you typed' : 'the code you typed';

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_16rem]">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            raw
            height={340}
            arrows
            marks={marks}
            overlay={overlay}
            onCrossingClick={(i) => setFocus((f) => (f === i ? null : i))}
            ariaLabel={`Diagram with ${d.x.length} crossings, labelled with its ${showLabels === 'pd' ? 'PD edge labels' : 'DT visit numbers'}. Click a crossing to pick out its part of the code.`}
          />
        </div>
        <div className="flex flex-col">
          <KnotViewer3D curves={curves} relax draggable height={220} ariaLabel="The same diagram lifted into 3D and relaxing" />
          <div className="grid grid-cols-2 gap-3 p-3">
            <DemoStat value={name.short} label="Named from the code" tone="cyan" />
            <DemoStat value={d.x.length} label="Crossings" />
          </div>
        </div>
      </div>
      <div className="space-y-2 border-t px-4 py-3 font-mono text-xs">
        <div>
          <span className="mr-2 font-sans text-muted-foreground">PD code</span>
          {d.x.length === 0 ? (
            <span>no crossings</span>
          ) : (
            d.x.map((q, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setFocus((f) => (f === i ? null : i))}
                className={cn('mr-1 mb-1 rounded px-1 py-0.5', focus === i ? 'bg-yellow-300/20 text-yellow-200' : 'hover:bg-accent')}
                aria-label={`Crossing ${i + 1}: X ${q.join(' ')}`}
              >
                X[{q.join(',')}]
              </button>
            ))
          )}
        </div>
        <div>
          <span className="mr-2 font-sans text-muted-foreground">DT code</span>
          {dt ? <span>{dt.map(minus).join(' ')}</span> : <span className="font-sans text-muted-foreground">{d.x.length ? 'DT codes are for knots; this is a link.' : 'empty'}</span>}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Labels on the picture</span>
          <OptionGroup
            aria-label="Labels"
            options={[
              { value: 'pd', label: 'PD edges' },
              { value: 'dt', label: 'DT visits', disabled: !visits },
            ]}
            value={showLabels}
            onValueChange={(v) => setLabels(v as Mode)}
          />
        </div>
        <KnotPicker value={source.picked ?? ''} onChange={pick} max={10} />
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Type a code</span>
            <OptionGroup
              aria-label="Code type"
              options={[
                { value: 'pd', label: 'PD' },
                { value: 'dt', label: 'DT' },
              ]}
              value={mode}
              onValueChange={(v) => setMode(v as Mode)}
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={2}
              className="font-mono text-xs"
              aria-label={mode === 'pd' ? 'PD code' : 'DT code'}
              placeholder={mode === 'pd' ? 'X[1,5,2,4] X[3,1,4,6] X[5,3,6,2]' : '4 6 2'}
            />
            <ActionButton onClick={() => draw()}>Draw it</ActionButton>
          </div>
          <div className="flex flex-wrap gap-1">
            {PRESETS.map((p) => (
              <button
                key={p.text}
                type="button"
                className="h-7 rounded border px-2 text-xs hover:bg-accent"
                onClick={() => {
                  setMode(p.mode);
                  setText(p.text);
                  draw(p.mode, p.text);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          {error && <p className="text-xs text-rose-400">{error}</p>}
        </div>
        <DemoCallout>
          {error ? (
            <>
              That code was not drawn: {error} A list of labels is only a knot if some drawing in the plane joins the crossings that way, and many lists are not.
            </>
          ) : focus !== null && d.x[focus] ? (
            showLabels === 'pd' ? (
              <>
                Crossing X[{d.x[focus].join(',')}]: start at the edge coming in underneath, {d.x[focus][0]}, and go anticlockwise round the crossing. The strand
                underneath runs on to {d.x[focus][2]}; the strand on top is {d.x[focus][1]} and {d.x[focus][3]}.
              </>
            ) : visits ? (
              <>
                Walking round the knot from the start, this crossing is met at steps {visits[focus].odd} and {Math.abs(visits[focus].even)}: one odd, one even, as
                at every crossing. So the DT code pairs {visits[focus].odd} with {minus(visits[focus].even)}
                {visits[focus].even < 0 ? ', negative because the walk is on top at the even step' : ''}.
              </>
            ) : null
          ) : source.typed === 'dt' ? (
            <>
              A DT code records the order the crossings are met and which strand is on top, but not which way each crossing turns. The program tried those turns
              until the drawing could be made flat in the plane. {name.long} A DT code fixes a prime knot only up to its mirror image, because reflecting the plane
              gives the same code.
            </>
          ) : source.typed === 'pd' ? (
            <>
              {componentCount(d) > 1 ? 'Your code has more than one component, a link.' : name.long} A PD code says exactly how the edges meet at each crossing, so
              it pins down the diagram, mirror image included.
            </>
          ) : (
            <>
              This is {sourceName}, spelled two ways. In the PD code each crossing lists the four edge labels round it; in the DT code a walk numbers the
              crossings as it meets them. Click a crossing or a piece of the PD code to see how they match, or type a code and draw it.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
