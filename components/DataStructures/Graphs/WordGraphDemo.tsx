'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { seededRng } from '@/lib/algorithms/core/random';
import { adjacencyLists, bfsCost, wordGraph } from '@/lib/data-structures/graphs';
import { aliceWords } from '@/lib/data-structures/trie';
import { INK } from '../shared/palette';

/** Breadth-first search on the graph of neighbouring words in Alice, with the entries read in each form counted. */
export function WordGraphDemo() {
  const [from, setFrom] = useState('rabbit');
  const [to, setTo] = useState('marmalade');
  const [seed, setSeed] = useState(1);
  const { graph, labels, adj, id } = useMemo(() => {
    const g = wordGraph(aliceWords());
    return { ...g, adj: adjacencyLists(g.graph), id: new Map(g.labels.map((w, i) => [w, i])) };
  }, []);
  const clean = (w: string) => w.trim().toLowerCase().replace(/'/g, '’');
  const s = id.get(clean(from));
  const t = id.get(clean(to));
  const lists = useMemo(() => (s === undefined ? null : bfsCost('lists', graph, s)), [graph, s]);
  const matrix = useMemo(() => (s === undefined ? null : bfsCost('matrix', graph, s)), [graph, s]);
  const path = useMemo(() => {
    if (!lists || t === undefined || lists.dist[t] < 0) return [];
    // Walk back from the target, each time to a neighbour one step nearer the start.
    const out = [t];
    while (lists.dist[out[0]] > 0) out.unshift(adj[out[0]].find((v) => lists.dist[v] === lists.dist[out[0]] - 1)!);
    return out;
  }, [lists, t, adj]);
  const rings: number[] = [];
  for (const d of lists?.dist ?? []) if (d >= 0) rings[d] = (rings[d] ?? 0) + 1;
  const n = graph.n;
  const m = graph.edges.length;
  const pick = () => {
    const rng = seededRng(seed * 41);
    setSeed((x) => x + 1);
    setFrom(labels[Math.floor(rng() * n)]);
    setTo(labels[Math.floor(rng() * n)]);
  };
  const err = (i: number | undefined) => (i === undefined ? 'not a word of chapter one' : null);
  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="flex min-h-[40px] flex-wrap items-center gap-1.5 text-sm">
          {path.map((v, i) => (
            <React.Fragment key={v}>
              {i > 0 && <span style={{ color: INK.pointer }}>–</span>}
              <button type="button" onClick={() => setFrom(labels[v])} className="rounded px-2 py-0.5 font-semibold" style={{ background: i === 0 ? INK.current : i === path.length - 1 ? INK.done : INK.item, color: INK.background }} aria-label={`Start from ${labels[v]}`}>
                {labels[v]}
              </button>
            </React.Fragment>
          ))}
          {!path.length && <span style={{ color: INK.dim }}>Type two words of the chapter to join them.</span>}
        </div>
        <PixelSvg height={30 + Math.max(4, rings.length) * 24} label="How many words lie at each distance from the start">
          {(w) => {
            const top = Math.max(1, ...rings);
            return (
              <g>
                <text x={0} y={13} fontSize={FONT.label} fill={INK.text}>
                  words at each distance from the start
                </text>
                {rings.map((c, d) => (
                  <g key={d}>
                    <text x={14} y={24 + d * 24 + 14} textAnchor="middle" fontSize={11} fill={INK.dim}>
                      {d}
                    </text>
                    <rect x={28} y={24 + d * 24} width={Math.max(2, (c / top) * (w - 76))} height={19} rx={2} fill={path.length && d === path.length - 1 ? INK.done : INK.item} />
                    <text x={34 + Math.max(2, (c / top) * (w - 76))} y={24 + d * 24 + 14} fontSize={11} fill={INK.text}>
                      {c}
                    </text>
                  </g>
                ))}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <TextField label="From" value={from} onChange={setFrom} error={err(s)} maxLength={30} />
          <TextField label="To" value={to} onChange={setTo} error={err(t)} maxLength={30} />
        </div>
        <ActionButton onClick={pick}>Two random words</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={lists ? lists.reads.toLocaleString('en-US') : '–'} label="entries read, lists" tone="emerald" />
          <DemoStat value={matrix ? matrix.reads.toLocaleString('en-US') : '–'} label="cells read, matrix" />
          <DemoStat value={lists && matrix ? `${(matrix.reads / Math.max(1, lists.reads)).toFixed(0)}×` : '–'} label="matrix ÷ lists" />
        </div>
        <DemoCallout>
          {lists && s !== undefined
            ? `${path.length ? `“${labels[s]}” reaches “${labels[t!]}” in ${path.length - 1} step${path.length === 2 ? '' : 's'}. ` : ''}Searching the whole graph of ${n} words and ${m.toLocaleString('en-US')} links reads every list entry once, ${lists.reads.toLocaleString('en-US')} in all. The matrix makes the same search read a row of ${n} cells for each word, of which on average ${((2 * m) / n).toFixed(1)} hold a link.`
            : 'Type a word from the chapter, such as alice, bottle or curious.'}
        </DemoCallout>
        <DemoNote>Two words are joined if one directly follows the other anywhere in chapter one of Alice’s Adventures in Wonderland (Project Gutenberg eBook 11, public domain), ignoring punctuation.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
