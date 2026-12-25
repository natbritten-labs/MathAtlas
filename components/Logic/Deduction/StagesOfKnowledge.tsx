'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { at, letters, show, type Formula } from '@/lib/logic/formula';
import { decide, forced, type Stages } from '@/lib/logic/kripke';
import { isTautology } from '@/lib/logic/truth';
import { Board, Caption, FormulaField, FormulaText, INK, Key, PixelSvg, Presets, plural, pressable, useFormula } from '../shared/kit';

const MOST = 9;
const refuse = (f: Formula) => (letters(f).length > 4 ? 'at most four letters fit here' : null);
interface Node {
  up: number;
  known: ReadonlySet<string>;
}
const toStages = (ns: readonly Node[]): Stages => {
  const next = ns.map((_, i) => ns.flatMap((n, j) => (n.up === i ? [j] : [])));
  const later: number[][] = [];
  for (let i = ns.length - 1; i >= 0; i--) later[i] = [i, ...next[i].flatMap((j) => later[j])];
  return { next, later, known: ns.map((n) => [...n.known]) };
};
const fromStages = (s: Stages): Node[] => s.next.map((_, i) => ({ up: s.next.findIndex((l) => l.includes(i)), known: new Set(s.known[i]) }));
const FIRST: Node[] = [{ up: -1, known: new Set() }, { up: 0, known: new Set(['p']) }];

