'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { exploreRoom, type Op } from '@/lib/logic/puzzles';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { Board, Caption, INK, Key, PixelSvg, Presets, plural, reduced } from '../shared/kit';

const ROW = 40;
const TEXT = (o: Op): string => (o.op === 'wait' ? (o.turn ? 'wait if their flag is up and it is their turn' : 'wait if their flag is up') : o.op === 'raise' ? 'raise my flag' : o.op === 'lower' ? 'lower my flag' : o.op === 'giveTurn' ? 'say “after you”' : 'be in the room');
const PROGRAMS: Record<string, Op[]> = {
  'look, then raise': [{ op: 'wait', turn: false }, { op: 'raise' }, { op: 'enter' }, { op: 'lower' }],
  'raise, then look': [{ op: 'raise' }, { op: 'wait', turn: false }, { op: 'enter' }, { op: 'lower' }],
  'two lines the wrong way round': [{ op: 'giveTurn' }, { op: 'raise' }, { op: 'wait', turn: true }, { op: 'enter' }, { op: 'lower' }],
  'Peterson’s program': [{ op: 'raise' }, { op: 'giveTurn' }, { op: 'wait', turn: true }, { op: 'enter' }, { op: 'lower' }],
};
const WHO = [{ name: 'Ann', ink: INK.blue }, { name: 'Bo', ink: INK.pink }] as const;

