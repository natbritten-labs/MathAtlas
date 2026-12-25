'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { TooLarge, buildBdd, countTrue, sift, trace } from '@/lib/logic/bdd';
import { letters, type Formula } from '@/lib/logic/formula';
import { Board, Caption, FormulaField, INK, Key, PixelSvg, Presets, plural, useFormula } from '../shared/kit';
import { holdStill } from '@/components/Functions/shared/Plot';

const MOST = 14;
const ROW = 44;
const few = (f: Formula) => (letters(f).length > MOST ? `at most ${MOST} different letters fit in this picture` : null);
const EXAMPLES: Record<string, readonly [string, string]> = {
  'four pairs': ['(a ∧ b) ∨ (c ∧ d) ∨ (e ∧ f) ∨ (g ∧ h)', 'acegbdfh'],
  'six pairs': ['(a ∧ b) ∨ (c ∧ d) ∨ (e ∧ f) ∨ (g ∧ h) ∨ (i ∧ j) ∨ (k ∧ l)', 'acegikbdfhjl'],
  'two numbers are equal': ['(a ↔ p) ∧ (b ↔ q) ∧ (c ↔ r) ∧ (d ↔ s) ∧ (e ↔ t)', 'abcdepqrst'],
  'an odd number': ['¬(a ↔ (b ↔ (c ↔ (d ↔ (e ↔ (f ↔ g))))))', 'abcdefg'],
  'a selector': ['(¬a ∧ ¬b ∧ p) ∨ (¬a ∧ b ∧ q) ∨ (a ∧ ¬b ∧ r) ∨ (a ∧ b ∧ s)', 'pqrsab'],
};

