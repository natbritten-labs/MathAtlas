'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { factorial } from '@/lib/combinatorics/exact';
import { applyChange, parseNotation, plainChanges, ring } from '@/lib/combinatorics/permutations';
import type { StopSound } from '@/components/Fourier/shared/audio';
import { useDemoSound } from '@/components/WavesAndOptics/shared/kit';
import { DemoCallout, INK, SANS, TextField, clamp, count, cssPoint, line, several, tint, useCanvas, useSimLoop } from '../shared/kit';

type Source = 'plain' | 'method' | 'own';
const METHODS: Record<number, string> = { 3: '3.1', 4: 'x14x14,12', 5: '5.1.5.1.5,125', 6: 'x16x16x16,12' };
/** A major scale, with the treble (bell 1) the highest note. */
const NOTES = [784, 698.46, 659.26, 587.33, 523.25, 493.88];

/** Columns, rows in each, and spacing that let the rows fill the frame. */
function grid(total: number, bells: number, w: number, h: number) {
  let best = { columns: 1, per: total, dx: 0, dy: 0 };
  for (let columns = 1; columns <= 80; columns++) {
    const per = Math.ceil(total / columns);
    const [dx, dy] = [Math.min(44, (w / columns - 14) / bells), Math.min(42, (h - 24) / per)];
    if (Math.min(dx, dy) > Math.min(best.dx, best.dy) + 0.01) best = { columns, per, dx, dy };
  }
  return best;
}

