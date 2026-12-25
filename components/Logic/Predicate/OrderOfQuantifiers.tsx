'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Board, Caption, INK, Key, PixelSvg, Presets, plural, pressable } from '../shared/kit';

const PEOPLE = ['Ada', 'Ben', 'Cy', 'Dot', 'Eli', 'Fay', 'Gus'];
const CLAIMS = [
  { id: 'aa', sign: '∀x∀y', says: 'everyone likes everyone', at: [0.5, 0] },
  { id: 'eyax', sign: '∃y∀x', says: 'someone is liked by everyone', at: [0.2, 1] },
  { id: 'exay', sign: '∃x∀y', says: 'someone likes everyone', at: [0.8, 1] },
  { id: 'axey', sign: '∀x∃y', says: 'everyone likes someone', at: [0.2, 2] },
  { id: 'ayex', sign: '∀y∃x', says: 'everyone is liked by someone', at: [0.8, 2] },
  { id: 'ee', sign: '∃x∃y', says: 'someone likes someone', at: [0.5, 3] },
] as const;
type Id = (typeof CLAIMS)[number]['id'];
const ARROWS: readonly (readonly [Id, Id])[] = [['aa', 'eyax'], ['aa', 'exay'], ['eyax', 'axey'], ['exay', 'ayex'], ['axey', 'ee'], ['ayex', 'ee']];
const START = [[0, 1], [1, 2], [2, 0], [3, 3], [4, 1], [1, 1]];
const cell = (x: number, y: number) => 7 * x + y;

