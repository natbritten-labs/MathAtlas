'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { oddLoop, settle, sortings, type Saying } from '@/lib/logic/liar';
import { Board, Caption, INK, Key, PixelSvg, Presets, listed, plural, pressable, reduced } from '../shared/kit';

const L = 'ABCDEFG';
const says = (...about: [number, boolean][]): Saying => ({ kind: 'says', about: about.map(([who, t]) => ({ who, true: t })) });
const fact = (value: boolean): Saying => ({ kind: 'fact', value, about: [] });
const NETS: Record<string, Saying[]> = {
  'the liar': [says([0, false])],
  'the truth-teller': [says([0, true])],
  'two that quarrel': [says([1, false]), says([0, false])],
  'a ring of three': [says([1, false]), says([2, false]), says([0, false])],
  'gossip about snow': [fact(true), says([0, true]), says([1, false]), says([2, false], [0, true]), says([4, false])],
};
const sentence = (s: Saying): string => (s.kind === 'fact' ? (s.value ? 'Snow is white.' : 'Snow is green.') : s.about.length ? `${listed(s.about.map((a) => `${L[a.who]} is ${a.true ? 'true' : 'false'}`))}.` : 'Nothing, so it counts as true.');

export function LiarNetwork() {
  const [net, setNet] = useState<Saying[]>(NETS['gossip about snow']);
  const [pick, setPick] = useState(4);
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stages = useMemo(() => settle(net), [net]);
  const fits = useMemo(() => sortings(net), [net]);
  const loop = useMemo(() => oddLoop(net, (i) => stages[stages.length - 1][i] === null), [net, stages]);
  const k = Math.min(stage, stages.length - 1);
  const now = stages[k];
  const at = Math.min(pick, net.length - 1);
  const change = (n: Saying[]) => {
    setNet(n);
    setStage(0);
    setPlaying(false);
  };
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => (k + 1 < stages.length ? setStage(k + 1) : setPlaying(false)), 700);
    return () => clearTimeout(t);
  }, [playing, k, stages.length]);
  const cycle = (who: number) => {
    const s = net[at];
    const old = s.about.find((a) => a.who === who);
    const about = !old ? [...s.about, { who, true: true }] : old.true ? s.about.map((a) => (a.who === who ? { who, true: false } : a)) : s.about.filter((a) => a.who !== who);
    change(net.map((x, i) => (i === at ? { kind: 'says', about: [...about].sort((a, b) => a.who - b.who) } : x)));
  };
  const remove = () => {
    const less = net.filter((_, i) => i !== at).map((s) => ({ ...s, about: s.about.filter((a) => a.who !== at).map((a) => ({ ...a, who: a.who > at ? a.who - 1 : a.who })) }));
    change(less);
    setPick(0);
  };
  const open = now.filter((v) => v === null).length;
  const done = k === stages.length - 1;
  return (
    <DemoFrame>
      <Board>
        <Caption>Sentences about sentences. An arrow leads to the one that is spoken about. Press a sentence to rewrite it.</Caption>
        <PixelSvg height={(w) => (w < 560 ? 340 : 360)} label={`${plural(net.length, 'sentence')}; ${open} not settled`}>
          {(w, h) => {
            const n = net.length;
            const [rx, ry] = n === 1 ? [0, 0] : [Math.min(w / 2 - 50, 230), h / 2 - 54];
            const P = (i: number) => ({ x: w / 2 + rx * Math.sin((2 * Math.PI * i) / n), y: h / 2 - ry * Math.cos((2 * Math.PI * i) / n) });
            const arrow = (x: number, y: number, a: number, ink: string) => <path d="M0,0L-14,-7L-10,0L-14,7Z" transform={`translate(${x},${y}) rotate(${(a * 180) / Math.PI})`} fill={ink} />;
            return (
              <>
                {net.flatMap((s, i) => s.about.map((a) => {
                  const ink = a.true ? INK.good : INK.bad;
                  const dash = a.true ? undefined : '8 5';
                  const [p, q] = [P(i), P(a.who)];
                  if (a.who === i) {
                    const o = n === 1 ? -Math.PI / 2 : Math.atan2(p.y - h / 2, p.x - w / 2);
                    return (
                      <g key={`${i}:${a.who}`}>
                        <circle cx={p.x + Math.cos(o) * 36} cy={p.y + Math.sin(o) * 36} r={20} fill="none" stroke={ink} strokeWidth={3} strokeDasharray={dash} />
                        {arrow(p.x + Math.cos(o + 0.6) * 27, p.y + Math.sin(o + 0.6) * 27, o + Math.PI + 0.3, ink)}
                      </g>
                    );
                  }
                  const d = Math.hypot(q.x - p.x, q.y - p.y);
                  const [ux, uy] = [(q.x - p.x) / d, (q.y - p.y) / d];
                  const mx = (p.x + q.x) / 2 - uy * 24;
                  const my = (p.y + q.y) / 2 + ux * 24;
                  const e = Math.atan2(q.y - my, q.x - mx);
                  return (
                    <g key={`${i}:${a.who}`}>
                      <path d={`M${p.x},${p.y}Q${mx},${my} ${q.x - Math.cos(e) * 36},${q.y - Math.sin(e) * 36}`} fill="none" stroke={ink} strokeWidth={3} strokeDasharray={dash} />
                      {arrow(q.x - Math.cos(e) * 27, q.y - Math.sin(e) * 27, e, ink)}
                    </g>
                  );
                }))}
                {net.map((s, i) => {
                  const p = P(i);
                  const v = now[i];
                  return (
                    <g key={i} {...pressable(`${L[i]}: ${sentence(s)} ${v === null ? 'Not settled' : v ? 'True' : 'False'}`, () => setPick(i))}>
                      <circle cx={p.x} cy={p.y} r={25} fill={v === null ? '#1e293b' : v ? INK.yes : INK.no} stroke={i === at ? INK.picked : INK.text} strokeWidth={i === at ? 4 : 1.5} strokeDasharray={v === null && i !== at ? '4 4' : undefined} />
                      <text x={p.x} y={p.y + 1} textAnchor="middle" fontSize={17} fontWeight={700} fill={v === null ? INK.text : INK.background}>{L[i]}</text>
                      <text x={p.x} y={p.y + 16} textAnchor="middle" fontSize={12} fontWeight={700} fill={v === null ? INK.text : INK.background}>{v === null ? '?' : v ? 'T' : 'F'}</text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, '“… is true”'], [INK.bad, 'dashed: “… is false”'], [INK.yes, 'T'], [INK.no, 'F'], [INK.slate, '? not settled']]} />
        <ul className="grid gap-1 text-sm sm:grid-cols-2">{net.map((s, i) => <li key={i} className="rounded px-2 py-1" style={{ background: i === at ? 'rgba(253,224,71,0.16)' : INK.panel }}><strong>{L[i]}:</strong> {sentence(s)}</li>)}</ul>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done} onClick={() => (reduced() ? setStage(stages.length - 1) : setPlaying(!playing))}>{playing && !done ? 'Pause' : 'Settle what can be settled'}</ActionButton>
          <ActionButton disabled={!k} onClick={() => { setStage(0); setPlaying(false); }}>Unsettle</ActionButton>
          <ActionButton disabled={net.length >= 7} onClick={() => { change([...net, says([Math.max(0, net.length - 1), true])]); setPick(net.length); }}>Add a sentence</ActionButton>
          <ActionButton disabled={net.length < 2} onClick={remove}>Remove {L[at]}</ActionButton>
        </div>
        <div className="space-y-2">
          <OptionGroup aria-label={`What ${L[at]} is`} value={net[at].kind === 'fact' ? (net[at].value ? 'white' : 'green') : 'says'} onValueChange={(v) => change(net.map((x, i) => (i === at ? (v === 'says' ? says([(at + 1) % net.length, true]) : fact(v === 'white')) : x)))} options={[{ value: 'says', label: `${L[at]} talks about sentences` }, { value: 'white', label: 'Snow is white' }, { value: 'green', label: 'Snow is green' }]} />
          {net[at].kind === 'says' && <div className="flex flex-wrap items-center gap-1.5 text-sm"><span className="text-muted-foreground">{L[at]} says of:</span>{net.map((_, i) => { const a = net[at].about.find((x) => x.who === i); return <button key={i} type="button" onClick={() => cycle(i)} className={`min-h-10 rounded-md border px-3 hover:bg-accent ${a ? 'bg-background font-semibold' : 'text-muted-foreground'}`}>{L[i]}: {a ? (a.true ? 'true' : 'false') : 'nothing'}</button>; })}</div>}
        </div>
        <Presets items={Object.keys(NETS).map((x) => [x] as const)} onPick={(x) => { change(NETS[x]); setPick(0); }} />
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={fits.length} label={`${fits.length === 1 ? 'way' : 'ways'} to call each one true or false that fit`} />
          <DemoStat value={done ? open : '…'} label="sentences that never get settled" />
        </div>
        <DemoCallout tone={!fits.length ? 'rose' : fits.length === 1 ? 'emerald' : undefined}>
          {!fits.length ? <>No way of calling them true or false fits.{loop ? ` Trouble of this kind needs a round trip with an odd number of denials. Here is one: ${loop.map((i) => L[i]).join(' → ')} → ${L[loop[0]]}.` : ''} So “is true” cannot always mean, inside a language, what we want it to mean.</> : fits.length === 1 ? <>Exactly one way fits.{done && open ? ' Yet building up from the facts never reaches some of them.' : ''}</> : <>{fits.length} ways fit, and nothing in the sentences decides between them.</>}
        </DemoCallout>
        <DemoNote>Settling starts from sentences about snow. A sentence is settled as soon as everything it needs has been. This is an idea of Saul Kripke from 1975.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
