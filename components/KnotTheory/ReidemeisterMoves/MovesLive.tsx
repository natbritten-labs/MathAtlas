'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { jones } from '@/lib/knots/bracket';
import { diagramCurves } from '@/lib/knots/curves';
import { type Diagram, writhe } from '@/lib/knots/diagram';
import { scramble } from '@/lib/knots/examples';
import { type Vec2, drawDiagram, normalise } from '@/lib/knots/layout';
import { r1Add, r1Remove, r1Sites, r2Add, r2AddOptions, r2Remove, r2Sites, r3Move, r3Sites } from '@/lib/knots/moves';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { relaxedCurves } from '@/lib/knots/views';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { nameDiagram } from '../shared/naming';
import { INK } from '../shared/palette';
import { formatJones, signed } from '../shared/format';

/**
 * The three Reidemeister moves applied to a PD code. Every place a move can shrink the diagram is
 * marked on the picture (I for a kink, II for a bigon, III for a triangle a strand can slide across);
 * click a marker to make the move, or add crossings with a kink or a finger move. The Jones
 * polynomial, recomputed after every move, never changes.
 */

const STARTS = [
  { value: 'trefoil', label: 'Tangled trefoil', make: () => scramble(diagramOf(findKnot('3_1')!), 3, 4, true) },
  { value: 'unknot', label: 'Tangled unknot', make: () => scramble({ x: [], sign: [], loops: 1 }, 4, 11, true) },
  { value: 'fig8', label: 'Tangled figure-eight', make: () => scramble(diagramOf(findKnot('4_1')!), 3, 2, true) },
  { value: '5_2', label: <Knot name="5_2" />, make: () => diagramOf(findKnot('5_2')!) },
] as const;
type Start = (typeof STARTS)[number]['value'];

type MoveName = 'R1' | 'R2' | 'R3' | 'kink' | 'finger';

const MOVE_COLOUR: Record<'R1' | 'R2' | 'R3', string> = { R1: '#fde047', R2: '#38bdf8', R3: '#c084fc' };

interface Marker {
  move: 'R1' | 'R2' | 'R3';
  at: Vec2;
  apply: () => Diagram;
}

