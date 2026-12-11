'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import {
  CRESCENT,
  DISC,
  STAR,
  cycleRank,
  growBranch,
  insidePolygon,
  kernel,
  lerp,
  randomTree,
  segmentInside,
  shrinkTreePoint,
  shrinkVertex,
  spanningTree,
  type Graph,
} from '@/lib/topology/homotopy';
import type { Pt } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';

/**
 * Contracting a space to a point. Regions: slide every point straight towards a centre you drag,
 * and see which points would have to leave the region on the way. Graphs: pull the tree into its
 * root along its own branches. A loop in the graph stops the shrinking.
 */

type SpaceId = 'disc' | 'star' | 'crescent' | 'circle' | 'tree';
const SPACES: { value: SpaceId; label: string }[] = [
  { value: 'disc', label: 'Disc' },
  { value: 'star', label: 'Star' },
  { value: 'crescent', label: 'Crescent' },
  { value: 'tree', label: 'Tree' },
  { value: 'circle', label: 'Circle' },
];

const REGIONS: Record<'disc' | 'star' | 'crescent', Pt[]> = { disc: DISC, star: STAR, crescent: CRESCENT };

/** Sample points spread over a region: boundary points and a grid inside. */
function samples(poly: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) for (let k = 0; k < 3; k++) out.push(lerp(poly[i], poly[(i + 1) % poly.length], k / 3));
  for (let x = -0.95; x <= 0.95; x += 0.1) for (let y = -0.95; y <= 0.95; y += 0.1) if (insidePolygon(poly, [x, y])) out.push([x, y]);
  return out;
}

/** A random tree, with the growth direction of each branch so it can grow further. */
function makeTree(sd: number) {
  const g = randomTree(sd, 10);
  // Recover headings for further growth: the direction from parent to child.
  const heading = g.pts.map((_, i) => {
    const e = g.edges.find(([, b]) => b === i);
    if (!e) return Math.PI / 2;
    const [a] = e;
    return Math.atan2(g.pts[i][1] - g.pts[a][1], g.pts[i][0] - g.pts[a][0]);
  });
  return { g, heading, extra: 0 };
}