export function OrderOfQuantifiers() {
  const [n, setN] = useState(5);
  const [on, setOn] = useState<ReadonlySet<number>>(() => new Set(START.map(([x, y]) => cell(x, y))));
  const [yes, setYes] = useState<Id>('axey');
  const [no, setNo] = useState<Id>('eyax');
  const [turn, setTurn] = useState<'yes' | 'no'>('yes');
  const brush = useRef<boolean | null>(null);
  const all = useMemo(() => Array.from({ length: n }, (_, i) => i), [n]);
  const likes = (x: number, y: number) => on.has(cell(x, y));
  const value: Record<Id, boolean> = {
    aa: all.every((x) => all.every((y) => likes(x, y))),
    eyax: all.some((y) => all.every((x) => likes(x, y))),
    exay: all.some((x) => all.every((y) => likes(x, y))),
    axey: all.every((x) => all.some((y) => likes(x, y))),
    ayex: all.every((y) => all.some((x) => likes(x, y))),
    ee: all.some((x) => all.some((y) => likes(x, y))),
  };
  // What follows from what, along the arrows.
  const follows = (a: Id, b: Id): boolean => a === b || ARROWS.some(([p, q]) => p === a && follows(q, b));
  const paint = (x: number, y: number, to: boolean) => setOn((s) => {
    const next = new Set(s);
    if (to) next.add(cell(x, y));
    else next.delete(cell(x, y));
    return next;
  });
  const claim = (id: Id) => CLAIMS.find((c) => c.id === id)!;
  const done = value[yes] && !value[no];
  const fullRow = (x: number) => all.every((y) => likes(x, y));
  const fullCol = (y: number) => all.every((x) => likes(x, y));
  const choose = (id: Id) => {
    if (turn === 'yes') setYes(id);
    else setNo(id);
    setTurn(turn === 'yes' ? 'no' : 'yes');
  };
  return (
    <DemoFrame>
      <Board>
        <div className="grid items-start gap-4 md:grid-cols-2">
          <div>
            <Caption>Row x likes column y. Press or drag to paint who likes whom.</Caption>
            <table className="mt-2 w-full max-w-md table-fixed border-separate border-spacing-1 text-xs">
              <thead><tr><td className="w-10" />{all.map((y) => <th key={y} scope="col" className="font-normal" style={{ color: fullCol(y) ? INK.good : INK.dim }}>{PEOPLE[y]}{fullCol(y) ? ' ✓' : ''}</th>)}</tr></thead>
              <tbody>
                {all.map((x) => (
                  <tr key={x}>
                    <th scope="row" className="font-normal" style={{ color: fullRow(x) ? INK.good : all.some((y) => likes(x, y)) ? INK.dim : INK.bad }}>{PEOPLE[x]}</th>
                    {all.map((y) => (
                      <td key={y} className="p-0">
                        <button type="button" aria-pressed={likes(x, y)} aria-label={`${PEOPLE[x]} likes ${PEOPLE[y]}`} className="flex h-10 w-full touch-pinch-zoom items-center justify-center rounded text-base focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: likes(x, y) ? INK.yes : INK.panel, color: INK.background, outline: fullCol(y) && likes(x, y) ? `2px solid ${INK.good}` : undefined }}
                          onPointerDown={(e) => { (e.target as Element).releasePointerCapture?.(e.pointerId); brush.current = !likes(x, y); }}
                          onPointerEnter={(e) => e.buttons > 0 && brush.current !== null && paint(x, y, brush.current)}
                          onPointerLeave={(e) => e.buttons > 0 && brush.current !== null && paint(x, y, brush.current)}
                          onClick={() => paint(x, y, !likes(x, y))}>
                          {likes(x, y) ? '♥' : ''}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-xs" style={{ color: INK.dim }}>∃y∀x needs a full column. ∀x∃y needs a heart in every row, wherever it is.</p>
          </div>
          <div>
            <Caption>Arrows point from a stronger claim to a weaker one. Press two claims to set yourself a task.</Caption>
            <PixelSvg height={340} label="Six claims with the quantifiers in different orders, and which follows from which">
              {(w, h) => {
                const half = Math.min(86, w * 0.2 + 3);
                const at = (id: Id) => {
                  const c = claim(id);
                  return { x: Math.min(w - half - 3, Math.max(half + 3, c.at[0] * w)), y: 38 + (c.at[1] / 3) * (h - 80) };
                };
                return (
                  <>
                    {ARROWS.map(([a, b]) => {
                      const [p, q] = [at(a), at(b)];
                      return <g key={a + b}><line x1={p.x} y1={p.y + 26} x2={q.x} y2={q.y - 32} stroke={value[a] ? INK.yes : INK.slate} strokeWidth={value[a] ? 3 : 1.5} /><path d={`M${q.x - 5},${q.y - 34}L${q.x + 5},${q.y - 34}L${q.x},${q.y - 27}Z`} fill={value[a] ? INK.yes : INK.slate} /></g>;
                    })}
                    {CLAIMS.map((c) => {
                      const p = at(c.id);
                      const v = value[c.id];
                      const words = c.says.split(' ');
                      const cut = Math.ceil(words.length / 2);
                      return (
                        <g key={c.id} {...pressable(`${c.sign}: ${c.says}, now ${v ? 'true' : 'false'}`, () => choose(c.id))}>
                          <rect x={p.x - half} y={p.y - 26} width={2 * half} height={52} rx={9} fill={v ? '#0e3a4d' : '#20222f'} stroke={v ? INK.yes : INK.no} strokeWidth={yes === c.id || no === c.id ? 3.5 : 1.5} strokeDasharray={v ? undefined : '5 4'} />
                          <text x={p.x} y={p.y - 9} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily="ui-monospace, monospace" fill={INK.text}>{c.sign} {v ? 'T' : 'F'}</text>
                          <text x={p.x} y={p.y + 6} textAnchor="middle" fontSize={11} fill={INK.dim}>{words.slice(0, cut).join(' ')}</text>
                          <text x={p.x} y={p.y + 19} textAnchor="middle" fontSize={11} fill={INK.dim}>{words.slice(cut).join(' ')}</text>
                        </g>
                      );
                    })}
                  </>
                );
              }}
            </PixelSvg>
          </div>
        </div>
        <Key items={[[INK.yes, 'true: solid'], [INK.no, 'false: dashed'], [INK.good, '✓ liked by all']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="People" value={n} min={2} max={7} onValueChange={setN} />
        <Presets items={[['everyone likes themselves'], ['everyone likes Ada'], ['a ring'], ['nobody']]} onPick={(k) => setOn(new Set(k === 'nobody' ? [] : all.map((x) => cell(x, k === 'a ring' ? (x + 1) % n : k === 'everyone likes Ada' ? 0 : x))))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setYes('axey'); setNo('eyax'); setTurn('yes'); }}>Task: ∀x∃y without ∃y∀x</ActionButton>
          <ActionButton onClick={() => { setYes('eyax'); setNo('axey'); setTurn('yes'); }}>Task: ∃y∀x without ∀x∃y</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={all.flatMap((x) => all.filter((y) => likes(x, y))).length} label="hearts" />
          <DemoStat value={Object.values(value).filter(Boolean).length} label="claims that are true, of 6" />
        </div>
        <DemoCallout tone={done ? 'emerald' : undefined}>
          Your task: make <strong>{claim(yes).sign}</strong> true and <strong>{claim(no).sign}</strong> false.{' '}
          {done ? <>Done. So the first does not guarantee the second: this picture is a counterexample.</> : follows(yes, no) ? <>You can try as long as you like. {yes === no ? 'These are the same claim.' : `There is a path of arrows from the first to the second, so whenever “${claim(yes).says}” holds, “${claim(no).says}” holds too.`}</> : <>Not yet: the first is {value[yes] ? 'true' : 'false'} and the second is {value[no] ? 'true' : 'false'}. With {plural(n, 'person', 'people')}, it can be done.</>}
        </DemoCallout>
        <DemoNote>Swapping two “for all”s, or two “there is”s, changes nothing. Swapping one of each does. The arrows assume that there is at least one person.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
