'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Hashlife } from '@/lib/cellular-automata/hashlife';
import { GROWERS, LONG_LIVED } from '@/lib/cellular-automata/patterns';
import { PARTS } from '@/lib/cellular-automata/parts';
import { readPattern } from '@/lib/cellular-automata/rle';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, Stats, count, useSimLoop, useTick } from '../shared/Kit';
import { LifeView, cameraFor, type Camera } from '../shared/LifeView';

const PATTERNS = [
  { id: 'gun', name: 'Glider gun', rle: PARTS.gosper.rle, says: 'The gun has sent out one glider every 30 generations all that time, and they are strung out along one diagonal.' },
  { id: 'ten', name: 'Ten cells', rle: GROWERS[0].rle, says: 'The engine is still flying, and its trail of blocks is almost all of the pattern.' },
  { id: 'twenty', name: 'Twenty cells', rle: GROWERS[3].rle, says: 'This one builds builders, and by now they fill a wide wedge.' },
  { id: 'acorn', name: 'Acorn', rle: LONG_LIVED[1].rle, says: 'It burnt out after 5,206 generations. Only gliders still move, and they are very far away.' },
] as const;
const MOST = 1e13;

function Big({ v }: { v: number }) {
  if (v < 1e7) return <>{count(v)}</>;
  const e = Math.floor(Math.log10(v));
  return <>{(v / 10 ** e).toFixed(2)} × 10<sup>{e}</sup></>;
}

export function TimeMachine() {
  const [id, setId] = useState<(typeof PATTERNS)[number]['id']>('gun');
  const [text, setText] = useState('1,000,000,000,000');
  const start = (which: string) => new Hashlife(readPattern(PATTERNS.find((p) => p.id === which)!.rle).cells);
  const first = useMemo(() => start('gun'), []);
  const life = useRef(first);
  const queue = useRef<number[]>([]);
  const spent = useRef(0);
  const [going, setGoing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const l = life.current;
  useSimLoop(
    () => {
      const until = performance.now() + 12;
      while (queue.current.length && performance.now() < until) {
        const from = performance.now();
        const p = life.current.advance(queue.current[0], until - from);
        spent.current += performance.now() - from;
        if (p === 'done') queue.current.shift();
        else if (p === 'full') {
          queue.current = [];
          setNote(`The memory filled up at generation ${count(life.current.generation)}, so the trip ended there.`);
        }
      }
      if (!queue.current.length) setGoing(false);
      redraw();
    },
    going,
    box,
  );
  const go = (which: typeof id, target: number) => {
    life.current = start(which);
    spent.current = 0;
    queue.current = [];
    for (let j = 0, n = target; n >= 1; j++, n = Math.floor(n / 2)) if (n % 2) queue.current.push(j);
    setNote(null);
    setCamera(null);
    setGoing(queue.current.length > 0);
    redraw();
  };
  const ask = (which: typeof id = id, words = text) => {
    const clean = words.replace(/[\s,_]/g, '');
    if (!/^\d+$/.test(clean)) return setNote('Type a whole number of generations, such as 5206 or 1,000,000,000.');
    const n = Number(clean);
    if (n > MOST) return setNote('This page stops at ten trillion generations. Beyond that, positions would need more digits than its numbers have.');
    go(which, n);
  };
  // The first trip starts by itself.
  useEffect(() => ask(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const b = l.bounds();
  const across = b ? Math.max(b.x1 - b.x0, b.y1 - b.y0) + 1 : 0;
  const view = camera ?? cameraFor(b, box.current?.clientWidth || 700, 380);
  return (
    <DemoFrame>
      <LifeView read={() => life.current} camera={view} onCamera={setCamera} redraw={tick} boxRef={box} height={380} label={`The pattern at generation ${count(l.generation)}`} buttons={<ActionButton onClick={() => setCamera(null)}>Fit</ActionButton>} />
      <DemoControls>
        <OptionGroup aria-label="Pattern" value={id} onValueChange={(v) => { setId(v); ask(v); }} options={PATTERNS.map((p) => ({ value: p.id, label: p.name }))} />
        <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); ask(); }}>
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-xs text-muted-foreground">Go to generation</span>
            <input value={text} onChange={(e) => setText(e.target.value)} inputMode="numeric" className="w-48 rounded-md border bg-background px-2 py-1 font-mono text-base sm:text-sm" />
          </label>
          <ActionButton primary onClick={() => ask()}>Go</ActionButton>
          {['1,000', '1,000,000', '1,000,000,000,000'].map((t, i) => <ActionButton key={t} onClick={() => { setText(t); ask(id, t); }}>{['Thousand', 'Million', 'Trillion'][i]}</ActionButton>)}
        </form>
        <Stats>
          <DemoStat value={<Big v={l.generation} />} label="generation" />
          <DemoStat value={<Big v={l.population} />} label="live cells" />
          <DemoStat value={<Big v={across} />} label="cells across" />
          <DemoStat value={`${spent.current < 10 ? spent.current.toFixed(1) : count(Math.round(spent.current))} ms`} label={`of work, ${(l.bytes / 1e6).toFixed(0)} MB of memory`} />
        </Stats>
        <DemoCallout>
          {note ?? (l.generation === 0
            ? 'This is the pattern at the start. Choose a generation and press Go.'
            : going
              ? 'Working.'
              : <>{PATTERNS.find((p) => p.id === id)!.says} {l.generation >= 1e9 && `A program doing a thousand generations a second would need ${count(Math.max(1, Math.round(l.generation / 1000 / 86400 / 365.25)))} ${Math.round(l.generation / 1000 / 86400 / 365.25) > 1 ? 'years' : 'year or less'} to get here.`}</>)}
        </DemoCallout>
        <DemoNote>The plane is unlimited. Zoom in anywhere to find single cells. Counts above ten million are rounded.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