export function ContractibleSpaces() {
  const [space, setSpace] = useState<SpaceId>('star');
  const [s, setS] = useState(0);
  const [centre, setCentre] = useState<Pt>([0.05, 0.05]);
  const [seed, setSeed] = useState(4);
  const [tree, setTree] = useState<{ g: Graph; heading: number[]; extra: number }>(() => makeTree(4));
  const svgRef = useRef<SVGSVGElement>(null);

  const region = space === 'disc' || space === 'star' || space === 'crescent' ? REGIONS[space] : null;
  const ker = useMemo(() => (region ? kernel(region) : []), [region]);
  const pts = useMemo(() => (region ? samples(region) : []), [region]);
  const leaving = useMemo(() => (region ? pts.filter((q) => !segmentInside(region, q, centre)) : []), [region, pts, centre]);
  const centreInside = region ? insidePolygon(region, centre) : false;

  const graph: Graph | null = space === 'tree' ? tree.g : space === 'circle' ? CIRCLE : null;
  const st = useMemo(() => (graph ? spanningTree(graph, 0) : null), [graph]);
  const loops = graph ? cycleRank(graph) : 0;

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!region || (e.type === 'pointermove' && e.buttons === 0)) return;
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || !box.width) return;
    const x = ((e.clientX - box.left) / box.width) * 2.2 - 1.1;
    const y = -(((e.clientY - box.top) / box.height) * 2.2 - 1.1);
    if (Number.isFinite(x) && Number.isFinite(y)) setCentre([Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]);
  };

  const grow = () => {
    const g: Graph = { pts: tree.g.pts.slice(), edges: tree.g.edges.slice() };
    const heading = tree.heading.slice();
    let a = (seed * 7919 + g.pts.length * 104729) >>> 0;
    const rand = () => {
      a = (a * 1664525 + 1013904223) >>> 0;
      return a / 4294967296;
    };
    if (g.pts.length < 40) growBranch(g, heading, rand);
    setTree({ g, heading, extra: tree.extra });
  };
  const closeLoop = () => {
    const g: Graph = { pts: tree.g.pts.slice(), edges: tree.g.edges.slice() };
    const has = (i: number, j: number) => g.edges.some(([p, q]) => (p === i && q === j) || (p === j && q === i));
    // Join the two closest vertices that are not yet joined.
    let best: [number, number] | null = null;
    let bd = Infinity;
    for (let i = 0; i < g.pts.length; i++)
      for (let j = i + 1; j < g.pts.length; j++) {
        if (has(i, j)) continue;
        const d = Math.hypot(g.pts[i][0] - g.pts[j][0], g.pts[i][1] - g.pts[j][1]);
        if (d < bd) {
          bd = d;
          best = [i, j];
        }
      }
    if (best && tree.extra < 4) {
      g.edges.push(best);
      setTree({ g, heading: tree.heading, extra: tree.extra + 1 });
    }
  };

  // Drawing helpers.
  const poly = (p: Pt[]) => p.map((q) => `${q[0]},${-q[1]}`).join(' ');
  const moved = region ? region.map((q) => lerp(q, centre, s)) : [];

  const graphPieces = useMemo(() => {
    if (!graph || !st) return { tree: [] as Pt[][], loops: [] as Pt[][] };
    const treePolys = st.treeEdges.map((e) => Array.from({ length: 9 }, (_, k) => shrinkTreePoint(graph, st, e, k / 8, s)));
    // Edges outside the tree stay joined to their moving ends and bulge into petals as the ends meet.
    const loopPolys = st.extraEdges.map((e, idx) => {
      const [a, b] = graph.edges[e];
      const pa = shrinkVertex(graph, st, a, s);
      const pb = shrinkVertex(graph, st, b, s);
      const root = graph.pts[st.root];
      const ang = Math.PI / 2 + (idx - (st.extraEdges.length - 1) / 2) * 0.9;
      const R = 0.75;
      const c1 = lerp(lerp(graph.pts[a], graph.pts[b], 1 / 3), [root[0] + R * Math.cos(ang - 0.45), root[1] + R * Math.sin(ang - 0.45)], s);
      const c2 = lerp(lerp(graph.pts[a], graph.pts[b], 2 / 3), [root[0] + R * Math.cos(ang + 0.45), root[1] + R * Math.sin(ang + 0.45)], s);
      return Array.from({ length: 25 }, (_, k) => {
        const t = k / 24;
        const u = 1 - t;
        return [u * u * u * pa[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * pb[0], u * u * u * pa[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * pb[1]] as Pt;
      });
    });
    return { tree: treePolys, loops: loopPolys };
  }, [graph, st, s]);

  let callout: string;
  if (region) {
    if (!centreInside) callout = 'Put the centre inside the region: a contraction has to end at a point of the space.';
    else if (leaving.length === 0)
      callout = `Every point slides straight to the centre without leaving the ${space}: H(x, s) = (1 − s)x + s·c is a contraction. The region is star-shaped about this centre${space === 'disc' ? ', as it is about any of its points' : ''}.`;
    else
      callout = `${leaving.length} sample points (rose) would leave the ${space} on their straight way to the centre. ${
        ker.length ? 'Move the centre into the emerald kernel and none do.' : 'No centre works for the crescent: its kernel is empty. Yet it is still contractible, by bending it round first. Star-shaped is enough, not necessary.'
      }`;
  } else if (space === 'circle') callout = 'Shrink the arc that is a spanning tree and one edge is left over: it becomes a loop at the root that cannot be pulled tight. The circle is not contractible, a fact that needs proof (see The Fundamental Group).';
  else if (loops === 0) callout = `A tree with ${graph?.edges.length ?? 0} edges: every point slides back along its branch to the root, so the tree is contractible. Grow it as much as you like; it stays contractible.`;
  else callout = `The new edge closes ${loops === 1 ? 'a loop' : `${loops} loops`} (E − V + 1 = ${loops}). Shrinking the spanning tree leaves ${loops === 1 ? 'that edge' : 'those edges'} as ${loops === 1 ? 'a petal' : 'petals'} at the root, and no further shrinking can remove ${loops === 1 ? 'it' : 'them'}.`;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_14rem]">
        <div className="p-3">
          <svg
            ref={svgRef}
            viewBox="-1.1 -1.1 2.2 2.2"
            width="100%"
            style={{ maxWidth: 400, display: 'block', margin: '0 auto', touchAction: 'none' }}
            role="img"
            aria-label={`A ${space} being contracted to a point. ${region ? 'Drag to move the centre.' : ''}`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              pick(e);
            }}
            onPointerMove={pick}
          >
            <rect x={-1.1} y={-1.1} width={2.2} height={2.2} fill={INK.background} rx={0.04} />
            {region && (
              <>
                <polygon points={poly(region)} fill={INK.space} fillOpacity={0.12} stroke={INK.space} strokeOpacity={0.5} strokeWidth={0.01} />
                {ker.length > 2 && <polygon points={poly(ker)} fill={INK.open} fillOpacity={0.25} stroke={INK.open} strokeWidth={0.008} />}
                <polygon points={poly(moved)} fill={INK.space} fillOpacity={0.3} stroke={INK.space} strokeWidth={0.02} />
                {leaving.map((q, k) => (
                  <circle key={k} cx={q[0] + (centre[0] - q[0]) * s} cy={-(q[1] + (centre[1] - q[1]) * s)} r={0.018} fill={INK.closed} />
                ))}
                <circle cx={centre[0]} cy={-centre[1]} r={0.04} fill={INK.highlight} />
              </>
            )}
            {graph && (
              <>
                {graphPieces.tree.map((pl, k) => (
                  <polyline key={k} points={poly(pl)} fill="none" stroke={INK.space} strokeWidth={0.025} strokeLinecap="round" />
                ))}
                {graphPieces.loops.map((pl, k) => (
                  <polyline key={`l${k}`} points={poly(pl)} fill="none" stroke={INK.closed} strokeWidth={0.025} strokeLinecap="round" />
                ))}
                {graph.pts.map((_, v) => {
                  const q = shrinkVertex(graph, st!, v, s);
                  return <circle key={v} cx={q[0]} cy={-q[1]} r={v === 0 ? 0.04 : 0.022} fill={v === 0 ? INK.highlight : INK.text} />;
                })}
              </>
            )}
          </svg>
        </div>
        <div className="grid grid-cols-3 content-start gap-3 p-4 md:grid-cols-1">
          <DemoStat value={s.toFixed(2)} label="Time s" />
          {region ? (
            <DemoStat value={leaving.length} label="Points that would leave" alarming={leaving.length > 0} />
          ) : (
            <DemoStat value={`${graph?.edges.length ?? 0} − ${graph?.pts.length ?? 0} + 1 = ${loops}`} label="Loops: E − V + 1" alarming={loops > 0} />
          )}
          <DemoStat value={region ? (ker.length > 2 ? 'yes' : 'no') : loops === 0 ? 'yes' : 'no'} label={region ? 'Star-shaped about some point' : 'Contractible'} tone={region ? (ker.length > 2 ? 'emerald' : 'amber') : loops === 0 ? 'emerald' : 'rose'} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Space" options={SPACES} value={space} onValueChange={(v) => { setSpace(v); setS(0); }} />
        <LabeledSlider label="Contract" value={Math.round(s * 100)} displayValue={s.toFixed(2)} min={0} max={100} onValueChange={(v) => setS(v / 100)} />
        {space === 'tree' && (
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={grow} disabled={tree.g.pts.length >= 40}>
              Grow a branch
            </ActionButton>
            <ActionButton onClick={closeLoop} disabled={tree.extra >= 4}>
              Close a loop
            </ActionButton>
            <ActionButton
              onClick={() => {
                const sd = seed + 1;
                setSeed(sd);
                setTree(makeTree(sd));
              }}
            >
              New tree
            </ActionButton>
          </div>
        )}
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          {region
            ? 'The emerald region is the kernel: the centres the region is star-shaped about, computed by cutting the plane down to the inner side of every edge.'
            : 'Each point of the tree moves back along its own branch, to the point (1 − s) times as far from the yellow root. Edges that close loops are drawn in rose.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const CIRCLE: Graph = circleGraph();

function circleGraph(): Graph {
  const n = 16;
  return {
    pts: Array.from({ length: n }, (_, k) => [0.7 * Math.cos(-Math.PI / 2 + (2 * Math.PI * k) / n), 0.7 * Math.sin(-Math.PI / 2 + (2 * Math.PI * k) / n)] as Pt),
    edges: Array.from({ length: n }, (_, k) => [k, (k + 1) % n] as [number, number]),
  };
}
