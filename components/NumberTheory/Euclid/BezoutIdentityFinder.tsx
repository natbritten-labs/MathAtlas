'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { egcdB } from '@/lib/number-theory/big';
import { gcd } from '@/lib/number-theory/divisibility';
import { Board, Key, PixelSvg, Reading, Readings, plural, useLoop, useStill } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const minus = (v: number) => String(v).replace('-', '−');

/** Two jugs and a tap: which amounts can you measure? */
export function BezoutIdentityFinder() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [a, setA] = useState(9);
  const [b, setB] = useState(5);
  const [want, setWant] = useState(7);
  const [[p, q], setJugs] = useState<[number, number]>([4, 5]);
  const [seen, setSeen] = useState<number[]>([0, 4, 5, 9]);
  const [moves, setMoves] = useState(2);
  const [auto, setAuto] = useState(false);
  const wait = useRef(0);
  const g = gcd(a, b);
  const possible = want % g === 0;
  const { x } = egcdB(BigInt(a), BigInt(b));
  // The pair for the amount wanted, with the first multiplier as small as it can be while not negative.
  const k = want / g;
  const u = possible ? ((((Number(x) * k) % (b / g)) + b / g) % (b / g)) : 0;
  const v = possible ? (want - a * u) / b : 0;
  const go = (np: number, nq: number) => {
    if (np === p && nq === q) return;
    setJugs([np, nq]);
    setMoves((m) => m + 1);
    setSeen((s) => [...new Set([...s, np, nq, np + nq])]);
  };
  const start = () => { setJugs([0, 0]); setSeen([0]); setMoves(0); };
  // Fill the first, pour it into the second, empty the second when full, for ever.
  const next = () => {
    if (q === b) go(p, 0);
    else if (p === 0) go(a, q);
    else { const t = Math.min(p, b - q); go(p - t, q + t); }
  };
  const have = p === want || q === want || p + q === want;
  useLoop(box, auto && !have, (dt) => {
    wait.current += dt;
    if (wait.current < 0.45) return;
    wait.current = 0;
    if (moves > 300) setAuto(false);
    else next();
  });
  const amounts = Array.from({ length: a + b + 1 }, (_, i) => i);
  const pour = (toSecond: boolean) => { const t = toSecond ? Math.min(p, b - q) : Math.min(q, a - p); go(toSecond ? p - t : p + t, toSecond ? q + t : q - t); };

  return (
    <DemoFrame>
      <Board boardRef={box}>
        <PixelSvg height={(w) => (w < 480 ? 300 : 320)} label={`A jug of ${a} litres holding ${p} and a jug of ${b} litres holding ${q}.`}>
          {(w, h) => {
            const top = Math.max(a, b);
            const unit = (h - 122) / top;
            const base = h - 74;
            const wide = Math.min(110, w * 0.26);
            const jug = (cx: number, size: number, held: number, colour: string) => (
              <g>
                <rect x={cx - wide / 2} y={base - held * unit} width={wide} height={held * unit} fill={alpha(colour, 0.55)} style={still ? undefined : { transition: 'all 0.3s' }} />
                <path d={`M${cx - wide / 2},${base - size * unit}V${base}H${cx + wide / 2}V${base - size * unit}`} fill="none" stroke={colour} strokeWidth={3} strokeLinejoin="round" />
                {Array.from({ length: size }, (_, i) => <line key={i} x1={cx - wide / 2} x2={cx - wide / 2 + (i % 5 === 4 ? 16 : 9)} y1={base - (i + 1) * unit} y2={base - (i + 1) * unit} stroke={INK.faint} />)}
                <text x={cx} y={base - size * unit - 10} textAnchor="middle" fontSize={13} fill={colour}>holds {size}</text>
                <text x={cx} y={base - Math.max(1.2, held / 2) * unit + 6} textAnchor="middle" fontSize={22} fontWeight={700} fontFamily="ui-monospace, monospace" fill={INK.white}>{held}</text>
              </g>
            );
            const cell = (w - 8) / amounts.length;
            return (
              <>
                {jug(w * 0.28, a, p, INK.prime)}
                {jug(w * 0.72, b, q, INK.other)}
                <text x={4} y={h - 46} fontSize={12} fill={INK.dim}>amounts measured so far</text>
                {amounts.map((n) => (
                  <g key={n}>
                    <rect x={4 + n * cell + 1} y={h - 36} width={cell - 2} height={22} rx={3} fill={seen.includes(n) ? alpha(INK.good, 0.75) : n % g ? alpha(INK.bad, 0.18) : INK.panel} stroke={n === want ? INK.white : 'none'} strokeWidth={2} />
                    {(cell >= 15 || n % 5 === 0) && <text x={4 + (n + 0.5) * cell} y={h - 20.5} textAnchor="middle" fontSize={11} fontWeight={600} fill={seen.includes(n) ? INK.background : INK.text}>{n}</text>}
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, 'measured'], [INK.panel, 'possible'], ...(g > 1 ? [[alpha(INK.bad, 0.4), 'impossible'] as const] : [])]} />
        <Readings>
          <Reading name="gcd of the two jugs">{g}</Reading>
          <Reading name="Moves">{moves}</Reading>
          <Reading name={`Fillings of ${a}, in the formula`} colour={INK.prime}>{possible ? minus(u) : '—'}</Reading>
          <Reading name={`Fillings of ${b}, in the formula`} colour={INK.other}>{possible ? minus(v) : '—'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => go(a, q)} disabled={p === a}>Fill the {a}</ActionButton>
          <ActionButton onClick={() => go(p, b)} disabled={q === b}>Fill the {b}</ActionButton>
          <ActionButton onClick={() => pour(true)} disabled={!p || q === b}>Pour first into second</ActionButton>
          <ActionButton onClick={() => pour(false)} disabled={!q || p === a}>Pour second into first</ActionButton>
          <ActionButton onClick={() => go(0, q)} disabled={!p}>Empty the {a}</ActionButton>
          <ActionButton onClick={() => go(p, 0)} disabled={!q}>Empty the {b}</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={have || !possible} onClick={() => { if (still) next(); else setAuto((s) => !s); }}>{still ? 'One move by the recipe' : auto && !have ? 'Stop' : 'Do it by the recipe'}</ActionButton>
          <ActionButton onClick={() => { setAuto(false); start(); }}>Empty both and start again</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="First jug" value={a} min={2} max={16} onValueChange={(n) => { setA(n); setWant((w) => Math.min(w, n + b - 1)); setAuto(false); start(); }} />
          <LabeledSlider label="Second jug" value={b} min={2} max={16} tone="blue" onValueChange={(n) => { setB(n); setWant((w) => Math.min(w, a + n - 1)); setAuto(false); start(); }} />
          <LabeledSlider label="Amount wanted" value={want} min={1} max={a + b - 1} onValueChange={(n) => { setWant(n); setAuto(false); }} />
        </div>
        <DemoCallout tone={have ? 'emerald' : possible ? undefined : 'rose'}>
          {!possible
              ? `Never. Both jugs hold a multiple of ${g}, and filling, emptying and pouring keep it that way, so ${want} cannot appear.`
              : `${have ? `There it is, after ${plural(moves, 'move')}. ` : ''}${want} = ${a} × ${u} ${v < 0 ? '−' : '+'} ${b} × ${Math.abs(v)}${v < 0 ? `: fill the first jug ${plural(u, 'time')} and throw away the second ${plural(-v, 'time')}.` : '.'}`}
        </DemoCallout>
        <DemoNote>The recipe: fill the first jug, pour it into the second, empty the second whenever it is full, and repeat. It passes through every multiple of the gcd that fits.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