export function MovesLive() {
  const [start, setStart] = useState<Start>('trefoil');
  const [history, setHistory] = useState<{ d: Diagram; move: MoveName | null }[]>(() => [{ d: STARTS[0].make(), move: null }]);
  const { d, move: last } = history[history.length - 1];
  const drawing = useMemo(() => normalise(drawDiagram(d)), [d]);
  // Relaxed for a fixed number of steps, so the tube shows the knot without pulling it tight.
  const curves = useMemo(() => relaxedCurves(diagramCurves(d), 250), [d]);
  const V = useMemo(() => jones(d), [d]);
  const V0 = useMemo(() => jones(history[0].d), [history]);
  const name = useMemo(() => nameDiagram(d), [d]);
  const same = formatJones(V) === formatJones(V0);

  const markers: Marker[] = useMemo(() => {
    const at = (is: number[]): Vec2 => {
      const ps = is.map((i) => drawing.crossings[i]?.p ?? [0, 0]);
      return [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length];
    };
    const out: Marker[] = [];
    for (const i of r1Sites(d)) out.push({ move: 'R1', at: at([i]), apply: () => r1Remove(d, i) });
    for (const [i, j] of r2Sites(d)) out.push({ move: 'R2', at: at([i, j]), apply: () => r2Remove(d, i, j) });
    for (const site of r3Sites(d)) out.push({ move: 'R3', at: at(site.map((v) => Math.floor(v / 4))), apply: () => r3Move(d, site) });
    return out;
  }, [d, drawing]);

  const push = (next: Diagram, move: MoveName) => setHistory((h) => [...h.slice(-60), { d: next, move }]);
  const addKink = () => {
    const edges = [...new Set(d.x.flat())];
    if (!edges.length) return;
    push(r1Add(d, edges[Math.floor(Math.random() * edges.length)], Math.random() < 0.5 ? 1 : -1, Math.random() < 0.5), 'kink');
  };
  const addFinger = () => {
    const opts = r2AddOptions(d);
    if (!opts.length) return;
    push(r2Add(d, opts[Math.floor(Math.random() * opts.length)], Math.random() < 0.5), 'finger');
  };
  const choose = (s: Start) => {
    setStart(s);
    setHistory([{ d: STARTS.find((o) => o.value === s)!.make(), move: null }]);
  };

  const overlay = (toScreen: (p: Vec2) => Vec2) => (
    <g>
      {markers.map((m, k) => {
        const [x, y] = toScreen(m.at);
        const label = m.move === 'R1' ? 'I' : m.move === 'R2' ? 'II' : 'III';
        return (
          <g key={k} role="button" aria-label={`Apply Reidemeister move ${label}`} className="cursor-pointer" onClick={() => push(m.apply(), m.move)}>
            <circle cx={x} cy={y} r={10} fill={INK.background} stroke={MOVE_COLOUR[m.move]} strokeWidth={2} opacity={0.95} />
            <text x={x} y={y + 3.5} textAnchor="middle" fontSize={label.length > 2 ? 8 : 10} fontWeight={800} fill={MOVE_COLOUR[m.move]}>
              {label}
            </text>
          </g>
        );
      })}
    </g>
  );

  const counts = { R1: markers.filter((m) => m.move === 'R1').length, R2: markers.filter((m) => m.move === 'R2').length, R3: markers.filter((m) => m.move === 'R3').length };
  const moves = history.length - 1;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            raw
            height={340}
            overlay={overlay}
            ariaLabel={`A diagram with ${d.x.length} crossings. Markers show where Reidemeister moves can remove crossings; click one to apply it.`}
          />
        </div>
        <KnotViewer3D curves={curves} draggable height={356} ariaLabel="The current diagram as a tube in 3D. Drag to turn or pull it." />
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <DemoStat value={d.x.length} label="Crossings" />
        <DemoStat value={signed(writhe(d))} label="Writhe" />
        <DemoStat value={formatJones(V)} label="Jones polynomial V(t)" tone={same ? 'cyan' : 'rose'} className="col-span-2" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Starting diagram" options={STARTS.map((s) => ({ value: s.value, label: s.label }))} value={start} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">Markers:</span>
          <span style={{ color: MOVE_COLOUR.R1 }}>I kink ({counts.R1})</span>
          <span style={{ color: MOVE_COLOUR.R2 }}>II bigon ({counts.R2})</span>
          <span style={{ color: MOVE_COLOUR.R3 }}>III triangle ({counts.R3})</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={addKink}>Add a kink (I)</ActionButton>
          <ActionButton onClick={addFinger}>Push a finger across (II)</ActionButton>
          <ActionButton onClick={() => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h))} disabled={moves === 0}>
            Undo
          </ActionButton>
        </div>
        <DemoCallout>
          {last === null ? (
            <>
              Yellow markers sit on kinks, blue on bigons (two crossings with the same strand on top) and violet on triangles a strand can slide across. Click one
              to make that move; the tube beside it is the same diagram in 3D. The Jones polynomial is recomputed from scratch after every move; watch whether it ever changes.
            </>
          ) : d.x.length === 0 ? (
            <>
              No crossings left: a round circle, after {moves} {moves === 1 ? 'move' : 'moves'}. The Jones polynomial is 1, as it was from the start.
            </>
          ) : last === 'R3' ? (
            <>
              A strand slid across a crossing. The count stays at {d.x.length}, but the picture rearranged
              {counts.R1 + counts.R2 > 0 ? ', and new kinks or bigons may have appeared.' : '; look for a move that removes crossings now.'} {name.long}
            </>
          ) : last === 'kink' || last === 'finger' ? (
            <>
              {last === 'kink' ? 'A kink adds one crossing and changes the writhe by one.' : 'A finger move adds two crossings, one of each sign, so the writhe stays the same.'}{' '}
              The Jones polynomial is {same ? 'unchanged' : 'different'}: {formatJones(V)}. Making a diagram worse is always allowed; the question is whether it helps.
            </>
          ) : (
            <>
              {last === 'R1' ? 'The kink is gone: one crossing fewer, and the writhe moved by one.' : 'The bigon is gone: two crossings fewer, with the writhe unchanged.'}{' '}
              {counts.R1 + counts.R2 === 0 && counts.R3 === 0
                ? `No move can remove a crossing from these ${d.x.length}. ${name.unknot ? 'Yet the invariants say unknot, so it must get worse before it gets better.' : 'For this knot that may be the minimum.'}`
                : `${d.x.length} crossings left; V(t) has not changed.`}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
