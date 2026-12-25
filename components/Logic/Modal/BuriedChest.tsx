'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { converse, couldSay, type Line, type Speaker, type Spot } from '@/lib/logic/epistemic';
import { mulberry32 } from '@/lib/logic/random';
import { Board, Caption, INK, Key, PixelSvg, plural } from '../shared/kit';

const ROWS = 5;
const COLS = 6;
const LETTERS = 'ABCDEF';
const NAME: Record<Speaker, string> = { row: 'Rhea', col: 'Cole' };
const other = (w: Speaker): Speaker => (w === 'row' ? 'col' : 'row');
const SAYS: Record<Line['says'], (w: Speaker) => string> = {
  know: () => 'Now I know where it is.',
  dunno: () => 'I do not know where it is.',
  otherDunno: (w) => `I am certain that ${NAME[other(w)]} does not know.`,
};
const code = (s: Spot) => s.row * COLS + s.col;
const spot = (c: number): Spot => ({ row: Math.floor(c / COLS), col: c % COLS });
const placeName = (s: Spot) => `${LETTERS[s.col]}${s.row + 1}`;
const CLASSIC: Line[] = [{ who: 'row', says: 'otherDunno' }, { who: 'col', says: 'know' }, { who: 'row', says: 'know' }];
/** A map on which the talk leaves exactly one place, found by trying random maps. */
export function deal(talk: readonly Line[], seed: number, crosses = 10): number[] | null {
  const next = mulberry32(seed);
  for (let t = 0; t < 6000; t++) {
    const picked = new Set<number>();
    while (picked.size < crosses) picked.add(Math.floor(next() * ROWS * COLS));
    const stages = converse([...picked].map(spot), talk);
    if (stages[stages.length - 1].length === 1 && stages.slice(1).every((s, i) => s.length < stages[i].length)) return [...picked].sort((a, b) => a - b);
  }
  return null;
}

