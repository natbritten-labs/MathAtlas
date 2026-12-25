'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { searchOrder } from '@/lib/coloring-plane/exhaustive';
import { induced, neighbors } from '@/lib/coloring-plane/graph';
import { namedGraph } from '@/lib/coloring-plane/jobs';
import { Board, Caption, GraphView, Panels, PixelSvg, plural } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const CASES = {
  spindle: { graph: 'spindle', k: 3, label: 'Spindle, three colors' },
  golomb: { graph: 'golomb', k: 3, label: 'Golomb, three colors' },
  four: { graph: 'spindle', k: 4, label: 'Spindle, four colors' },
} as const;
type Case = keyof typeof CASES;
interface Node { colors: number[]; parent: number }

/** All colorings of the first few points, as a tree: each branch gives one more point a color. */
function grow(name: Case): { order: number[]; rows: Node[][] } {
  const { graph, k } = CASES[name];
  const g = namedGraph(graph);
  const order = searchOrder(g);
  const place = new Map(order.map((v, i) => [v, i]));
  const adj = neighbors(g);
  const rows: Node[][] = [[{ colors: [], parent: -1 }]];
  for (const v of order)
    rows.push(rows[rows.length - 1].flatMap((node, parent) => {
      const next = Math.max(-1, ...node.colors) + 1;
      return Array.from({ length: Math.min(k, next + 1) }, (_, c) => c)
        .filter((c) => !adj[v].some((w) => node.colors[place.get(w)!] === c))
        .map((c) => ({ colors: [...node.colors, c], parent }));
    }));
  return { order, rows };
}

export function SurvivingColorings() {
  const [name, setName] = useState<Case>('spindle');
  const [level, setLevel] = useState(5);
  const { order, rows } = useMemo(() => grow(name), [name]);
  const at = Math.min(level, order.length);
  const g = namedGraph(CASES[name].graph);
  const shown = rows[at][0]?.colors ?? null;
  const colors = Array<number>(g.n).fill(-1);
  shown?.forEach((c, i) => { colors[order[i]] = c; });
  const piece = induced(g, order.slice(0, at));
  const k = CASES[name].k;
  const last = rows.findIndex((r) => !r.length);
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>{shown ? `The first ${plural(at, 'point')}, in one coloring that is still alive` : `The first ${plural(at, 'point')}. No coloring is left`}</Caption>
            <GraphView g={piece} colors={order.slice(0, at).map((v) => colors[v])} height={260} label={`The first ${at} points of the graph`} radius={12} />
          </div>
          <div>
            <Caption>Every coloring with {k} colors, one row for each new point</Caption>
            <PixelSvg height={260} label={`A tree with ${rows.slice(0, at + 1).map((r) => r.length).join(', ')} colorings in its rows`}>
              {(w, h) => {
                const x = (r: number, i: number) => ((i + 0.5) / Math.max(1, rows[r].length)) * w;
                const y = (r: number) => 14 + (r / order.length) * (h - 28);
                const size = (r: number) => Math.max(1.6, Math.min(7, (w / rows[r].length) * 0.38));
                return (
                  <g>
                    {rows.slice(1, at + 1).flatMap((row, r) => row.map((n, i) => <line key={`${r}-${i}`} x1={x(r, n.parent)} y1={y(r)} x2={x(r + 1, i)} y2={y(r + 1)} stroke={INK.faint} />))}
                    {rows.slice(0, at + 1).flatMap((row, r) => row.map((n, i) => <circle key={`c${r}-${i}`} cx={x(r, i)} cy={y(r)} r={size(r)} fill={r ? PAINTS[n.colors[r - 1]] : INK.picked} />))}
                    {last > 0 && at >= last && <text x={w / 2} y={y(last) - 4} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK.bad}>nothing survives</text>}
                  </g>
                );
              }}
            </PixelSvg>
          </div>
        </Panels>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Graph and colors" value={name} onValueChange={(n) => { setName(n); setLevel(5); }} options={(Object.keys(CASES) as Case[]).map((c) => ({ value: c, label: CASES[c].label }))} />
        <LabeledSlider label="Points placed" value={at} min={1} max={order.length} onValueChange={setLevel} />
        <DemoStat value={rows[at].length} label={`colorings of these ${plural(at, 'point')}, not counting renamed ones`} alarming={!rows[at].length} />
        <DemoCallout tone={rows[at].length ? undefined : 'rose'}>
          {rows[at].length
            ? at === order.length
              ? <>The tree reaches the last point with {plural(rows[at].length, 'coloring')} alive. A tree that never dies out, row after row forever, has a path that goes on forever: that path is a coloring of all the points.</>
              : <>{plural(rows[at].length, 'coloring')} so far. Each new point must avoid the colors of its neighbors, so some branches stop and others split.</>
            : <>Every branch has ended after {plural(last, 'point')}. A tree with finite rows can only fail this way, at some definite row. So if a color count fails, a finite piece shows it.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
