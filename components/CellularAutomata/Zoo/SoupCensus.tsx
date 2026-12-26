'use client';

import React, { useMemo, useRef, useState } from 'react';
import { burning, burnOut, soup, type Ash } from '@/lib/cellular-automata/census';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, PlayButtons, Stats, count, share, useSimLoop, useStill, useTick, useWidth } from '../shared/Kit';
import { LifeView, cameraFor, type Camera } from '../shared/LifeView';

interface Tally {
  soups: number;
  things: Record<string, number>;
  total: number;
  longest: number;
  record: number;
  best: Ash | null;
  sum: number;
  open: number;
}
const none = (): Tally => ({ soups: 0, things: {}, total: 0, longest: 0, record: 0, best: null, sum: 0, open: 0 });
function add(t: Tally, a: Ash, seed: number) {
  t.soups++;
  for (const [k, n] of Object.entries(a.things)) {
    t.things[k] = (t.things[k] ?? 0) + n;
    t.total += n;
  }
  if (a.settled === null) t.open++;
  else {
    t.sum += a.settled;
    if (a.settled > t.longest) {
      t.longest = a.settled;
      t.record = seed;
      t.best = a;
    }
  }
}
type Size = '8' | '16' | '24';

export function SoupCensus() {
  const [size, setSize] = useState<Size>('16');
  const [soupNo, setSoupNo] = useState(7);
  const begin = (s: Size) => {
    const t = none();
    for (let i = 0; i < 6; i++) add(t, burnOut(soup(+s, i)), i);
    return t;
  };
  const first = useMemo(() => begin('16'), []);
  const tally = useRef(first);
  /** The patch being run. A long-lived one takes several frames. */
  const current = useRef<ReturnType<typeof burning> | null>(null);
  const [, redraw] = useTick();
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [box, width] = useWidth<HTMLDivElement>(700);
  const shown = useMemo(() => {
    const { best, record } = tally.current;
    return best && record === soupNo ? best : burnOut(soup(+size, soupNo));
  }, [size, soupNo]);
  const [camera, setCamera] = useState<Camera | null>(null);
  const b = shown.life.bounds();
  const near = b && { x0: Math.max(b.x0, -60), y0: Math.max(b.y0, -45), x1: Math.min(b.x1, 90), y1: Math.min(b.y1, 70) };
  useSimLoop(
    () => {
      const until = performance.now() + 9;
      while (performance.now() < until) {
        const seed = tally.current.soups;
        current.current ??= burning(soup(+size, seed));
        const r = current.current.next();
        if (!r.done) continue;
        add(tally.current, r.value, seed);
        current.current = null;
      }
      if (tally.current.soups >= 5000) setRunning(false);
      redraw();
    },
    running,
    box,
  );
  const t = tally.current;
  const rows = Object.entries(t.things).filter(([k]) => k !== 'Something else').sort((p, q) => q[1] - p[1]).slice(0, 9);
  const other = t.total - rows.reduce((s, r) => s + r[1], 0);
  const top = rows[0]?.[1] ?? 1;
  return (
    <DemoFrame>
      <LifeView read={() => shown.life} camera={camera ?? cameraFor(near, width, 300)} onCamera={setCamera} redraw={[size, soupNo].join()} boxRef={box} height={300} label="What one random patch left behind" />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => { setSoupNo(soupNo + 1); setCamera(null); }}>Show another patch</ActionButton>
          <ActionButton onClick={() => { setSoupNo(t.record); setCamera(null); }}>Show the longest-lived so far</ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">Patch {count(soupNo)}: {shown.settled === null ? 'still changing after 8,000 generations' : `settled after about ${count(shown.settled)} generations`}, leaving {count(Object.values(shown.things).reduce((p, q) => p + q, 0))} things. Gliders may have flown out of the picture.</p>
        <OptionGroup aria-label="Size of the patches" value={size} onValueChange={(s) => { setSize(s); current.current = null; tally.current = still ? begin(s) : none(); setCamera(null); setRunning(!still); }} options={[{ value: '8', label: '8 × 8 cells' }, { value: '16', label: '16 × 16' }, { value: '24', label: '24 × 24' }]} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { current.current = null; tally.current = running ? none() : begin(size); redraw(); }} resetLabel="Count again" />
        <div className="space-y-1" aria-label="Things counted">
          {rows.map(([name, n]) => (
            <div key={name} className="grid grid-cols-[7rem_1fr_6.5rem] items-center gap-2 text-xs">
              <span>{name}</span>
              <span className="h-3 rounded-sm bg-white/5"><span className="block h-3 rounded-sm bg-amber-400" style={{ width: `${(100 * n) / top}%` }} /></span>
              <span className="text-right font-mono tabular-nums">{count(n)} ({share(n / t.total, 1)})</span>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Everything else: {count(other)} ({share(t.total ? other / t.total : 0, 1)})</p>
        </div>
        <Stats>
          <DemoStat value={count(t.soups)} label="patches run" />
          <DemoStat value={count(t.total)} label="things counted" />
          <DemoStat value={t.soups > t.open ? count(Math.round(t.sum / (t.soups - t.open))) : '—'} label="generations to settle, on average" />
          <DemoStat value={count(t.longest)} label="longest so far" />
        </Stats>
        <DemoCallout>
          {rows.length > 1 ? <>After {count(t.soups)} random patches the commonest thing left over is the <strong>{rows[0][0].toLowerCase()}</strong>, followed by the {rows[1][0].toLowerCase()}. Nobody put them there: they are simply what survives.</> : 'Nothing much is left yet.'} {t.open > 0 && `${count(t.open)} ${t.open === 1 ? 'patch was' : 'patches were'} still changing after 8,000 generations and ${t.open === 1 ? 'is' : 'are'} left out of the times.`}
        </DemoCallout>
        <DemoNote>Each patch is filled at random, half alive, on an unlimited plane, and run until its population repeats. Cells that touch, corners included, count as one thing. Counting stops at 5,000 patches or a little over.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
