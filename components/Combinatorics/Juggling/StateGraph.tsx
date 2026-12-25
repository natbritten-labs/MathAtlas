'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { states, throwName, throwsFrom } from '@/lib/combinatorics/juggling';
import { below, makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Key, Legend, Stage, Words, pressable, several, useStill } from '../shared/kit';
import { JugglerView } from './figure';

const MAPS = { '2-4': [2, 4], '3-4': [3, 4], '3-5': [3, 5], '4-6': [4, 6], '3-6': [3, 6] } as const;
type Name = keyof typeof MAPS;

/** Weight of a state: how late its balls come down. The ground state is the lightest. */
const lateness = (s: number, highest: number) => Array.from({ length: highest }, (_, i) => (s >> i) & 1 ? i : 0).reduce((a, b) => a + b, 0);

/** Everything a juggler can do next, as a map to walk on: closed walks are patterns. */
export function StateGraph() {
  const still = useStill();
  const [map, setMap] = useState<Name>('3-5');
  const [balls, highest] = MAPS[map];
  const ground = (1 << balls) - 1;
  // The states visited since the last start, and the throws between them.
  const [walk, setWalk] = useState<readonly number[]>([7, 19]);
  const [made, setMade] = useState<readonly number[]>([5]);
  const [loop, setLoop] = useState<readonly number[]>([5, 3, 1]);
  const [running, setRunning] = useState(() => !still);
  const rng = useRef(makeRng(9));
  const all = useMemo(() => states(balls, highest), [balls, highest]);
  const order = useMemo(() => [...all].sort((a, b) => lateness(a, highest) - lateness(b, highest) || a - b), [all, highest]);
  const here = walk[walk.length - 1];
  const next = throwsFrom(here, highest);
  const closed = made.length > 0 && here === walk[0];
  const inner = walk.slice(0, -1);
  const prime = closed && new Set(inner).size === inner.length;

  const go = (to: number, value: number) => {
    const w = closed ? [here, to] : [...walk, to];
    const m = closed ? [value] : [...made, value];
    if (m.length > 24) return;
    setWalk(w);
    setMade(m);
    if (w[0] === to) setLoop(m);
  };
  const start = (s: number) => {
    setWalk([s]);
    setMade([]);
  };
  const wander = () => {
    // A random walk home: try until it closes within a few steps.
    for (let tries = 0; tries < 400; tries++) {
      const w = [here];
      const m: number[] = [];
      while (m.length < 9) {
        const options = throwsFrom(w[w.length - 1], highest);
        const o = options[below(options.length, rng.current)];
        w.push(o.to);
        m.push(o.value);
        if (o.to === here && m.length > 2) {
          setWalk(w);
          setMade(m);
          setLoop(m);
          return;
        }
      }
    }
  };
  const loopText = loop.map(throwName).join('');
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[1fr_13rem]" style={{ background: INK.background }}>
        <Stage height={(w) => (w < 500 ? 460 : 430)} label={`Map of ${several(all.length, 'state')} for ${balls} balls and throws up to ${highest}. ${walk.length} visited in this walk.`}>
          {(w, h) => {
            const dot = w < 500 ? 6 : 8;
            const [rx, ry] = [w / 2 - 44, h / 2 - 46];
            const place = (s: number): [number, number] => {
              // The ground state stands at the bottom, and heavier states climb both sides in turn.
              const i = order.indexOf(s);
              const slot = i === 0 ? 0 : i % 2 ? (i + 1) / 2 : -i / 2;
              const a = Math.PI / 2 + (2 * Math.PI * slot) / order.length;
              return [w / 2 + rx * Math.cos(a), h / 2 + ry * Math.sin(a)];
            };
            const arrow = (from: number, to: number, colour: string, width: number, key: string, name?: string, faint = false) => {
              const [x0, y0] = place(from);
              if (from === to) {
                const [ox, oy] = [x0 - w / 2, y0 - h / 2];
                const l = Math.hypot(ox, oy) || 1;
                const [cx, cy] = [x0 - (ox / l) * 24, y0 - (oy / l) * 24];
                return (
                  <g key={key}>
                    <circle cx={cx} cy={cy} r={15} fill="none" stroke={colour} strokeWidth={width} opacity={faint ? 0.35 : 1} />
                    {name && <Words x={cx} y={cy} size={14} bold colour={INK.point}>{name}</Words>}
                  </g>
                );
              }
              const [x1, y1] = place(to);
              const l = Math.hypot(x1 - x0, y1 - y0);
              const [ux, uy] = [(x1 - x0) / l, (y1 - y0) / l];
              // Bend to the right, so a pair of opposite arrows stays apart.
              const [mx, my] = [(x0 + x1) / 2 - uy * l * 0.12, (y0 + y1) / 2 + ux * l * 0.12];
              const [ax, ay] = [x0 + ux * 20, y0 + uy * 12];
              const d = Math.hypot(x1 - mx, y1 - my);
              const [ex, ey] = [x1 - ((x1 - mx) / d) * 26, y1 - ((y1 - my) / d) * 15];
              const [tx, ty] = [(x1 - mx) / d, (y1 - my) / d];
              return (
                <g key={key} opacity={faint ? 0.3 : 1}>
                  <path d={`M${ax},${ay} Q${mx},${my} ${ex},${ey}`} fill="none" stroke={colour} strokeWidth={width} />
                  <path d={`M${ex},${ey} l${-tx * 9 - ty * 4.5},${-ty * 9 + tx * 4.5} l${ty * 9},${-tx * 9} z`} fill={colour} />
                  {name && <Words x={ax * 0.3 + mx * 0.4 + ex * 0.3} y={ay * 0.3 + my * 0.4 + ey * 0.3} size={14} bold colour={INK.point}>{name}</Words>}
                </g>
              );
            };
            const steps = made.map((v, i) => [walk[i], walk[i + 1], v]);
            return (
              <>
                {all.flatMap((s) => throwsFrom(s, highest).map((o) => arrow(s, o.to, INK.axis, 1, `${s}-${o.value}`, undefined, true)))}
                {steps.map(([a, b], i) => arrow(a, b, INK.main, 3, `w${i}`))}
                {next.map((o) => arrow(here, o.to, INK.point, 2, `n${o.value}`, throwName(o.value)))}
                {all.map((s) => {
                  const [x, y] = place(s);
                  const open = next.find((o) => o.to === s);
                  const seen = walk.includes(s);
                  const width = highest * dot + 10;
                  const read = Array.from({ length: highest }, (_, i) => ((s >> i) & 1 ? 'ball' : 'empty')).join(', ');
                  return (
                    <g key={s} {...pressable(`State ${read}${s === ground ? ', the ground state' : ''}${s === here ? ', you are here' : open ? `, reached by throwing ${throwName(open.value)}` : ', start from here'}`, () => (open ? go(s, open.value) : start(s)), { pressed: s === here })}>
                      <rect x={x - 24} y={y - 20} width={48} height={40} fill="transparent" />
                      <rect x={x - width / 2} y={y - 10} width={width} height={20} rx={10} fill={s === here ? INK.point : seen ? '#7c3f12' : INK.panel} stroke={s === here ? INK.point : open ? INK.point : seen ? INK.main : INK.muted} strokeWidth={open || seen ? 2 : 1} />
                      {Array.from({ length: highest }, (_, i) => {
                        const on = (s >> i) & 1;
                        return <circle key={i} cx={x + (i - (highest - 1) / 2) * dot} cy={y} r={on ? dot * 0.37 : 1.3} fill={s === here ? '#0a0a1a' : on ? INK.exact : INK.dim} />;
                      })}
                    </g>
                  );
                })}
                <Words x={w / 2} y={h - 14} size={11} colour={INK.dim}>ground state</Words>
                <Words x={10} y={14} anchor="start" size={11} colour={INK.dim}>dots: the beats to come, with a big dot where a ball lands</Words>
              </>
            );
          }}
        </Stage>
        <JugglerView throws={loop} running={running} label={`A figure juggling ${loopText}, the last loop closed`} className="h-60 sm:h-[430px]" />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.point}>throws you can make now</Key>
          <Key colour={INK.main}>your walk</Key>
        </Legend>
        <OptionGroup aria-label="Map" value={map} onValueChange={(m) => { setMap(m); start((1 << MAPS[m][0]) - 1); setLoop([MAPS[m][0]]); }} options={(Object.keys(MAPS) as Name[]).map((m) => ({ value: m, label: `${MAPS[m][0]} balls, up to ${MAPS[m][1]}` }))} />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Throw now">
          <span className="text-xs text-muted-foreground">Throw now</span>
          {next.map((o) => (
            <button key={o.value} type="button" onClick={() => go(o.to, o.value)} className="h-10 min-w-10 rounded-md border bg-background px-2 font-mono text-base hover:bg-accent" aria-label={`Throw ${throwName(o.value)}`}>{throwName(o.value)}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={wander}>Random round trip</ActionButton>
          <ActionButton onClick={() => start(ground)}>Back to the ground state</ActionButton>
          <ActionButton onClick={() => setRunning(!running)}>{running ? 'Pause the figure' : 'Start the figure'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={made.length ? made.map(throwName).join('') : '–'} label="throws of this walk" />
          <DemoStat value={loopText} label="last loop closed, juggled by the figure" tone="cyan" />
        </div>
        <DemoCallout>
          {closed
            ? `You are back where the walk began, so ${made.map(throwName).join('')} can be repeated for ever. ${prime ? 'It visits no state twice on the way: a prime pattern, which cannot be cut into shorter ones.' : 'It passed through some state twice, so it can be cut there into shorter patterns.'}`
            : made.length >= 24
              ? 'This walk has gone on long enough. Tap any state that is not next to you to start again.'
              : here & 1
                ? `A ball lands now, so you have to throw it. ${several(next.length, 'height')} ${next.length === 1 ? 'is' : 'are'} free of other landings. ${made.length ? 'Find a way back to where the walk began.' : 'Tap a yellow number.'}`
                : 'No ball lands on this beat. The hand is empty, and the only choice is to wait: a 0.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
