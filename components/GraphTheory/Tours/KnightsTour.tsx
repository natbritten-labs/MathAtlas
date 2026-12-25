'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { completePath, knightMoves } from '@/lib/graph-theory/tours';
import { DemoCallout, INK, cssPoint, several, useCanvas, useSimLoop, useStill } from '../shared/kit';

export function KnightsTour() {
  const [w, setW] = useState(8);
  const [h, setH] = useState(8);
  const [missing, setMissing] = useState<ReadonlySet<number>>(new Set());
  const [way, setWay] = useState<readonly number[]>([0, 17, 34, 24, 41, 56]);
  const [closed, setClosed] = useState(false);
  const [tool, setTool] = useState<'ride' | 'saw'>('ride');
  const [hints, setHints] = useState(true);
  const [plan, setPlan] = useState<readonly number[]>([]);
  const [said, setSaid] = useState<'' | 'none' | 'unknown' | 'yes'>('');
  const [cursor, setCursor] = useState(-1);
  const still = useStill();
  const clock = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const adj = useMemo(() => knightMoves(w, h, missing), [w, h, missing]);
  const cells = w * h - missing.size;
  const last = way[way.length - 1];
  const free = (v: number) => adj[v].filter((u) => !way.includes(u));
  const next = last === undefined ? [] : free(last);
  const home = way.length === cells && last !== undefined && adj[last].includes(way[0]);
  const done = way.length === cells && cells > 0 && !missing.has(way[0]);
  const reset = () => (setWay([]), setPlan([]), setSaid(''));
  const board = (a: number, b: number) => (setW(a), setH(b), setMissing(new Set()), reset(), setCursor(-1));

  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < Math.min(0.12, 5 / cells)) return;
    clock.current = 0;
    setWay(plan.slice(0, way.length + 1));
    if (way.length + 1 >= plan.length) setPlan([]);
  }, plan.length > way.length, box);
  const ask = (go: boolean) => {
    const from = way.length ? way : [[...Array(w * h).keys()].find((v) => !missing.has(v)) ?? 0];
    const got = completePath(adj, from, { closed, skip: new Set(missing), limit: 250000 });
    if (got === 'none' || got === 'unknown') return setSaid(got);
    setSaid('yes');
    if (go) {
      if (still) setWay(got.path);
      else setPlan(got.path);
    }
  };
  const tap = (v: number) => {
    setPlan([]);
    setSaid('');
    if (tool === 'saw') {
      const out = new Set(missing);
      if (!out.delete(v) && out.size < w * h - 1) out.add(v);
      setMissing(out);
      return setWay([]);
    }
    if (missing.has(v)) return;
    if (v === last) setWay(way.slice(0, -1));
    else if (!way.length) setWay([v]);
    else if (next.includes(v)) setWay([...way, v]);
  };
  const grid = (cw: number, ch: number) => {
    const s = Math.min((cw - 16) / w, (ch - 16) / h);
    return { s, x: (cw - s * w) / 2, y: (ch - s * h) / 2 };
  };
  const canvas = useCanvas((ctx, cw, ch) => {
    const { s, x, y } = grid(cw, ch);
    const at = (v: number): [number, number] => [x + ((v % w) + 0.5) * s, y + (Math.floor(v / w) + 0.5) * s];
    const order = new Map(way.map((v, i) => [v, i]));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let v = 0; v < w * h; v++) {
      if (missing.has(v)) continue;
      const [cx, cy] = at(v);
      const dark = (v % w) + Math.floor(v / w);
      const i = order.get(v);
      ctx.fillStyle = i === undefined ? (dark % 2 ? '#1e293b' : '#334155') : `hsl(${172 + (110 * i) / Math.max(1, cells - 1)}, 62%, ${dark % 2 ? 30 : 36}%)`;
      ctx.fillRect(cx - s / 2 + 1, cy - s / 2 + 1, s - 2, s - 2);
      if (next.includes(v)) {
        const onward = free(v).length;
        ctx.fillStyle = hints ? (onward === 0 && way.length + 1 < cells ? INK.warn : INK.pick) : INK.pick;
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.28, 0, 2 * Math.PI);
        ctx.fill();
        if (hints) {
          ctx.fillStyle = '#0a0a1a';
          ctx.font = `700 ${Math.max(10, s * 0.3)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.fillText(String(onward), cx, cy + 1);
        }
      }
      if (cursor === v) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(cx - s / 2 + 3, cy - s / 2 + 3, s - 6, s - 6);
      }
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = Math.max(2, s * 0.055);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    way.forEach((v, i) => (i ? ctx.lineTo(...at(v)) : ctx.moveTo(...at(v))));
    if (home) ctx.closePath();
    ctx.stroke();
    if (last !== undefined) {
      const [cx, cy] = at(last);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.34, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0a0a1a';
      ctx.font = `${s * 0.52}px serif`;
      ctx.fillText('♞\uFE0E', cx, cy + s * 0.03);
    }
  }, [w, h, missing, way, hints, cursor, home, cells]);
  const light = [...Array(w * h).keys()].filter((v) => !missing.has(v) && ((v % w) + Math.floor(v / w)) % 2 === 0).length;
  const dark = cells - light;
  const parity = closed ? light !== dark : Math.abs(light - dark) > 1;
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas
          ref={canvas}
          tabIndex={0}
          data-keyboard-scope
          role="application"
          aria-label={`A board of ${w} by ${h}. Arrow keys choose a square and Enter ${tool === 'ride' ? 'rides there' : 'saws it out or puts it back'}.`}
          onClick={(e) => {
            const [px, py] = cssPoint(e);
            const { s, x, y } = grid(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            const [i, j] = [Math.floor((px - x) / s), Math.floor((py - y) / s)];
            setCursor(-1);
            if (i >= 0 && j >= 0 && i < w && j < h) tap(j * w + i);
          }}
          onKeyDown={(e) => {
            const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
            const c = cursor < 0 ? (last ?? 0) : cursor;
            if (d) setCursor(Math.min(h - 1, Math.max(0, Math.floor(c / w) + d[1])) * w + Math.min(w - 1, Math.max(0, (c % w) + d[0])));
            else if (e.key === 'Enter' || e.key === ' ') tap(c);
            else return;
            e.preventDefault();
          }}
          className="block h-[360px] w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[560px]"
          style={{ background: INK.background }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'ride', label: 'Ride' }, { value: 'saw', label: 'Saw squares out' }]} />
          <OptionGroup aria-label="End" value={closed ? 'home' : 'any'} onValueChange={(v) => (setClosed(v === 'home'), setSaid(''), setPlan([]))} options={[{ value: 'any', label: 'End anywhere' }, { value: 'home', label: 'End a move from home' }]} />
          <ToggleButton pressed={hints} onPressedChange={setHints}>Count the ways on</ToggleButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => ask(true)} disabled={done || plan.length > 0}>Finish it for me</ActionButton>
          <ActionButton onClick={() => ask(false)} disabled={done}>Can it still be done?</ActionButton>
          <ActionButton onClick={() => (setPlan([]), setSaid(''), setWay(way.slice(0, -1)))} disabled={!way.length}>Step back</ActionButton>
          <ActionButton onClick={reset} disabled={!way.length}>Clear</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Squares across" value={w} min={3} max={12} onValueChange={(v) => board(v, h)} />
          <LabeledSlider label="Squares down" value={h} min={3} max={12} onValueChange={(v) => board(w, v)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${way.length} of ${cells}`} label="squares visited" />
          <DemoStat value={next.length} label="ways on from here" alarming={!next.length && !done && way.length > 0} />
          <DemoStat value={`${light} and ${dark}`} label="light and dark squares" />
        </div>
        <DemoCallout>
          {done && (!closed || home)
            ? home ? 'Every square once, and the knight can jump back to where it began.' : 'Every square visited exactly once.'
            : done
              ? 'Every square visited, but the knight cannot get home in one move. Step back and try another ending.'
              : parity
                ? `A knight changes colour with every jump, so ${closed ? 'a round trip needs as many light squares as dark ones' : 'the two colours can differ by one square at most'}. Here there are ${light} light and ${dark} dark. It cannot be done.`
              : said === 'none'
                ? `No. The computer tried everything, and ${way.length > 1 ? 'the path so far cannot be completed. Step back.' : way.length ? 'from this square it cannot be done.' : 'it cannot be done from the first square. Try beginning elsewhere.'}`
                : said === 'unknown'
                  ? 'The computer reached its limit of steps without an answer. That is not a proof either way.'
                  : said === 'yes' && !plan.length
                    ? 'Yes, it can still be done.'
                      : !next.length && way.length
                        ? `Stuck, with ${several(cells - way.length, 'square', 'squares')} left. Step back.`
                        : hints ? 'The number in each amber circle tells how many ways on the knight would have from there. An old rule says: jump where there are fewest.' : 'Jump to any amber circle.'}
        </DemoCallout>
        <DemoNote>The computer follows the rule of H. C. von Warnsdorff (1823), always to the square with fewest ways on, and backs out of dead ends. For a round trip it may also turn stretches of a finished path about until the ends meet. When it says no, it has ruled out every way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