export function SharedRoom() {
  const [prog, setProg] = useState<Op[]>(PROGRAMS['two lines the wrong way round']);
  const [here, setHere] = useState(0);
  const [film, setFilm] = useState<{ path: number[]; at: number } | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const x = useMemo(() => exploreRoom(prog), [prog]);
  const now = x.states[Math.min(here, x.states.length - 1)];
  const room = prog.findIndex((o) => o.op === 'enter');
  const load = (p: Op[]) => {
    setProg(p);
    setHere(0);
    setFilm(null);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= prog.length || from === to) return;
    const next = [...prog];
    next.splice(to, 0, ...next.splice(from, 1));
    load(next);
  };
  useEffect(() => {
    if (!film || film.at >= film.path.length - 1) return;
    const t = setTimeout(() => {
      setFilm({ ...film, at: film.at + 1 });
      setHere(film.path[film.at + 1]);
    }, reduced() ? 900 : 650);
    return () => clearTimeout(t);
  }, [film]);
  const play = (path: number[]) => {
    setHere(path[0]);
    setFilm({ path, at: 0 });
  };
  const drag = useSinglePointerDrag<{ from: number; y: number; at: number }, HTMLSpanElement>({
    onStart: (e) => {
      const i = Number(e.currentTarget.dataset.line);
      setHeld(i);
      return { from: i, y: e.clientY, at: i };
    },
    onMove: (e, s) => {
      const to = Math.max(0, Math.min(prog.length - 1, s.from + Math.round((e.clientY - s.y) / ROW)));
      if (to === s.at) return;
      move(s.at, to);
      s.at = to;
      setHeld(to);
    },
    onEnd: () => setHeld(null),
    onCancel: () => setHeld(null),
  });
  const steps = [0, 1].map((who) => x.edges.find((e) => e.from === here && e.who === who));
  const depth = useMemo(() => {
    const d = new Map([[0, 0]]);
    for (const e of x.edges) if (!d.has(e.to)) d.set(e.to, d.get(e.from)! + 1);
    return d;
  }, [x]);
  const columns = useMemo(() => {
    const c: number[][] = [];
    for (const [i, d] of depth) (c[d] ??= []).push(i);
    return c;
  }, [depth]);
  const crashed = (i: number) => x.states[i].at[0] === room && x.states[i].at[1] === room;
  const filmEdges = new Set(film?.path.slice(1).map((s, i) => `${film.path[i]}>${s}`));
  const inside = [0, 1].filter((i) => now.at[i] === room);
  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div>
            <Caption>Ann and Bo both follow this list, over and over. Only one may be in the room at a time. Drag a line to move it.</Caption>
            <ol className="mt-2">
              {prog.map((o, i) => (
                <li key={i} className="flex items-center gap-1 rounded-md px-1" style={{ height: ROW, background: held === i ? 'rgba(253,224,71,0.25)' : o.op === 'enter' ? 'rgba(52,211,153,0.12)' : undefined, borderBottom: '1px solid rgba(148,163,184,0.15)' }}>
                  <span className="flex w-14 shrink-0 gap-1">{WHO.map((p, k) => <span key={k} className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold" style={now.at[k] === i ? { background: p.ink, color: INK.background } : { border: '1px dotted rgba(148,163,184,0.3)' }}>{now.at[k] === i ? p.name[0] : ''}</span>)}</span>
                  <span {...drag} data-line={i} className="min-w-0 flex-1 cursor-grab select-none text-[13px] leading-tight" style={{ touchAction: 'pinch-zoom' }}>{i + 1}. {TEXT(o)}</span>
                  <button type="button" aria-label={`Move line ${i + 1} up`} disabled={i === 0} onClick={() => move(i, i - 1)} className="h-8 w-7 rounded hover:bg-white/10 disabled:opacity-25">↑</button>
                  <button type="button" aria-label={`Move line ${i + 1} down`} disabled={i === prog.length - 1} onClick={() => move(i, i + 1)} className="h-8 w-7 rounded hover:bg-white/10 disabled:opacity-25">↓</button>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-xs" style={{ color: INK.dim }}>
              {WHO.map((p, i) => <span key={i} className="mr-3 inline-block"><span style={{ color: p.ink }}>{p.name}’s flag</span> {now.flag[i] ? '⚑ up' : '⚐ down'}</span>)}
              <span className="inline-block">turn: <span style={{ color: WHO[now.turn].ink }}>{WHO[now.turn].name}</span></span>
            </p>
          </div>
          <div>
            <Caption>Every situation they can get into. Each dot is one, and each line is one step by somebody. Press a dot to go there.</Caption>
            <PixelSvg height={320} label={`Map of ${x.states.length} reachable situations`}>
              {(w, h) => {
                const at = (i: number) => {
                  const d = depth.get(i)!;
                  const col = columns[d];
                  return { x: 14 + (d / Math.max(1, columns.length - 1)) * (w - 28), y: ((col.indexOf(i) + 0.5) / col.length) * h };
                };
                return (
                  <>
                    {x.edges.map((e, i) => {
                      const [a, b] = [at(e.from), at(e.to)];
                      const lit = filmEdges.has(`${e.from}>${e.to}`);
                      const back = b.x <= a.x;
                      return <path key={i} d={`M${a.x},${a.y}Q${(a.x + b.x) / 2},${(a.y + b.y) / 2 + (back ? 34 : -6)} ${b.x},${b.y}`} fill="none" stroke={WHO[e.who].ink} strokeWidth={lit ? 3.5 : 1} opacity={lit ? 1 : back ? 0.16 : 0.4} />;
                    })}
                    {x.states.map((s, i) => {
                      const p = at(i);
                      const bad = crashed(i);
                      const one = s.at.includes(room);
                      return (
                        <g key={i} onClick={() => { setHere(i); setFilm(null); }} className="cursor-pointer">
                          <circle cx={p.x} cy={p.y} r={12} fill="transparent" />
                          {bad ? <path d={`M${p.x - 8},${p.y - 8}l16,16m0,-16l-16,16`} stroke={INK.bad} strokeWidth={4} /> : <circle cx={p.x} cy={p.y} r={one ? 6 : 4} fill={one ? INK.good : INK.slate} />}
                          {i === here && <circle cx={p.x} cy={p.y} r={11} fill="none" stroke={INK.picked} strokeWidth={3} />}
                        </g>
                      );
                    })}
                  </>
                );
              }}
            </PixelSvg>
            <Key items={[[INK.slate, 'nobody inside'], [INK.good, 'one inside'], [INK.bad, '✕ both inside'], [INK.picked, 'you are here']]} />
          </div>
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {WHO.map((p, k) => <ActionButton key={k} disabled={!steps[k]} onClick={() => { setHere(steps[k]!.to); setFilm(null); }}>{steps[k] ? `${p.name} takes a step` : `${p.name} has to wait`}</ActionButton>)}
          <ActionButton onClick={() => { setHere(0); setFilm(null); }}>Back to the start</ActionButton>
          {x.crash && <ActionButton primary onClick={() => play(x.crash!)}>Show how it goes wrong</ActionButton>}
          {x.stuck && <ActionButton primary={!x.crash} onClick={() => play(x.stuck!)}>Show how they get stuck</ActionButton>}
        </div>
        <Presets label="Programs" items={Object.keys(PROGRAMS).map((k) => [k] as const)} onPick={(k) => load(PROGRAMS[k])} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={x.states.length} label="situations they can reach" />
          <DemoStat value={x.crash ? x.crash.length - 1 : 'never'} label={x.crash ? 'steps to both being inside' : 'both inside'} alarming={!!x.crash} />
          <DemoStat value={x.stuck ? x.stuck.length - 1 : 'never'} label={x.stuck ? 'steps to both waiting forever' : 'both stuck'} alarming={!!x.stuck} />
        </div>
        <DemoCallout tone={!x.crash && !x.stuck ? 'emerald' : 'rose'}>
          {inside.length === 2 ? <><strong>Both are in the room.</strong> {film ? 'Every step along the way was allowed.' : ''} </> : null}
          {!x.crash && !x.stuck ? <>This program is safe. That is no hunch from a few tries: all {x.states.length} situations were visited, and none has both inside or both stuck.</> : x.crash ? <>With unlucky timing both end up inside, after {plural(x.crash.length - 1, 'step')}. You might run the program a thousand times and never see it.</> : <>They can never both be inside, but they can both wait for each other forever, after {plural(x.stuck!.length - 1, 'step')}.</>}
        </DemoCallout>
        <DemoNote>Gary Peterson published the safe program in 1981. Checking every reachable situation is called model checking. Edmund Clarke, Allen Emerson and Joseph Sifakis received the 2007 Turing Award for it. This check does not ask whether each of them gets a fair share of turns.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