/** Every order of a few bells, rung as a path in which only neighbours change places. */
export function RingTheChanges() {
  const [bells, setBells] = useState(4);
  const [source, setSource] = useState<Source>('plain');
  const [notation, setNotation] = useState(METHODS[4]);
  const [own, setOwn] = useState<string[]>(['x', '14']);
  const [at, setAt] = useState(0);
  const [clock, setClock] = useState(0);
  const [running, setRunning] = useState(false);
  const [quick, setQuick] = useState<1 | 3>(1);
  const box = useRef<HTMLDivElement>(null);
  const sound = useDemoSound(box);
  const voice = useRef<{ ctx: AudioContext; out: AudioNode } | null>(null);
  const all = Number(factorial(bells));

  const parsed = useMemo(() => parseNotation(notation, bells), [notation, bells]);
  const { rows, falseAt, closed } = useMemo(() => {
    if (source === 'plain') return { rows: plainChanges(bells), falseAt: null, closed: true };
    if (source === 'method') return 'changes' in parsed ? ring(bells, parsed.changes, 2 * all) : { rows: [Array.from({ length: bells }, (_, i) => i)], falseAt: null, closed: false };
    const rows = [Array.from({ length: bells }, (_, i) => i)];
    const seen = new Set([rows[0].join()]);
    let falseAt: number | null = null;
    let closed = false;
    for (const c of own) {
      const next = applyChange(rows[rows.length - 1], c)!;
      if (next.join() === rows[0].join()) {
        closed = true;
        break;
      }
      if (seen.has(next.join())) falseAt ??= rows.length;
      seen.add(next.join());
      rows.push(next);
    }
    return { rows, falseAt, closed };
  }, [source, bells, parsed, own, all]);
  const distinct = new Set(rows.map(String)).size;
  const here = Math.min(at, rows.length - 1);

  const strike = useCallback((bell: number) => {
    const v = voice.current;
    if (!v) return;
    const now = v.ctx.currentTime;
    // A bell's partials: hum, prime, tierce, quint and nominal.
    for (const [ratio, amp, life] of [[0.5, 0.25, 1.6], [1, 0.4, 0.9], [1.19, 0.2, 0.6], [1.5, 0.12, 0.45], [2, 0.3, 0.5]]) {
      const o = v.ctx.createOscillator();
      const g = v.ctx.createGain();
      o.frequency.value = NOTES[bell] * ratio;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(amp * 0.6, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, now + life);
      o.connect(g).connect(v.out);
      o.start(now);
      o.stop(now + life + 0.05);
    }
  }, []);
  const latest = useRef(-1);
  useSimLoop((dt) => {
    const next = clock + dt * 5 * quick;
    const beat = Math.floor(next);
    // One blow for each bell, and a short rest after every second row.
    const length = 2 * bells + 1;
    const pair = Math.floor(beat / length);
    const inPair = beat % length;
    const row = 2 * pair + (inPair >= bells ? 1 : 0);
    const place = inPair % bells;
    if (beat !== latest.current) {
      latest.current = beat;
      if (row >= rows.length) {
        setRunning(false);
        setAt(rows.length - 1);
        sound.stop();
        return;
      }
      if (inPair < 2 * bells) {
        setAt(row);
        strike(rows[row][place]);
      }
    }
    setClock(next);
  }, running, box);
  const start = () => {
    const from = here >= rows.length - 1 ? 0 : here;
    const c = Math.floor(from / 2) * (2 * bells + 1);
    latest.current = c - 1;
    setClock(c);
    sound.play((ctx, out): StopSound => {
      voice.current = { ctx, out };
      return () => (voice.current = null);
    });
    setRunning(true);
  };
  const halt = () => {
    setRunning(false);
    sound.stop();
  };
  useEffect(() => {
    setRunning(false);
    setAt((a) => Math.min(a, rows.length - 1));
  }, [rows]);

  const change = (b: number) => {
    setBells(b);
    setNotation(METHODS[b]);
    setOwn([]);
    setAt(0);
  };
  const followed = bells - 1;
  const ref = useCanvas((ctx, w, h) => {
    const shown = closed ? [...rows, rows[0]] : rows;
    const { columns, per, dx, dy } = grid(shown.length, bells, w, h);
    const room = w / columns;
    const spot = (r: number, place: number): [number, number] => {
      const c = Math.floor(r / per);
      return [c * room + room / 2 + (place - (bells - 1) / 2) * dx, dy / 2 + 8 + (r - c * per) * dy];
    };
    const small = dx < 11 || dy < 11;
    for (const bell of [0, followed]) {
      ctx.strokeStyle = tint(bell);
      ctx.lineWidth = small ? 1.5 : 2.5;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      shown.forEach((row, r) => {
        const [x, y] = spot(r, row.indexOf(bell));
        if (r % per === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    const seen = new Set<string>();
    shown.forEach((row, r) => {
      const again = seen.has(row.join()) && r < rows.length;
      seen.add(row.join());
      const [x0, y] = spot(r, 0);
      if (r === here) {
        ctx.fillStyle = INK.pointSoft;
        ctx.fillRect(x0 - dx / 2 - 3, y - dy / 2, dx * bells + 6, dy);
      }
      if (again) line(ctx, x0 - dx / 2, y, x0 + dx * (bells - 0.5), y, INK.warn, 2);
      if (small) return;
      row.forEach((b, i) => {
        const [x] = spot(r, i);
        ctx.font = `${b === 0 || b === followed ? 700 : 400} ${Math.min(17, dy * 0.7)}px ${SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = r === here ? '#4a4325' : INK.background;
        ctx.strokeText(String(b + 1), x, y + 1);
        ctx.fillStyle = again ? INK.warn : r >= rows.length ? INK.dim : b === 0 || b === followed ? tint(b) : INK.text;
        ctx.fillText(String(b + 1), x, y + 1);
      });
    });
  }, [rows, closed, here, bells]);
  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const [px, py] = cssPoint(e);
    const { columns, per, dy } = grid(rows.length + (closed ? 1 : 0), bells, r.width || 1, r.height || 1);
    if (!(dy > 0)) return;
    halt();
    setAt(clamp(Math.floor(px / ((r.width || 1) / columns)) * per + Math.floor((py - 8) / dy), 0, rows.length - 1));
  };

  // For the reader's own touch: which pairs swap next.
  const options = useMemo(() => {
    const out: { change: string; row: number[] }[] = [];
    const last = rows[rows.length - 1];
    const grow = (i: number, stay: string) => {
      if (i >= bells) {
        const c = stay || 'x';
        if (stay.length === bells) return;
        out.push({ change: c, row: applyChange(last, c)! });
        return;
      }
      if (i + 1 < bells) grow(i + 2, stay);
      grow(i + 1, stay + String(i + 1));
    };
    grow(0, '');
    return out;
  }, [rows, bells]);
  const known = new Set(rows.map(String));
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas ref={ref} className="block h-[34rem] w-full cursor-pointer sm:h-[26rem]" role="img" aria-label={`${several(rows.length, 'row')} of ${bells} bells. Now at ${rows[here].map((b) => b + 1).join('')}.`} onPointerDown={pick} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={running ? halt : start} disabled={rows.length < 2}>{running ? 'Stop' : 'Ring'}</ActionButton>
          <OptionGroup aria-label="Pace" value={quick} onValueChange={setQuick} options={[{ value: 1, label: 'Steady' }, { value: 3, label: 'Quick' }]} />
          <OptionGroup aria-label="Bells" value={bells} onValueChange={change} options={[3, 4, 5, 6].map((b) => ({ value: b, label: `${b} bells` }))} />
        </div>
        <OptionGroup aria-label="What to ring" value={source} onValueChange={setSource} options={[{ value: 'plain', label: 'One swap at a time' }, { value: 'method', label: 'A method' }, { value: 'own', label: 'Compose your own' }]} />
        {source === 'method' && <TextField label="Place notation: x swaps every pair, digits name the places that stay, a comma means there and back" value={notation} onChange={setNotation} maxLength={60} error={'error' in parsed ? parsed.error : null} />}
        {source === 'own' && (
          <div className="flex flex-wrap items-center gap-2">
            {!closed && rows.length < 60 && options.map((o) => (
              <ActionButton key={o.change} onClick={() => { setOwn([...own, o.change]); setAt(rows.length); }} aria-label={`Next row ${o.row.map((b) => b + 1).join('')}${o.row.join() === rows[0].join() ? ', back to the start' : known.has(o.row.join()) ? ', heard before' : ''}`}>
                <span className={known.has(o.row.join()) && o.row.join() !== rows[0].join() ? 'line-through opacity-60' : ''}>{o.row.map((b) => b + 1).join('')}</span>
              </ActionButton>
            ))}
            <ActionButton onClick={() => setOwn(own.slice(0, closed ? rows.length - 1 : -1))} disabled={!own.length}>Take one back</ActionButton>
            <ActionButton onClick={() => setOwn([])} disabled={!own.length}>Start again</ActionButton>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(distinct)} label="different rows" />
          <DemoStat value={`${bells}! = ${count(all)}`} label="orders there are" tone="cyan" />
        </div>
        <DemoCallout>
          {source === 'method' && 'error' in parsed
            ? 'Fix the notation above to hear the method.'
            : falseAt !== null
              ? `Row ${falseAt + 1} has been heard before (struck through). Ringers call such a touch false.`
              : distinct === all
                ? source === 'plain'
                  ? `Every one of the ${count(all)} orders is here once, each made from the last by a single swap of neighbours. Follow bell ${bells}, the heaviest: it sweeps from side to side while the others change one step each time it reaches an edge.`
                  : `All ${count(all)} orders, none repeated, ${closed ? 'and one more change comes back to rounds' : 'though it does not end at rounds'}. Ringers call this the extent.`
                : closed
                  ? `${count(distinct)} rows without a repeat, then back to rounds. That is ${(100 * distinct / all).toFixed(distinct * 20 < all ? 1 : 0)}% of all the orders.`
                  : source === 'own'
                    ? `Choose the next row. Every bell may move one place at most, because a swinging bell cannot be hurried. Try to hear all ${count(all)} rows and come home.`
                    : `${count(distinct)} rows so far, and it has not come round.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
