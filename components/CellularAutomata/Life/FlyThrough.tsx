'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Hashlife } from '@/lib/cellular-automata/hashlife';
import { GROWERS, LONG_LIVED } from '@/lib/cellular-automata/patterns';
import { PARTS } from '@/lib/cellular-automata/parts';
import { bounds, readPattern, writeRle } from '@/lib/cellular-automata/rle';
import { soup } from '@/lib/cellular-automata/census';
import { LIFE, ruleText } from '@/lib/cellular-automata/rules';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, PlayButtons, Stats, ToggleButton, count, useSimLoop, useStill, useTick } from '../shared/Kit';
import { LifeView, cameraFor, type Camera } from '../shared/LifeView';

const PATTERNS = [
  { id: 'gosper', name: 'Glider gun', rle: PARTS.gosper.rle, says: 'Bill Gosper’s gun of 1970 fires a glider every 30 generations.' },
  { id: 'acorn', name: 'Acorn', rle: LONG_LIVED.find((p) => p.id === 'acorn')!.rle, says: 'Seven cells. Charles Corderman found in 1971 that they keep changing for 5,206 generations.' },
  { id: 'ten', name: 'Ten cells', rle: GROWERS[0].rle, says: 'Paul Callahan’s ten cells of 1997 leave blocks behind them for ever. No pattern of fewer than ten cells grows for ever.' },
  { id: 'twenty', name: 'Twenty cells', rle: GROWERS[3].rle, says: 'Twenty cells, found in 2022, that send out one builder after another, so that the growth itself speeds up.' },
  { id: 'soup', name: 'Random patch', rle: '', says: 'A random patch of 40 × 40 cells.' },
  { id: 'empty', name: 'Empty', rle: '', says: 'An empty plane. Choose “Draw” and add cells.' },
] as const;
type Id = (typeof PATTERNS)[number]['id'];

