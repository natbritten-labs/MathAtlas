'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Game, matches, type Pairs } from '@/lib/logic/ef';
import type { World } from '@/lib/logic/model';
import { Board, Caption, FormulaText, INK, Key, PixelSvg, Presets, plural, pressable } from '../shared/kit';

type Edges = ReadonlySet<number>;
const edge = (a: number, b: number) => (a < b ? 10 * a + b : 10 * b + a);
const from = (...es: string[]): Edges => new Set(es.map((e) => edge(+e[0], +e[1])));
const EXAMPLES: Record<string, { n: number; a: Edges; b: Edges }> = {
  'one ring or two': { n: 6, a: from('01', '12', '23', '34', '45', '50'), b: from('01', '12', '20', '34', '45', '53') },
  'a path and a star': { n: 5, a: from('01', '12', '23', '34'), b: from('01', '02', '03', '04') },
  'one line removed': { n: 5, a: from('01', '12', '23', '34', '40'), b: from('01', '12', '23', '34') },
  'the same graph, redrawn': { n: 5, a: from('01', '12', '23', '34', '40'), b: from('02', '24', '41', '13', '30') },
};
const world = (n: number, es: Edges): World => ({ size: n, holds: (_, [x, y]) => x !== y && es.has(edge(x, y)) });
const MAX_ROUNDS = 4;

/** A matching of the points that keeps every line, found by trying them in turn. */
function isomorphism(n: number, a: Edges, b: Edges): number[] | null {
  const go = (m: number[]): number[] | null => {
    if (m.length === n) return m;
    for (let y = 0; y < n; y++) {
      if (m.includes(y) || m.some((z, i) => a.has(edge(i, m.length)) !== b.has(edge(z, y)))) continue;
      const out = go([...m, y]);
      if (out) return out;
    }
    return null;
  };
  return go([]);
}

function Graph({ n, es, onEdge, label, tint, names }: { n: number; es: Edges; onEdge: (e: number) => void; label: string; tint: string; names?: readonly string[] }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <PixelSvg height={(w) => Math.min(w, 280)} label={`${label}: ${n} points and ${plural(es.size, 'line')}`}>
      {(w, h) => {
        const r = Math.min(w, h) / 2 - 26;
        const at = (i: number) => ({ x: w / 2 + r * Math.sin((2 * Math.PI * i) / n), y: h / 2 - r * Math.cos((2 * Math.PI * i) / n) });
        const press = (i: number) => {
          if (pick === null) setPick(i);
          else {
            if (pick !== i) onEdge(edge(pick, i));
            setPick(null);
          }
        };
        return (
          <>
            {[...es].map((e) => {
              const [p, q] = [at(Math.floor(e / 10)), at(e % 10)];
              return <line key={e} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={tint} strokeWidth={3.5} opacity={0.8} />;
            })}
            {Array.from({ length: n }, (_, i) => {
              const p = at(i);
              return (
                <g key={i} {...pressable(`Point ${names?.[i] ?? i + 1}${pick === i ? ', picked' : ''}`, () => press(i))}>
                  <circle cx={p.x} cy={p.y} r={24} fill="transparent" />
                  <circle cx={p.x} cy={p.y} r={14} fill={pick === i ? INK.picked : '#1e293b'} stroke={pick === i ? INK.picked : tint} strokeWidth={2.5} />
                  <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill={pick === i ? INK.background : INK.text}>{names?.[i] ?? i + 1}</text>
                </g>
              );
            })}
          </>
        );
      }}
    </PixelSvg>
  );
}

export function TellApart() {
  const [{ n, a, b }, set] = useState(EXAMPLES['one ring or two']);
  const found = useMemo(() => {
    const iso = isomorphism(n, a, b);
    if (iso) return { iso, rounds: null, sentence: null };
    const g = new Game({ a: world(n, a), b: world(n, b), words: [['E', 2]] });
    const rounds = g.roundsNeeded(MAX_ROUNDS);
    return { iso: null, rounds, sentence: rounds === null ? null : g.sentence(rounds) };
  }, [n, a, b]);
  const flip = (which: 'a' | 'b') => (e: number) => {
    const next = new Set(which === 'a' ? a : b);
    if (!next.delete(e)) next.add(e);
    set({ n, a: which === 'a' ? next : a, b: which === 'b' ? next : b });
  };
  const resize = (k: number) => {
    const keep = (es: Edges) => new Set([...es].filter((e) => Math.floor(e / 10) < k && e % 10 < k));
    set({ n: k, a: keep(a), b: keep(b) });
  };
  const twins = found.iso ? Array.from({ length: n }, (_, y) => String(found.iso!.indexOf(y) + 1)) : undefined;
  const check: Pairs = found.iso ? found.iso.map((y, x) => [x, y]) : [];
  return (
    <DemoFrame>
      <Board>
        <Caption>Press two points to draw or erase the line between them.</Caption>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><p className="text-center text-xs" style={{ color: INK.blue }}>first graph</p><Graph n={n} es={a} onEdge={flip('a')} label="First graph" tint={INK.blue} /></div>
          <div><p className="text-center text-xs" style={{ color: INK.violet }}>second graph{twins ? ', points renamed to match' : ''}</p><Graph n={n} es={b} onEdge={flip('b')} label="Second graph" tint={INK.violet} names={twins} /></div>
        </div>
        <div className="min-h-20 rounded-lg p-3" style={{ background: INK.panel }}>
          {found.sentence ? <><Caption>True of the first graph and false of the second. E(x, y) says that a line joins x and y.</Caption><p className="mt-1 text-base"><FormulaText f={found.sentence} /></p></> : <Caption>{found.iso ? 'No sentence can tell these two apart.' : `No sentence with up to ${MAX_ROUNDS} nested quantifiers tells these two apart, though they are different.`}</Caption>}
        </div>
        <Key items={[[INK.blue, 'first graph'], [INK.violet, 'second graph'], [INK.picked, 'point you picked']]} />
      </Board>
      <DemoControls>
        <Presets items={Object.keys(EXAMPLES).map((k) => [k] as const)} onPick={(k) => set(EXAMPLES[k])} />
        <LabeledSlider label="Points in each graph" value={n} min={2} max={6} onValueChange={resize} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => set({ n, a: b, b: a })}>Swap the graphs</ActionButton>
          <ActionButton onClick={() => set({ n, a, b: a })}>Copy the first</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={found.iso ? 'never' : found.rounds ?? `more than ${MAX_ROUNDS}`} label="rounds the spoiler needs" />
          <DemoStat value={found.sentence ? found.rounds : '–'} label="nested quantifiers in the sentence" />
        </div>
        <DemoCallout tone={found.iso && matches({ a: world(n, a), b: world(n, b), words: [['E', 2]] }, check) ? undefined : 'emerald'}>
          {found.iso ? <>These are the same graph drawn in two ways. Equal numbers show which points correspond. Every sentence is true of both or of neither, so the copier wins however long you play.</> : found.sentence ? <>The spoiler needs {plural(found.rounds!, 'round')}, so {plural(found.rounds!, 'nested quantifier')} {found.rounds === 1 ? 'is' : 'are'} necessary, and the sentence shows that {found.rounds === 1 ? 'it is' : 'they are'} enough. It was read off from the spoiler’s winning plan.</> : <>These graphs differ, but in {MAX_ROUNDS} rounds the copier can always hide it.</>}
        </DemoCallout>
        <DemoNote>The game is played out completely by the computer, and the sentence is then tested on both graphs. It is shortened where possible, but it need not be the shortest one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
