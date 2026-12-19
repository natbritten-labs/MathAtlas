'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { kruskal, mstClusters, neighbourGraph, type Point } from '@/lib/algorithms/core/mst';
import { seededRng } from '@/lib/algorithms/core/random';
import { INK } from '../shared/palette';
import { PointBoard } from '../shared/PointBoard';

const CLUSTER_COLOURS = ['#818cf8', '#fbbf24', '#38bdf8', '#c084fc', '#a3e635', '#f472b6', '#fb923c', '#2dd4bf'];

/** `blobs` groups of points scattered around random centres, plus the group each came from. */
function blobPoints(seed: number, blobs: number, per: number): { points: Point[]; source: number[] } {
  const rng = seededRng(seed);
  const centres: Point[] = [];
  for (let tries = 0; centres.length < blobs && tries < 500; tries++) {
    const c = { x: 0.12 + 0.76 * rng(), y: 0.15 + 0.7 * rng() };
    if (centres.every((d) => Math.hypot(c.x - d.x, c.y - d.y) > 0.3) || tries > 400) centres.push(c);
  }
  const points: Point[] = [];
  const source: number[] = [];
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
  centres.forEach((c, b) => {
    for (let i = 0; i < per; i++) {
      points.push({ x: Math.min(1, Math.max(0, c.x + 0.055 * gauss())), y: Math.min(1, Math.max(0, c.y + 0.07 * gauss())) });
      source.push(b);
    }
  });
  return { points, source };
}

/**
 * Clustering with a minimum spanning tree: build the tree, then delete its k − 1 longest edges.
 * What is left falls into k groups (single-linkage clustering). A line of points between two
 * groups shows the method's weakness: it chains through any bridge.
 */
export function ClusterDemo() {
  const [blobs, setBlobs] = useState(4);
  const [seed, setSeed] = useState(7);
  const [data, setData] = useState(() => blobPoints(7, 4, 9));
  const [k, setK] = useState(4);
  const [bridged, setBridged] = useState(false);
  const n = data.points.length;
  const edges = useMemo(() => neighbourGraph(data.points, 5), [data]);
  const tree = useMemo(() => new Set(kruskal(n, edges).tree), [edges, n]);
  const { label, cut } = useMemo(() => mstClusters(n, edges, k), [edges, n, k]);
  const cutSet = new Set(cut);

  // Do the found groups match the groups the points were drawn from (ignoring bridge points)?
  const matches = useMemo(() => {
    const blobOf = new Map<number, number>();
    const labelOf = new Map<number, number>();
    for (let i = 0; i < n; i++) {
      const s = data.source[i];
      if (s < 0) continue;
      if (blobOf.has(label[i]) && blobOf.get(label[i]) !== s) return false;
      if (labelOf.has(s) && labelOf.get(s) !== label[i]) return false;
      blobOf.set(label[i], s);
      labelOf.set(s, label[i]);
    }
    return true;
  }, [data, label, n]);
  const sizes = new Array<number>(k).fill(0);
  label.forEach((l) => sizes[l]++);
  const singles = sizes.filter((s) => s === 1).length;

  const fresh = (b: number, s: number) => {
    setData(blobPoints(s, b, Math.round(36 / b)));
    setBridged(false);
  };
  const addBridge = () => {
    if (bridged) return;
    // A line of points from the centre of group 0 to the centre of group 1.
    const centre = (b: number) => {
      const ps = data.points.filter((_, i) => data.source[i] === b);
      return { x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length };
    };
    const a = centre(0);
    const b = centre(1);
    const steps = Math.max(2, Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 0.045));
    const extra: Point[] = [];
    for (let i = 1; i < steps; i++) extra.push({ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps });
    setData({ points: [...data.points, ...extra], source: [...data.source, ...extra.map(() => -1)] });
    setBridged(true);
  };

  let callout: string;
  if (k === 1) callout = 'With one group nothing is cut: the emerald tree joins every point. Raise the number of groups to start cutting its longest edges.';
  else if (bridged && !matches)
    callout = `The bridge of evenly spaced points has no long edge in it, so the cuts fall elsewhere and two groups are fused through the bridge${singles ? `, while ${singles} stray point${singles === 1 ? '' : 's'} become groups of their own` : ''}. Single-linkage clustering chains through any trail of close points.`;
  else if (matches && k === blobs) callout = `Cutting the ${k - 1} longest tree edges (rose) recovers exactly the ${blobs} groups the points were drawn from.`;
  else if (k > blobs)
    callout = `Asking for ${k} groups when the points came from ${blobs} cuts ${k - 1} edges, so some groups split, usually by peeling off a stray point${singles ? ` (${singles} group${singles === 1 ? ' is' : 's are'} a single point here)` : ''}.`;
  else callout = `With ${k} groups for ${blobs} clumps, the closest clumps stay joined by their tree edge. The rose edges are the ${k - 1} longest in the tree.`;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <PointBoard
          points={data.points}
          mode="drag"
          onMove={(i, p) => setData((d) => ({ ...d, points: d.points.map((q, j) => (j === i ? p : q)) }))}
          fill={(i) => CLUSTER_COLOURS[label[i] % CLUSTER_COLOURS.length]}
          radius={5.5}
          height={(w) => Math.max(260, Math.min(400, w * 0.62))}
          label={`${n} points split into ${k} groups by cutting the minimum spanning tree`}
          under={(X, Y) =>
            [...tree].map((e) => {
              const { u, v } = edges[e];
              const isCut = cutSet.has(e);
              return (
                <line
                  key={e}
                  x1={X(data.points[u])}
                  y1={Y(data.points[u])}
                  x2={X(data.points[v])}
                  y2={Y(data.points[v])}
                  stroke={isCut ? INK.wrong : INK.done}
                  strokeWidth={isCut ? 2 : 1.6}
                  strokeOpacity={isCut ? 0.9 : 0.7}
                  strokeDasharray={isCut ? '4 4' : undefined}
                />
              );
            })
          }
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Number of groups, k" value={k} min={1} max={8} onValueChange={setK} />
        <LabeledSlider
          label="Clumps in new data"
          value={blobs}
          min={2}
          max={6}
          onValueChange={(b) => {
            setBlobs(b);
            fresh(b, seed);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              fresh(blobs, seed + 1);
              setSeed((s) => s + 1);
            }}
          >
            New points
          </ActionButton>
          <ActionButton onClick={addBridge} disabled={bridged}>
            Add a bridge between two clumps
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={n} label="points" />
          <DemoStat value={cut.length} label="tree edges cut" />
          <DemoStat value={bridged ? '–' : matches ? 'yes' : 'no'} label="matches the clumps?" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Emerald: the minimum spanning tree. Rose dashed: the tree edges cut. Drag points to move them; with the map focused, arrow keys nudge the ringed point and Space picks the next.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