export function StagesOfKnowledge() {
  const input = useFormula('p ∨ ¬p', 'propositional', refuse);
  const f = input.formula;
  const [nodes, setNodes] = useState<Node[]>(FIRST);
  const [pick, setPick] = useState(0);
  const [asked, setAsked] = useState<string | null>(null);
  const names = letters(f);
  const m = useMemo(() => toStages(nodes), [nodes]);
  const i = Math.min(pick, nodes.length - 1);
  const holds = nodes.map((_, j) => forced(f, m, j));
  const verdict = useMemo(() => decide(f), [f]);
  const depth = nodes.map((_, j) => {
    let d = 0;
    for (let k = j; nodes[k].up >= 0; k = nodes[k].up) d++;
    return d;
  });
  const deep = Math.max(...depth);
  const spread = useMemo(() => {
    const x: number[] = [];
    let leaf = 0;
    const go = (j: number): number => {
      const below = m.next[j].map(go);
      return (x[j] = below.length ? (below[0] + below[below.length - 1]) / 2 : leaf++);
    };
    go(0);
    return { x, leaves: leaf };
  }, [m]);
  const toggle = (p: string) => {
    const has = nodes[i].known.has(p);
    // Knowledge is never lost: learning spreads to later stages, forgetting to earlier ones.
    const above = new Set<number>();
    for (let k = i; k >= 0; k = nodes[k].up) above.add(k);
    setNodes(nodes.map((n, j) => {
      const known = new Set(n.known);
      if (!has && m.later[i].includes(j)) known.add(p);
      if (has && above.has(j)) known.delete(p);
      return { ...n, known };
    }));
  };
  const grow = () => {
    if (nodes.length >= MOST) return;
    setNodes([...nodes, { up: i, known: new Set(nodes[i].known) }]);
    setPick(nodes.length);
  };
  const cut = () => {
    if (i === 0) return;
    const gone = new Set(m.later[i]);
    const keep = nodes.map((_, j) => j).filter((j) => !gone.has(j));
    setPick(nodes[i].up);
    setNodes(keep.map((j) => ({ ...nodes[j], up: keep.indexOf(nodes[j].up) })));
  };
  const classical = isTautology(f);
  const find = () => {
    setAsked(show(f));
    if (verdict.status === 'refuted') {
      setNodes(fromStages(verdict.model));
      setPick(0);
    }
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>Each disk is a stage of an investigation, and time runs upwards. What has been established stays established. Press a stage to stand in it.</Caption>
        <PixelSvg height={Math.max(230, 92 * (deep + 1))} label={`${plural(nodes.length, 'stage')}; the formula is established at ${holds.filter(Boolean).length} of them`}>
          {(w, h) => {
            const X = (j: number) => ((spread.x[j] + 0.5) / spread.leaves) * w;
            const Y = (j: number) => h - 44 - (deep ? (depth[j] / deep) * (h - 90) : 0);
            return (
              <>
                {nodes.map((n, j) => n.up >= 0 && <line key={j} x1={X(n.up)} y1={Y(n.up)} x2={X(j)} y2={Y(j)} stroke={m.later[i].includes(j) ? INK.picked : INK.slate} strokeWidth={m.later[i].includes(j) && j !== i ? 3 : 1.6} />)}
                {nodes.map((n, j) => (
                  <g key={j} {...pressable(`Stage ${j + 1}, knows ${[...n.known].join(', ') || 'nothing'}; formula ${holds[j] ? 'established' : 'not established'}`, () => setPick(j))}>
                    <circle cx={X(j)} cy={Y(j)} r={25} fill={holds[j] ? '#0e3a4d' : '#33261b'} stroke={i === j ? INK.picked : holds[j] ? INK.yes : INK.no} strokeWidth={i === j ? 4 : 2} strokeDasharray={holds[j] || i === j ? undefined : '5 4'} />
                    <text x={X(j)} y={Y(j) + 6} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily="ui-monospace, monospace" fill={INK.text}>{[...n.known].filter((p) => names.includes(p)).sort().join(' ') || '–'}</text>
                    <text x={X(j) + 30} y={Y(j) - 14} fontSize={14} fontWeight={700} fill={holds[j] ? INK.yes : INK.no}>{holds[j] ? '✓' : '✕'}</text>
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <p className="rounded-lg p-3 text-lg" style={{ background: INK.panel }}><FormulaText f={f} ink={(p) => (forced(at(f, p), m, i) ? INK.yes : INK.no)} /></p>
        <Key items={[[INK.yes, '✓ established here'], [INK.no, '✕ not established here (dashed)'], [INK.picked, 'your stage and what may come']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {names.map((p) => <ToggleButton key={p} pressed={nodes[i].known.has(p)} onPressedChange={() => toggle(p)}>{nodes[i].known.has(p) ? `${p} is known here` : `Learn ${p} here`}</ToggleButton>)}
          <ActionButton disabled={nodes.length >= MOST} onClick={grow}>Add a later stage</ActionButton>
          <ActionButton disabled={i === 0} onClick={cut}>Remove this stage</ActionButton>
          <ActionButton primary onClick={find}>Find stages where it fails</ActionButton>
        </div>
        <FormulaField label="A law of logic, perhaps" input={input} language="propositional" />
        <Presets items={[['p ∨ ¬p'], ['¬¬p → p'], ['¬¬(p ∨ ¬p)'], ['((p → q) → p) → p'], ['(p → q) ∨ (q → p)'], ['¬(p ∧ q) → ¬p ∨ ¬q']]} onPick={(t) => { input.setText(t); setAsked(null); }} />
        <DemoCallout tone={!holds[0] && classical ? 'emerald' : undefined}>
          {asked === show(f) && verdict.status === 'provable' ? <>There are no such stages. This formula has a constructive proof, so it is established everywhere from the start.</> : asked === show(f) && verdict.status === 'too-large' ? <>This formula is too large for the exact search.</> : !holds[0] ? <>At the first stage this is not established. {classical ? <>Yet it is true in every row of its truth table. So it needs the rule of contradiction, and there is no constructive proof.</> : <>It is not even a classical law, so no wonder.</>}</> : i === 0 || holds.every(Boolean) ? <>Established from the start in this picture. {verdict.status === 'refuted' ? 'But another picture would refute it. Add a stage, or let the search find one.' : ''}</> : <>Not established at this stage, though it is at the first one. That cannot happen, because knowledge is never lost.</>}
          {f.k === 'or' && !holds[0] ? ' An “or” is established only when one of its sides is.' : ''}
        </DemoCallout>
        <DemoNote>“Not A” is established when no later stage establishes A. “If A then B” is established when every later stage that has A also has B. Saul Kripke published this reading in 1965. The search is exact: if it finds nothing, a constructive proof exists.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
