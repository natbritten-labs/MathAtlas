'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { GRAPH_SHAPES, cycleRank, lerp, shrinkTreePoint, shrinkVertex, spanningTree, type Graph } from '@/lib/topology/homotopy';
import type { Pt } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';

/**
 * Two shapes deformed side by side. First the thick shape is squeezed onto its centre line (a
 * deformation retraction), then a spanning tree of that graph is pulled into one point, which
 * leaves a bouquet of E − V + 1 circles. Shapes with bouquets of the same size are homotopy
 * equivalent.
 */

const OPTIONS = GRAPH_SHAPES.map((s) => ({ value: s.id, label: s.label }));

function ShapePanel({ id, s }: { id: string; s: number }) {
  const shape = GRAPH_SHAPES.find((x) => x.id === id)!;
  const g: Graph = shape.g;
  const tree = useMemo(() => spanningTree(g, 0), [g]);
  const loops = cycleRank(g);
  const thin = Math.min(1, s * 2);
  const shrink = Math.max(0, s * 2 - 1);
  const width = 0.24 * (1 - thin) + 0.03;
  const poly = (p: Pt[]) => p.map((q) => `${q[0]},${-q[1]}`).join(' ');
  const treeLines = tree.treeEdges.map((e) => Array.from({ length: 9 }, (_, k) => shrinkTreePoint(g, tree, e, k / 8, shrink)));
  const extra = tree.extraEdges.map((e, idx) => {
    const [a, b] = g.edges[e];
    const pa = shrinkVertex(g, tree, a, shrink);
    const pb = shrinkVertex(g, tree, b, shrink);
    const root = g.pts[tree.root];
    const ang = Math.PI / 2 + (idx - (tree.extraEdges.length - 1) / 2) * 1.3;
    const R = 0.8;
    const c1 = lerp(lerp(g.pts[a], g.pts[b], 1 / 3), [root[0] + R * Math.cos(ang - 0.5), root[1] + R * Math.sin(ang - 0.5)], shrink);
    const c2 = lerp(lerp(g.pts[a], g.pts[b], 2 / 3), [root[0] + R * Math.cos(ang + 0.5), root[1] + R * Math.sin(ang + 0.5)], shrink);
    return Array.from({ length: 25 }, (_, k) => {
      const t = k / 24;
      const u = 1 - t;
      return [u * u * u * pa[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * pb[0], u * u * u * pa[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * pb[1]] as Pt;
    });
  });
  const rootImg = shrinkVertex(g, tree, tree.root, shrink);
  return (
    <div>
      <svg viewBox="-1.15 -1.15 2.3 2.3" width="100%" style={{ maxWidth: 260, display: 'block', margin: '0 auto' }} role="img" aria-label={`${shape.label}, deformed to a bouquet of ${loops} circle${loops === 1 ? '' : 's'}.`}>
        <rect x={-1.15} y={-1.15} width={2.3} height={2.3} fill={INK.background} rx={0.05} />
        {[...treeLines, ...extra].map((pl, k) => (
          <polyline key={`t${k}`} points={poly(pl)} fill="none" stroke={INK.space} strokeOpacity={0.35 + 0.65 * thin} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {thin >= 1 &&
          extra.map((pl, k) => <polyline key={`x${k}`} points={poly(pl)} fill="none" stroke={INK.closed} strokeWidth={0.035} strokeLinecap="round" />)}
        {thin >= 1 && <circle cx={rootImg[0]} cy={-rootImg[1]} r={0.045} fill={INK.highlight} />}
      </svg>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        {shape.label}: {g.edges.length} − {g.pts.length} + 1 = <span className="font-mono text-foreground">{loops}</span> loop{loops === 1 ? '' : 's'}
      </p>
    </div>
  );
}

export function SameHoles() {
  const [left, setLeft] = useState('P');
  const [right, setRight] = useState('annulus');
  const [s, setS] = useState(0);
  const lg = GRAPH_SHAPES.find((x) => x.id === left)!;
  const rg = GRAPH_SHAPES.find((x) => x.id === right)!;
  const lk = cycleRank(lg.g);
  const rk = cycleRank(rg.g);
  const same = lk === rk;

  let callout: string;
  if (s === 0) callout = 'Slide to deform both shapes. Nothing is cut or glued, so each one stays homotopy equivalent to what it started as.';
  else if (s <= 0.5) callout = 'First each thick shape is squeezed onto its centre line. Every point moves straight towards the nearest point of the line and stays inside the shape: a deformation retraction.';
  else if (s < 1) callout = 'Now a spanning tree of each graph (violet) is pulled into the yellow root along its own branches. The edges left over (rose) cannot shrink; they become loops.';
  else if (same)
    callout = `Both end as a bouquet of ${lk} circle${lk === 1 ? '' : 's'}. ${lg.label} and ${rg.label.toLowerCase()} are homotopy equivalent: they have the same holes, though they are not homeomorphic${lg.id === rg.id ? ' (here they are the same shape)' : ' in general'}.`;
  else callout = `A bouquet of ${lk} against a bouquet of ${rk}. Bouquets with different numbers of circles are not homotopy equivalent (their fundamental groups are free on ${lk} and ${rk} letters), so neither are ${lg.label.toLowerCase()} and ${rg.label.toLowerCase()}.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-2 gap-2 p-3">
        <ShapePanel id={left} s={s} />
        <ShapePanel id={right} s={s} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={lk} label={`Loops in ${lg.label.toLowerCase()}`} />
          <DemoStat value={same ? 'equivalent' : 'different'} label="Homotopy type" tone={same ? 'emerald' : 'rose'} />
        </div>
        <LabeledSlider label="Deform" value={Math.round(s * 100)} displayValue={s.toFixed(2)} min={0} max={100} onValueChange={(v) => setS(v / 100)} />
        <div className="grid gap-2 md:grid-cols-2">
          <OptionGroup aria-label="Left shape" options={OPTIONS} value={left} onValueChange={setLeft} />
          <OptionGroup aria-label="Right shape" options={OPTIONS} value={right} onValueChange={setRight} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The loop count E − V + 1 is computed from each graph as drawn; the spanning tree is found by breadth-first search from the yellow root.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