export function BuriedChest() {
  const [map, setMap] = useState<number[]>(() => deal(CLASSIC, 5)!);
  const [talk, setTalk] = useState<Line[]>(CLASSIC);
  const [at, setAt] = useState(0);
  const [seed, setSeed] = useState(6);
  const [failed, setFailed] = useState(false);
  const stages = useMemo(() => converse(map.map(spot), talk), [map, talk]);
  const now = Math.min(at, talk.length);
  const left = new Set(stages[now].map(code));
  const before = new Set(stages[Math.max(0, now - 1)].map(code));
  const next = talk[now];
  const press = (c: number) => {
    setMap(map.includes(c) ? map.filter((x) => x !== c) : [...map, c].sort((a, b) => a - b));
    setFailed(false);
  };
  const say = (l: Line) => {
    setTalk([...talk.slice(0, now), l]);
    setAt(now + 1);
    setFailed(false);
  };
  const clear = (m: number[]) => {
    setMap(m);
    setTalk([]);
    setAt(0);
    setFailed(false);
  };
  const last = now ? talk[now - 1] : null;
  const gone = [...before].filter((c) => !left.has(c));
  return (
    <DemoFrame>
      <Board>
        <Caption>The map, with a cross at every place where the chest might be. Press a square to add a cross or take one away.</Caption>
        <PixelSvg height={(w) => (Math.min(w, 620) - 30) * (ROWS / COLS) + 34} label={`${left.size} of ${map.length} places are left`}>
          {(w0) => {
            const w = Math.min(w0, 620);
            const x0 = (w0 - w) / 2 + 30;
            const s = (w - 30) / COLS;
            return (
              <>
                {Array.from({ length: COLS }, (_, c) => <text key={c} x={x0 + (c + 0.5) * s} y={20} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK.pink}>{LETTERS[c]}</text>)}
                {Array.from({ length: ROWS }, (_, r) => <text key={r} x={x0 - 16} y={34 + (r + 0.5) * s + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK.blue}>{r + 1}</text>)}
                {Array.from({ length: ROWS * COLS }, (_, c) => {
                  const p = spot(c);
                  const [x, y] = [x0 + p.col * s, 30 + p.row * s];
                  const on = map.includes(c);
                  const live = left.has(c);
                  const fresh = on && !live && before.has(c) && now > 0;
                  const k = s * 0.24;
                  return (
                    <g key={c} role="button" tabIndex={0} aria-pressed={on} aria-label={`${placeName(p)}: ${!on ? 'no cross' : live ? 'possible' : 'ruled out'}`} className="cursor-pointer focus:outline-none focus-visible:[outline:2px_solid_#fde047]" onClick={() => press(c)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(c); } }}>
                      <rect x={x + 1.5} y={y + 1.5} width={s - 3} height={s - 3} rx={6} fill={live ? '#4a4410' : fresh ? '#4c1624' : '#1b2436'} stroke={live ? INK.picked : 'transparent'} strokeWidth={2} />
                      {on && <path d={`M${x + s / 2 - k},${y + s / 2 - k}l${2 * k},${2 * k}m0,${-2 * k}l${-2 * k},${2 * k}`} stroke={live ? INK.picked : fresh ? INK.bad : INK.slate} strokeWidth={live ? 6 : 3} strokeLinecap="round" strokeDasharray={live ? undefined : '3 6'} opacity={live || fresh ? 1 : 0.5} />}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.picked, 'still possible'], [INK.bad, 'dashed: ruled out by the last line']]} />
        <ol className="space-y-1.5 text-sm">
          <li className="rounded-lg px-3 py-1.5" style={{ background: INK.panel }}>Rhea was told only the <strong style={{ color: INK.blue }}>row</strong> of the chest, and Cole only the <strong style={{ color: INK.pink }}>column</strong>. Each knows what the other was told.</li>
          {talk.map((l, i) => (
            <li key={i}>
              <button type="button" aria-current={i === now - 1 ? 'step' : undefined} onClick={() => setAt(i + 1)} className="w-full rounded-lg px-3 py-1.5 text-left hover:bg-white/10" style={{ background: i < now ? 'rgba(253,224,71,0.12)' : INK.panel, opacity: i < now ? 1 : 0.6 }}>
                <strong style={{ color: l.who === 'row' ? INK.blue : INK.pink }}>{NAME[l.who]}:</strong> “{SAYS[l.says](l.who)}” {i < now && <span style={{ color: INK.dim }}>({stages[i].length} → {stages[i + 1].length})</span>}
              </button>
            </li>
          ))}
        </ol>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!next} onClick={() => setAt(now + 1)}>Hear the next line</ActionButton>
          <ActionButton disabled={!now} onClick={() => setAt(now - 1)}>Back</ActionButton>
          <ActionButton onClick={() => { const m = deal(CLASSIC, seed); setSeed(seed + 1); if (m) { setMap(m); setTalk(CLASSIC); setAt(0); setFailed(false); } else setFailed(true); }}>A new puzzle</ActionButton>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Or write the talk yourself. {now < talk.length ? 'A new line replaces those not heard yet.' : ''}</p>
          {(['row', 'col'] as const).map((who) => (
            <div key={who} className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="w-12 font-semibold">{NAME[who]}</span>
              {(['dunno', 'know', 'otherDunno'] as const).map((says) => {
                const l: Line = { who, says };
                const possible = stages[now].some((s) => couldSay(l, s, stages[now]));
                return <button key={says} type="button" disabled={!possible || now >= 8} onClick={() => say(l)} className="min-h-9 rounded-md border bg-background px-2 py-1 text-left hover:bg-accent disabled:opacity-40">{SAYS[says](who)}</button>;
              })}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => clear(Array.from({ length: ROWS * COLS }, (_, i) => i))}>A cross everywhere</ActionButton>
          <ActionButton onClick={() => clear([])}>An empty map</ActionButton>
        </div>
        <DemoCallout tone={left.size === 1 ? 'emerald' : failed || (map.length > 0 && !left.size) ? 'rose' : undefined}>
          {failed ? <>No good map turned up this time. Press again.</> : !map.length ? <>Put some crosses on the map.</> : !left.size ? <>Nobody could truthfully have said that. With this map, the talk is impossible.</> : last ? <>{gone.length ? `${plural(gone.length, 'place drops', 'places drop')} out, because ${NAME[last.who]} could not have said this there.` : 'That line tells us nothing new.'} {left.size === 1 ? `Only ${placeName(spot([...left][0]))} is left. You found the chest without being told anything but this talk.` : `${plural(left.size, 'place')} left.`}</> : <>Before anyone speaks, {plural(left.size, 'place is', 'places are')} possible. Try to work out the chest yourself before you press on.</>}
        </DemoCallout>
        <DemoNote>A line removes each place where the speaker could not have said it, given all that was said before. Buttons are grey when nobody could say that line now. New puzzles always have exactly one answer.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
