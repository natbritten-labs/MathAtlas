'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import {
  enumerateChains,
  enumerateCycles,
  greedyTransplants,
  maxTransplants,
  randomPool,
  subPool,
  type Exchange,
} from '@/lib/auctions-and-market-design/kidney';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';

/**
 * A pool of incompatible patient–donor pairs drawn as a directed graph: an
 * arrow from pair i to pair j means i's donor can give to j's patient. The
 * solver enumerates every allowed cycle and chain and finds the set with
 * the most transplants exactly. Click a pair to take it out of the pool.
 */

const SIZE = 360;
const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;
const GREEDY = '#fb923c';

export function KidneySolver() {
  const [pairs, setPairs] = useState(12);
  const [altruists, setAltruists] = useState(1);
  const [cycleLen, setCycleLen] = useState(3);
  const [chainLen, setChainLen] = useState(3);
  const [seed, setSeed] = useState(3);
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [showGreedy, setShowGreedy] = useState(false);

  const drawn = useMemo(() => randomPool(mulberry32(seed * 131 + pairs * 7 + altruists), pairs, altruists), [seed, pairs, altruists]);

  const solved = useMemo(() => {
    const sub = subPool(drawn.pool, drawn.edges, removed);
    const ex = [...(cycleLen >= 2 ? enumerateCycles(sub.pool, sub.edges, cycleLen) : []), ...(chainLen >= 1 ? enumerateChains(sub.pool, sub.edges, chainLen) : [])];
    const exact = maxTransplants(sub.pool, ex);
    const greedy = greedyTransplants(sub.pool, ex);
    // map exchanges back to the drawn pool's ids
    const back = (e: Exchange): Exchange => ({ ...e, nodes: e.nodes.map((k) => sub.original[k]) });
    return { exact: { ...exact, exchanges: exact.exchanges.map(back) }, greedy: { ...greedy, exchanges: greedy.exchanges.map(back) }, count: ex.length };
  }, [drawn, removed, cycleLen, chainLen]);

  const shown = showGreedy ? solved.greedy : solved.exact;
  const color = showGreedy ? GREEDY : INK.good;

  // layout: pairs on a circle, altruists in the middle
  const { pool, edges } = drawn;
  const pairIds = pool.filter((p) => !p.altruist).map((p) => p.id);
  const altIds = pool.filter((p) => p.altruist).map((p) => p.id);
  const pos = new Map<number, [number, number]>();
  pairIds.forEach((id, k) => {
    const a = (2 * Math.PI * k) / pairIds.length - Math.PI / 2;
    // rounded so the server and browser render identical coordinates
    pos.set(id, [Math.round((SIZE / 2 + 148 * Math.cos(a)) * 10) / 10, Math.round((SIZE / 2 + 148 * Math.sin(a)) * 10) / 10]);
  });
  altIds.forEach((id, k) => pos.set(id, [SIZE / 2 + (k - (altIds.length - 1) / 2) * 60, SIZE / 2]));

  // directed edges used by the shown solution
  const used = new Set<string>();
  const receiving = new Set<number>();
  for (const e of shown.exchanges) {
    const nodes = e.nodes;
    for (let k = 0; k + 1 < nodes.length; k++) used.add(`${nodes[k]}>${nodes[k + 1]}`);
    if (e.kind === 'cycle') used.add(`${nodes[nodes.length - 1]}>${nodes[0]}`);
    nodes.forEach((v, k) => (e.kind === 'cycle' || k > 0) && receiving.add(v));
  }
  const R = 15;
  const arrow = (a: number, b: number, on: boolean) => {
    const [x1, y1] = pos.get(a)!;
    const [x2, y2] = pos.get(b)!;
    const d = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / d;
    const uy = (y2 - y1) / d;
    // bend slightly so i→j and j→i do not overlap
    const mx = (x1 + x2) / 2 - uy * 10;
    const my = (y1 + y2) / 2 + ux * 10;
    return (
      <path
        key={`${a}>${b}`}
        d={`M ${(x1 + ux * R).toFixed(1)} ${(y1 + uy * R).toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${(x2 - ux * (R + 3)).toFixed(1)} ${(y2 - uy * (R + 3)).toFixed(1)}`}
        fill="none"
        stroke={on ? color : 'rgba(148,163,184,0.18)'}
        strokeWidth={on ? 2.6 : 1}
        markerEnd={on ? `url(#kx-head-${showGreedy ? 'g' : 'e'})` : 'url(#kx-head-dim)'}
      />
    );
  };

  const nPairs = pairIds.filter((id) => !removed.has(id)).length;
  const gap = solved.exact.transplants - solved.greedy.transplants;

  return (
    <DemoFrame>
      <div className="flex justify-center p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[460px]" role="img" aria-label={`A pool of ${nPairs} pairs; the solver finds ${solved.exact.transplants} transplants`}>
          <defs>
            {[
              ['e', INK.good],
              ['g', GREEDY],
              ['dim', 'rgba(148,163,184,0.35)'],
            ].map(([k, c]) => (
              <marker key={k} id={`kx-head-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill={c} />
              </marker>
            ))}
          </defs>
          {pool.flatMap((a) =>
            pool.map((b) => (edges[a.id][b.id] && !removed.has(a.id) && !removed.has(b.id) && !used.has(`${a.id}>${b.id}`) ? arrow(a.id, b.id, false) : null))
          )}
          {[...used].map((k) => {
            const [a, b] = k.split('>').map(Number);
            return arrow(a, b, true);
          })}
          {pool.map((p) => {
            const [x, y] = pos.get(p.id)!;
            const out = removed.has(p.id);
            const gets = receiving.has(p.id);
            return (
              <g
                key={p.id}
                onClick={() =>
                  setRemoved((s) => {
                    const t = new Set(s);
                    if (t.has(p.id)) t.delete(p.id);
                    else t.add(p.id);
                    return t;
                  })
                }
                style={{ cursor: 'pointer' }}
                opacity={out ? 0.25 : 1}
              >
                {p.altruist ? (
                  <rect x={x - R} y={y - R} width={2 * R} height={2 * R} rx={4} fill="rgba(251,191,36,0.2)" stroke={INK.you} strokeWidth={2} />
                ) : (
                  <circle cx={x} cy={y} r={R} fill={gets ? 'rgba(52,211,153,0.25)' : 'rgba(148,163,184,0.1)'} stroke={gets ? color : p.pra >= 0.9 ? INK.bad : INK.muted} strokeWidth={gets ? 2.4 : 1.4} />
                )}
                <text x={x} y={y - 2} textAnchor="middle" fontSize="8.5" fill={INK.text}>
                  {p.altruist ? 'giver' : `P ${p.patient}`}
                </text>
                <text x={x} y={y + 8} textAnchor="middle" fontSize="8.5" fill={INK.muted}>
                  D {p.donor}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${solved.exact.transplants} of ${nPairs}`} label="patients transplanted, exact maximum" tone="emerald" />
          <DemoStat value={solved.greedy.transplants} label="greedy: longest exchange first" alarming={gap > 0} />
          <DemoStat value={solved.count.toLocaleString('en-US')} label="cycles and chains to choose from" />
          <DemoStat value={solved.exact.nodesVisited.toLocaleString('en-US')} label="sets of pairs the exact search visited" />
        </div>
        <DemoCallout>
          {solved.exact.transplants === 0 ? (
            <>
              No cycle or chain is possible: no group of these pairs can all give and all receive. Allow longer cycles, add an
              altruistic giver, or draw a new pool.
            </>
          ) : showGreedy && gap > 0 ? (
            <>
              Grabbing the longest exchange first (orange) gets only {solved.greedy.transplants}: it uses pairs that two shorter
              exchanges needed. The exact solver finds {solved.exact.transplants}, {gap} more people transplanted from the same
              pool.
            </>
          ) : (
            <>
              The green arrows are the best possible set: {plural(solved.exact.exchanges.filter((e) => e.kind === 'cycle').length, 'cycle')}{' '}
              and {plural(solved.exact.exchanges.filter((e) => e.kind === 'chain').length, 'chain')}, {solved.exact.transplants} transplants.
              {gap > 0 ? ` A greedy choice would manage only ${solved.greedy.transplants}; toggle it to see why.` : ' Here greedy happens to match it; draw new pools to find one where it does not.'}{' '}
              Rose-rimmed patients are highly sensitised and rarely have an arrow in.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Patient–donor pairs" value={pairs} min={4} max={18} onValueChange={(v) => { setPairs(v); setRemoved(new Set()); }} />
          <LabeledSlider label="Altruistic givers (start chains)" value={altruists} min={0} max={2} onValueChange={(v) => { setAltruists(v); setRemoved(new Set()); }} />
          <LabeledSlider label="Longest cycle (operations at once)" value={cycleLen} min={2} max={4} onValueChange={setCycleLen} />
          <LabeledSlider label="Longest chain (pairs)" value={chainLen} displayValue={chainLen === 0 ? 'no chains' : chainLen} min={0} max={4} onValueChange={setChainLen} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setSeed((s) => s + 1);
              setRemoved(new Set());
            }}
          >
            Draw a new pool
          </ActionButton>
          <ToggleButton pressed={showGreedy} onPressedChange={setShowGreedy}>
            Show the greedy choice
          </ToggleButton>
          {removed.size > 0 && <ActionButton onClick={() => setRemoved(new Set())}>Put everyone back</ActionButton>}
        </div>
        <DemoNote>
          P is the patient’s blood type, D the donor’s. Blood types follow rough US frequencies; 10% of patients are highly sensitised
          and react to 90% of donors. The solver is exact: it remembers the best answer for every set of pairs already decided.
          Click a pair to remove it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
