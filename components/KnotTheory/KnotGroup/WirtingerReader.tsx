'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { arcsOf } from '@/lib/knots/arcs';
import { type WirtingerRelation, wirtinger } from '@/lib/knots/group';
import { type Vec2, drawDiagram, normalise, strandPieces } from '@/lib/knots/layout';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { KnotPicker } from '../shared/KnotPicker';
import { Knot } from '../shared/Knot';
import { INK, foxColour } from '../shared/palette';

/**
 * The Wirtinger presentation read straight off the diagram: every arc is a generator, drawn in its own
 * colour and labelled, and every crossing gives a relation. Click a crossing or a relation to see the
 * two together, with the three arcs involved picked out and the rest dimmed.
 */

/** A generator in its arc's colour. */
export function Gen({ arc, inverse = false }: { arc: number; inverse?: boolean }) {
  return (
    <span style={{ color: foxColour(arc) }} className="font-semibold">
      x<sub>{arc + 1}</sub>
      {inverse && <sup>−1</sup>}
    </span>
  );
}

export function Relation({ r }: { r: WirtingerRelation }) {
  return (
    <span className="whitespace-nowrap">
      <Gen arc={r.b} /> = {r.sign === 1 ? <Gen arc={r.o} /> : <Gen arc={r.o} inverse />} <Gen arc={r.a} />{' '}
      {r.sign === 1 ? <Gen arc={r.o} inverse /> : <Gen arc={r.o} />}
    </span>
  );
}

const relationWords = (r: WirtingerRelation) =>
  r.sign === 1 ? `x ${r.b + 1} equals x ${r.o + 1}, x ${r.a + 1}, x ${r.o + 1} inverse` : `x ${r.b + 1} equals x ${r.o + 1} inverse, x ${r.a + 1}, x ${r.o + 1}`;

export function WirtingerReader() {
  const [name, setName] = useState('5_2');
  const [selected, setSelected] = useState<number | null>(0);
  const d = useMemo(() => diagramOf(findKnot(name)!), [name]);
  const arcs = useMemo(() => arcsOf(d), [d]);
  const w = useMemo(() => wirtinger(d), [d]);
  const drawing = useMemo(() => normalise(drawDiagram(d)), [d]);
  const pieces = useMemo(() => strandPieces(drawing, 0.075), [drawing]);
  const pieceArc = (after: number) => (after >= 0 && d.x[after] ? arcs.arcOf.get(d.x[after][2])! : 0);
  const sel = selected !== null && selected < w.relations.length ? w.relations[selected] : null;
  const involved = sel ? new Set([sel.o, sel.a, sel.b]) : null;

  const choose = (k: string) => {
    setName(k);
    setSelected(0);
  };

  // A label on each arc, at the point of its drawn pieces farthest from every crossing.
  const labels = useMemo(() => {
    const best = new Map<number, { p: Vec2; clear: number }>();
    const xs = drawing.crossings.map((c) => c.p);
    for (const piece of pieces) {
      const arc = pieceArc(piece.after);
      for (let i = 0; i < piece.points.length; i += 2) {
        const p = piece.points[i];
        const clear = Math.min(Infinity, ...xs.map((c) => Math.hypot(c[0] - p[0], c[1] - p[1])));
        const prev = best.get(arc);
        if (!prev || clear > prev.clear) best.set(arc, { p, clear });
      }
    }
    return [...best].map(([arc, { p }]) => ({ arc, p }));
  }, [pieces, drawing]); // eslint-disable-line react-hooks/exhaustive-deps

  const overlay = (toScreen: (p: Vec2) => Vec2) => (
    <g pointerEvents="none">
      {labels.map(({ arc, p }) => {
        const [x, y] = toScreen(p);
        const dim = involved && !involved.has(arc);
        return (
          <g key={arc} opacity={dim ? 0.3 : 1}>
            <rect x={x - 11} y={y - 8} width={22} height={15} rx={4} fill={INK.background} opacity={0.85} />
            <text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fontWeight={700} fill={foxColour(arc)}>
              x{arc + 1}
            </text>
          </g>
        );
      })}
    </g>
  );

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[3fr_2fr]">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            height={340}
            strokeWidth={3.6}
            pieceColour={(p) => {
              const arc = pieceArc(p.after);
              return involved && !involved.has(arc) ? `${foxColour(arc)}44` : foxColour(arc);
            }}
            marks={sel && selected !== null ? [{ index: selected, colour: INK.highlight, label: String(selected + 1) }] : []}
            onCrossingClick={(i) => setSelected(i)}
            overlay={overlay}
            ariaLabel={`A diagram of ${prettyName(name)} with its ${arcs.count} arcs in different colours, labelled x1 to x${arcs.count}. Click a crossing to see its relation.`}
          />
        </div>
        <div className="space-y-2 p-3">
          <div className="text-xs font-semibold text-muted-foreground">Relations, one per crossing</div>
          <ol className="max-h-[300px] space-y-1 overflow-y-auto pr-1">
            {w.relations.map((r, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-pressed={selected === i}
                  aria-label={`Crossing ${i + 1}: ${relationWords(r)}`}
                  className={`flex w-full items-center gap-2 rounded border px-2 py-1 text-left text-sm ${selected === i ? 'border-yellow-300/70 bg-yellow-300/10' : 'border-transparent hover:bg-accent'}`}
                >
                  <span className="w-5 shrink-0 font-mono text-xs text-muted-foreground">{i + 1}</span>
                  <Relation r={r} />
                  <span className={`ml-auto font-mono text-xs ${r.sign === 1 ? 'text-emerald-400' : 'text-rose-400'}`}>{r.sign === 1 ? '+' : '−'}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={w.generators} label="Arcs, so generators" />
          <DemoStat value={w.relations.length} label="Crossings, so relations" />
          <DemoStat value={w.relations.length - 1} label="Relations needed (one is redundant)" />
        </div>
        <KnotPicker value={name} onChange={choose} />
        <DemoCallout>
          {sel && selected !== null ? (
            <>
              At crossing {selected + 1} the arc <Gen arc={sel.o} /> passes over, the arc <Gen arc={sel.a} /> runs in underneath and <Gen arc={sel.b} /> runs out.
              Each generator is a loop from a base point above the page that dips once under its arc. Slide the loop under <Gen arc={sel.a} /> across the crossing
              and it has to pass round <Gen arc={sel.o} /> on the way, so <Relation r={sel} />. The crossing is {sel.sign === 1 ? 'right-handed' : 'left-handed'},
              which decides which side the inverse goes.
              {sel.o === sel.a || sel.o === sel.b ? ' Here the over-arc is also one of the under-arcs, so the relation just says that the two arcs give the same generator.' : ''}
            </>
          ) : (
            <>Click a crossing in the diagram, or a relation in the list.</>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          Make every generator commute and each relation collapses to <Gen arc={sel?.b ?? 0} /> = <Gen arc={sel?.a ?? 0} />: all the generators become equal, and
          the group shrinks to the whole numbers under addition, the same for every knot. Everything that tells <Knot name={name} /> apart lives in the
          non-commuting part. Diagrams: KnotInfo PD codes (Livingston and Moore).
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
