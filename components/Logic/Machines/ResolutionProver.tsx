'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { freeVars, not, show, size } from '@/lib/logic/formula';
import { clausify, equalityLaws, resolvents, stepText, subsumes, type Literal, type Outcome } from '@/lib/logic/resolution';
import { ArgumentFields, useArgument, type Argument } from '../shared/useArgument';
import { useJob } from '../shared/useJob';
import { Board, Caption, INK, PixelSvg, Presets, Wide, plural, pressable } from '../shared/kit';

const CAKE = ['∃x (G(x) ∧ E(x)), ∀x (G(x) → C(x) ∨ M(x)), ∀x (E(x) → S(x)), ∀x (S(x) → ¬C(x))', '∃x (M(x) ∧ E(x))'] as const;
const MANSION = ['∃x (L(x) ∧ K(x, a)), L(a) ∧ L(b) ∧ L(c) ∧ ∀x (L(x) → x = a ∨ x = b ∨ x = c), ∀x∀y (K(x, y) → H(x, y) ∧ ¬R(x, y)), ∀x (H(a, x) → ¬H(c, x) ∧ H(b, x)) ∧ ∀x (¬x = b → H(a, x)), ∀x (¬R(x, a) → H(b, x)), ∀x∃y ¬H(x, y) ∧ ¬a = b', 'K(a, a)'] as const;
const ARGUMENTS: Record<string, { text: readonly [string, string]; tale: string }> = {
  'who ate the cake?': { text: CAKE, tale: 'Some guest ate the cake. Every guest is a child or a musician. Whoever ate it has sticky fingers, and no child has. So a musician ate it.' },
  grandparents: { text: ['∀x∀y∀z (P(x, y) ∧ P(y, z) → G(x, z)), ∀x∃y P(y, x)', '∀x∃y G(y, x)'], tale: 'A parent of a parent is a grandparent, and everyone has a parent. So everyone has a grandparent.' },
  'the barber': { text: ['', '¬∃x∀y (S(x, y) ↔ ¬S(y, y))'], tale: 'Nobody shaves exactly those who do not shave themselves.' },
  'the mansion': { text: MANSION, tale: 'Someone who lives in the mansion killed Agatha (a). Who was it? This is problem 55 in a list that Francis Jeffry Pelletier published in 1986, and Len Schubert made it up. The answer is that Agatha did it.' },
  'does not follow': { text: ['∀x∃y L(x, y)', '∃y∀x L(x, y)'], tale: 'Everyone loves someone. So is there someone whom all love?' },
};
const BUDGET = 3000;
interface Clause {
  lits: Literal[];
  from: number[];
}
const refuse = ({ premises, conclusion }: Argument): string | null => {
  const fs = [...premises, conclusion];
  const free = fs.flatMap((f) => [...freeVars(f)])[0];
  if (free) return `${free} is loose: bind it with ∀${free} or ∃${free}, or use a name such as a`;
  if (fs.some((f) => size(f) > 60)) return 'that is more than fits here';
  return clausify([...premises, not(conclusion)]).length > 40 ? 'that makes more than 40 clauses' : null;
};
const begin = (a: Argument): Clause[] => clausify([...a.premises, not(a.conclusion)]).map((c) => ({ lits: c.lits, from: [] }));

