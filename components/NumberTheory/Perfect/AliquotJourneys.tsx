'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { extendRun, type AliquotRun } from '@/lib/number-theory/aliquot';
import { parseBig, showBig } from '@/lib/number-theory/big';
import { Axes, Board, Caption, PixelSvg, Reading, Readings, TextField, clamp, count, linear, niceTicks, plural, useLoop } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRESETS = [{ value: '138', label: '138' }, { value: '28', label: '28' }, { value: '220', label: '220' }, { value: '12496', label: '12,496' }, { value: '14316', label: '14,316' }, { value: '840', label: '840' }, { value: '276', label: '276' }];
const LIMITS = { terms: 900, digits: 34, budget: 50_000 };
const LEHMER = [276, 552, 564, 660, 966];
const log10 = (v: bigint) => { const s = v.toString(); return s.length - 1 + Math.log10(Number(s.slice(0, 15)) / 10 ** (Math.min(15, s.length) - 1)); };
const begin = (n: bigint): AliquotRun => ({ terms: [n], ending: 'too-long', back: -1 });

/** Replace a number by the sum of its smaller divisors, again and again. */
export function AliquotJourneys() {
  const box = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState('138');
  const [start, setStart] = useState(BigInt(138));
  const run = useRef<AliquotRun>(begin(BigInt(138)));
  const [, redraw] = useState(0);
  const [done, setDone] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [older, setOlder] = useState<{ name: string; line: number[] }[]>([]);
  const read = parseBig(typed, 18);
  const problem = 'error' in read ? read.error : read.value < BigInt(2) ? 'use 2 or more' : null;
  const go = (text: string) => {
    setTyped(text);
    const r = parseBig(text, 18);
    if ('error' in r || r.value < BigInt(2) || r.value === start) return;
    const old = run.current.terms;
    if (old.length > 3) setOlder((v) => [...v.filter((o) => o.name !== start.toString()), { name: start.toString(), line: old.map(log10) }].slice(-3));
    run.current = begin(r.value);
    setStart(r.value);
    setDone(false);
    setPick(null);
  };
  // Compute a few terms each frame; factoring large terms takes most of the time.
  const work = () => {
    const until = performance.now() + 9;
    let end = false;
    for (let k = 0; k < 4 && !end && performance.now() < until; k++) end = extendRun(run.current, LIMITS.terms, LIMITS.digits, LIMITS.budget);
    if (end) setDone(true);
    redraw((v) => v + 1);
  };
  useLoop(box, !done, work);
  useEffect(() => { if (typeof requestAnimationFrame === 'undefined') setDone(true); }, []);
  const { terms, ending, back } = run.current;
  const logs = useMemo(() => terms.map(log10), [terms.length, start]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = logs.indexOf(Math.max(...logs));
  const at = clamp(pick ?? (done && ending !== 'one' ? terms.length - 1 : top), 0, terms.length - 1);
  const loops = done && back >= 0;
  const closing = loops ? [...logs, logs[back]] : logs;
  const span = Math.max(closing.length - 1, 6);
  const high = Math.max(2, ...logs, ...older.flatMap((o) => o.line)) * 1.06;
  const box0 = (w: number, h: number) => ({ left: 40, right: w - 14, top: 28, bottom: h - 34 });
  const known = LEHMER.includes(Number(start));
  const said = !done
    ? `Working. ${count(terms.length)} terms so far.`
    : ending === 'one' ? `It ends. After ${plural(terms.length - 1, 'step')} the walk from ${showBig(start)} reaches ${terms.length > 1 && terms[terms.length - 1] === BigInt(1) ? '1' : 'the end'}, whose only divisor is itself. Its highest point was ${showBig(terms[top])}.`
      : ending === 'perfect' ? `${showBig(terms[back])} is perfect: its smaller divisors add up to itself, so the walk stays there for ever.`
        : ending === 'amicable' ? `${showBig(terms[back])} and ${showBig(terms[back + 1])} are an amicable pair. Each is the sum of the smaller divisors of the other, and the walk goes to and fro.`
          : ending === 'sociable' ? `The walk goes round a ring of ${terms.length - back} numbers for ever. Such numbers are called sociable.`
            : `This page stops here: ${ending === 'too-long' ? `it follows at most ${count(LIMITS.terms)} terms` : ending === 'too-big' ? `the last term has more than ${LIMITS.digits} digits` : 'the last term was too hard to factor quickly'}.${known ? ` Nobody knows how the walk from ${start} ends, though it has been followed for thousands of terms.` : ' That says nothing about how the walk ends.'}`;
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <PixelSvg
          height={(w) => clamp(w * 0.46, 260, 390)}
          label={`The walk from ${start}: ${terms.length} terms.`}
          onPointer={(p) => { if (!p) return; const w = box.current?.querySelector('svg')?.clientWidth ?? 600; const b = box0(w, 0); setPick(clamp(Math.round(((p.x - b.left) / (b.right - b.left)) * span), 0, terms.length - 1)); }}
        >
          {(w, h) => {
            const b = box0(w, h);
            const [x, y] = [linear(0, span, b.left, b.right), linear(0, high, b.bottom, b.top)];
            const line = (v: number[]) => v.slice(0, span + 1).map((l, i) => `${x(i).toFixed(1)},${y(l).toFixed(1)}`).join(' ');
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={niceTicks(0, span, w < 480 ? 4 : 8).filter(Number.isInteger)} yTicks={niceTicks(0, high, 6).filter(Number.isInteger)} xLabel="step" yLabel="digits in the term" formatY={(v) => String(v + 1)} />
                {older.map((o) => <polyline key={o.name} points={line(o.line)} fill="none" stroke={alpha(INK.other, 0.32)} strokeWidth={1.5} />)}
                <polyline points={line(closing)} fill="none" stroke={INK.prime} strokeWidth={closing.length > 300 ? 1.5 : 2.2} strokeLinejoin="round" />
                {closing.length < 90 && logs.map((l, i) => <circle key={i} cx={x(i)} cy={y(l)} r={3} fill={i >= back && back >= 0 && done ? INK.good : INK.prime} />)}
                {loops && <path d={`M${x(terms.length)},${y(logs[back])} V${b.bottom - 6} H${x(back)} V${y(logs[back])}`} fill="none" stroke={INK.good} strokeDasharray="5 4" />}
                <line x1={x(at)} x2={x(at)} y1={b.top} y2={b.bottom} stroke={INK.faint} />
                <circle cx={x(at)} cy={y(logs[at])} r={6} fill={INK.white} stroke={INK.background} />
              </>
            );
          }}
        </PixelSvg>
        <Caption>Move over the walk to read a term.{older.length ? ` Faint: ${older.map((o) => o.name).join(', ')}.` : ''}</Caption>
        <Readings>
          <Reading name={`Step ${at}`} colour={INK.prime}>{showBig(terms[at])}</Reading>
          <Reading name="Next">{at + 1 < terms.length ? showBig(terms[at + 1]) : loops ? showBig(terms[back]) : ending === 'one' && done ? 'none' : 'not worked out'}</Reading>
          <Reading name="Highest so far">{showBig(terms[top])}</Reading>
          <Reading name="Terms">{count(terms.length)}{done ? '' : '…'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Numbers to start from" value={typed} options={PRESETS} onValueChange={go} />
        <div className="flex flex-wrap items-end gap-3">
          <TextField label="Or type a start, up to 18 digits" value={typed} onChange={go} error={problem} className="min-w-56" />
          <ActionButton onClick={() => go((start + BigInt(1)).toString())} disabled={start.toString().length > 17}>Next number</ActionButton>
          <ActionButton onClick={() => { let n = start + BigInt(1); while (n % BigInt(6)) n += BigInt(1); go(n.toString()); }} disabled={start.toString().length > 17}>Next multiple of 6</ActionButton>
        </div>
        <DemoCallout tone={done && ending === 'one' ? 'emerald' : loops ? 'emerald' : undefined}>{said}</DemoCallout>
        <DemoNote>Below 1,000 there are five starting numbers whose fate is unknown and which do not run into each other: 276, 552, 564, 660 and 966. They are named after Derrick Henry Lehmer.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