export function FlyThrough() {
  const [id, setId] = useState<Id | 'own'>('gosper');
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [jump, setJump] = useState(1);
  const [draw, setDraw] = useState(false);
  const [text, setText] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [follow, setFollow] = useState(true);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const seed = useRef(2);
  const first = useMemo(() => new Hashlife(readPattern(PATTERNS[0].rle).cells), []);
  const life = useRef(first);
  const [camera, setCamera] = useState<Camera>(() => ({ x: 26, y: 14, zoom: 8 }));
  const pen = useRef(true);
  /** A long jump asked for with a button, in powers of two still to do. */
  const queue = useRef<number[]>([]);
  const [far, setFar] = useState(false);

  const fit = () => {
    const r = box.current;
    setCamera(cameraFor(life.current.bounds(), r?.clientWidth || 600, 420));
  };
  const load = (next: Hashlife, which: Id | 'own') => {
    life.current = next;
    queue.current = [];
    setFar(false);
    setId(which);
    setNote(null);
    setFollow(true);
    const b = next.bounds();
    setCamera(cameraFor(b && { x0: b.x0 - 14, y0: b.y0 - 8, x1: b.x1 + 14, y1: b.y1 + 8 }, box.current?.clientWidth || 600, 420));
    redraw();
  };
  const choose = (which: Id) => load(new Hashlife(which === 'soup' ? soup(40, seed.current++) : which === 'empty' ? [] : readPattern(PATTERNS.find((p) => p.id === which)!.rle).cells), which);

  useSimLoop(
    () => {
      const l = life.current;
      const j = queue.current.length ? queue.current[0] : jump;
      const p = l.advance(j, 9);
      if (p === 'more') return;
      if (p === 'full') {
        setRunning(false);
        queue.current = [];
        setFar(false);
        setNote('The memory for this pattern is full, so the run has stopped. Take shorter steps, or go back to a smaller pattern.');
        return;
      }
      if (queue.current.length) {
        queue.current.shift();
        if (!queue.current.length) setFar(false);
      }
      if (follow) {
        // Zoom out as the pattern grows, never in.
        const b = l.bounds();
        const want = cameraFor(b, box.current?.clientWidth || 600, 420);
        if (b && want.zoom < camera.zoom) setCamera(want);
      }
      redraw();
    },
    running || far,
    box,
  );
  const leap = () => {
    // 1,000,000 as powers of two.
    queue.current = [...Array(20).keys()].filter((k) => (1_000_000 >> k) & 1);
    setNote(null);
    setFar(true);
  };
  useEffect(() => setNote(null), [jump]);
  const l = life.current;
  const b = l.bounds();
  const paste = () => {
    const p = readPattern(text);
    if (p.error) setNote(p.error);
    else if (p.rule && ruleText(p.rule) !== ruleText(LIFE)) setNote(`This pattern is made for the rule ${ruleText(p.rule)}, and this board runs Life.`);
    else if (!p.cells.length) setNote('This pattern has no live cells.');
    else load(new Hashlife(p.cells), 'own');
  };
  return (
    <DemoFrame>
      <LifeView
        read={() => life.current}
        camera={camera}
        onCamera={(c) => { setCamera(c); setFollow(false); }}
        redraw={tick}
        boxRef={box}
        label="Conway’s Life on an unlimited plane. Drag to move, use plus and minus to zoom."
        onPaint={draw ? (x, y, start) => {
          if (camera.zoom < 1) return;
          if (start) pen.current = !life.current.get(x, y);
          life.current.set(x, y, pen.current);
          setFollow(false);
          redraw();
        } : undefined}
        buttons={<ActionButton onClick={() => { fit(); setFollow(true); }}>Fit</ActionButton>}
      />
      <DemoControls>
        <OptionGroup aria-label="Pattern" value={id} onValueChange={(v) => v !== 'own' && choose(v)} options={[...PATTERNS.map((p) => ({ value: p.id as Id | 'own', label: p.name })), ...(id === 'own' ? [{ value: 'own' as const, label: 'Yours' }] : [])]} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { const p = life.current.advance(0); if (p === 'done') redraw(); }}>One step</ActionButton>
          <ActionButton onClick={leap} disabled={far}>{far ? 'Jumping…' : 'Jump a million'}</ActionButton>
          <ToggleButton pressed={draw} onPressedChange={setDraw}>Draw</ToggleButton>
        </PlayButtons>
        <LabeledSlider label="Generations per frame" min={0} max={20} value={jump} displayValue={count(2 ** jump)} onValueChange={setJump} />
        <Stats>
          <DemoStat value={count(l.generation)} label="generation" />
          <DemoStat value={count(l.population)} label="live cells" />
          <DemoStat value={b ? count(Math.max(b.x1 - b.x0, b.y1 - b.y0) + 1) : '0'} label="cells across, at most" />
          <DemoStat value={`${(l.bytes / 1e6).toFixed(0)} MB`} label="memory in use" />
        </Stats>
        <DemoCallout>
          {note ?? (
            <>
              {id === 'own' ? 'Your pattern. ' : `${PATTERNS.find((p) => p.id === id)!.says} `}
              {l.population === 0 ? 'Nothing is alive.' : camera.zoom < 0.05 ? `One pixel now covers about ${count(Math.round(1 / camera.zoom))} cells in each direction. Zoom in on any speck to find the cells again.` : l.generation >= 1e6 ? 'More than a million generations have passed. Use “Fit” to see all of it.' : 'The plane has no edge. Try a million generations at once.'}
            </>
          )}
          {draw && camera.zoom < 1 && ' Zoom in before drawing: a cell is smaller than a pixel here.'}
        </DemoCallout>
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">Paste a pattern, or copy this one</summary>
          <div className="mt-2 space-y-2">
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} aria-label="Pattern in run-length encoding" placeholder="bo$2bo$3o!" className="w-full rounded-md border bg-background p-2 font-mono text-base sm:text-sm" />
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={paste}>Load</ActionButton>
              <ActionButton onClick={() => {
                if (l.population > 20000) setNote('This pattern is too large to write out.');
                else if (bounds(l.cells())) setText(writeRle(l.cells()));
              }}>Write out this one</ActionButton>
            </div>
            <DemoNote>The usual format for Life patterns: b for empty cells, o for live ones, a number in front to repeat, $ for a new row and ! at the end.</DemoNote>
          </div>
        </details>
      </DemoControls>
    </DemoFrame>
  );
}