export function DecisionDiagramDemo() {
  const input = useFormula(EXAMPLES['four pairs'][0], 'propositional', few);
  const f = input.formula;
  const names = useMemo(() => letters(f), [f]);
  const [wish, setWish] = useState<readonly string[]>([...EXAMPLES['four pairs'][1]]);
  const [row, setRow] = useState<Record<string, boolean>>({ a: true, c: true, d: false, e: true, f: true });
  const [held, setHeld] = useState<string | null>(null);
  const [note, setNote] = useState('');
  // Letters that left the formula drop out of the order, and new ones join at the end.
  const order = useMemo(() => [...wish.filter((x) => names.includes(x)), ...names.filter((x) => !wish.includes(x))], [wish, names]);
  const bdd = useMemo(() => {
    try {
      return buildBdd(f, order);
    } catch (e) {
      if (e instanceof TooLarge) return null;
      throw e;
    }
  }, [f, order]);
  const place = useMemo(() => {
    const at = new Map<number, number>();
    if (!bdd) return { at, widest: 1 };
    const levels = order.map((_, i) => [...bdd.nodes.values()].filter((n) => n.level === i && n.id > 1));
    const parents = new Map<number, number[]>();
    let widest = 1;
    for (const level of levels) {
      // Each node wants to sit below the middle of the nodes that lead to it.
      const want = (id: number) => {
        const p = parents.get(id);
        return p ? p.reduce((a, b) => a + b, 0) / p.length : 0.5;
      };
      level.sort((a, b) => want(a.id) - want(b.id) || a.id - b.id);
      widest = Math.max(widest, level.length);
      level.forEach((n, i) => {
        const x = (i + 0.5) / level.length;
        at.set(n.id, x);
        for (const [to, nudge] of [[n.low, -0.01], [n.high, 0.01]]) parents.set(to, [...(parents.get(to) ?? []), x + nudge]);
      });
    }
    return { at, widest };
  }, [bdd, order]);
  const path = bdd ? trace(bdd, Object.fromEntries(order.map((x) => [x, !!row[x]]))) : [];
  const on = new Set(path.slice(0, -1).map((id, i) => `${id}:${path[i + 1]}`));
  const move = (x: string, to: number) => {
    const rest = order.filter((y) => y !== x);
    rest.splice(Math.max(0, Math.min(rest.length, to)), 0, x);
    setWish(rest);
    setNote('');
  };
  const drag = useSinglePointerDrag<{ x: string; y: number; from: number }, SVGGElement>({
    onStart: (e) => {
      const x = e.currentTarget.dataset.letter!;
      setHeld(x);
      return { x, y: e.clientY, from: order.indexOf(x) };
    },
    onMove: (e, s) => {
      const to = Math.max(0, Math.min(order.length - 1, s.from + Math.round((e.clientY - s.y) / ROW)));
      if (order.indexOf(s.x) !== to) move(s.x, to);
    },
    onEnd: () => setHeld(null),
    onCancel: () => setHeld(null),
  });
  const best = () => {
    const o = sift(f, order);
    const n = buildBdd(f, o).size;
    setNote(bdd && n === bdd.size ? 'Moving single letters finds nothing smaller than this.' : `Found an order with ${plural(n, 'test')}${bdd ? `, down from ${bdd.size}` : ''}.`);
    setWish(o);
  };
  const trueRows = bdd ? countTrue(bdd) : 0;
  const load = (k: string) => {
    input.setText(EXAMPLES[k][0]);
    setWish([...EXAMPLES[k][1]]);
    setNote('');
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>Start at the top. Blue solid lines are taken when the letter is true, orange dashed lines when it is false. Drag a letter up or down to test it sooner or later.</Caption>
        {bdd ? (
          <PixelSvg height={order.length * ROW + 78} label={`Decision diagram with ${bdd.size} tests, in the order ${order.join(', ')}`}>
            {(w, h) => {
              const L = 58;
              const X = (id: number) => (id > 1 ? L + (place.at.get(id) ?? 0.5) * (w - L - 12) : L + (w - L) * (id ? 0.7 : 0.3));
              const Y = (id: number) => (id > 1 ? 24 + bdd.nodes.get(id)!.level * ROW : h - 24);
              const r = Math.max(2.5, Math.min(13, (w - L) / (place.widest * 2.6)));
              return (
                <>
                  {order.map((x, i) => <line key={x} x1={L - 8} x2={w} y1={24 + i * ROW} y2={24 + i * ROW} stroke="rgba(148,163,184,0.12)" />)}
                  {[...bdd.nodes.values()].filter((n) => n.id > 1).flatMap((n) =>
                    ([[n.low, false], [n.high, true]] as const).map(([to, yes]) => {
                      const [x1, y1, x2, y2] = [X(n.id), Y(n.id), X(to), Y(to)];
                      const lit = on.has(`${n.id}:${to}`) && !!row[order[n.level]] === yes;
                      const bend = yes ? 6 : -6;
                      return <path key={`${n.id}${yes}`} d={`M${x1},${y1}C${x1 + bend},${y1 + (y2 - y1) * 0.5} ${x2 + bend},${y1 + (y2 - y1) * 0.5} ${x2},${y2}`} fill="none" stroke={yes ? INK.yes : INK.no} strokeDasharray={yes ? undefined : '5 4'} strokeWidth={lit ? 4.5 : r < 7 ? 0.8 : 1.5} opacity={lit ? 1 : r < 7 ? 0.4 : 0.62} />;
                    }),
                  )}
                  {[...bdd.nodes.values()].filter((n) => n.id > 1).map((n) => (
                    <g key={n.id}>
                      <circle cx={X(n.id)} cy={Y(n.id)} r={r} fill={path.includes(n.id) ? INK.picked : '#1e293b'} stroke={INK.text} strokeWidth={r < 7 ? 0.6 : 1.4} />
                      {r >= 10 && <text x={X(n.id)} y={Y(n.id) + 4.5} textAnchor="middle" fontSize={13} fontFamily="ui-monospace, monospace" fill={path.includes(n.id) ? INK.background : INK.text}>{order[n.level]}</text>}
                    </g>
                  ))}
                  {[0, 1].filter((id) => bdd.nodes.has(id)).map((id) => (
                    <g key={id}>
                      <rect x={X(id) - 24} y={h - 40} width={48} height={30} rx={6} fill={path[path.length - 1] === id ? (id ? INK.yes : INK.no) : INK.background} stroke={id ? INK.yes : INK.no} strokeWidth={2} />
                      <text x={X(id)} y={h - 20} textAnchor="middle" fontSize={13} fontWeight={700} fill={path[path.length - 1] === id ? INK.background : INK.text}>{id ? 'true' : 'false'}</text>
                    </g>
                  ))}
                  <g data-keyboard-scope>
                    {/* Always in the same order in the page: moving an element would end the drag that holds it. */}
                    {[...order].sort().map((x) => [x, order.indexOf(x)] as const).map(([x, i]) => (
                      <g key={x} ref={holdStill} data-letter={x} role="slider" tabIndex={0} aria-label={`Letter ${x}, tested in place ${i + 1}. Arrow keys move it.`} aria-valuemin={1} aria-valuemax={order.length} aria-valuenow={i + 1} aria-orientation="vertical" className="focus:outline-none focus-visible:[outline:2px_solid_#fde047]" style={{ cursor: 'grab', touchAction: 'pinch-zoom' }} {...drag}
                        onKeyDown={(e) => {
                          const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
                          if (!d) return;
                          e.preventDefault();
                          move(x, i + d);
                        }}>
                        <rect x={2} y={24 + i * ROW - 18} width={44} height={36} rx={8} fill={held === x ? INK.picked : '#1e293b'} stroke={held === x ? INK.picked : INK.slate} />
                        <path d={`M10,${20 + i * ROW}h7M10,${24 + i * ROW}h7M10,${28 + i * ROW}h7`} stroke={held === x ? INK.background : INK.slate} strokeWidth={1.5} />
                        <text x={31} y={24 + i * ROW + 5} textAnchor="middle" fontSize={16} fontFamily="ui-monospace, monospace" fill={held === x ? INK.background : INK.text}>{x}</text>
                      </g>
                    ))}
                  </g>
                </>
              );
            }}
          </PixelSvg>
        ) : (
          <p className="py-16 text-center">This order makes a diagram of more than 60,000 tests. Move a letter, or let the search improve it.</p>
        )}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Settings to follow through the diagram">
          <span className="text-xs" style={{ color: INK.dim }}>Follow one row:</span>
          {order.map((x) => (
            <button key={x} type="button" aria-pressed={!!row[x]} aria-label={`${x} is ${row[x] ? 'true' : 'false'}`} onClick={() => setRow({ ...row, [x]: !row[x] })} className="h-8 min-w-10 rounded font-mono text-xs font-bold" style={{ border: `1.5px solid ${row[x] ? INK.yes : INK.no}`, background: row[x] ? INK.yes : 'transparent', color: row[x] ? INK.background : INK.no }}>{x} {row[x] ? 'T' : 'F'}</button>
          ))}
        </div>
        <Key items={[[INK.yes, 'true: solid'], [INK.no, 'false: dashed'], [INK.picked, 'the row you follow']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={best}>Search for a better order</ActionButton>
          <ActionButton onClick={() => { setWish([...order].reverse()); setNote(''); }}>Reverse the order</ActionButton>
        </div>
        <FormulaField label="Your formula" input={input} language="propositional" />
        <Presets items={Object.keys(EXAMPLES).map((k) => [k] as const)} onPick={load} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={bdd ? bdd.size : '> 60,000'} label="tests in the diagram" />
          <DemoStat value={(2 ** order.length).toLocaleString('en-US')} label="rows in the truth table" />
          <DemoStat value={bdd ? trueRows.toLocaleString('en-US') : '?'} label="rows that are true, counted from the diagram" />
        </div>
        <DemoCallout>
          {note && <><strong>{note}</strong> </>}
          {bdd && bdd.size === 0 ? <>The diagram has collapsed to its end: this formula is always {bdd.root ? 'true' : 'false'}.</> : bdd ? <>This row takes {plural(path.length - 1, 'test')} and ends at {path[path.length - 1] ? 'true' : 'false'}. {path.length - 1 < order.length ? `The values of ${plural(order.length - path.length + 1, 'other letter')} did not matter.` : 'Every letter had to be asked.'} The function is the same in every order. Only its diagram grows or shrinks.</> : <>The function has not changed. It just looks terrible in this order.</>}
        </DemoCallout>
        <DemoNote>For a fixed order, each truth function has exactly one reduced diagram, so two formulas are equivalent when their diagrams are the same (Randal Bryant, 1986). The search moves one letter at a time, so it may miss the very best order.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
