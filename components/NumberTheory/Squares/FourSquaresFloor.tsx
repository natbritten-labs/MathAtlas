'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { parseBig, showBig } from '@/lib/number-theory/big';
import { arrangements, fourSquares, fourSquaresB, r4 } from '@/lib/number-theory/squares';
import { Board, Caption, PixelSvg, Reading, Readings, TextField, clamp, count, plural } from '../shared/Kit';
import { INK, piece } from '../shared/palette';

const SMALL = BigInt(3000);
const PRESETS = [{ value: '7', label: '7' }, { value: '310', label: '310' }, { value: '2026', label: '2026' }, { value: '10^20+39', label: '21 digits' }, { value: '10^49+9', label: '50 digits' }];

/** Any number of tiles makes four square floors. */
export function FourSquaresFloor() {
  const [typed, setTyped] = useState('310');
  const [n, setN] = useState(BigInt(310));
  const [pick, setPick] = useState(0);
  const read = parseBig(typed, 60);
  const problem = 'error' in read ? read.error : read.value < BigInt(1) ? 'use 1 or more' : null;
  const type = (t: string) => { setTyped(t); const r = parseBig(t, 60); if ('value' in r && r.value > BigInt(0)) { setN(r.value); setPick(0); } };
  const small = n <= SMALL;
  const ways = useMemo(() => (small ? fourSquares(Number(n)) : []), [n, small]);
  const large = useMemo(() => (small ? null : fourSquaresB(n)), [n, small]);
  const way: bigint[] = small ? ways[pick % ways.length].map(BigInt) : (large ?? []);
  const least = small ? Math.min(...ways.map((v) => v.filter(Boolean).length)) : 0;
  const total = small ? ways.reduce((s, v) => s + arrangements(v), 0) : 0;
  const sides = way.map(Number);
  const wide = sides.reduce((a, b) => a + b, 0) || 1;
  return (
    <DemoFrame>
      <Board>
        <Caption>{small ? `${count(Number(n))} tiles laid out as four square floors` : 'Four squares, drawn to scale'}</Caption>
        <PixelSvg height={(w) => clamp(((sides[0] || 1) / wide) * (w - 36) + 26, 120, 460)} label={`${n} as a sum of four squares.`}>
          {(w, h) => {
            const s = Math.min((w - 36) / wide, (h - 24) / (sides[0] || 1));
            let x = (w - wide * s - 36) / 2;
            return sides.map((a, i) => {
              const side = a * s;
              const left = x;
              x += side + 12;
              if (!a) return <text key={i} x={left} y={h - 26} fontSize={12} fill={INK.dim}>0</text>;
              const lines = small && s >= 4;
              return (
                <g key={i}>
                  <rect x={left} y={h - 22 - side} width={side} height={side} fill={piece(i)} />
                  {lines && Array.from({ length: a - 1 }, (_, k) => <path key={k} d={`M${left + (k + 1) * s} ${h - 22 - side}v${side}M${left} ${h - 22 - side + (k + 1) * s}h${side}`} stroke={INK.background} strokeWidth={1} />)}
                  {small && <text x={left + side / 2} y={h - 6} fontSize={12} textAnchor="middle" fill={piece(i)}>{a}</text>}
                </g>
              );
            });
          }}
        </PixelSvg>
        <p className="font-mono text-sm [overflow-wrap:anywhere]">{showBig(n, 80)} = {way.map((v, i) => <React.Fragment key={i}>{i > 0 && ' + '}<span style={{ color: piece(i) }}>{v.toLocaleString('en-US')}<sup>2</sup></span></React.Fragment>)}</p>
        <Readings>
          <Reading name="Fewest squares that do">{small ? least : 'not searched'}</Reading>
          <Reading name="Different ways">{small ? ways.length : 'one found'}</Reading>
          <Reading name="Counting order and signs" colour={INK.prime}>{small ? count(total) : '—'}</Reading>
          <Reading name="Jacobi’s formula">{small ? count(r4(Number(n))) : '—'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Numbers to try" value={typed} options={PRESETS} onValueChange={type} />
        <TextField label="Or type a number, up to 60 digits" value={typed} onChange={type} error={problem} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPick((v) => v + 1)} disabled={ways.length < 2}>Another way</ActionButton>
          <ActionButton onClick={() => type((n + BigInt(1)).toString())} disabled={n.toString().length > 58}>Next number</ActionButton>
        </div>
        <DemoCallout tone={small && least === 4 ? 'amber' : 'emerald'}>
          {!small
            ? way.length ? 'Four squares were found at once, though there are far too many ways to list. The page takes away two squares, hoping that a prime which leaves 1 on division by 4 is left, and then splits that prime into two squares with Euclid’s algorithm.' : 'No suitable prime turned up in the tries allowed here. Four squares exist all the same.'
            : least === 4
              ? `${count(Number(n))} really needs all four. Numbers like this have the form 4^a(8b + 7).`
              : `${count(Number(n))} manages with ${plural(least, 'square')}. ${ways.length > 1 ? `There are ${ways.length} ways to use up to four.` : 'There is only one way to use up to four.'}`}
        </DemoCallout>
        <DemoNote>Jacobi’s formula: add up the divisors of n that are not multiples of 4, and multiply by 8. Above {count(Number(SMALL))} the page finds one way instead of all of them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
