'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Closure } from '@/lib/logic/equality';
import { showTerm } from '@/lib/logic/formula';
import { ArgumentFields, useArgument, type Argument } from '../shared/useArgument';
import { Board, Caption, INK, Key, PixelSvg, Presets, plural } from '../shared/kit';
import { HUES } from '../shared/palette';

const SETS: Record<string, readonly [string, string]> = {
  'three and five': ['f(f(f(a))) = a, f(f(f(f(f(a))))) = a', 'f(a) = a'],
  'three and six': ['f(f(f(a))) = a, f(f(f(f(f(f(a)))))) = a', 'f(a) = a'],
  'a swap': ['g(a, b) = a', 'g(g(a, b), b) = a'],
  'two registers': ['a = b, f(b) = c, f(d) = e, d = a', 'g(c, e) = g(e, c)'],
};
const MOST = 14;
const equation = (f: Argument['conclusion']) => (f.k === 'atom' && f.p === '=' ? ([f.args[0], f.args[1]] as const) : null);
const refuse = ({ premises, conclusion }: Argument): string | null => {
  const es = [...premises, conclusion].map(equation);
  if (es.some((e) => !e)) return 'type equations only, such as f(a) = b';
  if (es.some((e) => e!.some((t) => t.t === 'var' || JSON.stringify(t).includes('"var"')))) return 'use names a to q here; r to z would mean “anything”';
  return new Closure(es.flatMap((e) => [...e!]), []).terms.length > MOST ? `at most ${MOST} different terms fit here` : null;
};
const short = (s: string): string => {
  const m = /^((?:f\()+)([a-q])\)+$/.exec(s);
  const n = m ? m[1].length / 2 : 0;
  return m && n > 2 ? `f…f ${n}× ${m[2]}` : s;
};