/** Which clause rests on which: the given ones on top, the empty clause at the bottom. */
function Net({ clauses, picks, onPick }: { clauses: readonly Clause[]; picks: readonly number[]; onPick: (i: number) => void }) {
  const level: number[] = [];
  clauses.forEach((c, i) => (level[i] = c.from.length ? 1 + Math.max(...c.from.map((j) => level[j])) : 0));
  const rows = Math.max(...level) + 1;
  const at = clauses.map((_, i) => {
    const row = level.flatMap((l, j) => (l === level[i] ? [j] : []));
    return { k: row.indexOf(i), n: row.length };
  });
  const widest = Math.max(...at.map((a) => a.n));
  return (
    <Wide label="Which clause rests on which">
      <div style={{ minWidth: widest * 34 }}>
        <PixelSvg height={rows * 46 + 14} label={`${plural(clauses.length, 'clause')} in ${plural(rows, 'layer')}`}>
          {(w) => {
            const P = (i: number) => ({ x: ((at[i].k + 0.5) / at[i].n) * w, y: 24 + level[i] * 46 });
            return (
              <>
                {clauses.flatMap((c, i) => c.from.map((j) => <line key={`${i}:${j}`} x1={P(j).x} y1={P(j).y} x2={P(i).x} y2={P(i).y} stroke={picks.includes(i) ? INK.picked : INK.slate} strokeWidth={picks.includes(i) ? 3 : 1.4} opacity={0.75} />))}
                {clauses.map((c, i) => (
                  <g key={i} {...pressable(`Clause ${i + 1}: ${stepText(c)}`, () => onPick(i))}>
                    <circle cx={P(i).x} cy={P(i).y} r={16} fill="transparent" />
                    <circle cx={P(i).x} cy={P(i).y} r={13} fill={!c.lits.length ? INK.good : picks.includes(i) ? INK.picked : c.from.length ? '#3b2a52' : '#17345c'} stroke={INK.text} strokeWidth={1} />
                    <text x={P(i).x} y={P(i).y + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={!c.lits.length || picks.includes(i) ? INK.background : INK.text}>{c.lits.length ? i + 1 : '⊥'}</text>
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
      </div>
    </Wide>
  );
}

export function ResolutionProver() {
  const input = useArgument(CAKE, 'first-order', refuse);
  const [mine, setMine] = useState<Clause[]>(() => begin(input.argument));
  const [picks, setPicks] = useState<number[]>([1, 3]);
  const [watch, setWatch] = useState(false);
  const job = useJob('refute');
  const key = `${input.argument.premises.map(show).join(';')}|${show(input.argument.conclusion)}`;
  const state = job.state?.key === key ? job.state : null;
  const answer: Outcome | null = state?.value ?? null;
  // Only the steps that the contradiction rests on, renumbered.
  const proof = useMemo<Clause[]>(() => {
    if (answer?.status !== 'contradiction') return [];
    const ids = [...answer.used].sort((a, b) => a - b);
    return ids.map((i) => ({ lits: answer.steps[i].lits, from: answer.steps[i].from.map((j) => ids.indexOf(j)) }));
  }, [answer]);
  const showing = watch && proof.length > 0;
  const clauses = showing ? proof : mine;
  const change = (f: string, g: string) => {
    const a = input.set(f, g);
    if (!a) return;
    setMine(begin(a));
    setPicks([]);
    setWatch(false);
  };
  const press = (i: number) => {
    if (showing) return setPicks(picks[0] === i ? [] : [i]);
    setPicks(picks.includes(i) ? picks.filter((x) => x !== i) : [...picks.slice(-1), i]);
  };
  const offers = showing || !picks.length ? [] : resolvents(mine[picks[0]].lits, picks.length > 1 ? mine[picks[1]].lits : null).filter((l) => !mine.some((c) => subsumes(c.lits, l)));
  const usesEquality = mine.some((c) => c.lits.some((l) => l.p === '='));
  const laws = useMemo(() => equalityLaws(begin(input.argument).map((c) => c.lits)), [input.argument]);
  const lawful = mine.some((c) => laws.length > 0 && stepText({ lits: c.lits }) === stepText({ lits: laws[0] }));
  const won = !showing && mine.some((c) => !c.lits.length);
  const run = () => {
    setPicks([]);
    setWatch(true);
    if (!answer) job.start(key, { sentences: [...input.argument.premises, not(input.argument.conclusion)], maxSteps: BUDGET });
  };
  const tale = Object.values(ARGUMENTS).find((a) => a.text[0] === input.facts && a.text[1] === input.goal)?.tale;
  const cites = showing && picks.length ? proof[picks[0]].from : [];
  return (
    <DemoFrame>
      <Board>
        <Caption>{showing ? 'The machine’s proof, without its detours. Press a clause to see where it came from.' : 'The premises and the denied conclusion, chopped into clauses. Pick two, and take what they give together. Your goal is the empty clause ⊥.'}</Caption>
        <ol className="grid max-h-80 gap-1 overflow-y-auto text-sm sm:grid-cols-2" tabIndex={0} aria-label="Clauses">
          {clauses.map((c, i) => (
            <li key={i}>
              <button type="button" aria-pressed={picks.includes(i)} onClick={() => press(i)} className="flex min-h-9 w-full items-center gap-2 rounded px-2 py-1 text-left hover:bg-white/10" style={{ background: picks.includes(i) ? 'rgba(253,224,71,0.2)' : cites.includes(i) ? 'rgba(196,181,253,0.25)' : INK.panel, borderLeft: `4px solid ${!c.lits.length ? INK.good : c.from.length ? INK.violet : INK.blue}` }}>
                <span className="w-6 shrink-0 text-xs" style={{ color: INK.dim }}>{i + 1}</span>
                <span className="min-w-0 font-mono [overflow-wrap:anywhere]">{stepText(c)}</span>
                {c.from.length > 0 && <span className="ml-auto shrink-0 pl-2 text-xs" style={{ color: INK.dim }}>{c.from.map((j) => j + 1).join(', ')}</span>}
              </button>
            </li>
          ))}
        </ol>
        {!showing && (
          <div className="min-h-20 rounded-lg p-3" style={{ background: 'rgba(253,224,71,0.08)' }}>
            {won ? <p className="font-semibold" style={{ color: INK.good }}>⊥ A contradiction. The denied conclusion is impossible.</p> : !picks.length ? <p className="text-sm">No clause picked.</p> : offers.length ? (
              <div className="flex flex-wrap items-center gap-2"><span className="text-sm">{picks.length > 1 ? 'Together they give:' : 'Merged with itself it gives:'}</span>{offers.map((l) => <button key={stepText({ lits: l })} type="button" disabled={mine.length >= 60} onClick={() => { setMine([...mine, { lits: l, from: picks }]); setPicks([]); }} className="min-h-10 rounded-lg border border-white/40 px-3 font-mono text-sm hover:bg-white/10">{stepText({ lits: l })}</button>)}</div>
            ) : <p className="text-sm">{picks.length > 1 ? 'These two give nothing new. You need a part in one that denies a part in the other.' : 'Now pick a second clause.'}</p>}
          </div>
        )}
        <Net clauses={clauses} picks={picks} onPick={press} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={state?.status === 'running'} onClick={run}>{state?.status === 'running' ? 'The machine is working …' : 'Let the machine do it'}</ActionButton>
          {watch && <ActionButton onClick={() => { setWatch(false); setPicks([]); job.stop(); }}>Back to my clauses</ActionButton>}
          {usesEquality && !showing && !lawful && <ActionButton onClick={() => { setMine([...mine, ...laws.map((lits) => ({ lits, from: [] }))]); setPicks([]); }}>Add the laws of equality</ActionButton>}
          <ActionButton disabled={showing || !mine[mine.length - 1]?.from.length} onClick={() => { setMine(mine.slice(0, -1)); setPicks([]); }}>Take back</ActionButton>
        </div>
        <Presets items={Object.keys(ARGUMENTS).map((k) => [k] as const)} onPick={(k) => change(...ARGUMENTS[k].text)} />
        {tale && <p className="text-sm">{tale}</p>}
        <ArgumentFields input={input} onChange={change} />
        {answer && watch && <div className="grid grid-cols-2 gap-4"><DemoStat value={answer.steps.length.toLocaleString('en-US')} label="clauses the machine wrote down" /><DemoStat value={proof.length || '–'} label="of them needed in the proof" /></div>}
        <DemoCallout tone={won || (watch && answer?.status === 'contradiction') ? 'emerald' : watch && answer && answer.status !== 'contradiction' ? 'rose' : undefined}>
          {watch && state?.status === 'failed' ? <>The search broke down. Try a shorter argument.</> : watch && answer?.status === 'contradiction' ? <>Proved. The machine has no plan and no idea of the story. It wrote down {answer.steps.length.toLocaleString('en-US')} clauses, and {proof.length} of them turned out to matter.</> : watch && answer?.status === 'none' ? <>Nothing more can be derived, and there is no contradiction. So the conclusion does not follow. This time the machine could tell. Sometimes it would go on for ever.</> : watch && answer ? <>Stopped after {answer.steps.length.toLocaleString('en-US')} clauses. Perhaps there is no proof. Perhaps it was close. There is no way of knowing in general.</> : won ? <>You proved it with {plural(mine.filter((c) => c.from.length).length, 'step')}. Every step was the same rule.</> : <>There is only one rule: if one clause says A or something, and another says not A or something else, then one of the two somethings holds.</>}
        </DemoCallout>
        <DemoNote>Names like k1 were invented for things that are said to exist. The letters x, y, z in a clause stand for anything. The machine stops at {BUDGET.toLocaleString('en-US')} clauses.{usesEquality ? ' It adds the laws of equality by itself.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
