'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { type Slot, support } from '@/lib/proof-assistants/support';
import { Board, Caption, Editor, Key, Verdicts, plural, refusal, sentence, useWidth } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useCheck } from '../shared/useCheck';

const FILES = [
  {
    id: 'em', label: 'Either p or not p',
    text: `axiom em (p : Prop) : p ∨ ¬p

theorem not_twice (p : Prop) (h : ¬¬p) : p := match em p with
  | inl a => a
  | inr b => False.elim (h b)

theorem twice (p : Prop) (a : p) : ¬¬p := fun h => h a

theorem both_ways (p : Prop) : ¬¬p ↔ p := by
  constructor
  exact not_twice p
  exact twice p

theorem three_down (p : Prop) (h : ¬¬¬p) : ¬p :=
  fun a => h (twice p a)`,
  },
  {
    id: 'gap', label: 'A gap far below',
    text: `theorem tiny_step (n : Nat) : n * 0 = 0 * n := sorry

theorem lemma_one (n : Nat) : n * 0 + 1 = 0 * n + 1 :=
  congr Nat.succ (tiny_step n)

theorem lemma_two (a b : Nat) : a + b = b + a := add_comm a b

theorem headline (n : Nat) : 1 + n * 0 = 0 * n + 1 :=
  trans (lemma_two 1 (n * 0)) (lemma_one n)`,
  },
] as const;

const LANE = 16;
const SPACE = 8;
const wideAs = (label: string) => label.length * 7.3 + 14;
/** Boxes and free lanes spread over each row. Names are cut short when a row is full, and if that is not enough the picture gets wider. */
function arrange(rows: readonly (readonly Slot[])[], room: number) {
  const spots = new Map<string, { x: number; y: number; w: number; label: string }>();
  const fit = (row: readonly Slot[], chars: number) => row.map((s) => (s.name ? (s.name.length > chars ? `${s.name.slice(0, chars - 1)}…` : s.name) : ''));
  const needs = (labels: readonly string[]) => labels.reduce((sum, l) => sum + (l ? wideAs(l) : LANE) + SPACE, SPACE);
  const lines = rows.map((row) => {
    let chars = 40;
    while (chars > 7 && needs(fit(row, chars)) > room) chars--;
    return fit(row, chars);
  });
  const W = Math.max(room, ...lines.map(needs));
  const H = rows.length * 62 + 6;
  rows.forEach((row, r) => {
    const free = (W - needs(lines[r])) / row.length;
    let x = SPACE;
    row.forEach((s, i) => {
      const w = lines[r][i] ? wideAs(lines[r][i]) : LANE;
      spots.set(s.id, { x: x + free / 2 + w / 2, y: H - 30 - r * 62, w, label: lines[r][i] });
      x += w + SPACE + free;
    });
  });
  return { W, H, spots };
}

export function WhatItRestsOn() {
  const [box, measured] = useWidth<HTMLDivElement>(340);
  const room = Math.max(240, measured);
  const [id, setId] = useState('gap');
  const [text, setText] = useState<string>(FILES[1].text);
  const [picked, setPicked] = useState('headline');
  const report = useCheck(text);
  const good = useMemo(() => report.lines.filter((l) => l.ok), [report]);
  const graph = useMemo(() => support(report.kernel, good.map((l) => l.name)), [report, good]);
  const at = graph.nodes.find((n) => n.name === picked) ?? graph.nodes.at(-1);
  const below = useMemo(() => new Set(at ? graph.below(at.name) : []), [graph, at]);
  const bad = report.lines.find((l) => !l.ok);
  const { W, H, spots } = useMemo(() => arrange(graph.rows, room), [graph, room]);
  const assumes = at?.assumes ?? [];
  return (
    <DemoFrame>
      <Board>
        {at ? (
          <>
            <Caption>Each name stands on the ones it is joined to below. Press one to see what holds it up.</Caption>
            <div ref={box} className="overflow-x-auto">
              <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`What each theorem stands on. ${at.name} rests on ${assumes.length ? assumes.join(', ') : 'no assumptions'}.`}>
              {graph.nodes.flatMap((n) => n.uses.map((u) => {
                const way = graph.route(n.name, u).map((id) => spots.get(id)!);
                const lit = below.has(n.name);
                const weak = lit && graph.nodes.find((m) => m.name === u)!.assumes.length > 0;
                return <path key={`${n.name} ${u}`} d={way.slice(1).map((b, i) => { const a = way[i]; return `${i ? 'L' : 'M'}${a.x},${a.y + 14}C${a.x},${a.y + 36} ${b.x},${b.y - 36} ${b.x},${b.y - 14}`; }).join('')} fill="none" stroke={weak ? INK.axiom : lit ? INK.good : INK.faint} strokeWidth={lit ? 2 : 1} />;
              }))}
              {graph.nodes.map((n) => {
                const { x, y, w, label } = spots.get(n.name)!;
                const tone = n.axiom ? INK.axiom : n.assumes.length ? INK.goal : INK.good;
                const lit = below.has(n.name);
                return (
                  <g key={n.name} role="button" tabIndex={0} aria-label={`${n.name}, ${n.axiom ? 'assumed' : n.assumes.length ? `rests on ${n.assumes.join(', ')}` : 'fully proved'}`} aria-pressed={n === at} className="cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300" onClick={() => setPicked(n.name)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPicked(n.name); } }}>
                    <rect x={x - w / 2} y={y - 14} width={w} height={28} rx={n.axiom ? 0 : 7} fill={INK.background} stroke={n === at ? INK.picked : tone} strokeWidth={n === at ? 2.5 : 1.5} strokeDasharray={n.axiom ? '4 3' : undefined} opacity={lit ? 1 : 0.45} />
                    <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={tone} opacity={lit ? 1 : 0.6}>{label}</text>
                  </g>
                );
              })}
            </svg>
            </div>
            <Key items={[[INK.good, 'proved, nothing assumed'], [INK.goal, 'proved, but resting on an assumption'], [INK.axiom, 'assumed (dashed)']]} />
          </>
        ) : <Verdicts report={report} />}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="File" options={FILES.map((f) => ({ value: f.id, label: f.label }))} value={id} onValueChange={(v) => { const f = FILES.find((x) => x.id === v)!; setId(v); setText(f.text); setPicked(v === 'gap' ? 'headline' : 'both_ways'); }} />
        <Editor label="The file. In “A gap far below”, try replacing sorry by symm (zero_mul n)" value={text} onChange={setText} rows={9} error={!!bad || !!report.syntax} />
        <DemoCallout tone={report.syntax || bad ? 'rose' : assumes.length ? 'amber' : 'emerald'}>
          {report.syntax ? sentence(report.syntax.message)
            : bad ? sentence(refusal(bad))
              : !at ? 'Write a theorem, and its supports will be drawn.'
                : at.axiom ? `${at.name} is assumed. ${plural(graph.nodes.filter((n) => !n.axiom && n.assumes.includes(at.name)).length, 'theorem')} here would fall with it.`
                  : assumes.length ? `${at.name} rests on ${assumes.join(' and ')}. In Lean you would ask with #print axioms ${at.name}, and get the same kind of list.`
                    : `${at.name} is proved from the rules alone. Everything under it is proved too.`}
        </DemoCallout>
        <DemoNote>Theorems from this module’s own library are not drawn, because all of them are proved without assumptions. Our kernel needs an axiom for “p or not p”. In Lean it is a theorem, and it rests on Classical.choice with the other two standard axioms.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
