'use client';

import React, { useMemo, useRef, useState } from 'react';
import { MODES, MODE_NAMES, SEQUENCES } from '@/lib/measure-theory/modes';
import { Board, axes, curve, inside, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, HUES, INK, Key, Legend, LabeledSlider, OptionGroup, fmt, tick, ticks, useSimLoop } from '../shared/kit';

const LAST = 64;

export function SequenceLab() {
  const [id, setId] = useState('typewriter');
  const [n, setN] = useState(6);
  const [e, setE] = useState(0.3);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);
  const holder = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.12) return;
    clock.current = 0;
    if (n >= LAST) setRunning(false);
    else setN(n + 1);
  }, running, holder);
  const q = SEQUENCES.find((s) => s.id === id)!;
  const moving = id === 'slide' || id === 'train';
  const width = q.finite ? 1 : moving ? 16 : 40;
  const from = moving ? Math.max(0, n - 12) : 0;
  const top = Math.max(1.15, q.sup(n) * 1.15);
  const measures = useMemo(() => [
    { name: 'largest value', colour: HUES[0], of: (k: number) => q.sup(k) },
    { name: `length above ${fmt(e, 2)}`, colour: HUES[1], of: (k: number) => q.above(k, e) },
    { name: 'integral', colour: HUES[2], of: (k: number) => q.mean(k) },
    { name: 'root of the integral of the square', colour: HUES[3], of: (k: number) => q.square(k) },
  ], [q, e]);
  const draw = (pen: Pen) => {
    axes(pen, ticks(from, from + width, 4), ticks(0, top, 4), { yName: `function number ${n}`, fx: tick, fy: tick });
    inside(pen, () => {
      const xs = Array.from({ length: 1601 }, (_, i) => from + (width * (i + 0.5)) / 1601);
      curve(pen, xs.map((x) => [x, q.value(n, x)] as [number, number]), INK.set, { width: 2.5, base: 0, fill: INK.setSoft });
      curve(pen, [[from, e], [from + width, e]], INK.outer, { width: 1.5, dash: [5, 4] });
    });
  };
  const chart = (pen: Pen) => {
    axes(pen, [1, 16, 32, 48, 64], [0, 1, 2], { yName: 'four ways to be small', xName: 'n' });
    inside(pen, () => {
      measures.forEach((m) => curve(pen, Array.from({ length: LAST }, (_, k) => [k + 1, Math.min(9, m.of(k + 1))] as [number, number]), m.colour, { width: 2 }));
      curve(pen, [[n, 0], [n, 3]], INK.exact, { width: 1, dash: [3, 4] });
    });
  };
  return (
    <DemoFrame>
      <div ref={holder}>
        <Board view={[from, from + width, 0, top]} height={260} margin={{ left: 36, right: 24, top: 28, bottom: 24 }} draw={draw} label="The nth function of the sequence" handles={[{ id: 'height', label: 'height to be above', x: from + width, y: e, axis: 'y', colour: INK.outer, step: 0.02, says: fmt(e, 2), onMove: (_, y) => setE(Math.max(0.02, Math.min(0.95, y))) }]} />
        <Board view={[1, LAST, 0, 2.2]} height={190} margin={{ left: 36, right: 24, top: 28, bottom: 38 }} draw={chart} label="Four measures of size against n" />
      </div>
      <DemoControls>
        <Legend>{measures.map((m) => <Key key={m.colour} colour={m.colour}>{m.name}</Key>)}</Legend>
        <OptionGroup aria-label="Sequence" value={id} onValueChange={(v) => (setId(v), setN(6), setRunning(false))} options={SEQUENCES.map((s) => ({ value: s.id, label: s.name }))} />
        <div className="flex flex-wrap items-end gap-3">
          <ActionButton primary onClick={() => (n >= LAST && setN(1), setRunning(!running))}>{running ? 'Stop' : 'Run'}</ActionButton>
          <LabeledSlider className="min-w-52 flex-1" label="n" value={n} min={1} max={LAST} onValueChange={(v) => (setRunning(false), setN(v))} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {measures.map((m) => <DemoStat key={m.colour} value={fmt(m.of(n))} label={m.name} />)}
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3" aria-label="Ways of converging to 0">
          {MODES.map((m) => {
            const yes = q.tends.includes(m);
            return <li key={m} className={yes ? 'text-foreground' : 'text-muted-foreground'}><span aria-hidden className={yes ? 'text-teal-700 dark:text-teal-300' : 'text-rose-700 dark:text-rose-300'}>{yes ? '✓' : '✕'}</span> <span className="sr-only">{yes ? 'yes:' : 'no:'}</span>{MODE_NAMES[m].replace(/\^(\d)/, '')}{/\^/.test(MODE_NAMES[m]) && <sup>{MODE_NAMES[m].slice(-1)}</sup>}</li>;
          })}
        </ul>
        <DemoCallout>{q.note}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