export function EqualityEngine() {
  const input = useArgument(SETS['three and five'], 'first-order', refuse);
  const goal = equation(input.argument.conclusion)!;
  const given = useMemo(() => input.argument.premises.map((p) => equation(p)!), [input.argument]);
  const c = useMemo(() => new Closure([...goal], given), [goal, given]);
  const [step, setStep] = useState(0);
  const [why, setWhy] = useState(false);
  const k = Math.min(step, c.merges.length);
  const roots = useMemo(() => {
    const up = c.terms.map((_, i) => i);
    const root = (i: number): number => (up[i] === i ? i : root(up[i]));
    c.merges.slice(0, k).forEach((m) => { const [r, s] = [root(m.a), root(m.b)]; up[Math.max(r, s)] = Math.min(r, s); });
    return up.map((_, i) => root(i));
  }, [c, k]);
  const [ga, gb] = [c.index(goal[0])!, c.index(goal[1])!];
  const joined = roots[ga] === roots[gb];
  const end = k === c.merges.length;
  const follows = c.root(ga) === c.root(gb);
  const need = useMemo(() => (follows ? c.why(ga, gb) : new Set<number>()), [c, follows, ga, gb]);
  const change = (f: string, g: string) => {
    if (input.set(f, g)) {
      setStep(0);
      setWhy(false);
    }
  };
  const text = c.terms.map((t) => showTerm(t));
  const ids = [...new Set(roots)];
  const hue = (i: number) => HUES[ids.indexOf(roots[i]) % HUES.length];
  const reason = (i: number) => {
    const m = c.merges[i];
    if (m.given >= 0) return 'given';
    const pairs = c.children(m.a).map((x, j) => [x, c.children(m.b)[j]] as const).filter(([x, y]) => x !== y);
    return `the same function of things that are equal: ${pairs.map(([x, y]) => `${text[x]} and ${text[y]}`).join('; ')}`;
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>Every term that occurs, as a disk. Thin arrows lead to its parts. A thick line joins two terms known to be equal, and equal terms share a color and a number.</Caption>
        <PixelSvg height={(w) => (w < 560 ? 400 : 420)} label={`${plural(c.terms.length, 'term')} in ${plural(ids.length, 'group')} after ${plural(k, 'step')}`}>
          {(w, h) => {
            const n = c.terms.length;
            const [rx, ry] = [w / 2 - 58, h / 2 - 40];
            const P = (i: number) => ({ x: w / 2 + rx * Math.sin((2 * Math.PI * (i + 0.5)) / n), y: h / 2 - ry * Math.cos((2 * Math.PI * (i + 0.5)) / n) });
            return (
              <>
                {c.terms.flatMap((_, i) => c.children(i).map((j, a) => {
                  const [p, q] = [P(i), P(j)];
                  const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
                  const e = { x: q.x - ((q.x - p.x) / d) * 21, y: q.y - ((q.y - p.y) / d) * 21 };
                  return <g key={`${i}:${a}`}><line x1={p.x} y1={p.y} x2={e.x} y2={e.y} stroke={INK.slate} strokeWidth={1.2} opacity={0.7} /><path d="M0,0L-9,-4L-9,4Z" fill={INK.slate} transform={`translate(${e.x},${e.y}) rotate(${(Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI})`} /></g>;
                }))}
                {c.merges.slice(0, k).map((m, i) => {
                  const [p, q] = [P(m.a), P(m.b)];
                  const mid = { x: (p.x + q.x) / 2 + (w / 2 - (p.x + q.x) / 2) * 0.35, y: (p.y + q.y) / 2 + (h / 2 - (p.y + q.y) / 2) * 0.35 };
                  const lit = why ? need.has(i) : i === k - 1;
                  return (
                    <g key={i} opacity={why && !need.has(i) ? 0.25 : 1}>
                      <path d={`M${p.x},${p.y}Q${mid.x},${mid.y} ${q.x},${q.y}`} fill="none" stroke={lit ? INK.picked : INK.text} strokeWidth={lit ? 6 : 4} strokeDasharray={m.given < 0 ? '10 5' : undefined} />
                      <circle cx={(p.x + q.x) / 4 + mid.x / 2} cy={(p.y + q.y) / 4 + mid.y / 2} r={10} fill={INK.background} stroke={INK.picked} />
                      <text x={(p.x + q.x) / 4 + mid.x / 2} y={(p.y + q.y) / 4 + mid.y / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK.picked}>{i + 1}</text>
                    </g>
                  );
                })}
                {c.terms.map((_, i) => {
                  const p = P(i);
                  const mine = i === ga || i === gb;
                  return (
                    <g key={i}>
                      <circle cx={p.x} cy={p.y} r={18} fill={hue(i)} stroke={mine ? '#fff' : INK.background} strokeWidth={mine ? 4 : 2} />
                      <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK.background}>{ids.indexOf(roots[i]) + 1}</text>
                      <text x={p.x} y={p.y + (p.y < h / 2 ? -24 : 34)} textAnchor="middle" fontSize={12} fontFamily="ui-monospace, monospace" fontWeight={700} fill={INK.text} stroke={INK.background} strokeWidth={4} paintOrder="stroke">{short(text[i])}</text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.text, 'white rim: the two terms in question'], [INK.picked, 'dashed line: equal because their parts are']]} />
        <ol className="max-h-44 space-y-1 overflow-y-auto text-sm" tabIndex={0} aria-label="Steps">
          {c.merges.slice(0, k).map((m, i) => <li key={i} className="rounded px-2 py-1" style={{ background: why && need.has(i) ? 'rgba(253,224,71,0.2)' : INK.panel, opacity: why && !need.has(i) ? 0.5 : 1 }}>{i + 1}. <span className="font-mono [overflow-wrap:anywhere]">{text[m.a]} = {text[m.b]}</span> <span className="text-xs" style={{ color: INK.dim }}>({reason(i)})</span></li>)}
          {!k && <li className="px-2 py-1" style={{ color: INK.dim }}>No step taken yet.</li>}
        </ol>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={end} onClick={() => setStep(k + 1)}>Next step</ActionButton>
          <ActionButton disabled={!k} onClick={() => { setStep(k - 1); setWhy(false); }}>Back</ActionButton>
          <ActionButton disabled={end} onClick={() => setStep(c.merges.length)}>To the end</ActionButton>
          <ActionButton disabled={!end || !follows} onClick={() => setWhy(!why)}>{why ? 'Show all steps' : 'Which steps were needed?'}</ActionButton>
        </div>
        {c.merges.length > 1 && <LabeledSlider label="Steps taken" value={k} min={0} max={c.merges.length} step={1} onValueChange={(v) => { setStep(v); if (v < c.merges.length) setWhy(false); }} displayValue={`${k} of ${c.merges.length}`} />}
        <Presets items={Object.keys(SETS).map((x) => [x] as const)} onPick={(x) => change(...SETS[x])} />
        <ArgumentFields input={input} onChange={change} labels={['Equations you are given, separated by commas', 'Does this equation follow?']} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={c.terms.length} label="terms" />
          <DemoStat value={ids.length} label={ids.length === 1 ? 'group of equal terms' : 'groups of equal terms'} />
          <DemoStat value={joined ? 'yes' : end ? 'no' : 'not yet'} label="known to be equal?" />
        </div>
        <DemoCallout tone={joined ? 'emerald' : end ? 'rose' : undefined}>
          {joined ? <>The two terms are in one group, so the equation follows.{why ? ` ${need.size} of ${plural(c.merges.length, 'step')} were needed. A solver hands exactly these to its partner as the reason.` : ''}</> : end ? <>Nothing more can be joined, and the two terms are still apart. So the equation does not follow. Take each group as one thing, and you have a world where the given equations hold and this one fails.</> : k ? <>Step {k}: {text[c.merges[k - 1].a]} and {text[c.merges[k - 1].b]} are equal, being {c.merges[k - 1].given >= 0 ? 'given as such' : reason(k - 1)}.</> : <>First come the equations you gave. Then one rule is used over and over: the same function of equal things gives equal things.</>}
        </DemoCallout>
        <DemoNote>This method is called congruence closure. It always ends, because it never makes a new term.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
