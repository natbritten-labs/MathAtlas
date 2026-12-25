'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { indexOfEdge, withEdge, withoutEdge } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { countSpanningTrees, laplacian, listSpanningTrees } from '@/lib/graph-theory/trees';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, big, count, cssPoint, letter, percent, piece, several, useCanvas, usePositions } from '../shared/kit';

const LIMIT = 1300;
const PRESETS = {
  k4: ['K4', () => P.complete(4)],
  house: ['Wheel', () => P.wheel(6)],
  k5: ['K5', () => P.complete(5)],
  k33: ['K3,3', () => P.bipartite(3, 3)],
  cube: ['Cube', () => P.hypercube(3)],
  k6: ['K6', () => P.complete(6)],
} as const;
type Preset = keyof typeof PRESETS;

export function KirchhoffCount() {
  const [preset, setPreset] = useState<Preset | ''>('house');
  const [graph, setGraph] = useState(() => P.wheel(6).graph);
  const { at, set, move } = usePositions(() => P.wheel(6).at);
  const [out, setOut] = useState(0);
  const [tree, setTree] = useState(7);
  const [must, setMust] = useState(-1);
  const [draw, setDraw] = useState(false);
  const trees = useMemo(() => listSpanningTrees(graph, LIMIT), [graph]);
  const total = countSpanningTrees(graph, Math.min(out, graph.n - 1));
  const L = laplacian(graph);
  const all = BigInt(trees.length) === total;
  const shown = useMemo(() => (must >= 0 ? trees.filter((t) => t.includes(must)) : trees), [trees, must]);
  const picked = shown.length ? shown[tree % shown.length] : null;
  const choose = (k: Preset) => {
    const d = PRESETS[k][1]();
    setPreset(k);
    setGraph(d.graph);
    set(d.at);
    setMust(-1);
    setOut(0);
    setTree(0);
  };
  const layout = (w: number, h: number) => {
    const many = Math.max(1, shown.length);
    let cols = 1;
    while (((w - 8) / cols) * Math.ceil(many / cols) > h - 8) cols++;
    return { cols, s: Math.min(96, (w - 8) / cols) };
  };
  const canvas = useCanvas((ctx, w, h) => {
    const { cols, s } = layout(w, h);
    const left = (w - cols * s) / 2;
    shown.forEach((t, i) => {
      const [x, y] = [left + ((i % cols) + 0.5) * s, 4 + (Math.floor(i / cols) + 0.5) * s];
      const r = s * 0.4;
      if (picked === t) {
        ctx.fillStyle = INK.pickSoft;
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
      ctx.strokeStyle = picked === t ? INK.pick : piece(0);
      ctx.lineWidth = s > 40 ? 2.5 : s > 20 ? 1.6 : 1;
      ctx.beginPath();
      for (const k of t) {
        const [a, b] = graph.edges[k];
        ctx.moveTo(x + r * at[a][0], y + r * at[a][1]);
        ctx.lineTo(x + r * at[b][0], y + r * at[b][1]);
      }
      ctx.stroke();
    });
  }, [shown, at, graph, picked]);
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <GraphBoard
          graph={graph}
          at={at}
          square
          onMove={draw ? undefined : move}
          onVertex={draw ? undefined : setOut}
          onEdge={(k) => (draw ? (setGraph(withoutEdge(graph, k)), setPreset(''), setMust(-1)) : setMust(must === k ? -1 : k))}
          onLink={draw ? (a, b) => { const k = indexOfEdge(graph, a, b); setGraph(k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b)); setPreset(''); setMust(-1); } : undefined}
          node={(v) => ({ label: letter(v), r: 13, fill: v === out ? INK.other : INK.node })}
          edge={(k) => (picked?.includes(k) ? { colour: k === must ? INK.warn : INK.pick, width: 5 } : k === must ? { colour: INK.warn, width: 4 } : { width: 1.6, dash: [4, 5] })}
          className="h-[320px] sm:h-[420px]"
          label="The graph, with one of its spanning trees."
        />
        <canvas
          ref={canvas}
          role="img"
          aria-label={`${count(shown.length)} spanning trees, drawn small.`}
          onClick={(e) => {
            const [px, py] = cssPoint(e);
            const { cols, s } = layout(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            const i = Math.floor((py - 4) / s) * cols + Math.floor((px - (e.currentTarget.clientWidth - cols * s) / 2) / s);
            if (i >= 0 && i < shown.length) setTree(i);
          }}
          className="block h-[320px] w-full cursor-pointer sm:h-[420px]"
          style={{ background: INK.background }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Graph" value={preset as Preset} onValueChange={choose} options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k][0] }))} />
          <OptionGroup aria-label="Tool" value={draw ? 'draw' : 'look'} onValueChange={(v) => setDraw(v === 'draw')} options={[{ value: 'look', label: 'Look' }, { value: 'draw', label: 'Change edges' }]} />
          <ActionButton onClick={() => setTree((t) => (t + 1) % Math.max(1, shown.length))} disabled={shown.length < 2}>Next tree</ActionButton>
        </div>
        <div className="overflow-x-auto">
          <table className="mx-auto border-separate border-spacing-0.5 font-mono text-sm tabular-nums" aria-label="Laplacian matrix">
            <tbody>
              {L.map((r, i) => (
                <tr key={i}>
                  {r.map((v, j) => (
                    <td key={j} className="h-7 w-8 rounded text-center" style={{ opacity: i === out || j === out ? 0.25 : 1, textDecoration: i === out || j === out ? 'line-through' : undefined, background: i === j ? 'rgba(45, 212, 191, 0.2)' : v ? 'rgba(148, 163, 184, 0.16)' : undefined }}>
                      {v < 0 ? `−${-v}` : v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={big(total)} label={`determinant without row and column ${letter(out)}`} />
          <DemoStat value={all ? count(trees.length) : `over ${count(trees.length)}`} label="trees found by listing them" />
          <DemoStat value={must >= 0 && all && trees.length ? percent(shown.length / trees.length, 1) : '—'} label="of the trees use the rose edge" />
        </div>
        <DemoCallout>
          {total === BigInt(0)
            ? 'The graph is in pieces, so no tree can span it, and the determinant is 0.'
            : `The table has the degrees on its diagonal and −1 wherever two vertices are joined. Cross out a row and its column, take the determinant, and out comes the number of spanning trees. Tap another vertex to cross out its row instead: the answer is still ${big(total)}.`}
          {must >= 0 && all && total !== BigInt(0) && ` ${several(shown.length, 'tree uses', 'trees use')} the edge ${graph.edges[must].map(letter).join('')}. If every edge were a wire of one ohm, ${percent(shown.length / trees.length, 1)} of an ohm would also be the resistance between its ends.`}
          {must < 0 && total !== BigInt(0) && ' Tap an edge to keep only the trees that use it.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
