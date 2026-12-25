'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { everyoneSees, links, rounds, type Party } from '@/lib/logic/epistemic';
import { Board, Caption, INK, Key, PixelSvg, listed, plural, pressable } from '../shared/kit';
import { HUES } from '../shared/palette';

const NAMES = ['Ada', 'Bo', 'Cy', 'Dee'];
/** Where each forehead takes a world: a cube, and a second cube beside it for the fourth person. */
const STEP = [[1, 0.12], [0.36, -0.42], [0, 1], [1.62, 0.32]] as const;
const bits = (w: number, n: number) => Array.from({ length: n }, (_, i) => (w >> i) & 1);

export function PaintedForeheads() {
  const [people, setPeople] = useState(3);
  const [painted, setPainted] = useState(0b011);
  const [told, setTold] = useState(true);
  const [blind, setBlind] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const party = useMemo<Party>(() => ({ people, painted, told, sees: everyoneSees(people).map((s, i) => (i === blind ? 0 : s)) }), [people, painted, told, blind]);
  const story = useMemo(() => rounds(party), [party]);
  const now = Math.min(round, story.length - 1);
  const { worlds, sure } = story[now];
  const lines = useMemo(() => links(party, worlds), [party, worlds]);
  const alive = new Set(worlds);
  const count = bits(painted, people).reduce((a, b) => a + b, 0);
  const impossible = told && !painted;
  const stuck = now === story.length - 1;
  const stepping = bits(sure, people).flatMap((b, i) => (b ? [NAMES[i]] : []));
  const change = (f: () => void) => {
    f();
    setRound(0);
  };
  const face = (i: number, w: number, y: number, x: number) => {
    const p = (painted >> i) & 1;
    const knows = (sure >> i) & 1;
    return (
      <g key={i} transform={`translate(${x},${y - (knows ? 0 : 0)})`} {...pressable(`${NAMES[i]}: ${p ? 'painted' : 'clean'}${knows ? ', knows it' : ', not sure'}. Press to change the paint.`, () => change(() => setPainted(painted ^ (1 << i))))}>
        <rect x={-w / 2 + 2} y={-42} width={w - 4} height={98} fill={knows ? 'rgba(52,211,153,0.16)' : 'transparent'} stroke={knows ? INK.good : 'transparent'} strokeWidth={2} rx={10} />
        <circle r={24} fill="#d6b48a" />
        <path d="M-24,-4A24,24 0 0 1 24,-4Q0,-16 -24,-4Z" fill={HUES[i]} />
        {p === 1 && <path d="M-11,-9q5,-7 11,-3t11,2q3,5 -5,6t-10,1t-7,-6z" fill="#3b1d0a" stroke="#fff7ed" strokeWidth={1.2} />}
        {i === blind ? <path d="M-15,2h30" stroke="#111827" strokeWidth={8} /> : <><circle cx={-8} cy={3} r={2.6} fill="#111827" /><circle cx={8} cy={3} r={2.6} fill="#111827" /></>}
        <path d={knows ? 'M-8,12Q0,19 8,12' : 'M-7,14H7'} stroke="#111827" strokeWidth={2} fill="none" />
        <text y={44} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK.text}>{NAMES[i]}</text>
      </g>
    );
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>The true state of affairs. Everybody sees the others, and nobody sees their own forehead. Press a face to change its paint.</Caption>
        <PixelSvg height={104} label={`${plural(count, 'person has', 'people have')} paint. ${stepping.length ? `${listed(stepping)} can tell.` : 'Nobody can tell.'}`}>
          {(w) => Array.from({ length: people }, (_, i) => face(i, Math.min(110, w / people), 46, (w * (i + 0.5)) / people))}
        </PixelSvg>
        <Caption>Every case that is still possible in public, painted ones as filled dots. A line joins two cases that somebody cannot tell apart.</Caption>
        <PixelSvg height={(w) => Math.min(430, Math.max(300, w * 0.72))} label={`${worlds.length} of ${2 ** people} cases are left`}>
          {(w, h) => {
            const all = Array.from({ length: 1 << people }, (_, v) => v);
            const raw = all.map((v) => bits(v, people).reduce(([x, y], b, i) => [x + b * STEP[i][0], y - b * STEP[i][1]], [0, 0]));
            const [x0, x1, y0, y1] = [Math.min(...raw.map((r) => r[0])), Math.max(...raw.map((r) => r[0])), Math.min(...raw.map((r) => r[1])), Math.max(...raw.map((r) => r[1]))];
            const at = (v: number) => ({ x: 46 + ((raw[v][0] - x0) / (x1 - x0)) * (w - 92), y: 38 + ((raw[v][1] - y0) / (y1 - y0)) * (h - 76) });
            const seen = new Map<string, number>();
            return (
              <>
                {lines.map((l) => {
                  const k = `${l.a}:${l.b}`;
                  const n = seen.get(k) ?? 0;
                  seen.set(k, n + 1);
                  const [p, q] = [at(l.a), at(l.b)];
                  const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
                  const o = n * 5;
                  return <line key={`${k}:${l.who}`} x1={p.x - ((q.y - p.y) / d) * o} y1={p.y + ((q.x - p.x) / d) * o} x2={q.x - ((q.y - p.y) / d) * o} y2={q.y + ((q.x - p.x) / d) * o} stroke={HUES[l.who]} strokeWidth={3.5} strokeDasharray={['', '9 5', '2 5', '12 4 2 4'][l.who] || undefined} strokeLinecap="round" />;
                })}
                {all.map((v) => {
                  const { x, y } = at(v);
                  const on = alive.has(v);
                  const width = people * 13 + 12;
                  return (
                    <g key={v} transform={`translate(${x},${y})`} opacity={on ? 1 : 0.28}>
                      <rect x={-width / 2} y={-13} width={width} height={26} rx={13} fill={INK.background} stroke={v === painted ? INK.picked : INK.slate} strokeWidth={v === painted ? 3.5 : 1.5} strokeDasharray={on ? undefined : '3 4'} />
                      {bits(v, people).map((b, i) => <circle key={i} cx={(i - (people - 1) / 2) * 13} r={4.6} fill={b ? HUES[i] : 'none'} stroke={HUES[i]} strokeWidth={1.6} />)}
                      {!on && <path d="M-9,-9l18,18m0,-18l-18,18" stroke={INK.bad} strokeWidth={2.4} />}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[...Array.from({ length: people }, (_, i) => [HUES[i], `${NAMES[i]} cannot tell`] as const), [INK.picked, 'the true case']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={stuck || impossible} onClick={() => setRound(now + 1)}>Ask: does anyone know?</ActionButton>
          <ActionButton disabled={!now} onClick={() => setRound(now - 1)}>Back</ActionButton>
          <span className="text-sm text-muted-foreground">Question {now + 1}. {plural(worlds.length, 'case')} left.</span>
        </div>
        <OptionGroup aria-label="How many people" value={String(people)} onValueChange={(v) => change(() => { setPeople(+v); setPainted(+v === 4 ? 0b0111 : +v === 3 ? 0b011 : 0b11); setBlind(null); })} options={['2', '3', '4'].map((v) => ({ value: v, label: `${v} people` }))} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={told} onPressedChange={() => change(() => setTold(!told))}>The host says: “Somebody has paint”</ToggleButton>
          <ToggleButton pressed={blind !== null} onPressedChange={() => change(() => setBlind(blind === null ? 0 : null))}>Ada wears a blindfold</ToggleButton>
        </div>
        <DemoCallout tone={stepping.length ? 'emerald' : undefined}>
          {impossible ? <>The host said that somebody has paint, and nobody has. Paint someone, or let the host keep quiet.</> : stepping.length ? <>{listed(stepping)} {stepping.length === 1 ? 'steps' : 'step'} forward: from the true case, no line of theirs leads anywhere else.{stuck ? ' Everyone has seen it, and nothing more can be learned.' : ' Everybody sees this, and learns from it.'}</> : stuck ? <>Nobody can tell, and asking again will not help. {told ? '' : `${!count ? 'Nobody has paint, so the host has nothing to announce.' : count > 1 && blind === null ? 'Everybody can see paint, so the host would tell them nothing new. Let the host say it aloud all the same, and watch.' : 'Let the host speak, and watch.'}`}</> : <>Nobody steps forward. That is news: it rules out every case in which somebody would have known. Ask again.</>}
        </DemoCallout>
        <DemoNote>Everyone reasons perfectly, and everyone knows this of the others. If somebody can tell, they step forward at once, for all to see. The puzzle has been told since the nineteenth century, later with dirty faces, hats and muddy children.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
