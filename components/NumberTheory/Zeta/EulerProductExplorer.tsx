'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { zetaReal } from '@/lib/rh/zeta';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, list, plural, text } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37];
const MOST = 1200;

/** The series for ζ(s) as tiles; each prime switched on claims every number it can help to build. */
export function EulerProductExplorer() {
  const [s, setS] = useState(1.5);
  const [on, setOn] = useState<number[]>([2, 3]);
  const product = on.reduce((v, p) => v / (1 - p ** -s), 1);
  const whole = s > 1 ? zetaReal(s) : Infinity;
  // Tiles in rows: tile n has area 1/n^s. Row heights fall as the numbers grow.
  const built = useMemo(() => Array.from({ length: MOST + 1 }, (_, n) => { if (!n) return false; let v = n; for (const p of on) while (v % p === 0) v /= p; return v === 1; }), [on]);
  const shown = useMemo(() => { let sum = 0; for (let n = 1; n <= MOST; n++) sum += n ** -s; return sum; }, [s]);
  const toggle = (p: number) => setOn((v) => (v.includes(p) ? v.filter((q) => q !== p) : [...v, p].sort((a, b) => a - b)));
  const claimed = built.filter(Boolean).length;
  return (
    <DemoFrame>
      <Board>
        <Caption>Tile n has area 1 / n<sup>{s.toFixed(2)}</sup>. A tile lights up when its number can be built from the primes you have switched on.</Caption>
        <Stage
          height="clamp(280px, 46vw, 400px)"
          label={`Tiles for the numbers 1 to ${MOST}; those built from ${on.join(', ') || 'no primes'} are lit.`}
          deps={[s, built]}
          draw={(ctx, w, h) => {
            // Pack the tiles row by row: each row takes tiles until they are about as wide as high.
            const unit = (w * h) / shown;
            let [n, y] = [1, 0];
            while (n <= MOST && y < h - 1) {
              let [area, last, end] = [0, Infinity, n];
              for (let k = n; k <= MOST; k++) {
                const a = area + k ** -s * unit;
                const row = a / w;
                const mid = Math.sqrt(k ** -s * unit);
                const off = Math.abs(Math.log(row / mid));
                if (off > last && k > n) break;
                [area, last, end] = [a, off, k];
              }
              const tall = area / w;
              let x = 0;
              for (let k = n; k <= end; k++) {
                const wide = (k ** -s * unit) / tall;
                const least = PRIMES.findIndex((p) => k % p === 0);
                ctx.fillStyle = built[k] ? (k === 1 ? INK.white : piece(least)) : INK.panel;
                const gap = Math.min(1, wide * 0.12);
                ctx.fillRect(x + gap / 2, y + gap / 2, wide - gap, tall - gap);
                const size = Math.min(26, wide / (String(k).length * 0.75), tall * 0.6);
                if (size >= 9) text(ctx, String(k), x + wide / 2, y + tall / 2, { size, mono: true, colour: built[k] ? INK.background : INK.dim });
                x += wide;
              }
              y += tall;
              n = end + 1;
            }
          }}
        />
        <Key items={[...on.slice(0, 6).map((p) => [piece(PRIMES.indexOf(p)), `least prime ${p}`] as const), [alpha('#94a3b8', 0.3), 'not yet built']]} />
        <div className="rounded-lg p-3 text-sm" style={{ background: INK.panel }}>
          <p className="font-mono [overflow-wrap:anywhere]">{on.length ? on.map((p, i) => <React.Fragment key={p}>{i > 0 && ' × '}<span style={{ color: piece(PRIMES.indexOf(p)) }}>{(1 / (1 - p ** -s)).toFixed(4)}</span></React.Fragment>) : '1'} = <strong>{product.toFixed(5)}</strong></p>
          <Caption>One factor 1 / (1 − 1 / p<sup>s</sup>) for each prime. The product is the area of all lit tiles, including those beyond the picture.</Caption>
        </div>
        <Readings>
          <Reading name="Lit, all the way to infinity" colour={INK.prime}>{product.toFixed(5)}</Reading>
          <Reading name={`ζ(${s.toFixed(2)}), all tiles`}>{Number.isFinite(whole) ? whole.toFixed(5) : 'infinite'}</Reading>
          <Reading name="Share claimed">{Number.isFinite(whole) ? `${((100 * product) / whole).toFixed(2)}%` : '0%'}</Reading>
          <Reading name={`Numbers lit up to ${MOST.toLocaleString('en-US')}`}>{claimed}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Primes to switch on">
          {PRIMES.map((p) => <ActionButton key={p} primary={on.includes(p)} aria-label={`Prime ${p}, ${on.includes(p) ? 'on' : 'off'}`} onClick={() => toggle(p)}>{p}</ActionButton>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setOn(PRIMES)}>All twelve</ActionButton>
          <ActionButton onClick={() => setOn([])}>None</ActionButton>
        </div>
        <LabeledSlider label="s" value={Math.round(s * 100)} displayValue={s.toFixed(2)} min={100} max={400} onValueChange={(v) => setS(clamp(v / 100, 1, 4))} />
        <DemoCallout tone={s === 1 ? 'amber' : undefined}>
          {s === 1
            ? `At s = 1 all the tiles together have infinite area, yet any finite set of primes claims only a finite part: here ${product.toFixed(3)}. So finitely many primes can never build every number. That is Euler’s proof that there are infinitely many.`
            : `${on.length ? `${list(on)} ${on.length === 1 ? 'claims' : 'claim'}` : 'With no primes, only 1 is lit. That is'} ${((100 * product) / whole).toFixed(2)}% of the total area. ${s === 2 ? 'At s = 2 the total is π² / 6.' : 'Every number is a product of primes in just one way, so with all primes switched on each tile is lit exactly once.'}`}
        </DemoCallout>
        <DemoNote>The picture holds the first {plural(MOST, 'tile')}. Euler found this product in 1737.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
